# Huxley's Katy Perry World

A picture-first Katy Perry world made for Huxley. He can watch songs and videos, colour studio drawings, and play short games with a warm recorded voice.

## Open it locally

```bash
npm install
npm run build
npm run preview
```

Then visit `http://127.0.0.1:4175`.

The production build uses relative paths, so it works from `/` and from a GitHub Pages project URL such as `/huxleys-katy-perry/`.

## What's inside

- **Watch**: an endless full-screen feed of songs, music videos, and funny clips
- **Play**: Colour Book, Roar Count, Candy ABC, Sky Trace, Shark Beat, Christmas story, Dress-Up, Memory Flip, and Firework Piano
- **Stage**: a concert stage that grows as Huxley earns stars
- **Stars**: level progress, a daily visit streak, and badges

Progress stays on this device in `localStorage`. The app does not use analytics, ads, or tracking cookies. Videos play through `youtube-nocookie.com` embeds.

## Host on GitHub Pages

1. Push this repository to GitHub.
2. In the repo, open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to `main`, or run the **Deploy to GitHub Pages** workflow.
