/**
 * Shared UI kit. Built on Radix primitives (accessible keyboard/focus behaviour,
 * portalled popovers) and styled with the app's tokens, so every control looks
 * the same in light and dark mode and nothing falls back to a native widget.
 */
import { forwardRef, useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertDialog, Checkbox as RCheckbox, Popover, Select as RSelect, Switch, ToggleGroup, Tooltip } from 'radix-ui';
import { Check, ChevronDown, Clock, Minus, Plus } from 'lucide-react';
import { parseHM, toHM } from '../core/time';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// ───────────────────────── Button ─────────────────────────

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger';
  size?: 'sm' | 'md' | 'lg';
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-[10px] font-medium whitespace-nowrap select-none',
        'transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' && 'h-8 px-3 text-[13px]',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'lg' && 'h-11 px-5 text-[15px]',
        variant === 'primary' && 'bg-accent text-accent-ink shadow-soft hover:bg-accent-hover',
        variant === 'secondary' && 'border border-line-strong bg-surface text-ink shadow-soft hover:border-muted/40 hover:bg-sunken',
        variant === 'ghost' && 'text-ink-2 hover:bg-sunken hover:text-ink',
        variant === 'danger' && 'bg-danger text-white hover:opacity-90',
        variant === 'quiet' && 'h-auto px-0 text-muted underline-offset-4 hover:text-ink hover:underline active:scale-100',
        className,
      )}
    />
  );
});

/** Square icon button with a tooltip label (the label is also its accessible name). */
export function IconButton({
  label,
  children,
  onClick,
  className,
  side = 'bottom',
  active,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  active?: boolean;
}) {
  return (
    <Tip label={label} side={side}>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={cx(
          'inline-flex h-8 w-8 items-center justify-center rounded-[9px] text-muted transition-colors hover:bg-sunken hover:text-ink',
          active && 'bg-sunken text-ink',
          className,
        )}
      >
        {children}
      </button>
    </Tip>
  );
}

export function Tip({ label, children, side = 'top' }: { label: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={6}
          className="db-pop z-50 max-w-[240px] rounded-lg bg-ink px-2.5 py-1.5 text-[12px] leading-snug font-medium text-paper shadow-pop"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

// ───────────────────────── Switch ─────────────────────────

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className={cx('min-w-0', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
        <div className="font-medium text-ink">{label}</div>
        {description && <div className="mt-0.5 text-[13px] text-muted">{description}</div>}
      </label>
      <SwitchControl id={id} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

export function SwitchControl({
  id,
  checked,
  onChange,
  disabled,
  label,
}: {
  id?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Switch.Root
      id={id}
      aria-label={label}
      checked={checked}
      onCheckedChange={onChange}
      disabled={disabled}
      className={cx(
        'relative mt-0.5 inline-flex h-6 w-[42px] shrink-0 items-center rounded-full transition-colors duration-200',
        'bg-line-strong data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-50',
      )}
    >
      <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200 data-[state=checked]:translate-x-[20px]" />
    </Switch.Root>
  );
}

// ───────────────────────── Checkbox ─────────────────────────

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2.5">
      <RCheckbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-surface transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent"
      >
        <RCheckbox.Indicator>
          <Check className="h-3.5 w-3.5 text-accent-ink" strokeWidth={3} />
        </RCheckbox.Indicator>
      </RCheckbox.Root>
      <label htmlFor={id} className="cursor-pointer text-[14px] text-ink">
        {label}
      </label>
    </div>
  );
}

// ───────────────────────── Layout ─────────────────────────

export function Section({
  title,
  description,
  children,
  actions,
  icon,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="flex items-start gap-3">
            {icon && <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">{icon}</div>}
            <div>
              {title && <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>}
              {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
            </div>
          </div>
          {actions}
        </header>
      )}
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('px-5 py-4', className)}>{children}</div>;
}

export function Card({ children, className, pad = 'p-4' }: { children: ReactNode; className?: string; pad?: string }) {
  return <div className={cx('rounded-2xl border border-line bg-surface shadow-soft', pad, className)}>{children}</div>;
}

// ───────────────────────── Segmented ─────────────────────────

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; icon?: ReactNode }>;
  onChange: (v: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={ariaLabel}
      className={cx('inline-flex rounded-[11px] bg-sunken p-[3px]', className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cx(
            'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium whitespace-nowrap transition-all',
            'text-muted hover:text-ink data-[state=on]:bg-surface data-[state=on]:text-ink data-[state=on]:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--line)]',
          )}
        >
          {o.icon}
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

// ───────────────────────── Select ─────────────────────────

export function Select<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: {
  value: T;
  options: Array<{ value: T; label: string; hint?: string }>;
  onChange: (v: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <RSelect.Root value={value} onValueChange={(v) => onChange(v as T)}>
      <RSelect.Trigger
        aria-label={ariaLabel}
        className={cx(
          'inline-flex h-9 min-w-[120px] items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm text-ink shadow-soft',
          'transition-colors hover:border-muted/40 data-[state=open]:border-accent',
          className,
        )}
      >
        <RSelect.Value />
        <RSelect.Icon>
          <ChevronDown className="h-4 w-4 text-muted" />
        </RSelect.Icon>
      </RSelect.Trigger>
      <RSelect.Portal>
        <RSelect.Content
          position="popper"
          sideOffset={6}
          className="db-pop z-50 max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-raised p-1 shadow-pop"
        >
          <RSelect.Viewport>
            {options.map((o) => (
              <RSelect.Item
                key={o.value}
                value={o.value}
                className="relative flex cursor-pointer items-center justify-between gap-6 rounded-lg py-2 pr-8 pl-2.5 text-sm text-ink outline-none select-none data-[highlighted]:bg-sunken"
              >
                <RSelect.ItemText>{o.label}</RSelect.ItemText>
                {o.hint && <span className="text-[12px] text-muted">{o.hint}</span>}
                <RSelect.ItemIndicator className="absolute right-2.5">
                  <Check className="h-4 w-4 text-accent" />
                </RSelect.ItemIndicator>
              </RSelect.Item>
            ))}
          </RSelect.Viewport>
        </RSelect.Content>
      </RSelect.Portal>
    </RSelect.Root>
  );
}

// ───────────────────────── Number stepper ─────────────────────────

export function NumberField({
  value,
  onChange,
  min,
  max,
  step = 5,
  suffix = 'min',
  ariaLabel,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const v = Number(text);
    if (Number.isFinite(v) && text.trim() !== '') onChange(clamp(v));
    else setText(String(value));
  };
  const stepBtn = 'flex h-full w-8 items-center justify-center text-muted transition-colors hover:bg-sunken hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <div
      className={cx(
        'inline-flex h-9 items-center overflow-hidden rounded-[10px] border border-line-strong bg-surface shadow-soft focus-within:border-accent',
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      <button type="button" aria-label={`Decrease ${ariaLabel}`} disabled={disabled || value <= min} onClick={() => onChange(clamp(value - step))} className={stepBtn}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        inputMode="numeric"
        aria-label={ariaLabel}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'ArrowUp') onChange(clamp(value + step));
          if (e.key === 'ArrowDown') onChange(clamp(value - step));
        }}
        className="tnum h-full w-10 bg-transparent text-right text-sm font-medium text-ink outline-none"
      />
      <span className="pr-1 pl-1 text-[13px] text-muted">{suffix}</span>
      <button type="button" aria-label={`Increase ${ariaLabel}`} disabled={disabled || value >= max} onClick={() => onChange(clamp(value + step))} className={stepBtn}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ───────────────────────── Time picker ─────────────────────────

export function formatTime12(hm: string): string {
  const m = parseHM(hm);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ap = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
}

/** Time picker: a button showing "9:30 AM" that opens a scrollable list in 15-minute steps. */
export function TimeField({ value, onChange, ariaLabel }: { value: string; onChange: (v: string) => void; ariaLabel: string }) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const times = useMemo(() => {
    const out: string[] = [];
    for (let m = 0; m < 24 * 60; m += 15) out.push(toHM(m));
    if (!out.includes(value)) out.push(value);
    return out.sort((a, b) => parseHM(a) - parseHM(b));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
      el?.scrollIntoView({ block: 'center' });
      el?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={`${ariaLabel}: ${formatTime12(value)}`}
        className="tnum inline-flex h-9 items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm text-ink shadow-soft transition-colors hover:border-muted/40 data-[state=open]:border-accent"
      >
        <Clock className="h-3.5 w-3.5 text-muted" />
        {formatTime12(value)}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={6} align="start" className="db-pop z-50 rounded-xl border border-line bg-raised p-1 shadow-pop">
          <div ref={listRef} role="listbox" aria-label={ariaLabel} className="max-h-60 w-32 overflow-y-auto">
            {times.map((t) => {
              const sel = t === value;
              return (
                <button
                  key={t}
                  type="button"
                  role="option"
                  aria-selected={sel}
                  data-selected={sel}
                  onClick={() => {
                    onChange(t);
                    setOpen(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      const sib = (e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling) as HTMLElement | null;
                      sib?.focus();
                    }
                  }}
                  className={cx(
                    'tnum flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm outline-none',
                    sel ? 'bg-accent-soft font-medium text-accent' : 'text-ink hover:bg-sunken focus:bg-sunken',
                  )}
                >
                  {formatTime12(t)}
                  {sel && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

// ───────────────────────── Day picker ─────────────────────────

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Monday first. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <ToggleGroup.Root
      type="multiple"
      aria-label="Work days"
      value={value.map(String)}
      onValueChange={(v) => onChange(v.map(Number).sort())}
      className="flex flex-wrap gap-1.5"
    >
      {DAY_ORDER.map((d) => (
        <ToggleGroup.Item
          key={d}
          value={String(d)}
          aria-label={DAY_NAMES[d]}
          className={cx(
            'h-9 w-12 rounded-[10px] border text-[13px] font-medium transition-colors',
            'border-line-strong bg-surface text-muted hover:text-ink',
            'data-[state=on]:border-accent data-[state=on]:bg-accent data-[state=on]:text-accent-ink',
          )}
        >
          {DAY_SHORT[d]}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

// ───────────────────────── Note ─────────────────────────

export function Note({ children, tone = 'neutral', icon }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'warn'; icon?: ReactNode }) {
  return (
    <div
      className={cx(
        'flex gap-2.5 rounded-xl px-3.5 py-3 text-[13px] leading-relaxed',
        tone === 'neutral' && 'bg-sunken text-ink-2',
        tone === 'accent' && 'bg-accent-soft text-ink',
        tone === 'warn' && 'bg-warn-soft text-ink',
      )}
    >
      {icon && <span className={cx('mt-0.5 shrink-0', tone === 'warn' ? 'text-warn' : 'text-accent')}>{icon}</span>}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

// ───────────────────────── Confirm dialog ─────────────────────────

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger,
}: {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="db-fade fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <AlertDialog.Content className="db-pop fixed top-1/2 left-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-raised p-6 shadow-pop">
          <AlertDialog.Title className="text-[17px] font-semibold tracking-tight text-ink">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-[14px] text-ink-2">{description}</AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button>Cancel</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

// ───────────────────────── Progress ring ─────────────────────────

export function Ring({ value, size = 64, stroke = 5, children, tone = 'accent' }: { value: number; size?: number; stroke?: number; children?: ReactNode; tone?: 'accent' | 'muted' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sunken)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone === 'accent' ? 'var(--accent)' : 'var(--muted)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line-strong bg-sunken px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-2">{children}</kbd>;
}
