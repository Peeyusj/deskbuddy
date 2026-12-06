import { EVIDENCE, type Verdict } from '../../src/content/evidence';
import { cx } from '../../src/ui/components';
import { PageTitle } from './App';

const VERDICT_STYLE: Record<Verdict, string> = {
  'small but real': 'bg-accent-soft text-ink',
  mixed: 'bg-warn-soft text-ink',
  contested: 'bg-warn-soft text-ink',
  weak: 'bg-sunken text-ink-2',
  'not supported': 'bg-sunken text-ink-2',
};

export default function EvidenceTab() {
  return (
    <div className="space-y-6">
      <PageTitle
        title="What the evidence says"
        description="What breaks can and cannot do, with the real numbers and the places where studies disagree. In short: small reductions in tiredness and discomfort, no productivity boost."
      />

      {EVIDENCE.map((t) => (
        <article key={t.id} id={t.id} className="rounded-xl border border-line bg-surface">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold tracking-tight">{t.title}</h2>
            <span className={cx('rounded-full px-2.5 py-0.5 text-[12px] font-medium', VERDICT_STYLE[t.verdict])}>{t.verdict}</span>
          </header>
          <div className="space-y-4 px-5 py-4">
            <p className="max-w-[68ch] text-[15px] leading-relaxed text-ink">{t.bottomLine}</p>
            <ul className="max-w-[68ch] list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-ink-2 marker:text-line-strong">
              {t.findings.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="border-t border-line pt-3">
              <div className="mb-1 text-[12px] font-medium text-muted">Sources</div>
              <ul className="space-y-0.5 text-[13px]">
                {t.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      ))}

      <p className="max-w-[68ch] text-[13px] text-muted">
        DeskBuddy is not a medical device and this is not medical advice. If you have ongoing pain, eye problems or a health condition, talk to a
        professional. Stop any exercise that hurts.
      </p>
    </div>
  );
}
