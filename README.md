![GaliGo! — Gali. Angkat. Bangun!](docs/banner.png)

# GaliGo! 🚧

A 3D construction playground with Indonesian encouragement. Tip a truckload of rocks, knock down a wall and collect a gold star with each machine. Tap **Gogo**, the little hard hat, to honk.

![GaliGo gameplay with excavator, five machines and star collection](docs/play.png)

## Play

Pick a vehicle and tap the scene or green button. Drag to control how quickly the action unfolds. Release to let it finish. Each machine earns its own star. Everything stays playable after all five stars light up.

| Vehicle | Action |
| --- | --- |
| Ekskavator | Scoop and release loose stones |
| Truk jungkit | Tip the bed and watch rocks tumble |
| Derek | Hoist a swinging load |
| Bulldozer | Push through a brick wall |
| Truk air | Knock over blocks with a water jet |

Music and sound have separate switches. Stars, vehicle choice and audio settings stay in this browser. Speech uses the device's Indonesian voice when available. No account or paid audio service required.

## Under the hood

Three.js renders the yard with WebGL 2. Cannon-es simulates all five activities at 60 Hz. The excavator bucket, truck bed and blade push rigid bodies. A distance constraint suspends the crane load. The hose fires a stream of small collision particles. Machine joints follow guided paths so one finger can operate them. The camera follows the action with damping and reacts to impacts. Reduced motion disables camera movement and star bursts.

## Run and deploy

Use Node.js 22 or newer. Run `npm ci` and `npm run dev`. For Vercel, import this repository with the Vite preset. Build with `npm run build` and serve `dist`. No environment variables required.

## Verify

Run `node tests/physics.js` for collision and frame independence checks. For the browser smoke test, install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`. Run `npm run build && npx vite preview`, then `node tests/smoke.cjs` in another terminal.
