# Christmas Scrollytelling

A mobile-first Vite site with nine placeholder sections. Story copy is kept in
`src/content.js`; no story text has been written.

## Develop

```sh
npm install
npm run dev
```

Run `npm test` for the focused unit tests and `npm run build` to create the
production site in `dist/`.

## Audio

Add the supplied music file at `public/audio/christmas.mp3`. Playback starts
only after the opening button is pressed. The mute control remains available
after the story opens.

## Deploy to Vercel

Import the repository into Vercel. The project uses `npm run build` and serves
the `dist/` directory, as configured in `vercel.json`.
