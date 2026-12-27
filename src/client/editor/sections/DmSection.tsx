import type { ProfileDraft } from '../../../shared/draft';
import {
  LIMITS,
  defaultDmText,
  type Dm,
  type DmMode,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import { PATHS } from '../../card/paths';
import { InfoNote, SectionHead, TextField } from '../controls';

type Props = {
  draft: ProfileDraft;
  /** The owner's Reddit name, for the default messages. */
  username: string;
  problem: string | undefined;
  change: (dm: Dm) => void;
};

const CHOICES: ReadonlyArray<{
  mode: DmMode;
  title: string;
  text: string;
}> = [
  {
    mode: 'open',
    title: 'Open, with a message',
    text: 'Your button says “DMs open”. A tap shows your message and a Send a DM button.',
  },
  {
    mode: 'closed',
    title: 'Closed',
    text: 'Your button says “DMs closed”. A tap says you aren’t taking DMs.',
  },
  {
    mode: 'closedNote',
    title: 'Closed, with a message',
    text: 'Your button says “DMs closed”. A tap shows your message instead.',
  },
];

/**
 * The DM button on the card's front: open or closed, with the owner's own
 * message or a default one. The preview shows its popup open meanwhile.
 */
export const DmSection = ({ draft, username, problem, change }: Props) => {
  const { dm } = draft;
  const open = dm.mode === 'open';
  return (
    <section className="ed-section" aria-label="DMs">
      <SectionHead
        title="Slide into my DMs"
        aside="Your card has a DM button. Pick what it says when someone taps it."
      />
      <div className="ed-dm-modes" role="radiogroup" aria-label="DMs">
        {CHOICES.map((choice) => {
          const on = dm.mode === choice.mode;
          const isOpen = choice.mode === 'open';
          return (
            <button
              key={choice.mode}
              type="button"
              role="radio"
              aria-checked={on}
              className={`ed-dm-mode${on ? ' is-on' : ''}`}
              onClick={() => change({ ...dm, mode: choice.mode })}
            >
              <span
                className={`ed-dm-icon ${isOpen ? 'is-open' : 'is-closed'}`}
                aria-hidden
              >
                <Icon
                  d={isOpen ? PATHS.chat : PATHS.chatOff}
                  size={20}
                  width={2.2}
                />
              </span>
              <span className="ed-dm-text">
                <span className="ed-dm-title">{choice.title}</span>
                <span className="ed-dm-desc">{choice.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      {dm.mode === 'closed' ? (
        <InfoNote>
          A tap on your DM button says: “{defaultDmText(username, false)}”
        </InfoNote>
      ) : (
        <TextField
          label="Your message"
          value={dm.message}
          max={LIMITS.dm}
          multiline
          placeholder={defaultDmText(username, open)}
          hint="Leave it empty to use the message shown in the box."
          problem={problem}
          onChange={(message) => change({ ...dm, message })}
        />
      )}
    </section>
  );
};
