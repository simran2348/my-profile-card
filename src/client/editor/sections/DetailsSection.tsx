import type { ProfileDraft } from '../../../shared/draft';
import {
  LIMITS,
  PLACEHOLDER_TEXT,
  type DetailsInput,
  type Problems,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import { InfoNote, SectionHead, TextField } from '../controls';
import { GLYPHS } from '../glyphs';

type Props = {
  draft: ProfileDraft;
  problems: Problems<keyof DetailsInput>;
  change: (update: Partial<DetailsInput>) => void;
};

const PRONOUNS = ['she/her', 'he/him', 'they/them'] as const;

/** One step up or down from a typed age, kept inside the allowed range. */
const stepAge = (typed: string, by: number): string => {
  const now = Number.parseInt(typed, 10);
  const from = Number.isNaN(now) ? 18 - by : now;
  return String(Math.min(LIMITS.ageMax, Math.max(LIMITS.ageMin, from + by)));
};

export const DetailsSection = ({ draft, problems, change }: Props) => {
  const { details } = draft;
  const waiting = (slot: 'displayName' | 'status' | 'bio' | 'tags') =>
    draft.placeholders.includes(slot);
  const anyWaiting =
    waiting('displayName') ||
    waiting('status') ||
    waiting('bio') ||
    waiting('tags');
  return (
    <section className="ed-section" aria-label="User details">
      <SectionHead
        title="All about you"
        aside="This is the top of your card, so make it sound like you."
      />
      {anyWaiting && (
        <InfoNote>
          Boxes showing a [placeholder] are still samples: your card shows that
          text until you fill them in. Once you’ve typed in one, leaving it
          empty hides it from your card.
        </InfoNote>
      )}
      <TextField
        label="Display name"
        value={details.displayName}
        max={LIMITS.name}
        placeholder={
          waiting('displayName') ? PLACEHOLDER_TEXT.displayName : undefined
        }
        problem={problems.displayName}
        onChange={(displayName) => change({ displayName })}
      />
      <TextField
        label="Status"
        value={details.status}
        max={LIMITS.status}
        placeholder={
          waiting('status') ? PLACEHOLDER_TEXT.status : 'Building a new game'
        }
        hint="A short line under your name. Leave it empty to hide it."
        problem={problems.status}
        onChange={(status) => change({ status })}
      />
      <TextField
        label="About you"
        value={details.bio}
        max={LIMITS.bio}
        multiline
        placeholder={
          waiting('bio')
            ? PLACEHOLDER_TEXT.bio
            : 'I make cozy games and tiny tools for Reddit.'
        }
        problem={problems.bio}
        onChange={(bio) => change({ bio })}
      />
      <p className="ed-subhead">
        Badges{' '}
        <span>
          {waiting('tags')
            ? `your card shows a ${PLACEHOLDER_TEXT.tags} badge until you fill one in`
            : 'all optional: leave one empty to hide it'}
        </span>
      </p>
      <TextField
        label="Pronouns"
        value={details.pronouns}
        max={LIMITS.pronouns}
        problem={problems.pronouns}
        onChange={(pronouns) => change({ pronouns })}
        hint={
          <span className="ed-quick">
            {PRONOUNS.map((pick) => (
              <button
                key={pick}
                type="button"
                className={details.pronouns === pick ? 'is-on' : ''}
                onClick={() => change({ pronouns: pick })}
              >
                {pick}
              </button>
            ))}
          </span>
        }
      />
      <div className="ed-pair">
        <TextField
          label="Age"
          value={details.age}
          max={3}
          counted={false}
          inputMode="numeric"
          placeholder="—"
          hint={`${LIMITS.ageMin} to ${LIMITS.ageMax}`}
          problem={problems.age}
          onChange={(age) => change({ age: age.replace(/\D/g, '') })}
          trail={
            <span className="ed-stepper">
              <button
                type="button"
                aria-label="One year younger"
                onClick={() => change({ age: stepAge(details.age, -1) })}
              >
                <Icon d={GLYPHS.minus} size={14} width={3} />
              </button>
              <button
                type="button"
                aria-label="One year older"
                onClick={() => change({ age: stepAge(details.age, 1) })}
              >
                <Icon d={GLYPHS.plus} size={14} width={3} />
              </button>
            </span>
          }
        />
        <TextField
          label="Gender"
          value={details.gender}
          max={LIMITS.gender}
          placeholder="In your own words"
          problem={problems.gender}
          onChange={(gender) => change({ gender })}
        />
      </div>
    </section>
  );
};
