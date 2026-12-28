![GaliGo! — Gali. Angkat. Bangun!](docs/banner.png)

# GaliGo! 🚧

Help Gogo build a house in a 3D construction yard. Five machines, fifteen tasks and five deliveries. Indonesian voice prompts guide each job.

![Gogo in the construction yard surrounded by five machines](docs/yard.png)

## Play

1. Tap open ground to walk. Tap a parked vehicle or its picture to walk over and start work.
2. Drag the scene or tap the green button to complete one step. Tap the action word to hear the instruction again. The home button takes you back to the yard.
3. After three steps, Gogo carries a parcel. Tap the house site or **Antar ke rumah** to deliver it. Each different machine adds a star and a new part of the house.
4. Look for orange parking spots to find unfinished jobs. Green spots stay open for replay.

| Vehicle | Action |
| --- | --- |
| Ekskavator | Scoop and release loose stones |
| Truk jungkit | Tip the bed and watch rocks tumble |
| Derek | Hoist a swinging load |
| Bulldozer | Push through a brick wall |
| Truk air | Knock over blocks with a water jet |

Music and speech have separate switches. The speaker controls voices and effects. The hard hat honks. This browser saves stars, pending deliveries and audio settings.

## Bahasa Indonesia

The game plays 19 bundled Indonesian speech clips through Web Audio. No installed voice, account or paid API is needed. Music softens during speech.

The original Indonesian prompts were synthesized offline with [Piper news_tts](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), trained on the [Indonesian speech corpus](https://github.com/s-sakti/data_indsp_news_tts). The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The clips in `public/voice` are supplied under those same terms for noncommercial use. Pitch, timing and volume were adjusted.

## Under the hood

Three.js renders the yard with WebGL 2. Cannon-es simulates all five activities at 60 Hz. The excavator bucket, truck bed and blade push rigid bodies. A distance constraint suspends the crane load. The hose fires a stream of small collision particles. Machine joints follow guided paths so one finger can operate them. The camera follows the action with damping and reacts to impacts. Reduced motion disables camera movement and star bursts.

## Run and deploy

Use Node.js 22 or newer. Run `npm ci` and `npm run dev`. For Vercel, import this repository with the Vite preset. Build with `npm run build` and serve `dist`. No environment variables required.

## Verify

Run `node tests/physics.js` for collision and frame independence checks. For the browser smoke test, install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`. Run `npm run build && npx vite preview`, then `node tests/smoke.cjs` in another terminal.
