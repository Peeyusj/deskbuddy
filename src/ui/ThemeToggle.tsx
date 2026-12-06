import { Monitor, Moon, Sun } from 'lucide-react';
import type { Settings, ThemeChoice } from '../core/types';
import { IconButton, Segmented } from './components';

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<ThemeChoice, string> = { system: 'Match system', light: 'Light', dark: 'Dark' };

/** Compact icon button: cycles System → Light → Dark. */
export function ThemeButton({ settings, save }: { settings: Settings; save: (s: Settings) => Promise<void> }) {
  const t = settings.theme;
  const Icon = t === 'light' ? Sun : t === 'dark' ? Moon : Monitor;
  return (
    <IconButton label={`Theme: ${LABEL[t]}. Click for ${LABEL[NEXT[t]]}.`} onClick={() => void save({ ...settings, theme: NEXT[t] })}>
      <Icon className="h-4 w-4" />
    </IconButton>
  );
}

/** Full three-way control for settings pages. */
export function ThemeSegmented({ value, onChange }: { value: ThemeChoice; onChange: (t: ThemeChoice) => void }) {
  return (
    <Segmented
      ariaLabel="Theme"
      value={value}
      onChange={onChange}
      options={[
        { value: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
        { value: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
        { value: 'system', label: 'System', icon: <Monitor className="h-3.5 w-3.5" /> },
      ]}
    />
  );
}
