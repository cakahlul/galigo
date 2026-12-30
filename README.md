[![GaliGo! • Gali, angkat, bangun! A yellow excavator loads a dump truck.](public/galigo.jpg)](https://galigo-gg.vercel.app/)

<p align="center">
  <strong><a href="https://galigo-gg.vercel.app/">Play GaliGo!</a></strong> ·
  <a href="#take-the-controls">Controls</a> ·
  <a href="#kota-gogo">Stories</a> ·
  <a href="#run-locally">Run locally</a>
</p>

# GaliGo! • Dunia Alat Berat

**A 3D construction playground for kids, entirely in Bahasa Indonesia.**

The excavator starts digging as soon as the game opens. Watch the dump truck reverse under the bucket, catch the sand and tip it out. The bulldozer rolls in to spread that same pile into a road.

![The working excavator, dump truck and five machine controls](docs/alat-berat.jpg)

## Take the controls

| Your child wants to… | Try this |
| --- | --- |
| Watch a favorite machine | Tap its picture. The job repeats until you switch. |
| See the whole crew | Tap **Semua** to cycle through ten jobs with the excavator, dump truck, bulldozer, water truck and crane. |
| Work the machine | Drag it in the arrow’s direction. Tap for Gogo’s help. |
| Pause or resume | Tap **Ⅱ** or **▶**. With reduced motion enabled, tap **▶** to start. |
| Make some noise | Tap the smiling excavator logo to honk. |

Watching the machines leaves saved stories untouched. Choose **Kota Gogo** for projects, **Main bebas** to play in the sand, or **Balap** for a [truck race](#rali-bintang).

## Kota Gogo

Dig a pond for a duck, build a bridge for an elephant, or uncover dinosaur bones. The town has **9 stories, 31 jobs and 27 stars**. Gogo talks children through each job in Indonesian.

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
| ![Driving the yellow excavator along the marked road](docs/drive.png) | ![Excavator uncovering dinosaur bones in Taman Dino](docs/fossils.png) |
| Drag the machine right and hold. Slide up or down to steer. Release to brake. | Drag the tool in the direction shown. Tap the machine for help. |

**First visit?** [Open GaliGo!](https://galigo-gg.vercel.app/) in landscape and choose **Kota Gogo** then **Mulai baru**. Tap the ground to walk. The green ring shows which machine to visit. Tap the machine itself. After five idle seconds a hand shows where to start. It disappears when you touch the machine.

**Coming back?** Open **Kota Gogo** and choose **Lanjutkan**. The browser saves progress after each job. The house button leaves a job. The grid opens town. The round arrow asks before resetting. Tap an animal project in town to resume it. Clearing browser storage removes saved progress.

**Finished the house?** Watch all five machines dance. Choose **Kota Gogo** to return to town with your stars, **Lihat rumah** to admire the build, or **Main lagi** to reset progress.

## Learn about materials

Tap the picture in the top left during a job to hear Gogo explain the material in Indonesian. Compare sand with gravel, find leaf fragments in compost and watch the soil darken as it gets wet. Tap the machine to hear how the machine works and get help moving it.

The truck opens its tailgate to tip loose loads and lowers its bed before leaving. Fossils travel in a crate. A hoist lifts the crate from the stationary truck and sets it down gently.

## Rali Bintang

Tap **Balap** for an optional race. The truck drives forward on its own. Collect up to **36 stars** across four ramps and two bridges. Every third star gives a speed boost. At 3, 9 and 18 stars, a rabbit, a dinosaur and an elephant climb aboard. Star lanes change each run. The best score stays on this device.

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Steer | Tap an arrow for one lane, hold to keep turning, or drag across the road | Left and right arrows or A and D |
| Jump | Tap **Lompat** for high stars | Space or up arrow |
| Pause | Tap **Ⅱ** | Escape |

## Listen for Gogo

> “Hebat! Teruskan!” — Great job! Keep going!

Indonesian instructions and praise come with the game. Music softens when Gogo speaks. Use the speaker for voices and effects and the musical note for music. If the browser waits for a gesture, a small play badge appears on the audio controls. Tap to begin.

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

Run `node tests/physics.js` to check steering and all 31 jobs at different drag speeds. Run `node tests/rally.js` to check ramp landings, steering limits and a perfect run.

For browser checks, install Playwright with `npm install --no-save playwright` and `npx playwright install chromium`. Start `npm run build && npx vite preview`, then run these in another terminal.

```sh
node tests/machines.cjs
node tests/rally.cjs
node tests/audio.cjs
node tests/smoke.cjs
node tests/town.cjs
```

For a shorter run, use `STEP=19 END=22 node tests/smoke.cjs` to test house assembly and restart. The audio and smoke tests also support `WEBKIT=1` with Playwright WebKit installed. The town test uses Chromium.

</details>

## Voice credits

The Indonesian prompts and material lessons were synthesized offline with [Piper news_tts](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD), trained on the [Indonesian speech corpus](https://github.com/s-sakti/data_indsp_news_tts). The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The clips in `public/voice` are supplied under those same terms for noncommercial use. Pitch, timing and volume were adjusted.
