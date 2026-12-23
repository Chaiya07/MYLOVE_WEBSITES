# Christmas Scrollytelling

A mobile-first Vite site with nine story sections. The Thai story copy is kept
in `src/content.js`. The opening envelope starts the optional background music;
the mute control remains available after the story opens.

The visual journey moves from a moonlit winter forest into the deep sea, with
art and motion tailored to each scene. The gallery and gift use scroll-pinned
sequences on motion-enabled devices; reduced-motion preferences keep both
usable without those animations.

Gallery images are loaded as needed from `public/images/`, with the first image
loaded eagerly. Missing files show a soft placeholder.

## Develop

```sh
npm install
npm run dev
```

Run `npm test` for the focused unit tests and `npm run build` to create the
production site in `dist/`.

## Audio

The optional background track is at `public/audio/christmas.mp3`. It is a soft
instrumental piano track released under CC0; see
`public/audio/ATTRIBUTION.txt`. Playback starts only after the opening button
is pressed. The story remains usable if audio playback fails, and the mute
control remains available after the story opens.

## Deploy to Vercel

Import the repository into Vercel. The project uses `npm run build` and serves
the `dist/` directory, as configured in `vercel.json`.
