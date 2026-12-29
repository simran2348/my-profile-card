import {
  useContext,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Icon } from '../card/icons';
import { GLYPHS } from './glyphs';
import { ShowAllProblems } from './showAll';

/** Characters as people count them: an emoji is one. */
const chars = (value: string) => Array.from(value);

/**
 * Cuts `value` to `max` characters. Says whether anything was cut, so the
 * field can tell the owner they've hit the limit.
 */
const limit = (value: string, max: number | undefined) => {
  if (max === undefined) return { value, cut: false };
  const list = chars(value);
  return list.length > max
    ? { value: list.slice(0, max).join(''), cut: true }
    : { value, cut: false };
};

/** A dashed blue note: how something on the card works. */
export const InfoNote = ({ children }: { children: ReactNode }) => (
  <p className="ed-info">
    <Icon d={GLYPHS.info} size={16} width={2.4} />
    <span>{children}</span>
  </p>
);

export const Problem = ({ text }: { text: string }) => (
  <p className="ed-problem" role="alert">
    <Icon d={GLYPHS.warn} size={14} width={2.4} />
    <span>{text}</span>
  </p>
);

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Most characters allowed; typing or pasting more stops at it. */
  max?: number;
  /** Whether to show the "12/48" count; off for tiny boxes like age. */
  counted?: boolean;
  placeholder?: string | undefined;
  hint?: ReactNode;
  problem?: string | undefined;
  multiline?: boolean;
  inputMode?: 'text' | 'numeric' | 'url';
  /** Shown inside the box, before the text: a logo or "r/". */
  lead?: ReactNode;
  /** Shown inside the box, after the text: buttons like − and +. */
  trail?: ReactNode;
  autoFocus?: boolean;
};

/**
 * A text box with a live character count. It never takes more than `max`
 * characters: extra typing is ignored and a long paste is cut, with a note
 * that says so. A problem shows once the box has been left, or after Save.
 */
export const TextField = ({
  label,
  value,
  onChange,
  max,
  counted = true,
  placeholder,
  hint,
  problem,
  multiline = false,
  inputMode = 'text',
  lead,
  trail,
  autoFocus = false,
}: TextFieldProps) => {
  const id = useId();
  const [left, setLeft] = useState(false);
  const [hitLimit, setHitLimit] = useState(0);
  const showAll = useContext(ShowAllProblems);
  const count = chars(value).length;

  const change = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const next = limit(event.target.value, max);
    // A new number restarts the wiggle each time the limit is hit.
    setHitLimit((times) => (next.cut ? times + 1 : 0));
    onChange(next.value);
  };

  const shown = problem && (left || showAll) ? problem : null;
  const near = max !== undefined && count >= max * 0.85;
  const full = max !== undefined && count >= max;
  const box = {
    id,
    value,
    placeholder,
    inputMode,
    autoFocus,
    onChange: change,
    onBlur: () => setLeft(true),
    'aria-invalid': shown ? true : undefined,
    className: 'ed-input',
    spellCheck: inputMode === 'text',
  };

  return (
    <div className={`ed-field${shown ? ' is-bad' : ''}`}>
      <div className="ed-field-head">
        <label htmlFor={id}>{label}</label>
        {max !== undefined && counted && (
          <span
            key={hitLimit}
            className={`ed-count${near ? ' is-near' : ''}${full ? ' is-full' : ''}${hitLimit ? ' is-bump' : ''}`}
            aria-label={`${count} of ${max} characters`}
          >
            {count}/{max}
          </span>
        )}
      </div>
      <div className="ed-box">
        {lead && <span className="ed-lead">{lead}</span>}
        {multiline ? <textarea rows={3} {...box} /> : <input {...box} />}
        {trail}
      </div>
      {hitLimit > 0 && max !== undefined && counted ? (
        <p className="ed-note" role="status">
          That’s the max: {max} characters.
        </p>
      ) : shown ? (
        <Problem text={shown} />
      ) : (
        hint && <p className="ed-hint">{hint}</p>
      )}
    </div>
  );
};

/** An on / off switch with a sliding knob. */
export const Toggle = ({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    className={`ed-toggle${on ? ' is-on' : ''}`}
    onClick={() => onChange(!on)}
  >
    <span className="ed-toggle-text">
      <span className="ed-toggle-label">{label}</span>
      {hint && <span className="ed-hint">{hint}</span>}
    </span>
    <span className="ed-toggle-track" aria-hidden>
      <span className="ed-toggle-knob" />
    </span>
  </button>
);

export type Choice<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};

/** A row of pills where one is picked, like App / Game / Tool. */
export const Segmented = <T extends string>({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: T;
  choices: readonly Choice<T>[];
  onChange: (value: T) => void;
}) => (
  <div className="ed-segmented" role="radiogroup" aria-label={label}>
    {choices.map((choice) => (
      <button
        key={choice.value}
        type="button"
        role="radio"
        aria-checked={choice.value === value}
        disabled={choice.disabled}
        className={choice.value === value ? 'is-on' : ''}
        onClick={() => onChange(choice.value)}
      >
        {choice.icon}
        <span>{choice.label}</span>
      </button>
    ))}
  </div>
);

/** A chip to add, or why it can't be added. */
export type Accepted = { chip: string } | { problem: string } | null;

type ChipInputProps = {
  label: string;
  chips: readonly string[];
  /** Draws a chip; plain text by default. */
  renderChip?: (chip: string) => ReactNode;
  /**
   * Cleans one typed chip and checks it against the chips so far, which
   * include ones added earlier in the same paste. Null skips it quietly.
   */
  accept: (typed: string, chips: readonly string[]) => Accepted;
  /** Adds the chips that were accepted, all at once. */
  onAdd: (added: string[]) => void;
  onRemove: (index: number) => void;
  /** Most characters in one chip while it's typed. */
  maxChars?: number;
  /** Most chips; the box closes when it's full. */
  maxChips: number;
  /** What the box says once it's full. */
  fullText: string;
  placeholder: string;
  hint?: ReactNode;
  lead?: ReactNode;
  problem?: string | undefined;
};

/**
 * Chips with a box to add more: typing a comma or pressing Enter adds what
 * was typed, and a pasted list adds each one. Backspace in the empty box
 * removes the last chip.
 */
export const ChipInput = ({
  label,
  chips,
  renderChip = (chip) => chip,
  accept,
  onAdd,
  onRemove,
  maxChars,
  maxChips,
  fullText,
  placeholder,
  hint,
  lead,
  problem,
}: ChipInputProps) => {
  const id = useId();
  const [typed, setTyped] = useState('');
  const [refused, setRefused] = useState<string | null>(null);
  const [hitLimit, setHitLimit] = useState(0);
  const full = chips.length >= maxChips;
  const box = useRef<HTMLDivElement>(null);

  /** Adds each comma-separated part; keeps any part that was refused. */
  const commit = (text: string) => {
    const parts = text
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const list = [...chips];
    const added: string[] = [];
    let left = '';
    let why: string | null = null;
    for (const part of parts) {
      const result: Accepted = why ? { problem: why } : accept(part, list);
      if (!result) continue;
      if ('problem' in result) {
        why = result.problem;
        left = left ? `${left}, ${part}` : part;
      } else {
        list.push(result.chip);
        added.push(result.chip);
      }
    }
    if (added.length) onAdd(added);
    // A full box closes its text box, so hand focus to the box itself
    // rather than let it drop back to the top of the page.
    if (list.length >= maxChips) box.current?.focus();
    setRefused(why);
    setTyped(left);
  };

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value.includes(',')) {
      // Everything before the last comma is done; the rest is still typed.
      const cut = value.lastIndexOf(',');
      const rest = value.slice(cut + 1).trimStart();
      commit(value.slice(0, cut));
      setTyped((left) => (left && rest ? `${left}, ${rest}` : left || rest));
      return;
    }
    const next = limit(value, maxChars);
    setHitLimit((times) => (next.cut ? times + 1 : 0));
    setRefused(null);
    setTyped(next.value);
  };

  const key = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (typed.trim()) commit(typed);
    } else if (event.key === 'Backspace' && !typed && chips.length > 0) {
      onRemove(chips.length - 1);
    }
  };

  // A full box says so itself; what didn't fit waits for a free spot.
  const message = (full ? null : refused) ?? problem;

  return (
    <div className={`ed-field${message ? ' is-bad' : ''}`}>
      <div className="ed-field-head">
        <label htmlFor={id}>{label}</label>
        <span className={`ed-count${full ? ' is-full' : ''}`}>
          {chips.length}/{maxChips}
        </span>
      </div>
      <div className="ed-chips" ref={box} tabIndex={-1}>
        {chips.map((chip, index) => (
          <span key={`${chip}-${index}`} className="ed-chip">
            {renderChip(chip)}
            <button
              type="button"
              aria-label={`Remove ${chip}`}
              onClick={() => onRemove(index)}
            >
              <Icon d={GLYPHS.close} size={12} width={3} />
            </button>
          </span>
        ))}
        {full ? (
          <span className="ed-chips-full">{fullText}</span>
        ) : (
          <span className="ed-chip-new">
            {lead}
            <input
              id={id}
              value={typed}
              placeholder={placeholder}
              onChange={change}
              onKeyDown={key}
              onBlur={() => typed.trim() && commit(typed)}
              enterKeyHint="done"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </span>
        )}
      </div>
      {hitLimit > 0 && maxChars !== undefined ? (
        <p className="ed-note" role="status">
          That’s the max: {maxChars} characters each.
        </p>
      ) : message ? (
        <Problem text={message} />
      ) : (
        hint && <p className="ed-hint">{hint}</p>
      )}
    </div>
  );
};

/**
 * A part of the card the photo gallery has taken the place of: a note that
 * says so, with a button to turn the gallery off, then the part itself,
 * faded and locked until it's off. Nothing changes while the gallery is off.
 */
export const HeldByGallery = ({
  held,
  what,
  release,
  children,
}: {
  held: boolean;
  /** What the card shows photos instead of: "your song". */
  what: string;
  /** Turns the gallery off. */
  release: () => void;
  children: ReactNode;
}) =>
  held ? (
    <>
      <div className="ed-held-note" role="note">
        <p>
          Your gallery is on, so your card shows photos instead of {what}. It’s
          kept for when you turn the gallery off.
        </p>
        <button type="button" className="ed-btn is-ghost" onClick={release}>
          <Icon d={GLYPHS.photos} size={15} width={2.4} />
          Turn the gallery off
        </button>
      </div>
      <div className="ed-is-held" inert>
        {children}
      </div>
    </>
  ) : (
    children
  );

/** A section's heading, with a short line in the section's colour under it. */
export const SectionHead = ({
  title,
  aside,
}: {
  title: string;
  aside: string;
}) => (
  <header className="ed-section-head">
    <h2>{title}</h2>
    <p className="ed-aside">{aside}</p>
  </header>
);
