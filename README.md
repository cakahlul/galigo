# GaliGo!

Tap a vehicle, then tap the scene or green play button. Drag across the scene to move through an action. Music and sound can be switched independently. The last vehicle and audio preferences stay in localStorage.

Run `npm ci` and `npm run dev`. For Vercel import this repository using Vite defaults (`npm run build`, output `dist`). No environment variables or database required.

Requires WebGL 2. Use landscape orientation. Indonesian speech uses browser speech synthesis with id-ID. Availability and pronunciation depend on the installed voices. Effects use Web Audio and the original instrumental is bundled.

For the optional smoke test, install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`. Run `npm run build && npx vite preview`, then `node tests/smoke.cjs` in another terminal.
