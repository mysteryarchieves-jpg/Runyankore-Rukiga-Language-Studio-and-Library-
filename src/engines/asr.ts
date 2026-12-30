import type {
  DialectPreference,
  RecordingQuality,
  TranscriptChunk,
  TranscriptRecord,
  VerifiedCorrection,
} from '../types';

export const CHUNK_SECONDS = 15;
export const OVERLAP_SECONDS = 2;

export interface AsrModelReadiness {
  neuralAcousticModelInstalled: boolean;
  modelName: string;
  requiredArtifacts: string[];
  statusLabel: string;
  explanation: string;
}

export function getAsrReadinessReport(): AsrModelReadiness {
  return {
    neuralAcousticModelInstalled: false,
    modelName: 'whisper-small-nyn-int8 (not bundled)',
    requiredArtifacts: [
      'Fine-tuned Runyankore–Rukiga acoustic encoder/decoder (ONNX / TFLite INT8)',
      'Custom BPE tokenizer trained on Runyankore–Rukiga orthography',
      '100+ hours of transcribed native-speaker Runyankore & Rukiga audio',
    ],
    statusLabel: 'Capture, chunking & human-verification ready — acoustic model pack not installed',
    explanation:
      'Live microphone recording, audio file import (WAV/MP3/M4A/AAC), 15-second / 2-second-overlap chunk planning, manual transcript editing, verified-correction capture, and TXT/SRT/JSON/JSONL exports all run 100% offline. Automatic neural Runyankore–Rukiga speech-to-text decoding requires installing a trained acoustic model pack.',
  };
}

export function planAudioChunks(durationSec: number): TranscriptChunk[] {
  const safeDuration = Math.max(1, Math.round(durationSec * 10) / 10);
  const chunks: TranscriptChunk[] = [];
  let start = 0;
  let index = 0;

  while (start < safeDuration) {
    const end = Math.min(safeDuration, start + CHUNK_SECONDS);
    chunks.push({
      index,
      startSec: Math.round(start * 10) / 10,
      endSec: Math.round(end * 10) / 10,
      durationSec: Math.round((end - start) * 10) / 10,
      overlapPrevSec: index === 0 ? 0 : OVERLAP_SECONDS,
      status: 'awaiting-model',
      text: '',
    });
    if (end >= safeDuration) break;
    start = end - OVERLAP_SECONDS;
    index++;
  }

  return chunks;
}

export async function readAudioFileDuration(file: File): Promise<number> {
  return await new Promise<number>((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    const cleanup = () => {
      URL.revokeObjectURL(url);
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 15;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(15);
    };
    audio.src = url;
  });
}

export function getAudioConstraints(quality: RecordingQuality): MediaTrackConstraints {
  const sampleRate = quality === 'studio-48k' ? 48000 : quality === 'balanced-32k' ? 32000 : 16000;
  return {
    sampleRate,
    channelCount: 1,
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
}

export function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? '';
}

export function formatTimestamp(seconds: number, srt = false): string {
  const totalMs = Math.max(0, Math.floor(seconds * 1000));
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  const sep = srt ? ',' : '.';
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}${sep}${pad(ms, 3)}`;
}

export function formatDurationShort(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function exportTranscriptTxt(record: TranscriptRecord): string {
  const header = [
    `RUNYANKORE STUDIO — Transcript`,
    `Title: ${record.title}`,
    `Dialect: ${record.dialect}`,
    `Duration: ${formatDurationShort(record.durationSec)}`,
    `Created: ${record.createdAt}`,
    `Engine Status: ${record.asrEngineStatus}`,
    '---',
    '',
  ].join('\n');

  if (record.fullText.trim()) {
    return header + record.fullText.trim() + '\n';
  }
  return (
    header +
    record.chunks
      .map(
        (c) =>
          `[${formatTimestamp(c.startSec)} -> ${formatTimestamp(c.endSec)}] ${c.text.trim() || '(no transcript text yet)'}`
      )
      .join('\n') +
    '\n'
  );
}

export function exportTranscriptSrt(record: TranscriptRecord): string {
  return record.chunks
    .map((c, idx) => {
      const start = formatTimestamp(c.startSec, true);
      const end = formatTimestamp(c.endSec, true);
      const text = c.text.trim() || (idx === 0 && record.fullText.trim() ? record.fullText.trim() : '[Unverified audio segment]');
      return `${idx + 1}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
}

export function exportTranscriptJson(record: TranscriptRecord): string {
  return JSON.stringify(
    {
      app: 'RUNYANKORE STUDIO',
      developer: 'TALENT BRUICE MYSTERY NKORE',
      record,
    },
    null,
    2
  );
}

/**
 * Exports verified human corrections as JSONL ready for Whisper/wav2vec2 fine-tuning.
 */
export function exportCorrectionsJsonl(corrections: VerifiedCorrection[]): string {
  return corrections
    .map((c) =>
      JSON.stringify({
        audio_file: c.audioFileName ?? `${c.transcriptId}.webm`,
        start_sec: c.startSec ?? 0,
        end_sec: c.endSec ?? null,
        language: 'nyn',
        dialect: c.dialect,
        text: c.verifiedText,
        original_draft: c.originalDraft,
        verified_at: c.verifiedAt,
        source: 'runyankore-studio-human-verified',
      })
    )
    .join('\n');
}

export function buildCorrectionEntry(
  record: TranscriptRecord,
  originalDraft: string,
  verifiedText: string,
  dialect: DialectPreference,
  chunkIndex?: number
): VerifiedCorrection {
  const chunk = chunkIndex !== undefined ? record.chunks.find((c) => c.index === chunkIndex) : undefined;
  return {
    id: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    transcriptId: record.id,
    chunkIndex,
    audioFileName: record.fileName ?? `${record.id}.webm`,
    startSec: chunk?.startSec ?? 0,
    endSec: chunk?.endSec ?? record.durationSec,
    originalDraft,
    verifiedText,
    dialect,
    verifiedAt: new Date().toISOString(),
  };
}
