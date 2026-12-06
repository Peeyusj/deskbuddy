import { useEffect, useMemo, useState } from 'react';
import { templateReflection } from '../../src/core/reflection';
import { exerciseById } from '../../src/content/exercises';
import { MIN } from '../../src/core/defaults';
import { TYPE_LABEL } from '../../src/core/schedule';
import { dailySeries, weekSummary } from '../../src/core/stats';
import { clearHistory } from '../../src/core/storage';
import { formatClock } from '../../src/core/time';
import type { HistoryEntry, Settings } from '../../src/core/types';
import { Button, Row, Section, ConfirmDialog } from '../../src/ui/components';
import { useHistory } from '../../src/ui/hooks';
import { PageTitle } from './App';

const ACTION_LABEL = { done: 'Done', skip: 'Skipped', snooze: 'Snoozed', auto_away: 'Away (counted as a break)', missed: 'Missed' } as const;

export default function HistoryTab({ settings }: { settings: Settings }) {
  const history = useHistory();
  const now = useMemo(() => Date.now(), []);

  if (!history) return null;
  const week = weekSummary(history, settings, now);
  const series = dailySeries(history, now, 14);

  return (
    <div className="space-y-6">
      <PageTitle title="History" description="Kept on this computer for 90 days, then deleted automatically. Never uploaded." />

      <Reflection key={history.length} week={week} />

      <Section title="Last 14 days">
        <Row>
          <Chart series={series} />
        </Row>
      </Section>

      <Section title="Recent activity">
        {history.length === 0 ? (
          <Row>
            <p className="text-[13px] text-muted">Nothing yet. Your breaks will show up here.</p>
          </Row>
        ) : (
          <ul className="divide-y divide-line">
            {history
              .slice(-40)
              .reverse()
              .map((e, i) => (
                <li key={`${e.ts}-${i}`} className="flex items-center justify-between gap-4 px-5 py-2.5 text-[14px]">
                  <span>{describe(e)}</span>
                  <span className="tnum shrink-0 text-[13px] text-muted">{when(e.ts, now)}</span>
                </li>
              ))}
          </ul>
        )}
      </Section>

      <div className="flex justify-end">
        <ConfirmDialog
          title="Delete all history?"
          description="This removes every break, skip and focus session recorded on this computer. Your settings are kept. This can't be undone."
          confirmLabel="Delete history"
          danger
          onConfirm={() => void clearHistory()}
          trigger={
            <Button size="sm" variant="ghost" disabled={history.length === 0}>
              Delete history
            </Button>
          }
        />
      </div>
    </div>
  );
}

function Reflection({ week }: { week: ReturnType<typeof weekSummary> }) {
  const text = templateReflection(week);
  return (
    <Section title="Your week">
      <Row>
        <p className="max-w-[62ch] text-[15px] leading-relaxed text-ink">{text}</p>
        <p className="mt-2 text-[12px] text-muted">Summary of the last 7 days.</p>
      </Row>
      <Row className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Breaks taken" value={week.breaksTaken} />
        <Stat label="Away breaks" value={week.awayBreaks} />
        <Stat label="Skipped or missed" value={week.skipped} />
        <Stat label="Focus minutes" value={week.focusMin} />
      </Row>
    </Section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="tnum text-[24px] font-semibold tracking-tight">{value}</div>
      <div className="text-[12px] text-muted">{label}</div>
    </div>
  );
}

function Chart({ series }: { series: ReturnType<typeof dailySeries> }) {
  const rows = series.map((d) => ({
    key: d.key,
    taken: d.total.done + d.total.auto_away,
    skipped: d.total.skip + d.total.missed,
  }));
  const max = Math.max(4, ...rows.map((r) => r.taken + r.skipped));
  const H = 120;
  return (
    <figure>
      <div className="flex h-[140px] items-end gap-1.5" role="img" aria-label="Breaks taken and skipped per day for the last 14 days">
        {rows.map((r) => {
          const date = new Date(r.key + 'T12:00:00');
          return (
            <div key={r.key} className="flex flex-1 flex-col items-center gap-1" title={`${date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}: ${r.taken} taken, ${r.skipped} skipped`}>
              <div className="flex w-full max-w-[28px] flex-col justify-end" style={{ height: H }}>
                {r.skipped > 0 && <div className="w-full rounded-t-[3px] bg-line-strong" style={{ height: (r.skipped / max) * H }} />}
                {r.taken > 0 && (
                  <div className={r.skipped > 0 ? 'w-full bg-accent' : 'w-full rounded-t-[3px] bg-accent'} style={{ height: (r.taken / max) * H }} />
                )}
                {r.taken + r.skipped === 0 && <div className="h-px w-full bg-line" />}
              </div>
              <span className="text-[10px] text-muted">{date.toLocaleDateString([], { weekday: 'narrow' })}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 flex gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Taken (including away)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-line-strong" /> Skipped or missed
        </span>
      </figcaption>
    </figure>
  );
}

function describe(e: HistoryEntry): string {
  if (e.kind === 'reminder') {
    const ex = e.exerciseId ? exerciseById(e.exerciseId)?.name : undefined;
    return `${TYPE_LABEL[e.type]}: ${ACTION_LABEL[e.action]}${ex ? ` · ${ex}` : ''}`;
  }
  if (e.kind === 'focus') return `Focus session "${e.name}": ${e.focusMin} of ${e.plannedMin} min${e.completed ? '' : ' (ended early)'}`;
  const hours = Math.round(((e.endedAt - e.startedAt) / (60 * MIN)) * 10) / 10;
  return `Work day: ${formatClock(e.startedAt)}–${formatClock(e.endedAt)} (${hours} h)`;
}

function when(ts: number, now: number): string {
  const d = new Date(ts);
  const sameDay = new Date(now).toDateString() === d.toDateString();
  return sameDay ? formatClock(ts) : `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${formatClock(ts)}`;
}
