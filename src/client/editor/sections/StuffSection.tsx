import { useContext, useState } from 'react';
import type { DraftItem, ProfileDraft } from '../../../shared/draft';
import {
  ITEM_KINDS,
  LIMITS,
  cleanText,
  itemProblems,
  type ItemKind,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import { PATHS } from '../../card/paths';
import {
  ChipInput,
  SectionHead,
  Segmented,
  TextField,
  type Accepted,
} from '../controls';
import { GLYPHS } from '../glyphs';
import { ShowAllProblems } from '../showAll';
import { GUIDE, pickImage } from '../upload';

const KINDS: Record<
  ItemKind,
  { one: string; many: string; blurb: string; cta: string }
> = {
  app: {
    one: 'App',
    many: 'Apps',
    blurb: 'Something people open and use',
    cta: 'Open',
  },
  game: {
    one: 'Game',
    many: 'Games',
    blurb: 'Something people play',
    cta: 'Play',
  },
  tool: {
    one: 'Tool',
    many: 'Tools',
    blurb: 'A bot, helper or utility',
    cta: 'Use',
  },
};

let made = 0;
/** A temporary id for a new item; the server gives it a real one on Save. */
const newItemId = () => `new-${Date.now().toString(36)}-${++made}`;

const isBlank = (item: DraftItem) =>
  !item.name.trim() &&
  !item.url.trim() &&
  !item.desc.trim() &&
  item.tags.length === 0 &&
  !item.preview;

type Props = {
  draft: ProfileDraft;
  /** The item open in the editor, if any. */
  editing: string | null;
  setEditing: (id: string | null) => void;
  setItems: (update: (items: DraftItem[]) => DraftItem[]) => void;
  /** Ids of items that can't be saved as they are. */
  badItems: ReadonlySet<string>;
};

export const StuffSection = ({
  draft,
  editing,
  setEditing,
  setItems,
  badItems,
}: Props) => {
  const [adding, setAdding] = useState(false);
  const open = draft.items.find((item) => item.id === editing);

  if (open) {
    return (
      <ItemEditor
        key={open.id}
        item={open}
        setItems={setItems}
        close={() => {
          // A new item left empty isn't kept.
          if (isBlank(open)) {
            setItems((items) => items.filter((item) => item.id !== open.id));
          }
          setEditing(null);
        }}
      />
    );
  }

  const full = draft.items.length >= LIMITS.items;
  const add = (kind: ItemKind) => {
    const id = newItemId();
    setItems((items) => [
      ...items,
      { id, kind, name: '', url: '', desc: '', tags: [], preview: '' },
    ]);
    setAdding(false);
    setEditing(id);
  };

  /** Swaps an item with the one before or after it of the same kind. */
  const move = (id: string, by: -1 | 1) =>
    setItems((items) => {
      const at = items.findIndex((item) => item.id === id);
      const item = items[at];
      if (!item) return items;
      const same = items
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => entry.kind === item.kind);
      const place = same.findIndex(({ index }) => index === at);
      const other = same[place + by];
      const swapWith = other?.entry;
      if (!other || !swapWith) return items;
      const next = [...items];
      next[at] = swapWith;
      next[other.index] = item;
      return next;
    });

  return (
    <section className="ed-section" aria-label="Apps, games and tools">
      <SectionHead
        title="Show off your stuff"
        aside="They get their own side of your card. Tap one to edit it."
      />
      {draft.items.length === 0 && (
        <div className="ed-empty">
          <span className="ed-empty-doodle" aria-hidden>
            ↓
          </span>
          <p>
            Nothing here yet, so your card has no back side. Add your first app,
            game or tool!
          </p>
        </div>
      )}
      {ITEM_KINDS.map((kind) => {
        const list = draft.items.filter((item) => item.kind === kind);
        if (list.length === 0) return null;
        return (
          <div key={kind} className="ed-group">
            <h3 className="ed-group-head">
              <span className={`ed-kind is-${kind}`} aria-hidden>
                <Icon d={PATHS[kind]} size={14} width={2.4} />
              </span>
              {KINDS[kind].many}
              <span className="ed-group-count">{list.length}</span>
            </h3>
            <ul className="ed-items">
              {list.map((item, index) => (
                <li
                  key={item.id}
                  className={`ed-item${badItems.has(item.id) ? ' is-bad' : ''}`}
                >
                  <button
                    type="button"
                    className="ed-item-main"
                    onClick={() => setEditing(item.id)}
                  >
                    {item.preview ? (
                      <img
                        className="ed-item-thumb"
                        src={item.preview}
                        alt=""
                      />
                    ) : (
                      <span className={`ed-item-thumb ed-kind is-${kind}`}>
                        <Icon d={PATHS[kind]} size={18} width={2.2} />
                      </span>
                    )}
                    <span className="ed-item-text">
                      <span className="ed-item-name">
                        {item.name.trim() ||
                          `Untitled ${KINDS[kind].one.toLowerCase()}`}
                      </span>
                      <span className="ed-item-sub">
                        {badItems.has(item.id)
                          ? 'Needs a fix: tap to see'
                          : cleanText(item.desc, 80) || 'No summary yet'}
                      </span>
                    </span>
                    <Icon
                      d={PATHS.edit}
                      size={15}
                      width={2.2}
                      className="ed-item-edit"
                    />
                  </button>
                  <span className="ed-item-moves">
                    <button
                      type="button"
                      aria-label={`Move ${item.name || 'item'} up`}
                      disabled={index === 0}
                      onClick={() => move(item.id, -1)}
                    >
                      <Icon d={GLYPHS.up} size={14} width={2.8} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.name || 'item'} down`}
                      disabled={index === list.length - 1}
                      onClick={() => move(item.id, 1)}
                    >
                      <Icon d={GLYPHS.down} size={14} width={2.8} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {full ? (
        <p className="ed-hint">
          That’s {LIMITS.items}, the most a card can hold. Remove one to add
          another.
        </p>
      ) : adding ? (
        <div className="ed-add-pick">
          <p className="ed-label">What are you adding?</p>
          <div className="ed-add-kinds">
            {ITEM_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className={`ed-add-kind is-${kind}`}
                onClick={() => add(kind)}
              >
                <span className={`ed-kind is-${kind}`} aria-hidden>
                  <Icon d={PATHS[kind]} size={20} width={2.2} />
                </span>
                <span className="ed-add-name">{KINDS[kind].one}</span>
                <span className="ed-add-blurb">{KINDS[kind].blurb}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="ed-btn is-ghost"
            onClick={() => setAdding(false)}
          >
            Never mind
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="ed-add"
          onClick={() => setAdding(true)}
        >
          <Icon d={GLYPHS.plus} size={18} width={3} />
          Add an app, game or tool
        </button>
      )}
    </section>
  );
};

type EditorProps = {
  item: DraftItem;
  setItems: (update: (items: DraftItem[]) => DraftItem[]) => void;
  close: () => void;
};

/** Edits one app, game or tool. Changes show in the preview as they're typed. */
const ItemEditor = ({ item, setItems, close }: EditorProps) => {
  const [tried, setTried] = useState(false);
  // Problems show once Done is pressed, or once Save was.
  const showAll = useContext(ShowAllProblems) || tried;
  const [deleting, setDeleting] = useState(false);
  const [uploadProblem, setUploadProblem] = useState<string | null>(null);
  const problems = itemProblems(item);
  const kind = KINDS[item.kind];

  const update = (change: Partial<DraftItem>) =>
    setItems((items) => {
      const next = items.map((entry) =>
        entry.id === item.id ? { ...entry, ...change } : entry
      );
      if (!change.kind || change.kind === item.kind) return next;
      // A new kind puts it at the end of that kind's list.
      const moved = next.find((entry) => entry.id === item.id);
      return moved
        ? [...next.filter((entry) => entry.id !== item.id), moved]
        : next;
    });

  const done = () => {
    if (Object.values(problems).some(Boolean)) {
      setTried(true);
      return;
    }
    close();
  };

  const remove = () => {
    if (!deleting) {
      setDeleting(true);
      return;
    }
    setItems((items) => items.filter((entry) => entry.id !== item.id));
    close();
  };

  const upload = () => {
    setUploadProblem(null);
    pickImage(
      `Preview for ${item.name.trim() || kind.one.toLowerCase()}`,
      GUIDE.preview
    )
      .then((src) => {
        if (src) update({ preview: src });
      })
      .catch((error: unknown) => {
        console.error(error);
        setUploadProblem('The picture form couldn’t open. Try again.');
      });
  };

  const acceptTag = (typed: string, tags: readonly string[]): Accepted => {
    const tag = cleanText(typed, LIMITS.tag);
    if (!tag) return null;
    if (tags.some((known) => known.toLowerCase() === tag.toLowerCase())) {
      return { problem: `“${tag}” is already a tag.` };
    }
    if (tags.length >= LIMITS.tags) {
      return { problem: `Up to ${LIMITS.tags} tags.` };
    }
    return { chip: tag };
  };

  return (
    <ShowAllProblems.Provider value={showAll}>
      <section
        className="ed-section ed-item-editor"
        aria-label={`Edit ${kind.one}`}
      >
        <div className="ed-item-top">
          <button type="button" className="ed-btn is-ghost" onClick={close}>
            <Icon d={GLYPHS.back} size={15} width={2.8} />
            All items
          </button>
          <span className={`ed-kind-badge is-${item.kind}`}>
            <Icon d={PATHS[item.kind]} size={13} width={2.4} />
            {kind.one}
          </span>
        </div>
        <Segmented
          label="Type"
          value={item.kind}
          onChange={(next) => update({ kind: next })}
          choices={ITEM_KINDS.map((id) => ({
            value: id,
            label: KINDS[id].one,
            icon: <Icon d={PATHS[id]} size={14} width={2.4} />,
          }))}
        />
        <TextField
          label="Name"
          value={item.name}
          max={LIMITS.name}
          autoFocus={!item.name}
          problem={problems.name}
          onChange={(name) => update({ name })}
        />
        <TextField
          label="Link"
          value={item.url}
          inputMode="url"
          placeholder="https://…"
          hint={`Where the ${kind.cta} button goes: a Reddit post, a store page or a website.`}
          problem={problems.url}
          onChange={(url) => update({ url })}
          lead={<Icon d={PATHS.link} size={15} width={2.2} />}
        />
        <TextField
          label="Short summary"
          value={item.desc}
          max={LIMITS.desc}
          multiline
          hint="A sentence or two. The list on your card shows its first line."
          problem={problems.desc}
          onChange={(desc) => update({ desc })}
        />
        <ChipInput
          label="Tags"
          chips={item.tags}
          accept={acceptTag}
          onAdd={(added) => update({ tags: [...item.tags, ...added] })}
          onRemove={(index) =>
            update({ tags: item.tags.filter((_, at) => at !== index) })
          }
          maxChars={LIMITS.tag}
          maxChips={LIMITS.tags}
          fullText="That’s 4 tags: the most there’s room for."
          placeholder={item.tags.length ? 'Add another' : 'Puzzle, cozy…'}
          hint="Press Enter or type a comma after each one."
          problem={showAll ? problems.tags : undefined}
        />
        <div className="ed-card">
          <p className="ed-label">Preview picture</p>
          <div className={`ed-pic${item.preview ? '' : ' is-empty'}`}>
            {item.preview ? (
              <>
                <img
                  className="ed-pic-fill"
                  src={item.preview}
                  alt=""
                  aria-hidden
                />
                <img className="ed-pic-main" src={item.preview} alt="Preview" />
              </>
            ) : (
              <span>
                <Icon d={GLYPHS.image} size={22} width={2} />
                Optional: shows when someone opens it on your card.
              </span>
            )}
          </div>
          <div className="ed-row">
            <button type="button" className="ed-btn is-mint" onClick={upload}>
              <Icon d={GLYPHS.upload} size={15} width={2.6} />
              {item.preview ? 'Change' : 'Upload'}
            </button>
            {item.preview && (
              <button
                type="button"
                className="ed-btn is-ghost"
                onClick={() => update({ preview: '' })}
              >
                <Icon d={GLYPHS.trash} size={15} width={2.2} />
                Remove
              </button>
            )}
          </div>
          <p className="ed-hint">{GUIDE.preview}</p>
          {uploadProblem && <p className="ed-problem">{uploadProblem}</p>}
        </div>
        <div className="ed-item-end">
          <button type="button" className="ed-btn is-primary" onClick={done}>
            <Icon d={GLYPHS.check} size={16} width={3} />
            Done
          </button>
          <button
            type="button"
            className={`ed-btn is-danger${deleting ? ' is-sure' : ''}`}
            onClick={remove}
            onBlur={() => setDeleting(false)}
          >
            <Icon d={GLYPHS.trash} size={15} width={2.2} />
            {deleting
              ? 'Tap again to delete'
              : `Delete this ${kind.one.toLowerCase()}`}
          </button>
        </div>
      </section>
    </ShowAllProblems.Provider>
  );
};
