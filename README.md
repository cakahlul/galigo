![GaliGo! — Gali. Angkat. Bangun!](docs/banner.png)

# GaliGo! 🚧

Help Gogo turn a construction yard into a neighborhood. Five vehicle stories lead to **Rumah Kita**, where all five machines build a house together.

![GaliGo story menu with saved progress](docs/stories.png)

## Play

Choose **Mulai baru** to start or **Lanjutkan** to resume the last completed job. Walk by tapping the ground, then tap the machine with the green ring. The yellow picture selects the same machine.

Drag right and hold to drive. Steer by sliding up or down, and release to brake. At the site, drag in the direction shown. A tap repeats the spoken instruction. You can use several shorter drags. For the water truck, keep your finger down and sweep across the whole bed.

| Story | Machine | Three stars | Drag |
| --- | --- | --- | --- |
| Kolam Bebek | Excavator | Pond edge, center, water channel | Left |
| Jalan Baru | Dump truck | Sand, gravel, rocks | Up |
| Jalan Rata | Bulldozer | Start, middle, end of the path | Right |
| Kebun Gogo | Water truck | Flowers, carrots, apple trees | Left and right |
| Menara Lampu | Crane | Base, tower, light | Down |
| Rumah Kita | All five | Prepare the site, grade and dampen the fill, assemble the house | Follow each arrow |

Three stars unlock the next story. The final crane lowers the foundation, walls and roof in separate lifts. After the celebration, choose **Main lagi** to start over or **Lihat rumah** to see the finished house. Tap the scene to reopen the celebration.

The round arrow resets the journey after confirmation. The house button leaves a job and the menu button returns to the start screen. Progress saves on this browser after each completed task. Earlier free-play saves are kept separately. Their sound settings carry over.

## Bahasa Indonesia

Indonesian prompts and praise play through Web Audio. The speaker switches voices and effects, the music note switches the soundtrack, and the hard hat honks. No installed speech voice, account or paid API is needed. Music softens during speech.

The original Indonesian prompts were synthesized offline with [Piper news_tts](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), trained on the [Indonesian speech corpus](https://github.com/s-sakti/data_indsp_news_tts). The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The clips in `public/voice` are supplied under those same terms for noncommercial use. Pitch, timing and volume were adjusted.

## Under the hood

Three.js renders the yard with WebGL 2. Motion uses a fixed 60 Hz simulation. Player input controls the speed and direction of the drive and the target position of guided machine joints. Cannon-es handles material collisions, water particles and suspended loads. The game remembers where the truck deposited each load for the bulldozer. The house uses prefabricated sections. Grading and compaction are simplified for play.

## Run and deploy

Use Node.js 22 or newer. Run `npm ci` and `npm run dev`. For Vercel, import this repository with the Vite preset. Build with `npm run build` and serve `dist`. No environment variables required.

## Verify

Run `node tests/physics.js` for collision and frame independence checks. For the browser smoke test, install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`. Run `npm run build && npx vite preview`, then `node tests/smoke.cjs` in another terminal.

The smoke test follows all 22 tasks by default. For a shorter run, use `STEP=19 END=22 node tests/smoke.cjs` for house assembly and restart. Use `WEBKIT=1` with Playwright WebKit installed to test that engine.
