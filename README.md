# Millennium Bridge Explainer (9:16 Cel-Shaded Video)

Remotion project for rendering the 1080x1920 @ 30fps Millennium Bridge explainer video on GitHub Actions.

## Render on GitHub

1. Push this repository to GitHub (with `.github/workflows/render.yml` on `main`).
2. Open the **Actions** tab and run **Render Millennium Bridge Explainer** (or push to `main`).
3. Download the rendered `millennium-bridge.mp4` from the workflow run's **Artifacts** section.

## Render Locally

```bash
npm install
npm run build
```

## Optional Audio Track

To include voiceover, background music, or SFX, place your mixed track at `public/audio/mix.mp3` and mount `<Audio src={staticFile("audio/mix.mp3")} />` inside `src/MillenniumBridge.tsx`.
