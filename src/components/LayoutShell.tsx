import React from 'react';
import {
  Home,
  Mic,
  BookOpen,
  Languages,
  ScrollText,
  MoreHorizontal,
  Sun,
  Moon,
  Download,
  Wifi,
  WifiOff,
  GraduationCap,
  FlaskConical,
  Bookmark,
  FileCode2,
} from 'lucide-react';
import type { MoreSubView, TabId } from '../types';

export interface LayoutShellProps {
  activeTab: TabId;
  activeMoreView: MoreSubView;
  onSelectTab: (tab: TabId) => void;
  onSelectMoreSubView: (view: MoreSubView) => void;
  isOnline: boolean;
  strictOfflineMode: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  canInstall: boolean;
  onInstallApp: () => void;
  children: React.ReactNode;
}

const PRIMARY_NAV: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transcribe', label: 'Transcribe', icon: Mic },
  { id: 'dictionary', label: 'Dictionary', icon: BookOpen },
  { id: 'translate', label: 'Translate', icon: Languages },
  { id: 'library', label: 'Library', icon: ScrollText },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

const QUICK_STUDIOS: { view: MoreSubView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { view: 'lab', label: 'Pronunciation Lab', icon: FlaskConical },
  { view: 'learning', label: 'Learning Centre', icon: GraduationCap },
  { view: 'vault', label: 'Personal Vault', icon: Bookmark },
  { view: 'docs', label: 'Android Docs', icon: FileCode2 },
];

export function LayoutShell({
  activeTab,
  activeMoreView,
  onSelectTab,
  onSelectMoreSubView,
  isOnline,
  strictOfflineMode,
  isDark,
  onToggleTheme,
  canInstall,
  onInstallApp,
  children,
}: LayoutShellProps) {
  const effectiveOffline = strictOfflineMode || !isOnline;

  return (
    <div className="min-h-screen bg-[var(--color-canvas-light)] dark:bg-[var(--color-canvas-dark)] text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] flex flex-col md:flex-row">
      {/* Desktop Left Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen border-r border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)]">
        <div className="px-5 pt-6 pb-5 border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="text-left group focus:outline-none"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
              Runyankore–Rukiga First
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] mt-0.5 leading-none">
              Runyankore Studio
            </h1>
          </button>
          <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-3 flex items-center gap-1.5">
            {effectiveOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]" />
                <span>{strictOfflineMode ? 'Strict offline mode' : 'Operating offline'}</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]" />
                <span>Online · Core runs offline</span>
              </>
            )}
          </p>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[44px] px-3 rounded-md flex items-center gap-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--color-forest-soft)] dark:bg-[#163026] text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]'
                    : 'text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)] hover:text-[var(--color-ink-light)] dark:hover:text-[var(--color-ink-dark)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-5 mt-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
              Studios & Archive
            </p>
            {QUICK_STUDIOS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === 'more' && activeMoreView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onSelectMoreSubView(item.view)}
                  className={`w-full min-h-[40px] px-3 rounded-md flex items-center gap-3 text-sm transition-colors ${
                    active
                      ? 'bg-[var(--color-surface-muted-light)] dark:bg-[var(--color-surface-muted-dark)] text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] font-medium'
                      : 'text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)] hover:text-[var(--color-ink-light)] dark:hover:text-[var(--color-ink-dark)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 min-h-[44px] px-3 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium flex items-center justify-center gap-2 hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)] transition-colors"
              aria-label="Toggle color theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? 'Light theme' : 'Dark theme'}</span>
            </button>
            {canInstall && (
              <button
                type="button"
                onClick={onInstallApp}
                className="min-h-[44px] min-w-[44px] px-3 rounded-md bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] text-white dark:text-[#0C1210] flex items-center justify-center hover:opacity-90 transition-opacity"
                aria-label="Install Runyankore Studio"
                title="Install app for offline use"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="pt-1">
            <p className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] leading-tight">
              TALENT BRUICE MYSTERY NKORE
            </p>
            <p className="text-[11px] font-display italic text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] leading-snug">
              Aluta Continua · The Extra Ordinary Untold
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Header (≤ 56px, well under 15% viewport height) */}
        <header className="md:hidden sticky top-0 z-30 safe-pt bg-[var(--color-surface-light)]/95 dark:bg-[var(--color-surface-dark)]/95 backdrop-blur border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
          <div className="h-14 px-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="text-left min-w-0"
            >
              <span className="font-display text-lg font-semibold tracking-tight block leading-none truncate">
                Runyankore Studio
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] flex items-center gap-1 mt-0.5">
                {effectiveOffline ? (
                  <>
                    <WifiOff className="w-3 h-3 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]" />
                    <span>{strictOfflineMode ? 'Strict offline' : 'Offline ready'}</span>
                  </>
                ) : (
                  <>
                    <Wifi className="w-3 h-3 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]" />
                    <span>Online · Offline core</span>
                  </>
                )}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {canInstall && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  aria-label="Install app"
                  className="min-w-[44px] min-h-[44px] rounded-md flex items-center justify-center text-[var(--color-forest)] dark:text-[var(--color-forest-bright)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
                >
                  <Download className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle color theme"
                className="min-w-[44px] min-h-[44px] rounded-md flex items-center justify-center text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 safe-pb bg-[var(--color-surface-light)]/98 dark:bg-[var(--color-surface-dark)]/98 backdrop-blur border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]"
      >
        <div className="grid grid-cols-6">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]'
                    : 'text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
