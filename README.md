## My Profile Card

A Discord-style animated profile card that runs as a Reddit post, built on [Devvit](https://developers.reddit.com/). It shows who I am, along with the apps, games and tools I've made, my socials, the subreddits I care about and, optionally, a song.

Built with Vite, React, Tailwind, Hono and TypeScript.

## Using it

1. In the subreddit, open the mod menu and choose **Create a profile card**. The card is posted from your own account. Reddit needs a title on every post, so the title is just your username. The card starts with sample content.
2. On the post, tap **Edit** (top right). Only the person who created the card sees it.
3. Pick what to change: user details (name, status, bio, pronouns, age, gender), avatar, banner, theme, song, apps/games/tools, socials or subreddits.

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

Reddit's forms only upload pictures. For a video banner, put an MP4 or WebM file in `public/banners/` (for example `public/banners/intro.mp4`) and enter `intro.mp4` as the banner video. Videos play muted on a loop. A full `https://` link to a video file also works, but Reddit may block links to other sites.

### Music

A song can be shown or played. To play one, put the audio file in `public/audio/` (for example `public/audio/song.mp3`) and enter `song.mp3` as the song's file in the editor. Leave the file empty to show the song without playing it.

## Commands

- `npm run dev`: Playtest the app live on Reddit (in `r/my_profile_card_dev`)
- `npm run build`: Build the client and server
- `npm run test:types`: Type-check the project
- `npm run test:unit`: Run the unit tests
- `npm run lint`: Lint the source
- `npm run deploy`: Type-check, lint, and upload a new version
- `npm run launch`: Deploy and publish the app for review
- `npm run login`: Log the CLI into Reddit
