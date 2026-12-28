[![GaliGo! — Gali. Angkat. Bangun! Main sekarang](docs/banner.png)](https://galigo-gg.vercel.app/)

<p align="center">
  <strong><a href="https://galigo-gg.vercel.app/">Play GaliGo!</a></strong> &nbsp; • &nbsp;
  <a href="#meet-the-crew">Meet the crew</a> &nbsp; • &nbsp;
  <a href="#play-together">Play together</a> &nbsp; • &nbsp;
  <a href="#run-locally">Run locally</a>
</p>

# GaliGo! | Gali. Angkat. Bangun!

**Dig a pond for a duck. Help a garden grow. Build a home with Gogo.**

GaliGo! is a 3D construction game for little hands. Your child drives the machines, moves real loads of loose stones, and hears encouragement in Bahasa Indonesia. Start with one finger and an excavator.

## Meet the crew

![The six stories in order, from Kolam Bebek to Rumah Kita](docs/route.png)

Each story has **three stars**. Fill all three to unlock the next machine. After five stories, the whole crew comes together for **Rumah Kita**.

| Story | What you build | How to move |
| --- | --- | --- |
| **01 · Kolam Bebek** | Dig the pond edge, center and channel for the duck. | Drag the excavator bucket left. |
| **02 · Jalan Baru** | Deliver sand, gravel and stone for the path. | Drag up to tip the truck bed. |
| **03 · Jalan Rata** | Spread the loads you delivered along the path. | Push the bulldozer right. |
| **04 · Kebun Gogo** | Grow flowers, carrots and apple trees. | Sweep the water jet from side to side. |
| **05 · Menara Lampu** | Stack the base, tower and light by the pond. | Drag down to lower the crane cable. |
| **06 · Rumah Kita** | Prepare the site, grade the fill, then lower the foundation, walls and roof. | Switch machines as the build progresses. |

## Play together

| Drive to the site | Take the controls |
| :---: | :---: |
| ![Driving the yellow excavator along the marked road](docs/drive.png) | ![Excavator bucket over the pond with the left drag cue](docs/dig.png) |
| Drag right and hold. Slide up or down to steer. Release to brake. | Follow the gold arrow. Short drags work too. Tap to hear the instruction again. |

**First visit?** [Open GaliGo!](https://galigo-gg.vercel.app/) in landscape and choose **Mulai baru**. Tap the ground to walk. The green ring shows which machine to visit. Its matching yellow button works too.

**Coming back?** Choose **Lanjutkan**. The browser saves progress after each job. The house button leaves a job, the grid opens the menu, and the round arrow asks before resetting. Earlier free-play saves stay separate.

**Finished the house?** Watch all five machines dance. Choose **Lihat rumah** to admire the build or **Main lagi** for another adventure.

## Listen for Gogo

> “Hebat! Teruskan!” — Great job! Keep going!

Indonesian instructions and praise come with the game. Music softens when Gogo speaks. The speaker controls voices and effects, the note controls music, and the hard hat honks. If the browser waits for a gesture, a small play badge appears on the audio controls. Tap to begin.

## Run locally

Use Node.js 22 or newer and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

For Vercel, import this repository with the **Vite** preset. Build with `npm run build` and serve `dist`. No environment variables, database or audio service required.

<details>
<summary><strong>How the machines work</strong></summary>

Three.js renders the yard. Cannon-es runs a fixed 60 Hz simulation for material collisions, water particles and suspended loads. Finger movement controls the drive and guided machine joints. The game remembers where the truck deposited each load for the bulldozer. Grading and compaction are simplified for play.

</details>

<details>
<summary><strong>Test the game</strong></summary>

Run `node tests/physics.js` to check steering and all 22 jobs at different drag speeds.

For browser checks, install Playwright with `npm install --no-save playwright` and `npx playwright install chromium`. Start `npm run build && npx vite preview`, then run these in another terminal.

```sh
node tests/audio.cjs
node tests/smoke.cjs
```

For a shorter run, use `STEP=19 END=22 node tests/smoke.cjs` to test house assembly and restart. Set `WEBKIT=1` with Playwright WebKit installed to test that engine.

</details>

## Voice credits

The original Indonesian prompts were synthesized offline with [Piper news_tts](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), trained on the [Indonesian speech corpus](https://github.com/s-sakti/data_indsp_news_tts). The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The clips in `public/voice` are supplied under those same terms for noncommercial use. Pitch, timing and volume were adjusted.
