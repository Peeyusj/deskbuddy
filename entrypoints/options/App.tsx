import { useEffect, useState } from 'react';
import { BookOpen, CalendarClock, HeartPulse, History, Lock, Timer } from 'lucide-react';
import { Select, cx } from '../../src/ui/components';
import { useSettings } from '../../src/ui/hooks';
import { ThemeButton } from '../../src/ui/ThemeToggle';
import BodyTab from './BodyTab';
import EvidenceTab from './EvidenceTab';
import FocusTab from './FocusTab';
import HistoryTab from './HistoryTab';
import PrivacyTab from './PrivacyTab';
import SettingsTab from './SettingsTab';

const TABS = [
  { id: 'settings', label: 'Schedule & reminders', icon: CalendarClock },
  { id: 'focus', label: 'Focus sessions', icon: Timer },
  { id: 'body', label: 'Body & posture', icon: HeartPulse },
  { id: 'history', label: 'History', icon: History },
  { id: 'evidence', label: 'Evidence', icon: BookOpen },
  { id: 'privacy', label: 'Privacy', icon: Lock },
] as const;

type TabId = (typeof TABS)[number]['id'];

function currentTab(): TabId {
  const h = location.hash.replace('#', '');
  return (TABS.find((t) => t.id === h)?.id ?? 'settings') as TabId;
}

export default function App() {
  const [tab, setTab] = useState<TabId>(currentTab);
  const [settings, save] = useSettings();

  useEffect(() => {
    const onHash = () => setTab(currentTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.title = `${TABS.find((t) => t.id === tab)!.label} · DeskBuddy`;
  }, [tab]);

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-[1040px] gap-10 px-6 py-10">
        <nav className="sticky top-10 hidden h-fit w-52 shrink-0 md:block" aria-label="Sections">
          <div className="mb-6 flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
              <img src="/icons/48.png" alt="" className="h-8 w-8 rounded-lg" />
              <div>
                <div className="text-[15px] font-semibold tracking-tight">DeskBuddy</div>
                <div className="text-[12px] text-muted">Settings</div>
              </div>
            </div>
            {settings && <ThemeButton settings={settings} save={save} />}
          </div>
          <ul className="space-y-0.5">
            {TABS.map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  aria-current={tab === t.id ? 'page' : undefined}
                  className={cx(
                    'flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors',
                    tab === t.id ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--line),0_1px_2px_rgb(0_0_0/0.04)]' : 'text-ink-2 hover:bg-sunken hover:text-ink',
                  )}
                >
                  <t.icon className={cx('h-4 w-4', tab === t.id ? 'text-accent' : 'text-muted')} />
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 flex-1">
          {/* Narrow screens: simple select instead of sidebar */}
          <div className="mb-6 md:hidden">
            <Select
              ariaLabel="Section"
              value={tab}
              onChange={(v) => (location.hash = v)}
              className="w-full"
              options={TABS.map((t) => ({ value: t.id, label: t.label }))}
            />
          </div>

          {!settings ? null : tab === 'settings' ? (
            <SettingsTab settings={settings} save={save} />
          ) : tab === 'focus' ? (
            <FocusTab settings={settings} save={save} />
          ) : tab === 'body' ? (
            <BodyTab settings={settings} save={save} />
          ) : tab === 'history' ? (
            <HistoryTab settings={settings} />
          ) : tab === 'evidence' ? (
            <EvidenceTab />
          ) : (
            <PrivacyTab />
          )}
        </main>
      </div>
    </div>
  );
}

export function PageTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-1 max-w-[60ch] text-[14px] text-muted">{description}</p>}
    </div>
  );
}
