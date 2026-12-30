import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Pause,
  Play,
  Upload,
  FileAudio,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Save,
  Volume2,
  FileText,
  Sparkles,
} from 'lucide-react';
import type {
  DialectPreference,
  RecordingQuality,
  TranscriptChunk,
  TranscriptRecord,
  VerifiedCorrection,
} from '../types';
import {
  CHUNK_SECONDS,
  OVERLAP_SECONDS,
  buildCorrectionEntry,
  exportCorrectionsJsonl,
  exportTranscriptJson,
  exportTranscriptSrt,
  exportTranscriptTxt,
  formatDurationShort,
  formatTimestamp,
  getAsrReadinessReport,
  getAudioConstraints,
  pickSupportedMimeType,
  planAudioChunks,
  readAudioFileDuration,
} from '../engines/asr';
import { downloadTextFile, formatBytes, getAudioBlob, saveAudioBlob } from '../db/storage';
import { EditorialDivider, MetaLine, SectionHeader } from './SharedUI';
import type { ConfirmModalState } from './SharedUI';

interface TranscribeViewProps {
  transcripts: TranscriptRecord[];
  corrections: VerifiedCorrection[];
  preferredDialect: DialectPreference;
  recordingQuality: RecordingQuality;
  autoChunkLongAudio: boolean;
  onSaveTranscript: (record: TranscriptRecord) => Promise<void>;
  onDeleteTranscript: (id: string) => Promise<void>;
  onSaveCorrection: (entry: VerifiedCorrection) => Promise<void>;
  onConfirmAction: (modal: ConfirmModalState) => void;
  onNotify: (text: string, tone?: 'success' | 'warning' | 'info') => void;
}

const DIALECT_OPTIONS: { id: DialectPreference; label: string }[] = [
  { id: 'both', label: 'Runyankore–Rukiga' },
  { id: 'runyankore', label: 'Runyankore (NK)' },
  { id: 'rukiga', label: 'Rukiga (KG)' },
];

export default function TranscribeView({
  transcripts,
  corrections,
  preferredDialect,
  recordingQuality,
  autoChunkLongAudio,
  onSaveTranscript,
  onDeleteTranscript,
  onSaveCorrection,
  onConfirmAction,
  onNotify,
}: TranscribeViewProps) {
  const readiness = getAsrReadinessReport();

  const [dialect, setDialect] = useState<DialectPreference>(preferredDialect);
  const [selectedId, setSelectedId] = useState<string | null>(transcripts[0]?.id ?? null);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Active transcript editing state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftFullText, setDraftFullText] = useState('');
  const [draftChunks, setDraftChunks] = useState<TranscriptChunk[]>([]);
  const [draftUncertain, setDraftUncertain] = useState('');
  const [activeChunkIndex, setActiveChunkIndex] = useState<number | null>(null);

  // Audio playback state
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [playbackLoading, setPlaybackLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const activeRecord = transcripts.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    setDialect(preferredDialect);
  }, [preferredDialect]);

  // Sync editor fields when switching records
  useEffect(() => {
    if (!activeRecord) {
      setDraftTitle('');
      setDraftFullText('');
      setDraftChunks([]);
      setDraftUncertain('');
      setActiveChunkIndex(null);
      setPlaybackUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setPlaybackError(null);
      return;
    }
    setDraftTitle(activeRecord.title);
    setDraftFullText(activeRecord.fullText);
    setDraftChunks(activeRecord.chunks.map((c) => ({ ...c })));
    setDraftUncertain(activeRecord.uncertainWords.join(', '));
    setDialect(activeRecord.dialect);
    setActiveChunkIndex(activeRecord.chunks.length > 0 ? 0 : null);

    let cancelled = false;
    setPlaybackError(null);
    if (activeRecord.hasAudioBlob) {
      setPlaybackLoading(true);
      getAudioBlob(activeRecord.id)
        .then((stored) => {
          if (cancelled) return;
          if (stored?.blob) {
            const url = URL.createObjectURL(stored.blob);
            setPlaybackUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
          } else {
            setPlaybackUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return null;
            });
            setPlaybackError('Audio blob missing from local IndexedDB storage.');
          }
        })
        .catch(() => {
          if (!cancelled) setPlaybackError('Could not load local audio recording.');
        })
        .finally(() => {
          if (!cancelled) setPlaybackLoading(false);
        });
    } else {
      setPlaybackUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeRecord?.id, activeRecord?.hasAudioBlob]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const createRecordFromBlob = async (
    blob: Blob,
    sourceType: 'microphone' | 'upload',
    title: string,
    durationSec: number,
    fileName?: string,
    mimeType?: string
  ) => {
    const id = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 1;
    const chunks =
      autoChunkLongAudio || safeDuration > CHUNK_SECONDS
        ? planAudioChunks(safeDuration)
        : [
            {
              index: 0,
              startSec: 0,
              endSec: Math.round(safeDuration * 100) / 100,
              durationSec: Math.round(safeDuration * 100) / 100,
              overlapPrevSec: 0,
              status: 'awaiting-model' as const,
              text: '',
            },
          ];

    await saveAudioBlob({
      id,
      blob,
      mimeType: mimeType || blob.type || 'audio/webm',
      fileName: fileName || `${title.replace(/\s+/g, '_')}.webm`,
      sizeBytes: blob.size,
      createdAt: now,
    });

    const record: TranscriptRecord = {
      id,
      title,
      sourceType,
      fileName,
      mimeType: mimeType || blob.type || 'audio/webm',
      durationSec: Math.round(safeDuration * 100) / 100,
      dialect,
      chunks,
      fullText: '',
      uncertainWords: [],
      hasAudioBlob: true,
      audioSizeBytes: blob.size,
      asrEngineStatus: 'awaiting-local-model',
      createdAt: now,
      updatedAt: now,
    };

    await onSaveTranscript(record);
    setSelectedId(id);
    onNotify(
      `Saved local recording (${formatDurationShort(safeDuration)}, ${chunks.length} chunk${chunks.length === 1 ? '' : 's'}) ready for transcription.`,
      'success'
    );
  };

  const startRecording = async () => {
    setRecordingError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordingError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: getAudioConstraints(recordingQuality),
      });
      mediaStreamRef.current = stream;
      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      const startedAt = Date.now();
      let accumulatedMs = 0;
      let segmentStart = startedAt;

      recorder.onpause = () => {
        accumulatedMs += Date.now() - segmentStart;
        clearTimer();
      };
      recorder.onresume = () => {
        segmentStart = Date.now();
        timerRef.current = window.setInterval(() => {
          setRecordSeconds(Math.floor((accumulatedMs + (Date.now() - segmentStart)) / 1000));
        }, 250);
      };
      recorder.onstop = async () => {
        clearTimer();
        const totalSec = Math.max(
          1,
          Math.round((accumulatedMs + (isPaused ? 0 : Date.now() - segmentStart)) / 1000)
        );
        const type = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type });
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);
        setIsPaused(false);
        setRecordSeconds(0);

        if (blob.size > 0) {
          const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          await createRecordFromBlob(
            blob,
            'microphone',
            `Microphone note ${stamp}`,
            totalSec,
            `mic_${Date.now()}.${type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'}`,
            type
          );
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      setIsRecording(true);
      setIsPaused(false);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - segmentStart) / 1000));
      }, 250);
    } catch {
      setRecordingError(
        'Microphone permission was denied or unavailable. Check browser permissions and try again.'
      );
    }
  };

  const togglePauseRecording = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setIsPaused(true);
    } else if (rec.state === 'paused') {
      rec.resume();
      setIsPaused(false);
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setRecordingError(null);
    try {
      const duration = await readAudioFileDuration(file);
      const safeDuration = duration > 0 ? duration : 30;
      const baseName = file.name.replace(/\.[^.]+$/, '');
      await createRecordFromBlob(
        file,
        'upload',
        baseName || 'Imported audio',
        safeDuration,
        file.name,
        file.type || 'audio/mpeg'
      );
    } catch {
      onNotify('Failed to import audio file into local storage.', 'warning');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleChunkTextChange = (idx: number, text: string) => {
    setDraftChunks((prev) =>
      prev.map((chunk) =>
        chunk.index === idx
          ? {
              ...chunk,
              text,
              status: text.trim().length > 0 ? 'edited' : 'awaiting-model',
            }
          : chunk
      )
    );
  };

  const stitchChunksToFullText = () => {
    const stitched = draftChunks
      .map((c) => c.text.trim())
      .filter(Boolean)
      .join(' ');
    setDraftFullText(stitched);
    onNotify('Combined chunk text into full transcript.', 'info');
  };

  const handleSaveChanges = async () => {
    if (!activeRecord) return;
    const uncertainList = draftUncertain
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    const updated: TranscriptRecord = {
      ...activeRecord,
      title: draftTitle.trim() || activeRecord.title,
      dialect,
      fullText: draftFullText,
      chunks: draftChunks,
      uncertainWords: uncertainList,
      updatedAt: new Date().toISOString(),
    };
    await onSaveTranscript(updated);
    onNotify('Transcript saved offline.', 'success');
  };

  const handleSaveVerifiedCorrection = async (chunkIndex?: number) => {
    if (!activeRecord) return;
    const verifiedText =
      chunkIndex !== undefined
        ? (draftChunks.find((c) => c.index === chunkIndex)?.text ?? '').trim()
        : draftFullText.trim();
    if (!verifiedText) {
      onNotify('Enter verified Runyankore–Rukiga text before logging a correction.', 'warning');
      return;
    }
    const originalDraft =
      chunkIndex !== undefined
        ? (activeRecord.chunks.find((c) => c.index === chunkIndex)?.text ?? '')
        : activeRecord.fullText;

    const entry = buildCorrectionEntry(activeRecord, originalDraft, verifiedText, dialect, chunkIndex);
    await onSaveCorrection(entry);
    onNotify('Verified training sample saved to local JSONL corpus.', 'success');
  };

  const handleDeleteCurrent = () => {
    if (!activeRecord) return;
    const target = activeRecord;
    onConfirmAction({
      open: true,
      title: 'Delete recording & transcript?',
      body: `This permanently removes "${target.title}" and its local audio recording from IndexedDB.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
      onConfirm: async () => {
        await onDeleteTranscript(target.id);
        const remaining = transcripts.filter((t) => t.id !== target.id);
        setSelectedId(remaining[0]?.id ?? null);
        onNotify('Recording and transcript deleted.', 'info');
      },
    });
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Offline Audio Workbench"
        title="Transcribe"
        subtitle="Record live audio, import voice notes, plan 15-second overlapping chunks, and capture verified Runyankore–Rukiga transcripts for offline model fine-tuning."
      />

      {/* Honest ASR model readiness banner */}
      <div className="rounded-xl border border-ochre/40 bg-ochre-soft/70 p-4 dark:border-ochre-bright/30 dark:bg-ochre-bright/10">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ochre dark:text-ochre-bright" />
          <div className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-ink-light dark:text-ink-dark">
                {readiness.statusLabel}
              </span>
              <span className="font-mono-tech text-xs text-ochre dark:text-ochre-bright">
                {readiness.modelName}
              </span>
            </div>
            <p className="text-ink-muted-light dark:text-ink-muted-dark leading-relaxed">
              {readiness.explanation}
            </p>
            <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
              Required offline pack artifacts:{' '}
              <span className="font-mono-tech">{readiness.requiredArtifacts.join(' · ')}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Capture controls */}
      <section className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
              Dialect Target
            </label>
            <div className="flex flex-wrap gap-2">
              {DIALECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDialect(opt.id)}
                  className={`min-h-[44px] rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                    dialect === opt.id
                      ? 'border-forest bg-forest text-white dark:border-forest-bright dark:bg-forest-bright dark:text-canvas-dark'
                      : 'border-border-light bg-canvas-light text-ink-light hover:border-forest/50 dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <MetaLine
              items={[
                `Chunk window: ${CHUNK_SECONDS}s`,
                `Overlap: ${OVERLAP_SECONDS}s`,
                `Profile: ${recordingQuality}`,
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest/90 dark:bg-forest-bright dark:text-canvas-dark"
              >
                <Mic className="h-4 w-4" />
                Start Recording
              </button>
            ) : (
              <>
                <div className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-ochre/50 bg-ochre-soft px-4 font-mono-tech text-sm font-semibold text-ochre dark:bg-ochre-bright/15 dark:text-ochre-bright tabular-nums">
                  {isPaused ? 'PAUSED' : 'REC'} {formatTimestamp(recordSeconds)}
                </div>
                <button
                  type="button"
                  onClick={togglePauseRecording}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-light bg-canvas-light px-4 text-sm font-medium text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 dark:bg-red-600"
                >
                  <Square className="h-4 w-4" />
                  Stop &amp; Save
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.webm"
              className="hidden"
              onChange={handleFileImport}
            />
            <button
              type="button"
              disabled={isImporting || isRecording}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-light bg-canvas-light px-4 text-sm font-medium text-ink-light transition-colors hover:border-forest dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {isImporting ? 'Importing…' : 'Import Audio'}
            </button>
          </div>
        </div>

        {recordingError && (
          <p className="mt-3 text-sm text-red-700 dark:text-red-400">{recordingError}</p>
        )}
      </section>

      {/* Main split workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Saved recordings list */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
              Saved Sessions ({transcripts.length})
            </h2>
            {corrections.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `runyankore_verified_corrections_${new Date().toISOString().slice(0, 10)}.jsonl`,
                    exportCorrectionsJsonl(corrections),
                    'application/x-ndjson'
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-light px-2.5 text-xs font-medium text-forest hover:bg-forest-soft dark:border-border-dark dark:text-forest-bright dark:hover:bg-forest-bright/10"
              >
                <Download className="h-3.5 w-3.5" />
                JSONL ({corrections.length})
              </button>
            )}
          </div>

          {transcripts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-light bg-surface-light p-6 text-sm text-ink-muted-light dark:border-border-dark dark:bg-surface-dark dark:text-ink-muted-dark">
              No local recordings yet. Record from your microphone or import a WAV, MP3, M4A, or AAC
              voice note to generate a chunked offline transcription session.
            </div>
          ) : (
            <div className="divide-y divide-border-light rounded-xl border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {transcripts.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full p-4 text-left transition-colors ${
                      active
                        ? 'bg-forest-soft/80 dark:bg-forest-bright/15'
                        : 'hover:bg-surface-muted-light/60 dark:hover:bg-surface-muted-dark/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-2 font-medium text-ink-light dark:text-ink-dark">
                        <FileAudio className="h-4 w-4 shrink-0 text-forest dark:text-forest-bright" />
                        <span className="line-clamp-1">{item.title}</span>
                      </span>
                      <span className="shrink-0 font-mono-tech text-xs text-ink-muted-light dark:text-ink-muted-dark tabular-nums">
                        {formatDurationShort(item.durationSec)}
                      </span>
                    </div>
                    <MetaLine
                      className="mt-1.5"
                      items={[
                        item.sourceType === 'microphone' ? 'Mic' : 'File',
                        `${item.chunks.length} chunks`,
                        item.audioSizeBytes > 0 ? formatBytes(item.audioSizeBytes) : undefined,
                      ]}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active session editor */}
        <section className="space-y-6 lg:col-span-8">
          {!activeRecord ? (
            <div className="rounded-xl border border-border-light bg-surface-light p-8 text-center dark:border-border-dark dark:bg-surface-dark">
              <FileText className="mx-auto mb-3 h-8 w-8 text-ink-muted-light dark:text-ink-muted-dark" />
              <p className="font-display text-lg font-medium text-ink-light dark:text-ink-dark">
                Select or create a transcription session
              </p>
              <p className="mt-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Audio recordings stay exclusively on this device in IndexedDB.
              </p>
            </div>
          ) : (
            <div className="space-y-6 rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
              {/* Header & actions */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    aria-label="Session title"
                    className="w-full rounded-lg border border-border-light bg-canvas-light px-3 py-2 font-display text-xl font-semibold text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
                  />
                  <MetaLine
                    items={[
                      activeRecord.fileName || activeRecord.sourceType,
                      `Duration ${formatDurationShort(activeRecord.durationSec)}`,
                      `${draftChunks.length} chunk${draftChunks.length === 1 ? '' : 's'}`,
                      activeRecord.audioSizeBytes > 0
                        ? formatBytes(activeRecord.audioSizeBytes)
                        : undefined,
                    ]}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveChanges}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-4 text-sm font-semibold text-white hover:bg-forest/90 dark:bg-forest-bright dark:text-canvas-dark"
                  >
                    <Save className="h-4 w-4" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteCurrent}
                    aria-label="Delete recording"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-light text-red-700 hover:bg-red-50 dark:border-border-dark dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Local audio player */}
              <div className="rounded-lg border border-border-light bg-canvas-light p-3.5 dark:border-border-dark dark:bg-canvas-dark">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                  <Volume2 className="h-4 w-4 text-forest dark:text-forest-bright" />
                  Local Audio Playback
                </div>
                {playbackLoading ? (
                  <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                    Loading audio from IndexedDB…
                  </p>
                ) : playbackUrl ? (
                  <audio controls src={playbackUrl} className="w-full" />
                ) : (
                  <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                    {playbackError || 'No audio blob attached to this transcript record.'}
                  </p>
                )}
              </div>

              <EditorialDivider />

              {/* Full transcript editor */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-ink-light dark:text-ink-dark">
                    Full Verified Transcript
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={stitchChunksToFullText}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-light px-3 text-xs font-medium text-ink-light hover:border-forest dark:border-border-dark dark:text-ink-dark"
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      Stitch Chunks
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveVerifiedCorrection()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-forest/50 bg-forest-soft px-3 text-xs font-semibold text-forest hover:bg-forest-soft/80 dark:border-forest-bright/40 dark:bg-forest-bright/15 dark:text-forest-bright"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Log Training Sample
                    </button>
                  </div>
                </div>
                <textarea
                  value={draftFullText}
                  onChange={(e) => setDraftFullText(e.target.value)}
                  rows={5}
                  placeholder="Type or correct the Runyankore–Rukiga transcript while listening to the local audio above…"
                  className="w-full rounded-lg border border-border-light bg-canvas-light p-3 text-sm leading-relaxed text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
                />
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-muted-light dark:text-ink-muted-dark">
                    Uncertain words (comma-separated for review)
                  </label>
                  <input
                    type="text"
                    value={draftUncertain}
                    onChange={(e) => setDraftUncertain(e.target.value)}
                    placeholder="e.g. ekitookye, omukyeeri"
                    className="w-full rounded-lg border border-border-light bg-canvas-light px-3 py-2 text-sm text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
                  />
                </div>
              </div>

              {/* Export buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const snap = { ...activeRecord, title: draftTitle, fullText: draftFullText, chunks: draftChunks, dialect };
                    downloadTextFile(`${activeRecord.id}.txt`, exportTranscriptTxt(snap), 'text/plain;charset=utf-8');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-light px-3.5 text-xs font-medium text-ink-light hover:border-forest dark:border-border-dark dark:text-ink-dark"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export TXT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const snap = { ...activeRecord, title: draftTitle, fullText: draftFullText, chunks: draftChunks, dialect };
                    downloadTextFile(`${activeRecord.id}.srt`, exportTranscriptSrt(snap), 'text/plain;charset=utf-8');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-light px-3.5 text-xs font-medium text-ink-light hover:border-forest dark:border-border-dark dark:text-ink-dark"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export SRT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const snap = { ...activeRecord, title: draftTitle, fullText: draftFullText, chunks: draftChunks, dialect };
                    downloadTextFile(`${activeRecord.id}.json`, exportTranscriptJson(snap), 'application/json');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-light px-3.5 text-xs font-medium text-ink-light hover:border-forest dark:border-border-dark dark:text-ink-dark"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
              </div>

              <EditorialDivider />

              {/* Chunk plan & editor */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-forest dark:text-forest-bright" />
                  <h3 className="font-display text-base font-semibold text-ink-light dark:text-ink-dark">
                    Chunk Plan ({draftChunks.length}) — {CHUNK_SECONDS}s window, {OVERLAP_SECONDS}s overlap
                  </h3>
                </div>
                <div className="overflow-x-auto rounded-lg border border-border-light dark:border-border-dark">
                  <table className="w-full min-w-[460px] text-left text-xs">
                    <thead className="bg-surface-muted-light text-ink-muted-light dark:bg-surface-muted-dark dark:text-ink-muted-dark">
                      <tr>
                        <th className="px-3 py-2 font-semibold">#</th>
                        <th className="px-3 py-2 font-semibold">Range</th>
                        <th className="px-3 py-2 font-semibold">Overlap</th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                        <th className="px-3 py-2 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light dark:divide-border-dark">
                      {draftChunks.map((chunk) => (
                        <tr
                          key={chunk.index}
                          className={
                            activeChunkIndex === chunk.index
                              ? 'bg-forest-soft/50 dark:bg-forest-bright/10'
                              : ''
                          }
                        >
                          <td className="px-3 py-2 font-mono-tech tabular-nums">
                            {chunk.index + 1}
                          </td>
                          <td className="px-3 py-2 font-mono-tech tabular-nums">
                            {formatTimestamp(chunk.startSec)} – {formatTimestamp(chunk.endSec)}
                          </td>
                          <td className="px-3 py-2 font-mono-tech tabular-nums">
                            {chunk.overlapPrevSec}s
                          </td>
                          <td className="px-3 py-2 capitalize text-ink-muted-light dark:text-ink-muted-dark">
                            {chunk.status.replace('-', ' ')}
                          </td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => setActiveChunkIndex(chunk.index)}
                              className="min-h-[36px] font-semibold text-forest hover:underline dark:text-forest-bright"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {activeChunkIndex !== null && draftChunks[activeChunkIndex] && (
                  <div className="space-y-2 rounded-lg border border-border-light bg-canvas-light p-3.5 dark:border-border-dark dark:bg-canvas-dark">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech text-xs font-semibold text-ink-light dark:text-ink-dark">
                        Chunk {activeChunkIndex + 1}:{' '}
                        {formatTimestamp(draftChunks[activeChunkIndex].startSec)} –{' '}
                        {formatTimestamp(draftChunks[activeChunkIndex].endSec)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSaveVerifiedCorrection(activeChunkIndex)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded border border-forest/40 px-2.5 text-xs font-semibold text-forest hover:bg-forest-soft dark:text-forest-bright"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verify Chunk
                      </button>
                    </div>
                    <textarea
                      value={draftChunks[activeChunkIndex].text}
                      onChange={(e) => handleChunkTextChange(activeChunkIndex, e.target.value)}
                      rows={3}
                      placeholder="Enter transcript text for this segment…"
                      className="w-full rounded-lg border border-border-light bg-surface-light p-2.5 text-sm text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
