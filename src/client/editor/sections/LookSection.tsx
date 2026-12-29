import type { ProfileDraft } from '../../../shared/draft';
import {
  NITRO_EFFECTS,
  THEME_IDS,
  THEME_LABELS,
  type NitroEffect,
  type ThemeId,
} from '../../../shared/profile';
import { Icon, Shape } from '../../card/icons';
import { SHAPES } from '../../card/paths';
import { SectionHead, Segmented, Toggle } from '../controls';
import { GLYPHS } from '../glyphs';

type Props = {
  draft: ProfileDraft;
  change: (update: Partial<ProfileDraft>) => void;
};

/** "Nitro (Discord style)" → ["Nitro", "Discord style"]. */
const splitLabel = (id: ThemeId) => {
  const [name = id, rest = ''] = THEME_LABELS[id].split(' (');
  return { name, sub: rest.replace(/\)$/, '') };
};

/** A tiny poster of each theme, drawn in CSS: see `.sw-*` in editor.css. */
const Swatch = ({ id }: { id: ThemeId }) => (
  <span className={`ed-sw ed-sw-${id}`} aria-hidden>
    <i />
    <b />
    <em />
  </span>
);

const NITRO_LABELS: Record<NitroEffect, string> = {
  starfall: 'Starfall',
  hearts: 'Hearts',
  snow: 'Snow',
};
const NITRO_SHAPES: Record<NitroEffect, string> = {
  starfall: SHAPES.sparkle,
  hearts: SHAPES.heart,
  snow: SHAPES.dot,
};

export const LookSection = ({ draft, change }: Props) => (
  <section className="ed-section" aria-label="Theme">
    <SectionHead
      title="Pick a vibe"
      aside="Tap one to try it on: every side of your card shows up there."
    />
    <div className="ed-themes" role="radiogroup" aria-label="Theme">
      {THEME_IDS.map((id) => {
        const { name, sub } = splitLabel(id);
        const picked = draft.theme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={picked}
            className={`ed-theme${picked ? ' is-picked' : ''}`}
            onClick={() => change({ theme: id })}
          >
            <Swatch id={id} />
            <span className="ed-theme-name">{name}</span>
            <span className="ed-theme-sub">{sub}</span>
            {picked && (
              <span className="ed-theme-pin" aria-hidden>
                <Icon d={GLYPHS.check} size={14} width={3.2} />
              </span>
            )}
          </button>
        );
      })}
    </div>
    <Toggle
      label="Background effects"
      hint="Particles, petals, bubbles: the moving bits behind your card."
      on={draft.effects}
      onChange={(effects) => change({ effects })}
    />
    {draft.theme === 'nitro' && (
      <div className="ed-field">
        <div className="ed-field-head">
          <span className="ed-label">Nitro sparkle style</span>
        </div>
        <Segmented
          label="Nitro sparkle style"
          value={draft.nitroEffect}
          onChange={(nitroEffect) => change({ nitroEffect })}
          choices={NITRO_EFFECTS.map((id) => ({
            value: id,
            label: NITRO_LABELS[id],
            icon: <Shape d={NITRO_SHAPES[id]} size={14} />,
          }))}
        />
      </div>
    )}
  </section>
);
