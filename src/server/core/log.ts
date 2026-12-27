import { media, reddit, redis, RichTextBuilder } from '@devvit/web/server';
import {
  describeChanges,
  logStamp,
  splitLog,
  type LogLine,
  type LogPicture,
  type LogSection,
} from '../../shared/editLog';
import { sampleProfile, type Profile } from '../../shared/profile';

// The card's edit log in the comments. One pinned comment heads it; each
// save that changes what the card says or shows is posted under it as a
// reply. All of it comes from the app's account. That makes everything typed
// into the editor reportable, like any other comment.

/** Where the post's pinned log comment is. */
const logKey = (postId: string) => `card:${postId}:log`;

type PostId = `t3_${string}`;
type CommentId = `t1_${string}`;

const isPostId = (id: string): id is PostId => id.startsWith('t3_');
const isCommentId = (id: string): id is CommentId => id.startsWith('t1_');

/** Rich text's bold and italic marks. */
const BOLD = 1;
const ITALIC = 2;

/** Pictures, by web address, as Reddit stored them for the comments. */
type Uploaded = Map<string, string>;

/** Quoted words, keeping their paragraphs and line breaks. */
const addQuote = (text: RichTextBuilder, quote: string) => {
  text.blockQuote({}, (block) => {
    for (const paragraph of quote.split(/\n{2,}/)) {
      block.paragraph((words) => {
        paragraph.split('\n').forEach((row, index) => {
          if (index > 0) words.linebreak();
          words.text({ text: row });
        });
      });
    }
  });
};

/** A picture inline, or a link to it when it can't be shown in a comment. */
const addPicture = (
  text: RichTextBuilder,
  label: string,
  picture: LogPicture,
  uploaded: Uploaded | null
) => {
  const shown = uploaded?.get(picture.url);
  if (shown) {
    const options = { mediaUrl: shown, caption: label };
    if (picture.gif) text.animatedImage(options);
    else text.image(options);
    return;
  }
  text.paragraph((words) =>
    words.link({
      text: picture.gif ? 'View the GIF' : 'View the picture',
      url: picture.url,
    })
  );
};

/** "• Status: Building games", with the label in bold. */
const addLine = (
  text: RichTextBuilder,
  entry: LogLine,
  uploaded: Uploaded | null
) => {
  text.paragraph((words) => {
    const lead = entry.sub ? '\u2003◦ ' : '• ';
    const label = `${entry.label}:`;
    const after = entry.text ? ` ${entry.text}` : '';
    words.text({
      text: `${lead}${label}${after}`,
      formatting: [[BOLD, lead.length, label.length]],
    });
    if (entry.url) {
      words.text({ text: entry.text ? ' · ' : ' ' });
      words.link({ text: entry.url, url: entry.url });
    }
  });
  if (entry.quote) addQuote(text, entry.quote);
  if (entry.picture) addPicture(text, entry.label, entry.picture, uploaded);
};

/** One reply of the log: what changed, by section, under who and when. */
const entryText = (
  part: LogSection[],
  title: string,
  byline: string,
  uploaded: Uploaded | null
): RichTextBuilder => {
  const text = new RichTextBuilder();
  text.heading({ level: 3 }, (heading) => heading.rawText(title));
  text.paragraph((words) =>
    words.text({ text: byline, formatting: [[ITALIC, 0, byline.length]] })
  );
  for (const section of part) {
    text.paragraph((words) =>
      words.text({
        text: section.title,
        formatting: [[BOLD, 0, section.title.length]],
      })
    );
    for (const entry of section.lines) addLine(text, entry, uploaded);
  }
  return text;
};

/** The pinned comment that heads the log. */
const headText = (username: string, now: Date): RichTextBuilder => {
  const text = new RichTextBuilder();
  text.heading({ level: 3 }, (heading) => heading.rawText('📝 Card edit log'));
  text.paragraph((words) =>
    words.text({
      text: `Every change to u/${username}’s card is posted below as a reply, with the date and time it was saved (UTC). If something on the card breaks the rules, report that reply or the post.`,
    })
  );
  const started = `Log started ${logStamp(now)}`;
  text.paragraph((words) =>
    words.text({ text: started, formatting: [[ITALIC, 0, started.length]] })
  );
  return text;
};

/**
 * The post's log comment, posted and pinned the first time it's needed. The
 * app posts it, since only a moderator can pin; the app is one wherever it's
 * installed.
 */
const logComment = async (
  postId: PostId,
  username: string,
  now: Date
): Promise<CommentId> => {
  const saved = await redis.get(logKey(postId));
  if (saved && isCommentId(saved)) return saved;
  const comment = await reddit.submitComment({
    id: postId,
    richtext: headText(username, now),
    runAs: 'APP',
  });
  try {
    await comment.distinguish(true);
  } catch (error) {
    // Still a working log, just not pinned to the top.
    console.error(`Could not pin the log on ${postId}: ${String(error)}`);
  }
  await redis.set(logKey(postId), comment.id);
  return comment.id;
};

/** Whether the log comment was deleted or removed, so replies can't go under it. */
const isGone = async (id: CommentId): Promise<boolean> => {
  try {
    const comment = await reddit.getCommentById(id);
    return (
      comment.removed ||
      comment.body === '[deleted]' ||
      comment.body === '[removed]'
    );
  } catch {
    return true;
  }
};

/** Starts a new card's log, so it's there before the first edit. */
export const startLog = async (postId: string, username: string) => {
  if (!isPostId(postId)) return;
  try {
    await logComment(postId, username, new Date());
  } catch (error) {
    // The first save tries again.
    console.error(`Could not start the log on ${postId}: ${String(error)}`);
  }
};

/** Uploads each picture once. One that fails shows as a link instead. */
const upload = async (parts: LogSection[][]): Promise<Uploaded> => {
  const pictures = new Map<string, LogPicture>();
  for (const section of parts.flat())
    for (const entry of section.lines)
      if (entry.picture) pictures.set(entry.picture.url, entry.picture);
  const done = await Promise.all(
    [...pictures.values()].map(async (picture) => {
      try {
        const asset = await media.upload({
          url: picture.url,
          type: picture.gif ? 'gif' : 'image',
        });
        return [[picture.url, asset.mediaUrl] as const];
      } catch (error) {
        console.error(`Could not upload ${picture.url}: ${String(error)}`);
        return [];
      }
    })
  );
  return new Map(done.flat());
};

/**
 * Posts one reply from the app's account, with its pictures shown. If that's
 * refused (the subreddit may not allow media in comments), it's posted again
 * with links to the pictures instead.
 */
const reply = async (
  parent: CommentId,
  build: (uploaded: Uploaded | null) => RichTextBuilder,
  uploaded: Uploaded
): Promise<void> => {
  const post = (shown: Uploaded | null) =>
    reddit.submitComment({ id: parent, richtext: build(shown), runAs: 'APP' });
  if (uploaded.size === 0) {
    await post(null);
    return;
  }
  try {
    await post(uploaded);
  } catch (error) {
    console.error(`Log reply with pictures refused: ${String(error)}`);
    await post(null);
  }
};

/**
 * Adds a save to the post's edit log: what changed in the card's words,
 * links and pictures, dated. Posts nothing when nothing like that changed.
 * Throws when it couldn't be posted, so the save can be refused: whatever
 * the card shows has to be in the log.
 */
export const logSave = async (
  postId: string,
  before: Profile,
  after: Profile,
  now = new Date()
): Promise<void> => {
  if (!isPostId(postId)) throw new Error(`Not a post: ${postId}`);
  // A card with no log yet (made before the log existed) lists everything
  // on it the first time, not just this save's changes.
  const started = Boolean(await redis.get(logKey(postId)));
  const base = started ? before : sampleProfile(after.username, '');
  const sections = describeChanges(base, after);
  if (sections.length === 0) return;
  const parts = splitLog(sections);
  const uploaded = await upload(parts);
  const byline = `Saved by u/${after.username} · ${logStamp(now)}`;
  let parent = await logComment(postId, after.username, now);
  for (const [index, part] of parts.entries()) {
    const title =
      parts.length > 1
        ? `✏️ Card updated (part ${index + 1} of ${parts.length})`
        : '✏️ Card updated';
    const build = (shown: Uploaded | null) =>
      entryText(part, title, byline, shown);
    try {
      await reply(parent, build, uploaded);
    } catch (error) {
      // A log comment that was deleted or removed gets a new one, once.
      // Anything else (a locked or archived post, Reddit being down) fails.
      if (!(await isGone(parent))) throw error;
      console.error(`Log comment ${parent} is gone; starting a new one.`);
      await redis.del(logKey(postId));
      parent = await logComment(postId, after.username, now);
      await reply(parent, build, uploaded);
    }
  }
};
