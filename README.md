## My Profile Card

A Discord-style animated profile card that runs as a Reddit post, built on [Devvit](https://developers.reddit.com/). It shows who I am, along with the apps, games and tools I've made, my socials, the communities I moderate and, optionally, a song.

Built with Vite, React, Tailwind, Hono and TypeScript.

## Using it

1. In the subreddit, open the subreddit menu and choose **Create a profile card**. Any member can do this. A form asks for a **Title for your profile card** (required, up to 300 characters); tap **Create**. The card is posted from your own account with that title. It starts with your Reddit avatar, the Neo Synthwave song, and placeholders everywhere else: [Display Name], [Status], a [User Tags] badge, [About Text], dotted Discord, Instagram and GitHub links, and [My Community]. The sample links and community can't be tapped. There are no apps, games or tools yet, so the card has no back.

   Each member can have one card in the subreddit. If yours still shows, **Create a profile card** says "Your profile card already exists. Please delete it, then create another one." Once your card is deleted, or removed by the moderators, you can create a new one. A card made before this rule counts once you've opened it.
2. On the post, tap **Edit** (top right). Only the person who created the card sees it. It opens **Card studio**, the card's editor, full screen.
3. Change anything in its tabs:
   - **Vibe:** the theme, background effects and Nitro's sparkle style. This tab shows the card's front and back side by side.
   - **You:** name, status, bio, age and gender. Age and gender show as badges under your name, styled to match the theme. Leave either empty to hide its badge.
   - **Pics:** avatar and banner. Uploads open Reddit's picture picker.
   - **Song**, **Stuff** (apps, games and tools), **Links** (socials) and **Mod of** (the communities you moderate). Communities and tags can be typed or pasted as a list, separated by commas.
   - **DMs:** what the card's DM button says. Pick **Open, with a message**, **Closed**, or **Closed, with a message**, and type the message (up to 800 characters; line breaks are kept). While this tab is open, the preview shows the popup.

   The preview at the top (on the left on wide screens) shows your card as you type, with a switch between the phone and desktop layouts. Every text box stops at its limit and shows a character count.

   Switches turn the links and the "Communities I moderate" section off and back on. They're all on for a new card and after **Reset**. A part that's turned off keeps what you typed, for when you turn it back on.

   When a card has no communities, and either no links or no song, a **Redditor since** panel takes their place, below the song or the links. Apps, games and tools don't affect it. It shows when you joined Reddit, your post and comment karma, and the trophies on your Reddit profile. It's read from Reddit, refreshed at most every 6 hours, and styled to match each theme.

   A placeholder stays on the card until you type in its part. After that, leaving the part empty hides it. **Reset**, the red tab at the end of the tab row, puts every part back to its placeholder after asking. It also sets the avatar back to your Reddit avatar, the song to Neo Synthwave and your DMs to open, and removes the banner, apps, games and tools. The theme stays, and nothing changes on the post until you save.

4. Tap **Save**. If something needs fixing, the studio jumps to it and marks it. Once saved, the studio closes and the post shows your new card. Closing without saving asks before throwing your changes away.

There are 9 themes: Nitro, Arcade, Holo, Synthwave, Terminal, Scrapbook, Vinyl, Sakura and Deep Sea. The theme's scene always fills the post's full height (512 px, the most Reddit allows), with the card in the middle. Its width follows the post: posts narrower than 560 px get the phone layout, and wider ones get a wider card.

### Front and back

The card has two sides. It keeps its theme's full height when it has apps, games or tools, when the Redditor since panel sits under a song, or when the song, links and communities are all on the front. Otherwise it's only as tall as what's on it, up to that full height.

- **Front:** your details (name, status and badges), your bio in a box styled to the theme, the song bar with its progress, your socials, and the communities you moderate. With no communities, only the socials show.
- **Back:** your apps, games and tools, one tab for each kind you've added. Tap one to see its details and its preview picture, if it has one.
- **DM button:** sits at the bottom of the front, next to the flip button. It reads **DMs open** with a green dot, or **DMs closed** with a red one. A tap opens a popup over the whole post with your message. A message too long for the post is split into pages, with ‹ › arrows in the popup's title row, because the post sits inline in the feed and mustn't scroll. With no message, it says you're open to DMs (or aren't taking them right now). When DMs are open, the popup has a **Send a DM** button that opens a new Reddit message addressed to you.
- **Flip button:** a small button on each side turns the card over. It names what's on the other side ("Apps & games", or "Profile" on the back). With no apps, games or tools there's no back and no flip button.

Reddit can't tell an app which subreddits someone moderates, so you add those yourself from **Edit**.

Long lists page with previous/next buttons rather than scrolling, because the card lives inline in the feed.

### Edit log

Everything typed or uploaded in **Edit** is posted in the post's comments, so it can be reported like any other comment.

- When a card is created, the app posts a **📝 Card edit log** comment and pins it as a moderator comment.
- Each save that changes what the card says or shows adds a reply under it: **✏️ Card updated**, who saved it, the date and time in UTC, and what changed, section by section. New pictures and GIFs are listed with a link to view them (Reddit allows only one picture per comment, and a save can change several). Removed things are listed as removed.
- Saves that only change the look (theme, effects, song, turning a section off) add nothing.
- The log comment and its replies are all posted from the app's account.
- A big save is split into numbered parts ("part 1 of 2"), so each stays inside Reddit’s comment length limit.
- There's no way to turn the log off. If the reply can't be posted (for example, the post is locked or archived), the save is refused, so the card never shows anything that isn't in the log. Moderators can remove log comments or the whole post; removing a log comment doesn't change the card.
- If the pinned log comment is deleted or removed, the next save starts a new one.
- A card made before the log existed gets one on its next save, and that first reply lists everything on the card, not just the change.

### Picture sizes

| Upload               | Best size                         | Keep important parts inside                             |
| -------------------- | --------------------------------- | ------------------------------------------------------- |
| Avatar               | 512 × 512 px (at least 256 × 256) | the centre (it is cut to a circle)                      |
| Banner               | 1500 × 500 px (3:1)               | the middle 1200 × 240 px                                |
| Preview image or GIF | 1200 × 600 px (2:1); any shape    | anywhere: it shows whole, over a blurred copy of itself |

Banners and previews are pictures only: PNG, JPG or GIF, and GIFs stay animated. In most themes the name sits over the left side of the banner, so pictures with the subject in the centre or on the right look best.

### Music

Songs come with the app. In the editor's **Song** tab, the owner picks one from a list, or **No song** to hide the song bar. The list starts on the song chosen for the card's theme. New cards start with Neo Synthwave.

The song only plays when someone taps the song bar, anywhere on it or on its play button. It never starts on its own, on scrolling into view, or on a tap elsewhere on the card. Until it starts, the bar shows **Tap to play** where its progress line goes (and **Loading…** while the song loads). A tap on the bar never pauses it; the pause and mute buttons work as usual. It pauses when the card scrolls away or the app goes to the background, and stays paused until it's tapped again.

Songs loop smoothly: over the last 3 seconds the volume fades down to silence, then the song starts again from the beginning. The song bar also has a mute button.

To add a song:

1. Copy it into `public/audio/`. MP3 or M4A at 128 kbps plays everywhere and keeps the app small. On a Mac, convert other formats with `afconvert -f m4af -d aac -b 128000 song.ogg song.m4a`.
2. Add it to `SONGS` in `src/shared/library.ts`, with its title, artist, file, theme, licence and source page.
3. Restart `npm run dev` the first time you create `public/`. For the live app, run `npm run deploy` so the file ships with it.

Only add music you're allowed to share. Every card made with the app can play it. A unit test checks that each listed file exists.

#### Song credits

| Song                | Artist                                                | Theme     | Licence                                                   | Source                                                                       |
| ------------------- | ----------------------------------------------------- | --------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Menu Music          | wipics                                                | Nitro     | CC0                                                       | [OpenGameArt](https://opengameart.org/content/menu-music-1)                  |
| Happy Adventure     | TinyWorlds                                            | Arcade    | CC0                                                       | [OpenGameArt](https://opengameart.org/content/happy-adventure-loop)          |
| Jump                | ThePixel                                              | Arcade    | CC0                                                       | [OpenGameArt](https://opengameart.org/content/jump)                          |
| The Magic Box       | Eric Matyas, [soundimage.org](https://soundimage.org) | Holo      | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [OpenGameArt](https://opengameart.org/content/the-magic-box-looping)         |
| Neo Synthwave       | Radun                                                 | Synthwave | Not recorded yet                                          | Not recorded yet                                                             |
| Corrupt Data Stream | Tsorthan Grove                                        | Terminal  | CC0                                                       | [OpenGameArt](https://opengameart.org/content/corrupt-data-stream)           |
| Cozy Puzzle         | MintoDog                                              | Scrapbook | CC0                                                       | [OpenGameArt](https://opengameart.org/content/cozy-puzzle-in-game-3)         |
| Chill Lofi Inspired | omfgdude                                              | Vinyl     | CC0                                                       | [OpenGameArt](https://opengameart.org/content/chill-lofi-inspired-loop-edit) |
| Midnight Cruiser    | Zane Little Music                                     | Vinyl     | CC0                                                       | [OpenGameArt](https://opengameart.org/content/midnight-cruiser)              |

"The Magic Box" by Eric Matyas, soundimage.org, is licensed under CC-BY 3.0. The song bar shows his name; this table carries the full credit.

Neo Synthwave's licence and source still need recording here before the app is published.

### Avatars

With no uploaded avatar, the card uses your Reddit avatar. In Arcade, Holo, Terminal, Synthwave, Sakura and Deep Sea it's shown as the whole figure with no frame. The other themes, and any avatar you upload, use the theme's frame.

Your Reddit avatar and the icons of the communities you moderate are checked again on Reddit at most every 6 hours, on the first view after that, so a new Snoo or a new community icon shows up by itself. Reddit only lets apps read Snoo avatars, so if your Reddit picture is now an uploaded image, the card shows the first letter of your display name instead. These updates come from Reddit, not from you, so they aren't added to the edit log.

## Commands

- `npm run dev`: Playtest the app live on Reddit (in `r/my_profile_card_dev`)
- `npm run build`: Build the client and server
- `npm run test:types`: Type-check the project
- `npm run test:unit`: Run the unit tests
- `npm run lint`: Lint the source
- `npm run deploy`: Type-check, lint, and upload a new version
- `npm run launch`: Deploy and publish the app for review
- `npm run login`: Log the CLI into Reddit
