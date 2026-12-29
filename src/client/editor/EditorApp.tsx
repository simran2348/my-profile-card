import { exitExpandedMode } from '@devvit/web/client';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  draftProblems,
  previewProfile,
  resetDraft,
  toDraft,
  type DraftArea,
  type DraftItem,
  type DraftPlayed,
  type DraftProblem,
  type ProfileDraft,
} from '../../shared/draft';
import {
  initialOf,
  labelled,
  shownProfile,
  type DetailsInput,
  type PlaceholderSlot,
  type Problems,
  type RedditStats,
  type Profile,
  type SocialKind,
  type ThemeId,
} from '../../shared/profile';
import {
  fetchProfile,
  fetchRedditAvatar,
  lookUpSubreddit,
  saveDraft,
} from '../api';
import { announceSaved } from '../cardChannel';
import { RedditStatsContext } from '../card/stats';
import type { FaceId } from '../card/useCard';
import { Icon, Shape } from '../card/icons';
import { PATHS, SHAPES } from '../card/paths';
import { loadTheme, type Theme } from '../prepare';
import { GLYPHS } from './glyphs';
import { Preview, type Device } from './Preview';
import { CommunitiesSection } from './sections/CommunitiesSection';
import { DetailsSection } from './sections/DetailsSection';
import { DmSection } from './sections/DmSection';
import { GallerySection } from './sections/GallerySection';
import { LinksSection } from './sections/LinksSection';
import { LookSection } from './sections/LookSection';
import { PicturesSection } from './sections/PicturesSection';
import { PlayedSection } from './sections/PlayedSection';
import { SongSection } from './sections/SongSection';
import { StuffSection } from './sections/StuffSection';
import { ShowAllProblems } from './showAll';
import { HeldByGallery } from './controls';

type SectionId =
  | 'look'
  | 'you'
  | 'pics'
  | 'gallery'
  | 'song'
  | 'stuff'
  | 'played'
  | 'links'
  | 'mods'
  | 'dms';

/** The placeholder each details box fills in. */
const DETAIL_SLOT: Record<keyof DetailsInput, PlaceholderSlot> = {
  displayName: 'displayName',
  status: 'status',
  bio: 'bio',
  age: 'tags',
  gender: 'tags',
};
const DETAIL_KEYS: ReadonlyArray<keyof DetailsInput> = [
  'displayName',
  'status',
  'bio',
  'age',
  'gender',
];

/**
 * The placeholders left once `slots` are edited: a part the owner has
 * typed in is theirs, so emptying it hides it instead of bringing the
 * sample back.
 */
const without = (
  placeholders: PlaceholderSlot[],
  slots: readonly PlaceholderSlot[]
): PlaceholderSlot[] =>
  placeholders.some((slot) => slots.includes(slot))
    ? placeholders.filter((slot) => !slots.includes(slot))
    : placeholders;

const SECTIONS: ReadonlyArray<{
  id: SectionId;
  label: string;
  icon: string;
  area: DraftArea;
}> = [
  { id: 'look', label: 'Vibe', icon: GLYPHS.palette, area: 'look' },
  { id: 'you', label: 'You', icon: GLYPHS.user, area: 'details' },
  { id: 'pics', label: 'Pics', icon: GLYPHS.image, area: 'pictures' },
  { id: 'gallery', label: 'Gallery', icon: GLYPHS.photos, area: 'gallery' },
  { id: 'song', label: 'Song', icon: PATHS.note, area: 'song' },
  { id: 'stuff', label: 'Projects', icon: PATHS.app, area: 'items' },
  { id: 'played', label: 'Played', icon: PATHS.game, area: 'played' },
  { id: 'links', label: 'Links', icon: PATHS.link, area: 'socials' },
  { id: 'mods', label: 'Mod of', icon: GLYPHS.shield, area: 'communities' },
  { id: 'dms', label: 'DMs', icon: PATHS.chat, area: 'dms' },
];

/** The card face a tab's changes show on, where it isn't the profile. */
const FACE_OF_SECTION: Partial<Record<SectionId, FaceId>> = {
  stuff: 'stuff',
  played: 'stuff',
  mods: 'reddit',
};

const sectionFor = (area: DraftArea): SectionId =>
  SECTIONS.find((section) => section.area === area)?.id ?? 'look';

/** Leaves expanded view, back to the post. Says whether it could. */
const leave = (click: globalThis.MouseEvent): boolean => {
  try {
    exitExpandedMode(click);
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
};

/** How long the confetti plays after a save before the editor closes. */
const CELEBRATE_MS = 1100;

/** Bits of confetti, each fired out at its own angle from the Save button. */
const Confetti = () => (
  <div className="ed-confetti" aria-hidden>
    {Array.from({ length: 28 }, (_, index) => (
      <i key={index} style={{ rotate: `${(index * 360) / 28}deg` }}>
        <b className={`c${index % 4} d${index % 3}`} />
      </i>
    ))}
  </div>
);

type Status = 'idle' | 'saving' | 'saved' | 'done';

/** The editor, once the card has loaded. */
const Studio = ({
  start,
  stats,
}: {
  start: Profile;
  /** The owner's Reddit stats, for the preview's "Redditor since" panel. */
  stats: RedditStats | null;
}) => {
  const [base, setBase] = useState(start);
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(start));
  const [savedJson, setSavedJson] = useState(() =>
    JSON.stringify(toDraft(start))
  );
  const [section, setSection] = useState<SectionId>('look');
  const [face, setFace] = useState<FaceId>('profile');
  /** The gallery photo the preview shows while the gallery tab is open. */
  const [photo, setPhoto] = useState(0);
  // The preview starts in the layout of the screen the editor is on.
  const [device, setDevice] = useState<Device>(() =>
    window.innerWidth < 880 ? 'phone' : 'desktop'
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [alert, setAlert] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [redditAvatar, setRedditAvatar] = useState<string | null>(null);
  const [icons, setIcons] = useState<ReadonlyMap<string, string>>(
    () =>
      new Map(
        start.communities.map((community) => [
          community.name.toLowerCase(),
          community.icon ?? '',
        ])
      )
  );
  const [themes, setThemes] = useState<Partial<Record<ThemeId, Theme>>>({});
  /** The theme to keep showing while a newly picked one loads. */
  const [shown, setShown] = useState<ThemeId>(start.theme);
  const scroller = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);

  const dirty = JSON.stringify(draft) !== savedJson;
  // An edit after a save starts the next one.
  const phase: Status = dirty && status !== 'saving' ? 'idle' : status;
  const problems = useMemo(() => draftProblems(draft, base), [draft, base]);
  const preview = useMemo(
    () =>
      previewProfile(base, draft, { redditAvatar: redditAvatar ?? '', icons }),
    [base, draft, redditAvatar, icons]
  );

  // Each theme's code loads the first time it's picked.
  const wanted = draft.theme;
  useEffect(() => {
    if (themes[wanted]) return;
    let live = true;
    loadTheme(wanted)
      .then((theme) => {
        if (!live) return;
        setThemes((loaded) => ({ ...loaded, [wanted]: theme }));
        setShown(wanted);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (live) setAlert('That theme couldn’t load. Check your connection.');
      });
    return () => {
      live = false;
    };
  }, [wanted, themes]);
  const Theme = themes[wanted] ?? themes[shown] ?? null;

  // The Reddit avatar is only fetched when the card uses it.
  const needAvatar = draft.avatar === '' && redditAvatar === null;
  useEffect(() => {
    if (!needAvatar) return;
    let live = true;
    fetchRedditAvatar()
      .then((avatar) => live && setRedditAvatar(avatar))
      .catch((error: unknown) => {
        console.error(error);
        if (live) setRedditAvatar('');
      });
    return () => {
      live = false;
    };
  }, [needAvatar]);

  const change = (update: Partial<ProfileDraft>) =>
    setDraft((now) => ({ ...now, ...update }));
  const changeDetails = (update: Partial<DetailsInput>) => {
    const slots = DETAIL_KEYS.filter((key) => key in update).map(
      (key) => DETAIL_SLOT[key]
    );
    setDraft((now) => ({
      ...now,
      details: { ...now.details, ...update },
      placeholders: without(now.placeholders, slots),
    }));
  };
  const setHobbies = (update: (hobbies: string[]) => string[]) =>
    setDraft((now) => ({
      ...now,
      hobbies: update(now.hobbies),
      placeholders: without(now.placeholders, ['hobbies']),
    }));
  const setItems = (update: (items: DraftItem[]) => DraftItem[]) =>
    setDraft((now) => ({ ...now, items: update(now.items) }));
  const setPlayed = (update: (games: DraftPlayed[]) => DraftPlayed[]) =>
    setDraft((now) => ({ ...now, played: update(now.played) }));
  const setCommunities = (update: (names: string[]) => string[]) =>
    setDraft((now) => ({
      ...now,
      communities: update(now.communities),
      placeholders: without(now.placeholders, ['communities']),
    }));
  const changeSocial = (kind: SocialKind, value: string) =>
    setDraft((now) => ({
      ...now,
      socials: now.socials.map((link) =>
        link.kind === kind ? { kind, value } : link
      ),
      placeholders: without(now.placeholders, ['socials']),
    }));
  /** Everything back to the placeholders; the look stays. Not saved yet. */
  const reset = () => {
    setConfirmReset(false);
    setDraft((now) => resetDraft(now));
    setEditing(null);
    setAlert(null);
    setShowAll(false);
  };
  const releaseGallery = () => change({ gallery: false });
  const changeLook = (update: Partial<ProfileDraft>) => {
    // Keep showing the current theme until a newly picked one has loaded.
    if (update.theme && themes[draft.theme]) setShown(draft.theme);
    change(update);
  };

  /** Looks up a subreddit just added: its icon, and Reddit's spelling. */
  const lookUp = (name: string) => {
    const key = name.toLowerCase();
    lookUpSubreddit(name)
      .then((found) => {
        setIcons((known) => new Map(known).set(key, found.icon));
        if (found.name !== name && found.name.toLowerCase() === key) {
          setCommunities((names) =>
            names.map((entry) => (entry === name ? found.name : entry))
          );
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        setIcons((known) => new Map(known).set(key, ''));
      });
  };

  const go = (id: SectionId) => {
    setSection(id);
    // Turn the preview to the face the tab changes: projects and played
    // games share the second face, communities are on the Reddit face, and
    // the rest is on the profile face.
    setFace(FACE_OF_SECTION[id] ?? 'profile');
    // Start the new section just under the tabs, or where it is if that's
    // already in view.
    const box = scroller.current;
    if (box && nav.current) {
      box.scrollTo({ top: Math.min(box.scrollTop, nav.current.offsetTop) });
    }
  };

  const goToProblem = (problem: DraftProblem) => {
    go(sectionFor(problem.area));
    if (problem.itemId) setEditing(problem.itemId);
  };

  const save = (event: MouseEvent<HTMLButtonElement>) => {
    const click = event.nativeEvent;
    if (phase !== 'idle') return;
    const [first] = problems;
    if (first) {
      setShowAll(true);
      const what = labelled(first.label, first.message);
      setAlert(
        problems.length === 1
          ? `One thing to fix first. ${what}`
          : `${problems.length} things to fix first. ${what}`
      );
      goToProblem(first);
      return;
    }
    setStatus('saving');
    setAlert(null);
    saveDraft(draft)
      .then(({ profile }) => {
        announceSaved(profile);
        const next = toDraft(profile);
        setBase(profile);
        setDraft(next);
        setSavedJson(JSON.stringify(next));
        setEditing(null);
        setShowAll(false);
        setStatus('saved');
        // A moment of confetti, then back to the post.
        window.setTimeout(() => {
          setStatus(leave(click) ? 'saved' : 'done');
        }, CELEBRATE_MS);
      })
      .catch((error: unknown) => {
        setStatus('idle');
        setAlert(
          error instanceof Error ? error.message : 'Saving failed. Try again.'
        );
      });
  };

  const close = (event: MouseEvent<HTMLButtonElement>) => {
    if (dirty) {
      setConfirmClose(true);
      return;
    }
    if (!leave(event.nativeEvent)) {
      setAlert('Close this window to get back to your card.');
    }
  };

  const toss = (event: MouseEvent<HTMLButtonElement>) => {
    setConfirmClose(false);
    if (!leave(event.nativeEvent)) {
      setAlert('Close this window to get back to your card.');
    }
  };

  const areas = new Set(problems.map((problem) => problem.area));
  const detailProblems: Problems<keyof DetailsInput> = {};
  for (const problem of problems) {
    if (problem.area !== 'details') continue;
    const field = problem.field;
    if (
      field === 'displayName' ||
      field === 'status' ||
      field === 'bio' ||
      field === 'age' ||
      field === 'gender'
    ) {
      detailProblems[field] = problem.message;
    }
  }
  const badItems = new Set(
    problems.flatMap((problem) => (problem.itemId ? [problem.itemId] : []))
  );
  const initial = initialOf(shownProfile(preview).displayName);

  return (
    <ShowAllProblems.Provider value={showAll}>
      <div className="ed">
        <div className="ed-glow" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <header className={`ed-top${scrolled ? ' is-scrolled' : ''}`}>
          <button
            type="button"
            className="ed-icon-btn"
            aria-label="Close the editor"
            onClick={close}
          >
            <Icon d={GLYPHS.close} size={18} width={2.6} />
          </button>
          <div className="ed-title">
            <span className="ed-title-main">
              Card studio
              <Shape d={SHAPES.sparkle} size={12} className="ed-title-spark" />
            </span>
            <span className="ed-title-sub">
              {phase === 'done'
                ? 'Saved! Close this to see your card.'
                : dirty
                  ? 'Unsaved changes'
                  : 'Everything’s saved'}
            </span>
          </div>
          <button
            type="button"
            className={`ed-save${dirty ? ' is-dirty' : ''} is-${phase}`}
            disabled={(!dirty && phase === 'idle') || phase === 'saving'}
            onClick={save}
          >
            {phase === 'saving' ? (
              <>
                <span className="ed-spin" aria-hidden />
                Saving…
              </>
            ) : phase === 'saved' || phase === 'done' ? (
              <>
                <Icon d={GLYPHS.check} size={16} width={3.2} />
                Saved!
              </>
            ) : (
              <>
                <Shape d={SHAPES.sparkle} size={14} />
                Save
              </>
            )}
          </button>
          {phase === 'saved' && <Confetti />}
        </header>

        {/* Everything under the header scrolls together. */}
        <div
          className="ed-scroll"
          ref={scroller}
          onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 4)}
        >
          <aside className="ed-preview" aria-label="Live preview">
            <RedditStatsContext.Provider value={stats}>
              <Preview
                profile={preview}
                Theme={Theme}
                loading={!themes[wanted]}
                all={section === 'look'}
                face={face}
                onFace={setFace}
                device={device}
                onDevice={setDevice}
                focus={
                  section === 'stuff' || section === 'played' ? editing : null
                }
                dm={section === 'dms'}
                photo={section === 'gallery' ? photo : null}
                tab={
                  section === 'played'
                    ? 'played'
                    : section === 'stuff'
                      ? 'projects'
                      : null
                }
              />
            </RedditStatsContext.Provider>
          </aside>

          <nav className="ed-nav" aria-label="Sections" ref={nav}>
            {SECTIONS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={`ed-tab tone-${entry.id}${section === entry.id ? ' is-on' : ''}${draft.gallery && (entry.id === 'song' || entry.id === 'links') ? ' is-held' : ''}`}
                aria-current={section === entry.id ? 'page' : undefined}
                onClick={() => go(entry.id)}
              >
                <Icon d={entry.icon} size={16} width={2.4} />
                <span>{entry.label}</span>
                {areas.has(entry.area) && (
                  <i className="ed-tab-dot" aria-label="needs a fix" />
                )}
              </button>
            ))}
            <button
              type="button"
              className="ed-tab ed-reset"
              onClick={() => setConfirmReset(true)}
            >
              <Icon d={GLYPHS.reset} size={16} width={2.4} />
              <span>Reset</span>
            </button>
          </nav>

          <main className={`ed-body tone-${section}`}>
            {alert && (
              <div className="ed-alert" role="alert">
                <Icon d={GLYPHS.warn} size={18} width={2.4} />
                <span>{alert}</span>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setAlert(null)}
                >
                  <Icon d={GLYPHS.close} size={14} width={2.8} />
                </button>
              </div>
            )}
            {section === 'look' && (
              <LookSection draft={draft} change={changeLook} />
            )}
            {section === 'you' && (
              <DetailsSection
                draft={draft}
                problems={detailProblems}
                change={changeDetails}
                setHobbies={setHobbies}
                hobbiesProblem={
                  problems.find(
                    (problem) =>
                      problem.area === 'details' && problem.field === 'hobbies'
                  )?.message
                }
                releaseGallery={releaseGallery}
              />
            )}
            {section === 'pics' && (
              <PicturesSection
                draft={draft}
                redditAvatar={redditAvatar}
                initial={initial}
                change={change}
              />
            )}
            {section === 'gallery' && (
              <GallerySection
                draft={draft}
                change={change}
                showing={photo}
                show={setPhoto}
                problem={
                  problems.find((problem) => problem.area === 'gallery')
                    ?.message
                }
              />
            )}
            {section === 'song' && (
              <HeldByGallery
                held={draft.gallery}
                what="your song"
                release={releaseGallery}
              >
                <SongSection
                  draft={draft}
                  current={base.song}
                  change={change}
                />
              </HeldByGallery>
            )}
            {section === 'stuff' && (
              <StuffSection
                draft={draft}
                editing={editing}
                setEditing={setEditing}
                setItems={setItems}
                badItems={badItems}
              />
            )}
            {section === 'played' && (
              <PlayedSection
                draft={draft}
                editing={editing}
                setEditing={setEditing}
                setPlayed={setPlayed}
                badItems={badItems}
              />
            )}
            {section === 'links' && (
              <HeldByGallery
                held={draft.gallery}
                what="your social links"
                release={releaseGallery}
              >
                <LinksSection draft={draft} change={changeSocial} />
              </HeldByGallery>
            )}
            {section === 'mods' && (
              <CommunitiesSection
                draft={draft}
                icons={icons}
                setCommunities={setCommunities}
                onShow={(showCommunities) => change({ showCommunities })}
                lookUp={lookUp}
              />
            )}
            {section === 'dms' && (
              <DmSection
                draft={draft}
                username={preview.username}
                problem={
                  problems.find((problem) => problem.area === 'dms')?.message
                }
                change={(dm) => setDraft((now) => ({ ...now, dm }))}
              />
            )}
            <p className="ed-foot">
              Changes show up on your card once you save.
            </p>
          </main>
        </div>

        {confirmClose && (
          <Confirm
            icon={GLYPHS.trash}
            title="Toss your changes?"
            text="You haven’t saved them yet. Closing now throws them away."
            act="Toss them"
            onKeep={() => setConfirmClose(false)}
            onAct={toss}
          />
        )}
        {confirmReset && (
          <Confirm
            icon={GLYPHS.reset}
            title="Start over?"
            text="Your details, links and communities go back to placeholders, your avatar to your Reddit one, the song to Neo Synthwave, and your DMs to open. Your banner, gallery, projects and played games are removed, and your communities shown. Your theme stays. Nothing changes on your card until you save."
            act="Reset it all"
            onKeep={() => setConfirmReset(false)}
            onAct={reset}
          />
        )}
      </div>
    </ShowAllProblems.Provider>
  );
};

/** Asks before something that can't be undone; keeping on is the default. */
const Confirm = ({
  icon,
  title,
  text,
  act,
  onKeep,
  onAct,
}: {
  icon: string;
  title: string;
  text: string;
  act: string;
  onKeep: () => void;
  onAct: (event: MouseEvent<HTMLButtonElement>) => void;
}) => (
  <div className="ed-dialog-back" role="presentation">
    <div
      className="ed-dialog"
      role="alertdialog"
      aria-modal
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
    >
      <span className="ed-dialog-art" aria-hidden>
        <Icon d={icon} size={26} width={2.2} />
      </span>
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-text">{text}</p>
      <div className="ed-dialog-row">
        <button
          type="button"
          className="ed-btn is-primary"
          onClick={onKeep}
          autoFocus
        >
          Keep editing
        </button>
        <button type="button" className="ed-btn is-danger" onClick={onAct}>
          {act}
        </button>
      </div>
    </div>
  </div>
);

type Load =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: Profile; stats: RedditStats | null };

/** The editor page, opened in expanded view from the card's Edit button. */
export const EditorApp = () => {
  const [load, setLoad] = useState<Load>({ status: 'loading' });

  useEffect(() => {
    let live = true;
    fetchProfile()
      .then((data) => {
        if (!live) return;
        setLoad(
          data.isOwner
            ? { status: 'ready', profile: data.profile, stats: data.stats }
            : { status: 'error', message: 'Only the card’s owner can edit it.' }
        );
      })
      .catch((error: unknown) => {
        if (!live) return;
        setLoad({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'The card couldn’t load.',
        });
      });
    return () => {
      live = false;
    };
  }, []);

  if (load.status === 'ready') {
    return <Studio start={load.profile} stats={load.stats} />;
  }
  return (
    <div className="ed-wait" role="status">
      {load.status === 'loading' ? (
        <>
          <span className="ed-wait-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Opening your studio…
        </>
      ) : (
        <>
          <span className="ed-wait-face" aria-hidden>
            :(
          </span>
          {load.message}
          <button
            type="button"
            className="ed-btn is-ghost"
            onClick={(event) => leave(event.nativeEvent)}
          >
            Back to the card
          </button>
        </>
      )}
    </div>
  );
};
