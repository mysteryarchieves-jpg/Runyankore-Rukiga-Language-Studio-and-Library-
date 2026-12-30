import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { speakSynthesizedPreview, stopSpeechPreview } from '../engines/pronunciation';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, eyebrow, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] mb-1">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EditorialDivider({ className = '' }: { className?: string }) {
  return (
    <hr
      className={`border-0 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] ${className}`}
    />
  );
}

export function MetaLine({
  items,
  className = '',
}: {
  items: (string | number | undefined | null)[];
  className?: string;
}) {
  const clean = items.filter((item) => item !== undefined && item !== null && String(item).trim() !== '');
  if (clean.length === 0) return null;
  return (
    <p
      className={`text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] tracking-wide ${className}`}
    >
      {clean.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span className="mx-1.5 opacity-55">·</span>}
          <span>{item}</span>
        </React.Fragment>
      ))}
    </p>
  );
}

export interface SynthesizedAudioButtonProps {
  text: string;
  rate?: number;
  voiceURI?: string;
  label?: string;
  compact?: boolean;
  onStatusChange?: (note: string) => void;
}

/**
 * Plays a synthesized device TTS preview and ALWAYS visibly discloses that
 * device speech synthesis is NOT a native Runyankore-Rukiga voice model.
 */
export function SynthesizedAudioButton({
  text,
  rate = 0.9,
  voiceURI = '',
  label = 'Synthesized preview',
  compact = false,
  onStatusChange,
}: SynthesizedAudioButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const [disclosure, setDisclosure] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (speaking) {
        stopSpeechPreview();
      }
    };
  }, [speaking]);

  const handleToggle = () => {
    if (speaking) {
      stopSpeechPreview();
      setSpeaking(false);
      return;
    }
    const result = speakSynthesizedPreview(text, { rate, voiceURI });
    setDisclosure(result.note);
    onStatusChange?.(result.note);
    if (result.spoken) {
      setSpeaking(true);
      const estimatedMs = Math.max(1200, Math.min(20000, text.length * (95 / Math.max(0.5, rate))));
      window.setTimeout(() => {
        setSpeaking(false);
      }, estimatedMs);
    } else {
      setSpeaking(false);
    }
  };

  return (
    <div className="inline-flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] hover:border-[var(--color-forest)] dark:hover:border-[var(--color-forest-bright)] transition-colors font-medium text-sm ${
          compact ? 'px-3' : 'px-4'
        }`}
        aria-label={speaking ? 'Stop synthesized preview' : `${label} (not native Runyankore voice)`}
      >
        {speaking ? (
          <VolumeX className="w-4 h-4 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)] shrink-0" />
        )}
        <span>{speaking ? 'Stop preview' : label}</span>
      </button>
      {!compact && (
        <span className="text-[11px] leading-snug text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
          {disclosure || 'Device TTS preview only — not a native Runyankore–Rukiga voice.'}
        </span>
      )}
    </div>
  );
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'warning' | 'info';
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const Icon =
    toast.tone === 'warning'
      ? AlertTriangle
      : toast.tone === 'info'
        ? Info
        : CheckCircle2;
  const iconColor =
    toast.tone === 'warning'
      ? 'text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]'
      : 'text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,460px)] rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] shadow-lg px-4 py-3 flex items-center gap-3"
    >
      <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
      <p className="text-sm text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] flex-1 min-w-0">
        {toast.text}
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export interface ConfirmModalState {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function ConfirmModal({
  modal,
  onClose,
}: {
  modal: ConfirmModalState | null;
  onClose: () => void;
}) {
  if (!modal || !modal.open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6 shadow-xl">
        <h3
          id="confirm-modal-title"
          className="font-display text-xl font-semibold text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]"
        >
          {modal.title}
        </h3>
        <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-2 leading-relaxed">
          {modal.body}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-sm font-medium text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)] transition-colors"
          >
            {modal.cancelLabel || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              modal.onConfirm();
              onClose();
            }}
            className={`min-h-[44px] px-4 rounded-md text-sm font-semibold text-white transition-opacity hover:opacity-90 ${
              modal.destructive
                ? 'bg-red-700 dark:bg-red-600'
                : 'bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] dark:text-[#0C1210]'
            }`}
          >
            {modal.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
