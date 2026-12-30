#!/usr/bin/env python3
"""
Fine-tune a Whisper model on verified Runyankore-Rukiga ASR manifests exported
from RUNYANKORE STUDIO's local Human Correction Loop.

Developer & Creator: TALENT BRUICE MYSTERY NKORE
Signature: Aluta Continua - The Extra Ordinary Untold

Expected JSONL row format:
  {
    "id": "corr-0001",
    "audio_path": "wavs/corr-0001.wav",
    "text": "Oraire gye maama?",
    "dialect": "runyankore",       # "runyankore" | "rukiga" | "shared"
    "speaker_id": "ANK-F-003",
    "condition": "clean",         # "clean" | "noisy"
    "consent_training": true
  }

This script deliberately avoids inventing baseline scores or datasets.
Run evaluation on held-out speakers with docs/evaluate_wer.py after training.
"""

from __future__ import annotations

import argparse
import json
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Union

import evaluate
import torch
from datasets import Audio, Dataset
from transformers import (
    Seq2SeqTrainer,
    Seq2SeqTrainingArguments,
    WhisperForConditionalGeneration,
    WhisperProcessor,
)


def normalize_rr_text(text: str) -> str:
    """Preserve Runyankore-Rukiga orthography while standardizing apostrophes/whitespace."""
    normalized = unicodedata.normalize("NFC", text)
    normalized = normalized.replace("\u2019", "'").replace("\u2018", "'")
    return " ".join(normalized.strip().split())


def load_manifest(manifest_path: Path, require_consent: bool = True) -> Dataset:
    """Load JSONL manifest and strictly filter to consented Runyankore-Rukiga audio."""
    base_dir = manifest_path.parent
    records: List[Dict[str, Any]] = []

    with manifest_path.open("r", encoding="utf-8") as handle:
        for line_no, raw_line in enumerate(handle, start=1):
            line = raw_line.strip()
            if not line:
                continue
            item = json.loads(line)
            if require_consent and not item.get("consent_training", False):
                continue

            language = item.get("language", "runyankore-rukiga")
            if language != "runyankore-rukiga":
                raise ValueError(
                    f"Line {line_no}: non-Runyankore-Rukiga record ({language!r}) rejected "
                    "to enforce strict linguistic separation."
                )

            audio_path = Path(item["audio_path"])
            if not audio_path.is_absolute():
                audio_path = (base_dir / audio_path).resolve()
            if not audio_path.exists():
                raise FileNotFoundError(f"Line {line_no}: audio file not found: {audio_path}")

            transcript = normalize_rr_text(item["text"])
            if not transcript:
                continue

            records.append(
                {
                    "id": item.get("id", f"row-{line_no}"),
                    "audio": str(audio_path),
                    "text": transcript,
                    "dialect": item.get("dialect", "shared"),
                    "speaker_id": item.get("speaker_id", "unknown"),
                    "condition": item.get("condition", "clean"),
                }
            )

    if not records:
        raise ValueError(f"No usable training records found in {manifest_path}")

    dataset = Dataset.from_list(records)
    return dataset.cast_column("audio", Audio(sampling_rate=16_000))


@dataclass
class DataCollatorSpeechSeq2SeqWithPadding:
    processor: WhisperProcessor
    decoder_start_token_id: int

    def __call__(
        self, features: List[Dict[str, Union[List[int], torch.Tensor]]]
    ) -> Dict[str, torch.Tensor]:
        input_features = [{"input_features": f["input_features"]} for f in features]
        batch = self.processor.feature_extractor.pad(input_features, return_tensors="pt")

        label_features = [{"input_ids": f["labels"]} for f in features]
        labels_batch = self.processor.tokenizer.pad(label_features, return_tensors="pt")

        labels = labels_batch["input_ids"].masked_fill(
            labels_batch.attention_mask.ne(1), -100
        )

        if (labels[:, 0] == self.decoder_start_token_id).all().cpu().item():
            labels = labels[:, 1:]

        batch["labels"] = labels
        return batch


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fine-tune Whisper for Runyankore-Rukiga ASR."
    )
    parser.add_argument("--train_manifest", type=Path, required=True)
    parser.add_argument("--eval_manifest", type=Path, required=True)
    parser.add_argument("--base_model", type=str, default="openai/whisper-small")
    parser.add_argument(
        "--proxy_language",
        type=str,
        default="swahili",
        help=(
            "Whisper tokenizer language proxy (Whisper lacks a native nyn/cgg token). "
            "Keep identical between training and inference."
        ),
    )
    parser.add_argument("--output_dir", type=Path, default=Path("checkpoints/whisper-rr"))
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--learning_rate", type=float, default=1e-5)
    parser.add_argument("--train_batch_size", type=int, default=8)
    parser.add_argument("--eval_batch_size", type=int, default=8)
    parser.add_argument("--gradient_accumulation_steps", type=int, default=2)
    parser.add_argument("--warmup_steps", type=int, default=200)
    parser.add_argument("--fp16", action="store_true")
    parser.add_argument("--seed", type=int, default=42)
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    train_ds = load_manifest(args.train_manifest, require_consent=True)
    eval_ds = load_manifest(args.eval_manifest, require_consent=True)

    # Guard against accidental speaker leakage across train/val splits.
    train_speakers = set(train_ds["speaker_id"]) - {"unknown"}
    eval_speakers = set(eval_ds["speaker_id"]) - {"unknown"}
    overlap = train_speakers & eval_speakers
    if overlap:
        print(
            f"[WARNING] Speaker overlap detected between train and eval splits: "
            f"{sorted(overlap)}. Evaluation WER may be optimistic."
        )

    processor = WhisperProcessor.from_pretrained(
        args.base_model, language=args.proxy_language, task="transcribe"
    )
    model = WhisperForConditionalGeneration.from_pretrained(args.base_model)
    model.generation_config.language = args.proxy_language
    model.generation_config.task = "transcribe"
    model.generation_config.forced_decoder_ids = None

    def prepare_batch(batch: Dict[str, Any]) -> Dict[str, Any]:
        audio = batch["audio"]
        batch["input_features"] = processor.feature_extractor(
            audio["array"], sampling_rate=audio["sampling_rate"]
        ).input_features[0]
        batch["labels"] = processor.tokenizer(batch["text"]).input_ids
        return batch

    train_ds = train_ds.map(prepare_batch, remove_columns=train_ds.column_names)
    eval_ds = eval_ds.map(prepare_batch, remove_columns=eval_ds.column_names)

    wer_metric = evaluate.load("wer")
    cer_metric = evaluate.load("cer")

    def compute_metrics(pred: Any) -> Dict[str, float]:
        pred_ids = pred.predictions
        label_ids = pred.label_ids
        label_ids[label_ids == -100] = processor.tokenizer.pad_token_id

        pred_str = [
            normalize_rr_text(s)
            for s in processor.tokenizer.batch_decode(pred_ids, skip_special_tokens=True)
        ]
        label_str = [
            normalize_rr_text(s)
            for s in processor.tokenizer.batch_decode(label_ids, skip_special_tokens=True)
        ]

        return {
            "wer": wer_metric.compute(predictions=pred_str, references=label_str),
            "cer": cer_metric.compute(predictions=pred_str, references=label_str),
        }

    data_collator = DataCollatorSpeechSeq2SeqWithPadding(
        processor=processor,
        decoder_start_token_id=model.config.decoder_start_token_id,
    )

    training_args = Seq2SeqTrainingArguments(
        output_dir=str(args.output_dir),
        per_device_train_batch_size=args.train_batch_size,
        per_device_eval_batch_size=args.eval_batch_size,
        gradient_accumulation_steps=args.gradient_accumulation_steps,
        learning_rate=args.learning_rate,
        warmup_steps=args.warmup_steps,
        num_train_epochs=args.epochs,
        gradient_checkpointing=True,
        fp16=args.fp16 and torch.cuda.is_available(),
        eval_strategy="epoch",
        save_strategy="epoch",
        logging_steps=25,
        predict_with_generate=True,
        generation_max_length=225,
        load_best_model_at_end=True,
        metric_for_best_model="wer",
        greater_is_better=False,
        seed=args.seed,
        report_to=["tensorboard"],
    )

    trainer = Seq2SeqTrainer(
        args=training_args,
        model=model,
        train_dataset=train_ds,
        eval_dataset=eval_ds,
        data_collator=data_collator,
        compute_metrics=compute_metrics,
        processing_class=processor.feature_extractor,
    )

    trainer.train()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    trainer.save_model(str(args.output_dir))
    processor.save_pretrained(str(args.output_dir))
    print(f"Saved fine-tuned model and processor to {args.output_dir}")


if __name__ == "__main__":
    main()
