/** Weekly summary in two plain sentences, built from the numbers in stats.ts. */
import type { WeekSummary } from './stats';

export function templateReflection(w: WeekSummary): string {
  if (w.breaksTaken + w.awayBreaks + w.skipped === 0) {
    return 'No breaks recorded in the last 7 days yet. Your summary will appear here after a few work days.';
  }
  const away = w.awayBreaks ? `, plus ${w.awayBreaks} times away from the desk` : '';
  const first = `In the last 7 days you took ${w.breaksTaken} break${w.breaksTaken === 1 ? '' : 's'}${away}, and skipped ${w.skipped}.`;
  const second =
    w.suggestion ??
    (w.skipped > w.breaksTaken
      ? 'If the reminders feel too frequent, a longer interval in Settings may suit you better.'
      : 'Your current schedule looks like a good fit, so there is no need to change it.');
  return `${first} ${second}`;
}
