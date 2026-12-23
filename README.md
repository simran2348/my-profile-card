## My Profile Card

A Discord-style animated profile card that runs as a Reddit post, built on [Devvit](https://developers.reddit.com/). It shows who I am, along with the apps, games and tools I've made, my socials, the subreddits I care about and, optionally, a song.

Built with Vite, React, Tailwind, Hono and TypeScript.

## Using it

1. In the subreddit, open the subreddit menu and choose **Create a profile card**. Any member can do this. The card is posted from your own account and starts with sample content.
   - Reddit needs a title on every post, so the title is a single blank character (U+2800) that shows as empty space. If Reddit refuses it, the card is posted with your username as the title instead. Screen readers announce the blank title as "blank" or skip it.
2. On the post, tap **Edit** (top right). Only the person who created the card sees it.
3. Pick what to change: user details (name, status, bio, pronouns, age, gender), avatar, banner, theme, song, apps/games/tools, socials or subreddits. Pronouns, age and gender show as badges under your name, styled to match the theme. Leave any of them empty to hide its badge.

There are 9 themes: Nitro, Arcade, Holo, Synthwave, Terminal, Scrapbook, Vinyl, Sakura and Deep Sea. The card always fills the post's full height (512 px, the most Reddit allows). Its width follows the post: posts narrower than 560 px get the phone layout, and wider ones get a wider card.

Long lists page with previous/next buttons rather than scrolling, because the card lives inline in the feed.

### Picture sizes

| Upload                  | Best size                         | Keep important parts inside        |
| ----------------------- | --------------------------------- | ---------------------------------- |
| Avatar                  | 512 × 512 px (at least 256 × 256) | the centre (it is cut to a circle) |
| Banner                  | 1500 × 500 px (3:1)               | the middle 1200 × 240 px           |
| Live preview screenshot | 1200 × 400 px (3:1)               | the middle 900 × 200 px            |

PNG, JPG and GIF all work, and GIFs stay animated. In most themes the name sits over the left side of the banner, so pictures with the subject in the centre or on the right look best.

### Video banners

Reddit's forms only upload pictures. For a video banner, put an MP4 or WebM file in `public/banners/` (for example `public/banners/intro.mp4`) and enter `intro.mp4` as the banner video. Videos play muted on a loop. Reddit doesn't let posts load media from other websites, so a link to a video elsewhere won't play; a GIF upload is the easiest way to animate a banner.

### Music

A song can be shown or played. Leave its file empty to show the song without sound.

Reddit's edit forms can only upload pictures, so a song can't be picked from your phone or computer in the editor. To use an audio file from your device:

1. Copy it into the project's `public/audio/` folder, for example `public/audio/my-song.mp3`. MP3, M4A, OGG, WAV and AAC work; MP3 or M4A under a few MB loads fastest.
2. Restart `npm run dev` the first time you create the folder. For the live app, run `npm run deploy` so the file ships with it.
3. On the card, tap **Edit → Song** and enter `my-song.mp3` as the file.

The file becomes part of the app, so changing it means deploying again, and any card made with this app can use it. Links to audio on other websites won't play: Reddit only lets a post load files from the app itself or from Reddit.

### Avatars

With no uploaded avatar, the card uses your Reddit avatar. In Arcade, Holo, Terminal, Synthwave, Sakura and Deep Sea it's shown as the whole figure with no frame. The other themes, and any avatar you upload, use the theme's frame.

## Commands

- `npm run dev`: Playtest the app live on Reddit (in `r/my_profile_card_dev`)
- `npm run build`: Build the client and server
- `npm run test:types`: Type-check the project
- `npm run test:unit`: Run the unit tests
- `npm run lint`: Lint the source
- `npm run deploy`: Type-check, lint, and upload a new version
- `npm run launch`: Deploy and publish the app for review
- `npm run login`: Log the CLI into Reddit
