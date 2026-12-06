import { Armchair, HeartPulse, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { DeskCheck } from '../../src/ui/DeskCheck';
import { exerciseById } from '../../src/content/exercises';
import type { Settings } from '../../src/core/types';
import { BodyPreferences } from '../../src/ui/BodyPreferences';
import { IconButton, Row, Section } from '../../src/ui/components';
import { FigureAt } from '../../src/ui/figure/Figure';
import { PageTitle } from './App';

export default function BodyTab({ settings: s, save }: { settings: Settings; save: (s: Settings) => Promise<void> }) {
  const update = (fn: (d: Settings) => void) => {
    const draft = structuredClone(s);
    fn(draft);
    void save(draft);
  };

  return (
    <div className="space-y-6">
      <PageTitle
        title="Body & posture"
        description="Tell DeskBuddy what bothers you, check your desk setup, and rate exercises after a break. Every break is then picked for you."
      />

      <Section icon={<HeartPulse className="h-4 w-4" />} title="What bothers you at your desk?">
        <Row>
          <BodyPreferences settings={s} update={update} />
        </Row>
      </Section>

      <Section
        icon={<Armchair className="h-4 w-4" />}
        title="Desk setup check"
        description="Six quick questions, about 2 minutes. Each comes with a picture and a cheap fix."
      >
        <Row>
          <DeskCheck settings={s} update={update} />
        </Row>
      </Section>

      <Section title="Exercises you've rated" description='Rate exercises on the "Break done" screen. "Not for me" exercises never come up again.'>
        <Row className="grid gap-6 sm:grid-cols-2">
          <RatedList
            title="Felt good"
            icon={<ThumbsUp className="h-4 w-4 text-accent" />}
            ids={s.liked}
            empty="None yet."
            onRemove={(id) => update((d) => void (d.liked = d.liked.filter((x) => x !== id)))}
          />
          <RatedList
            title="Not for me"
            icon={<ThumbsDown className="h-4 w-4 text-muted" />}
            ids={s.disliked}
            empty="None. Every exercise can come up."
            onRemove={(id) => update((d) => void (d.disliked = d.disliked.filter((x) => x !== id)))}
          />
        </Row>
      </Section>

      <Section title="About the on-device model">
        <Row className="space-y-2 text-[14px] text-ink-2">
          <p>
            Understanding what you type uses a small sentence model (MiniLM, 23 MB) that ships inside the extension. It runs on your processor only
            while you press <b>Understand</b>, or use "Something sore?" in a break, and is unloaded when you close the page.
          </p>
          <p>Nothing is downloaded, nothing is sent anywhere, and the text you type is not saved. Only the areas you confirm are stored.</p>
          <p>The model only chooses from DeskBuddy's own exercise library. It never writes health advice.</p>
        </Row>
      </Section>
    </div>
  );
}

function RatedList({ title, icon, ids, empty, onRemove }: { title: string; icon: React.ReactNode; ids: string[]; empty: string; onRemove: (id: string) => void }) {
  const items = ids.map((id) => exerciseById(id)).filter((e) => !!e);
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 font-medium">
        {icon} {title}
      </div>
      {items.length === 0 ? (
        <p className="text-[13px] text-muted">{empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-xl border border-line p-1.5 pr-2">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-scene">
                <FigureAt exercise={e} t={2400} className="h-full w-full" />
              </div>
              <span className="flex-1 text-[14px]">{e.name}</span>
              <IconButton label={`Remove ${e.name}`} onClick={() => onRemove(e.id)}>
                <X className="h-4 w-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
