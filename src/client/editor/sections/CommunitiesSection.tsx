import type { ProfileDraft } from '../../../shared/draft';
import {
  LIMITS,
  PLACEHOLDER_TEXT,
  cleanSubreddit,
  communityListProblem,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import {
  ChipInput,
  InfoNote,
  SectionHead,
  Toggle,
  type Accepted,
} from '../controls';
import { GLYPHS } from '../glyphs';

type Props = {
  draft: ProfileDraft;
  /** Icons found so far, by lower-case name; '' when one has none. */
  icons: ReadonlyMap<string, string>;
  setCommunities: (update: (names: string[]) => string[]) => void;
  /** Looks a newly added subreddit up, for its icon and its spelling. */
  lookUp: (name: string) => void;
  /** Turns the section on the card on or off. */
  onShow: (on: boolean) => void;
};

export const CommunitiesSection = ({
  draft,
  icons,
  setCommunities,
  lookUp,
  onShow,
}: Props) => {
  const names = draft.communities;
  const shown = !draft.hidden.includes('communities');

  const accept = (typed: string, taken: readonly string[]): Accepted => {
    const name = cleanSubreddit(typed);
    if (!name) return { problem: `“${typed}” isn’t a subreddit name.` };
    if (taken.some((known) => known.toLowerCase() === name.toLowerCase())) {
      return { problem: `r/${name} is already on your list.` };
    }
    if (taken.length >= LIMITS.communities) {
      return { problem: `Up to ${LIMITS.communities} communities.` };
    }
    return { chip: name };
  };

  const add = (added: string[]) => {
    setCommunities((list) => [...list, ...added]);
    added.forEach(lookUp);
  };

  const chip = (name: string) => {
    const icon = icons.get(name.toLowerCase());
    return (
      <>
        {icon ? (
          <img className="ed-sub-icon" src={icon} alt="" />
        ) : (
          <span className="ed-sub-icon is-blank" aria-hidden>
            <Icon d={GLYPHS.shield} size={12} width={2.4} />
          </span>
        )}
        r/{name}
      </>
    );
  };

  return (
    <section className="ed-section" aria-label="Communities you moderate">
      <SectionHead
        title="Communities you run"
        aside="They show on the front of your card, each with its own icon."
      />
      <Toggle
        label="Show this section on my card"
        hint={
          shown
            ? '“Communities I moderate” sits under your links.'
            : 'Hidden. Your list is kept for when you turn it back on.'
        }
        on={shown}
        onChange={onShow}
      />
      <div className={shown ? undefined : 'ed-is-off'}>
        {shown && draft.placeholders.includes('communities') && (
          <InfoNote>
            Until you add one, your card shows {PLACEHOLDER_TEXT.community}. It
            has no link, so nothing happens when it’s tapped.
          </InfoNote>
        )}
        <ChipInput
          label="Subreddits"
          chips={names}
          renderChip={chip}
          accept={accept}
          onAdd={add}
          onRemove={(index) =>
            setCommunities((list) => list.filter((_, at) => at !== index))
          }
          maxChips={LIMITS.communities}
          fullText={`That’s ${LIMITS.communities}: the most there’s room for.`}
          placeholder={names.length ? 'Add another' : 'devvit'}
          lead={<span className="ed-chip-lead">r/</span>}
          hint="Press Enter or type a comma after each one. You can paste a list too."
          problem={communityListProblem(names) ?? undefined}
        />
        {shown && names.length === 0 && (
          <p className="ed-aside ed-aside-solo">
            No communities? No problem: your links get the space instead.
          </p>
        )}
      </div>
    </section>
  );
};
