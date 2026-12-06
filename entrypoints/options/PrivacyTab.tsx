import { browser } from 'wxt/browser';
import { Row, Section } from '../../src/ui/components';
import { PageTitle } from './App';

const PERMISSIONS: Array<[string, string]> = [
  ['alarms', 'Wakes DeskBuddy every 30 seconds to check whether a reminder is due.'],
  ['storage', 'Saves your settings and break history on this computer.'],
  ['notifications', 'Shows the quiet reminder notification.'],
  ['idle', 'Notices when you have stepped away (no keyboard or mouse use), so that time counts as a break. It only learns "active", "idle" or "locked", nothing about what you do.'],
  ['offscreen', 'Plays the optional chime. Background scripts cannot play sound on their own.'],
];

export default function PrivacyTab() {
  const version = browser.runtime.getManifest().version;
  return (
    <div className="space-y-6">
      <PageTitle title="Privacy" description="DeskBuddy collects no data. There is no server, no account, no analytics and no tracking." />

      <Section title="What is stored, and where">
        <Row className="space-y-2 text-[14px] text-ink-2">
          <p>
            <span className="font-medium text-ink">Settings</span> are kept in Chrome's sync storage, so they follow you to your other browsers if you
            use Chrome sync. Google handles that sync; DeskBuddy has no access to it beyond your own settings.
          </p>
          <p>
            <span className="font-medium text-ink">Break history</span> (time, reminder type, and whether you did it) stays on this computer only and is
            deleted after 90 days. You can delete it any time from History.
          </p>
          <p>
            <span className="font-medium text-ink">What you type</span> into "What bothers you?" or "Something sore?" is understood by a small model
            running on your own computer and is not saved. Only the body areas you confirm, and the exercises you rate, are stored.
          </p>
        </Row>
      </Section>

      <Section title="Permissions" description="Five permissions, no access to the websites you visit.">
        {PERMISSIONS.map(([name, why]) => (
          <Row key={name} className="flex gap-4">
            <code className="w-28 shrink-0 text-[13px] text-ink">{name}</code>
            <span className="text-[14px] text-ink-2">{why}</span>
          </Row>
        ))}
        <Row>
          <p className="text-[13px] text-muted">
            DeskBuddy cannot read pages, tabs, browsing history or anything you type on websites. The break screen is a small window of its own, not
            something injected into pages.
          </p>
        </Row>
      </Section>

      <p className="text-[12px] text-muted">DeskBuddy {version}</p>
    </div>
  );
}
