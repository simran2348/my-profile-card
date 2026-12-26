import type { ProfileDraft } from '../../../shared/draft';
import {
  SOCIAL_LABELS,
  socialProblem,
  type SocialKind,
} from '../../../shared/profile';
import { Icon, SocialIcon } from '../../card/icons';
import { InfoNote, Problem, SectionHead, Toggle } from '../controls';
import { GLYPHS } from '../glyphs';
import { ShowAllProblems } from '../showAll';
import { useContext, useState } from 'react';

/** What each site's box hints at while it's empty. */
const HINTS: Record<SocialKind, string> = {
  github: 'username or link',
  x: '@handle or link',
  youtube: '@channel or link',
  discord: 'server invite or username',
  instagram: 'username or link',
  twitch: 'username or link',
  tiktok: '@username or link',
  spotify: 'profile, artist or playlist link',
  linkedin: 'profile name or link',
  website: 'mysite.com',
};
const NOTES: Partial<Record<SocialKind, string>> = {
  discord: 'A username has no page, so visitors tap it to copy it.',
  spotify: 'In Spotify: Share → Copy link.',
};

type Props = {
  draft: ProfileDraft;
  change: (kind: SocialKind, value: string) => void;
  /** Turns the links on the card on or off. */
  onShow: (on: boolean) => void;
};

/** One site's row: its logo, a box, and a tick once it's a usable link. */
const LinkRow = ({
  kind,
  value,
  change,
}: {
  kind: SocialKind;
  value: string;
  change: (value: string) => void;
}) => {
  const [left, setLeft] = useState(false);
  const showAll = useContext(ShowAllProblems);
  const problem = socialProblem(kind, value);
  const shown = problem && (left || showAll) ? problem : null;
  const good = value.trim() !== '' && !problem;
  const id = `link-${kind}`;
  const note = NOTES[kind];
  return (
    <div
      className={`ed-link${shown ? ' is-bad' : ''}${good ? ' is-good' : ''}`}
    >
      <label htmlFor={id} className="ed-link-logo">
        <SocialIcon kind={kind} size={20} />
      </label>
      <div className="ed-link-body">
        <label htmlFor={id} className="ed-link-name">
          {SOCIAL_LABELS[kind]}
        </label>
        <div className="ed-box">
          <input
            id={id}
            className="ed-input"
            value={value}
            placeholder={HINTS[kind]}
            inputMode={kind === 'website' ? 'url' : 'text'}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={shown ? true : undefined}
            onChange={(event) => change(event.target.value)}
            onBlur={() => setLeft(true)}
          />
          {good && (
            <span className="ed-link-ok" aria-label="Looks good">
              <Icon d={GLYPHS.check} size={14} width={3.2} />
            </span>
          )}
        </div>
        {shown ? (
          <Problem text={shown} />
        ) : (
          note && <p className="ed-hint">{note}</p>
        )}
      </div>
    </div>
  );
};

export const LinksSection = ({ draft, change, onShow }: Props) => {
  const shown = !draft.hidden.includes('socials');
  return (
    <section className="ed-section" aria-label="Social links">
      <SectionHead
        title="Where to find you"
        aside="A username or a link for each. Empty ones stay off your card."
      />
      <Toggle
        label="Show links on my card"
        hint={
          shown
            ? 'Your links sit under the song bar.'
            : 'Hidden. Your links are kept for when you turn them back on.'
        }
        on={shown}
        onChange={onShow}
      />
      <div className={shown ? undefined : 'ed-is-off'}>
        {shown && draft.placeholders.includes('socials') && (
          <InfoNote>
            Until you add one, your card shows sample Discord, Instagram and
            GitHub links with dotted borders. Nothing happens when they’re
            tapped.
          </InfoNote>
        )}
        <div className="ed-links">
          {draft.socials.map(({ kind, value }) => (
            <LinkRow
              key={kind}
              kind={kind}
              value={value}
              change={(next) => change(kind, next)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
