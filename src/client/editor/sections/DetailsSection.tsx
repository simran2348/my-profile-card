import type { ProfileDraft } from '../../../shared/draft';
import {
  LIMITS,
  PLACEHOLDER_TEXT,
  cleanText,
  type DetailsInput,
  type Problems,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import {
  type Accepted,
  ChipInput,
  HeldByGallery,
  InfoNote,
  SectionHead,
  TextField,
} from '../controls';
import { GLYPHS } from '../glyphs';

type Props = {
  draft: ProfileDraft;
  problems: Problems<keyof DetailsInput>;
  change: (update: Partial<DetailsInput>) => void;
  setHobbies: (update: (hobbies: string[]) => string[]) => void;
  /** Why the hobbies can't be saved, if they can't. */
  hobbiesProblem: string | undefined;
  /** Turns the photo gallery off, when it's taken the hobbies' place. */
  releaseGallery: () => void;
};

/** One typed hobby, cleaned, or why it can't be added. */
const acceptHobby = (typed: string, hobbies: readonly string[]): Accepted => {
  const hobby = cleanText(typed, LIMITS.hobby);
  if (!hobby) return null;
  if (hobbies.some((known) => known.toLowerCase() === hobby.toLowerCase())) {
    return { problem: `“${hobby}” is already on your list.` };
  }
  if (hobbies.length >= LIMITS.hobbies) {
    return { problem: `Up to ${LIMITS.hobbies} hobbies.` };
  }
  return { chip: hobby };
};

/** One step up or down from a typed age, kept inside the allowed range. */
const stepAge = (typed: string, by: number): string => {
  const now = Number.parseInt(typed, 10);
  const from = Number.isNaN(now) ? 18 - by : now;
  return String(Math.min(LIMITS.ageMax, Math.max(LIMITS.ageMin, from + by)));
};

export const DetailsSection = ({
  draft,
  problems,
  change,
  setHobbies,
  hobbiesProblem,
  releaseGallery,
}: Props) => {
  const { details } = draft;
  const waiting = (
    slot: 'displayName' | 'status' | 'bio' | 'tags' | 'hobbies'
  ) => draft.placeholders.includes(slot);
  const anyWaiting =
    waiting('displayName') ||
    waiting('status') ||
    waiting('bio') ||
    waiting('tags') ||
    waiting('hobbies');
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
        hint="Your card shows the first 3 lines. Longer text ends in “Read more”, which opens all of it. Line breaks are kept."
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
      <p className="ed-subhead">
        Hobbies{' '}
        <span>
          {waiting('hobbies')
            ? `your card shows ${PLACEHOLDER_TEXT.hobbies} until you add one`
            : 'little chips under your About box'}
        </span>
      </p>
      <HeldByGallery
        held={draft.gallery}
        what="your hobbies"
        release={releaseGallery}
      >
        <ChipInput
          label="Hobbies"
          chips={draft.hobbies}
          accept={acceptHobby}
          onAdd={(added) => setHobbies((hobbies) => [...hobbies, ...added])}
          onRemove={(index) =>
            setHobbies((hobbies) => hobbies.filter((_, at) => at !== index))
          }
          maxChars={LIMITS.hobby}
          maxChips={LIMITS.hobbies}
          fullText={`That’s ${LIMITS.hobbies}: the most there’s room for.`}
          placeholder={draft.hobbies.length ? 'Add another' : 'Gaming, hiking…'}
          hint="Press Enter or type a comma after each one. You can paste a list too."
          problem={hobbiesProblem}
        />
      </HeldByGallery>
    </section>
  );
};
