[![GaliGo! — Gali. Angkat. Bangun! Main sekarang](docs/banner.png)](https://galigo-gg.vercel.app/)

<p align="center">
  <strong><a href="https://galigo-gg.vercel.app/">Play GaliGo!</a></strong> &nbsp; • &nbsp;
  <a href="#meet-the-crew">Meet the crew</a> &nbsp; • &nbsp;
  <a href="#play-together">Play together</a> &nbsp; • &nbsp;
  <a href="#run-locally">Run locally</a>
</p>

# GaliGo! | Gali. Angkat. Bangun!

**Dig a pond for a duck, build a bridge for an elephant, or unearth a dinosaur.**

GaliGo! is a 3D construction game for little hands. Children can steer five machines through **9 stories and 31 jobs**, earn **27 stars**, or explore the sandbox at their own pace. Gogo gives spoken instructions and encouragement in Bahasa Indonesia.

## Meet the crew

![Gogo’s town with nine playable projects, weather and paint controls, and the sandbox button](docs/town.png)

Each story has **three stars**. Tap any project in the miniature town to play it, or follow the six-story route with **Mulai baru** and **Lanjutkan**. Completed projects stay in town. Choosing a different project keeps your place on the route.

| Story | What you build | How to move |
| --- | --- | --- |
| **01 · Kolam Bebek** | Dig, level the pond bed, then fill it with water. | Drag left, push right, then sweep. |
| **02 · Jalan Baru** | Dig the route, tip sand and spread it. | Drag left, up, then right. |
| **03 · Jalan Rata** | Tip gravel, grade it and wet the road. | Drag up, push right, then sweep. |
| **04 · Kebun Gogo** | Dig a garden, deliver compost and water the plants. | Drag left, drag up, then sweep. |
| **05 · Menara Lampu** | Deliver stone, level the base and lower the tower. | Drag up, right, then down. |
| **06 · Rumah Kita** | Prepare the site, grade the fill, then lower the foundation, walls and roof. | Switch machines as the build progresses. |
| **07 · Tolong Kelinci** | Dig out rocks, clear a path and fill the rabbit’s pool. | Drag left, push right, then sweep. |
| **08 · Jembatan Gajah** | Deliver stone, grade the bank and lower the elephant’s bridge. | Drag up, right, then down. |
| **09 · Taman Dino** | Uncover fossils, hoist their crate off the truck and attach the skull. | Drag left, up, then down. |

## Play together

**Main bebas** opens a sandbox. Tap or drag to dig for toys, pile sand, splash water, stack blocks and knock them over. The sandbox lasts until the page reloads.

Use the palette to change the truck, walls, roof and flowers. Tap the weather button for sun, rain or a night visit. The town remembers your choices on this device.

| Drive to the site | Take the controls |
| :---: | :---: |
| ![Driving the yellow excavator along the marked road](docs/drive.png) | ![Excavator lifting dinosaur bones beside the waiting dump truck](docs/fossils.png) |
| Drag the machine right and hold. Slide up or down to steer. Release to brake. | Drag the tool in the direction shown. Tap the machine for help. |

**First visit?** [Open GaliGo!](https://galigo-gg.vercel.app/) in landscape and choose **Mulai baru**. Tap the ground to walk. The green ring shows which machine to visit. Tap the machine itself. After five idle seconds a hand shows where to start. It disappears when you touch the machine.

**Coming back?** Choose **Lanjutkan**. The browser saves progress after each job. The house button leaves a job, the grid opens the menu, and the round arrow asks before resetting. Tap an animal project in town to resume it. Clearing browser storage removes saved progress.

**Finished the house?** Watch all five machines dance. Choose **Kota Gogo** to return to town with your stars, **Lihat rumah** to admire the build, or **Main lagi** to reset progress.

## Learn about materials

Tap the picture in the top left during a job to hear Gogo explain the material in Indonesian. Compare sand with gravel, find leaf fragments in compost and watch the soil darken as it gets wet. Tap the machine to hear how the machine works and get help moving it.

The truck opens its tailgate to tip loose loads and lowers its bed before leaving. Fossils travel in a crate. A hoist lifts the crate from the stationary truck and sets it down gently.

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

Three.js renders the town and work sites with textured terrain, reflective water, moving shadows and nighttime streetlights. Cannon-es runs a fixed 60 Hz simulation for material collisions, water particles and suspended loads. Finger movement controls the drive and guided machine joints. In Jalan Baru, the excavator guides sand into the truck bed. The game saves the dumped pile for the bulldozer. Grading and compaction are simplified for play.

</details>

<details>
<summary><strong>Test the game</strong></summary>

Run `node tests/physics.js` to check steering and all 31 jobs at different drag speeds.

For browser checks, install Playwright with `npm install --no-save playwright` and `npx playwright install chromium`. Start `npm run build && npx vite preview`, then run these in another terminal.

```sh
node tests/audio.cjs
node tests/smoke.cjs
node tests/town.cjs
```

For a shorter run, use `STEP=19 END=22 node tests/smoke.cjs` to test house assembly and restart. The audio and smoke tests also support `WEBKIT=1` with Playwright WebKit installed. The town test uses Chromium.

</details>

## Voice credits

The Indonesian prompts and material lessons were synthesized offline with [Piper news_tts](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), trained on the [Indonesian speech corpus](https://github.com/s-sakti/data_indsp_news_tts). The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The clips in `public/voice` are supplied under those same terms for noncommercial use. Pitch, timing and volume were adjusted.
