## My Profile Card

A Discord-style animated profile card that runs as a Reddit post, built on [Devvit](https://developers.reddit.com/). It shows who I am, my hobbies and socials (or a photo gallery instead), the apps, games and tools I've made, the games I play and how I rate them, my Reddit stats, the communities I moderate and, optionally, a song.

Built with Vite, React, Tailwind, Hono and TypeScript.

## Using it

1. In the subreddit, open the subreddit menu and choose **Create a profile card**. Any member can do this. A form asks for a **Title for your profile card** (required, up to 300 characters); tap **Create**. The card is posted from your own account with that title. It starts with your Reddit avatar, the Neo Synthwave song, and placeholders everywhere else: [Display Name], [Status], a [User Tags] badge, [About Text], [My Hobbies], dotted Discord, Instagram and GitHub links, and [My Community]. The sample links and community can't be tapped. There are no projects or played games yet, so the card has two faces: Profile and Reddit.

   Each member can have one card in the subreddit. If yours still shows, **Create a profile card** says "Your profile card already exists. Please delete it, then create another one." Once your card is deleted, or removed by the moderators, you can create a new one. A card made before this rule counts once you've opened it.

2. On the post, tap **Edit** (top right). Only the person who created the card sees it. It opens **Card studio**, the card's editor, full screen.
3. Change anything in its tabs:
   - **Vibe:** the theme, background effects and Nitro's sparkle style. This tab shows every face of the card at once.
   - **You:** name, status, bio (up to 800 characters, line breaks kept), age, gender and hobbies. Age and gender show as badges under your name, styled to match the theme. Leave either empty to hide its badge. Hobbies are up to 6 short chips (up to 18 characters each) that show under your bio.
   - **Pics:** avatar and banner. Uploads open Reddit's picture picker.
   - **Gallery:** up to 5 photos or GIFs, and a **Show my gallery** switch. While it's on, the profile face shows the photos in place of your hobbies, social links and song; those are kept, not deleted, and come back when it's off. Tap a photo to show it in the preview; the arrows under it change the order, and the bin removes it. Landscape photos fit best, about 3:2 (like 1200 × 800 px). The whole photo always shows, with a blurred copy filling any space around it. While the gallery is on, the **Song** and **Links** tabs and the hobbies box are locked, with a note and a **Turn the gallery off** button. The gallery can't be saved on with no photos.
   - **Projects:** the apps, games and tools you've made, in one list. Each has a type (App, Game or Tool), which sets its icon and its button (Open, Play or Use), plus a name, link, short summary, tags and a preview picture. The arrows change the order.
   - **Played:** games you play, up to 24. Each has a name, an optional cover picture, and your rating from ½ to 5 stars (tap the left half of a star for a half star). A game can't be saved without a name and a rating. Without a cover, the card shows a game icon. The arrows change the order.
   - **Song**, **Links** (socials) and **Mod of** (the communities you moderate). Communities, hobbies and tags can be typed or pasted as a list, separated by commas. **Mod of** has a **Show communities I moderate** switch: off, the Reddit face shows just your stats, and your list is kept.
   - **DMs:** what the card's DM button says. Pick **Open, with a message**, **Closed**, or **Closed, with a message**, and type the message (up to 800 characters; line breaks are kept). While this tab is open, the preview shows the popup.

   The preview at the top (on the left on wide screens) shows your card as you type, with a switch between the card's faces and one between the phone and desktop layouts. Opening a tab turns the preview to the face it changes: **Projects** and **Played** to the second face, on their own tab, **Mod of** to the Reddit face, the others to the profile. Every text box stops at its limit and shows a character count.

   Three parts can be turned off: the song (pick **No song**), the communities (the switch on **Mod of**), and the hobbies, links and song together, by turning the gallery on. Every other part is always on the card once it has something in it.

   A placeholder stays on the card until you type in its part. After that, leaving the part empty hides it. **Reset**, the red tab at the end of the tab row, puts every part back to its placeholder after asking. It also sets the avatar back to your Reddit avatar, the song to Neo Synthwave and your DMs to open, shows the communities again, and removes the banner, photos (turning the gallery off), projects and played games. The theme stays, and nothing changes on the post until you save.

4. Tap **Save**. If something needs fixing, the studio jumps to it and marks it. Once saved, the studio closes and the post shows your new card. Closing without saving asks before throwing your changes away.

There are 8 themes: Nitro, Arcade, Holo, Synthwave, Terminal, Scrapbook, Vinyl and Sakura. A card made with the old Deep Sea theme shows as Nitro. The theme's scene always fills the post's full height (512 px, the most Reddit allows), with the card in the middle. Its width follows the post: posts narrower than 560 px get the phone layout, and wider ones get a wider card.

### Faces

The card has up to three faces and is always its theme's full height. It opens on the profile face.

- **Profile:** your details (name, status and badges), your bio in a box styled to the theme, then your hobbies, your socials, and the song bar with its progress. With the gallery on, a photo carousel fills that space instead: one photo at a time, with previous and next buttons and a dot for each photo, all styled to the theme (Terminal shows `[<]` `[>]` keys and the photo number). A sideways swipe turns it too. It stops at the first and last photo: on the first, the previous button is disabled, and on the last, the next one is.
- **Projects & games:** two tabs. **Projects** lists your apps, games and tools together; tap one to see its details and its preview picture, if it has one. **Games played** shows your games four at a time, two by two: each with its cover (or a game icon), its name, and its stars and score. A tab with nothing in it isn't shown, and the face is named after what it has ("Projects", "Games played" or "Projects & games"). With neither, the card skips this face.
- **Reddit:** a **Redditor since** panel, then the communities you moderate as big tiles side by side, three at a time. The panel shows:
  - when you joined Reddit, how long ago that was (like **7 yrs 9 mos**), and how many days until your next cake day
  - your account's badges from Reddit: **Admin**, **Mod** (you moderate a community), **Premium** and **Verified** (email), plus a karma club badge from 1k karma up (**1k club**, **10k club**, **100k club**, **1M club**). They sit on one line; on a narrow card, any that don't fit are left out.
  - your total karma, split into post and comment karma, with a bar showing the split
  - your trophies. Tap them to open the **Trophy case**, which lists every trophy with its picture, name, Reddit's description and the date you got it, in pages with ‹ › when they don't all fit.

  The stats are read from Reddit, refreshed at most every 6 hours, and styled to match each theme. They're account details, not posts or comments, so hiding your posts and comments on your profile shouldn't hide them. If Reddit leaves something out, that part of the panel just doesn't show. With no communities, or with them switched off, only the panel shows.

- **Cake day:** on the day and month you joined Reddit (in UTC), the panel says **It’s my cake day!** next to its title, and the countdown shows how many years it's been (like **8 yrs today**). Someone who joined on 29 February gets it on the 28th in other years.
- **About text:** the bio shows at most 3 lines. Longer text is cut at a word and ends in **… Read more**, in the theme's accent colour. A tap opens a popup over the whole post with all of it, styled like the theme's DM popup. Text too long for the post is split into pages, with ‹ › arrows in the popup's title row, because the post mustn't scroll. **Close**, a tap outside or Escape puts it away.
- **DM button:** sits at the bottom of the profile face, next to the face buttons. It reads **DMs open** with a green dot, or **DMs closed** with a red one. A tap opens a popup over the whole post with your message. A message too long for the post is split into pages, with ‹ › arrows in the popup's title row, because the post sits inline in the feed and mustn't scroll. With no message, it says you're open to DMs (or aren't taking them right now). When DMs are open, the popup has a **Send a DM** button that opens a new Reddit message addressed to you.
- **Face buttons:** at the bottom centre of every face, one button per face (Profile, Projects & games, Reddit), so you can go straight to any of them. The face you're on is highlighted and named; the others show just their icon (a person, the projects icon, the Reddit logo), with their name on hover and for screen readers, so they fit on the narrowest theme. A tap turns the card over, always the same way, to that face. Terminal's bottom bar shows only these buttons.

Reddit can't tell an app which subreddits someone moderates, so you add those yourself from **Edit**.

Long lists page with previous/next buttons rather than scrolling, because the card lives inline in the feed.

### Edit log

Everything typed or uploaded in **Edit** is posted in the post's comments, so it can be reported like any other comment.

- When a card is created, the app posts a **📝 Card edit log** comment and pins it as a moderator comment.
- Each save that changes what the card says or shows adds a reply under it: **✏️ Card updated**, who saved it, the date and time in UTC, and what changed, section by section. New pictures and GIFs, gallery photos included, are listed with a link to view them (Reddit allows only one picture per comment, and a save can change several). Removed things are listed as removed. Projects are listed with their type, and played games with their rating out of 5 (and the old rating when it changes). Turning the gallery on or off, changing its photos' order, and hiding or showing the communities are listed too.
- Saves that only change the look (theme, effects, song) add nothing.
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
| Gallery photo or GIF | 1200 × 800 px (3:2); any shape    | anywhere: it shows whole, over a blurred copy of itself |
| Game cover           | 1280 × 720 px (16:9); any shape   | anywhere: it shows whole, over a blurred copy of itself |

Banners, previews, gallery photos and game covers are pictures only: PNG, JPG or GIF, and GIFs stay animated. In most themes the name sits over the left side of the banner, so pictures with the subject in the centre or on the right look best.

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

With no uploaded avatar, the card uses your Reddit avatar. In Arcade, Holo, Terminal, Synthwave and Sakura it's shown as the whole figure with no frame. The other themes, and any avatar you upload, use the theme's frame.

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
