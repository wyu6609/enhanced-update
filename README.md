# Enhanced Update

A separate Drafting Room edition of AutoSchema3D. The original site and release workflow remain independent.

**[Open Enhanced Update](https://wyu6609.github.io/enhanced-update/)**

# AutoSchema3D

Explore how **104 vehicles from 19 manufacturers** work in an interactive 3D viewer. See through the bodywork, separate mechanical assemblies, and follow the flow of power from an engine or battery to the wheels. AutoSchema3D runs in a desktop or mobile browser.

**[Open the showroom](https://wyu6609.github.io/enhanced-update/) · [Watch the Tesla Model S Plaid tour](https://wyu6609.github.io/AutoSchema3D/models/animation/en/)**

**[Current roadmap · Stabilization phases 1–5](docs/stabilization.md)**. Phase 1 focuses on loading speed and reliability. New vehicles are on hold while we improve the existing catalog.

## Compare three powertrains

| Open in 3D | What to look for |
| --- | --- |
| [Tesla Model Y Juniper](https://wyu6609.github.io/AutoSchema3D/juniper/exploded/) | Use X-ray to see where the battery pack sits relative to the front and rear drive units. |
| [Toyota RAV4 Hybrid](https://wyu6609.github.io/AutoSchema3D/rav4/exploded/) | Follow the connections between the gasoline engine, hybrid transaxle and electric drive. |
| [Lexus IS 500](https://wyu6609.github.io/AutoSchema3D/is500/exploded/) | Separate the naturally aspirated V8, automatic transmission and rear-wheel drivetrain. |

## Explore the viewer

- **Find a vehicle.** The showroom starts with the red Tesla Model S Plaid and remembers your last featured vehicle in that browser. Open **Vehicles** to search the catalog, filter by manufacturer and compare specifications.
- **Run a demonstration.** Open [Operating modes](docs/operating-modes.md) in 3D Explorer. Select a step in the power path to inspect its assembly, pause the motion, or replay the sequence.
- **Inspect an assembly.** Toggle **X-ray** to reassemble the car and see through the body at 75% transparency. Toggle it again to restore the exterior. Select a component to adjust transparency and separate its parts, or use **Explode** and **Assemble** on the full vehicle. Choose **Full car** to clear a component selection.
- **Try the exterior controls.** Change the paint or open **Doors and lights** on an assembled vehicle. **Driving lights** switches on the headlights and taillights. **High beams** extends the front beams while the taillights stay on. Available panels and controls vary by model.
- **Watch and listen.** Powertrain audio follows the tour or X-ray view. Tailpipe vapor appears while the combustion engine runs. In full vehicle view, full hybrids and plug-in hybrids alternate between engine charging and electric operation. Adjust **Vehicle sounds** in **Display settings** independently of narration.
- **Follow a narrated tour.** Choose English, Mandarin, Cantonese, Hindi or Bengali with synchronized captions. Share a direct link to a view or download an available MP4.

## About the project

AutoSchema3D is a beta educational project built with AI agents under human product direction. The models and animations illustrate how vehicle systems work. Geometry, motion and sounds are approximations and may differ from a specific production vehicle. Use manufacturer service documentation for repairs.

AutoSchema3D is independent of vehicle manufacturers. See the [model credits](#model-credits) and [third-party notices](public/THIRD-PARTY-NOTICES.txt).

## December vehicle collection

Nine new [vehicle and powertrain profiles](docs/collection-internals.md) include [guided tours in five languages](docs/collection-tours.md). All ten supplied cars use their [model-specific cabins](docs/collection-cabins.md). The WRX keeps its existing engine, transmission and tour. The [2017 Bugatti Chiron](https://wyu6609.github.io/AutoSchema3D/chiron/exploded/) joins the Divo with a two-tone body and a [guided W16 tour](https://wyu6609.github.io/AutoSchema3D/chiron/animation/en/). See the [body import and verification notes](docs/collection-bodies.md).

## Showroom artwork for contributors and agents

Use the BMW M5 G90 (`g90`) as the visual reference for every addition and revision. Start with real vehicle photographs of the correct generation, year and trim. Never use a Three.js capture, imported mesh, viewer screenshot or component thumbnail as production artwork or as the generation reference. Preserve approved artwork when updating geometry.

Create two matching transparent WebPs from the photo reference. Keep the whole car visible, facing left at a low front three-quarter angle. Match the paint, wheels, trim, proportions, lighting and soft contact shadow. Leave the corners transparent and omit text and backgrounds.

| Surface | Path under `public/showroom/` | Artwork |
| --- | --- | --- |
| Showroom | `hero/<id>.webp` | Detailed photoreal cutaway, 2:1. Keep the silhouette and reveal the actual powertrain layout and suspension selectively. |
| Loading preview | `hero/<id>-small.webp` | Resize the finished cutaway to 192 x 96. |
| All vehicles | `exterior/<id>.webp` | Intact studio exterior, 640 x 360. |
| Horizontal strip and vehicle picker | `strip/<id>.webp` | Resize the intact exterior onto a transparent 240 x 120 canvas without stretching or cropping. |

Check the cutaway against drivetrain references. For EVs show motors and the battery. For hybrids include both propulsion systems. Check the engine position on mid-engine and rear-engine cars. Compare the four files side by side against G90, then verify the showroom, horizontal strip and catalog on phone and desktop. Run `node --test tests/showroom.test.js` and `node tools/showroom-check.mjs <preview-url>` with Playwright and Chromium available.

`tools/imported-showroom.mjs` generates WebGL review images only in `dist-frames/showroom-review/`. Never copy these into production.

## Architecture

GitHub Pages serves the app. Your browser loads the selected vehicle, renders it in 3D and plays the narrated tour.

**[Open the interactive Browser Architecture Lab](https://wyu6609.github.io/AutoSchema3D/docs/architecture-guide.html)** - explore the request-to-pixels pipeline, React and Three.js integration, CPU/GPU/RAM, model caching, rendering loops, and cloud GPU streaming. Includes a live WebGL teaching demo based on the enhanced-update architecture. [Self-contained HTML source](https://github.com/wyu6609/AutoSchema3D/blob/main/public/docs/architecture-guide.html).

![GitHub Actions builds the site for GitHub Pages. React, Three.js and WebGL 2 run in the browser.](docs/architecture.svg)

## Local development

Use Node.js 22 or 24. GitHub Actions runs on Node.js 24.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. To run the test suite and preview a production build, use a second terminal.

```bash
npm test
npm run build
npm run preview
```

### Required CI checks and release workflow

The `main` branch is protected. Every change must be merged through a pull request with the required **CI - test and build** check passing against the current `main`. This includes maintainers and automated agents. No separate approving reviewer is required for solo development.

1. Create a feature branch from current `main` (use an isolated worktree for parallel changes).
2. Run `npm ci`, `npm test`, and `npm run build` locally before pushing.
3. Push the feature branch and open a pull request targeting `main`. GitHub Actions installs locked dependencies, runs the complete regression suite, and builds the proposed merge on Ubuntu with Node.js 24. Pull requests cannot publish to Pages.
4. Resolve all CI failures without removing coverage or bypassing protection. If `main` changes, update the branch and let its checks run again.
5. Merge only when the required check passes. The resulting `main` commit reruns the same checks before the Pages deployment; confirm the workflow succeeds and the live `revision.txt` matches the merged commit.

[View CI and deployment runs](https://github.com/wyu6609/enhanced-update/actions/workflows/pages.yml).

## Documentation

- [Detailed user and developer guide](docs/guide.md) - viewer controls, caching, film exports and source projects.
- [Modeling references](docs/directory-references.md) - published dimensions, specifications and assumptions.
- [Engineering studies](docs/references/) - vehicle-specific research and source notes.
- [Demo preview](docs/animation-demo.gif) - RAV4 powertrain and exploded animation.

## Model credits

### Blender source files

These cars use supplied Blender files. Their creators and licenses remain unverified. The source notes identify each input by filename and SHA-256.

| Vehicle and source notes | Blender file |
|---|---|
| [Bugatti Chiron](public/chiron/CREDITS.txt) | Bugatti_Chiron_full_model.blend |
| [Bugatti Divo](public/divo/CREDITS.txt) | Bugatti_Divo_full_model.blend |
| [Dodge Durango SRT Hellcat](public/durango/CREDITS.txt) | Dodge_Durango_Hellcat_full_model.blend |
| [Hyundai IONIQ 5 N](public/ioniq5n/CREDITS.txt) | Hyundai_Ioniq_5_N_full_model.blend |
| [Hyundai Veloster N](public/velostern/CREDITS.txt) | Hyundai_Veloster_N_full_model.blend |
| [Lamborghini Huracán STO](public/sto/CREDITS.txt) | Lamborghini_Huracan_STO_full_model.blend |
| [Mercedes-AMG GT 63 S 4-Door](public/gt63/CREDITS.txt) | Mercedes-Benz_AMG_GT_4-Door_full_model.blend |
| [Subaru WRX](public/wrx/CREDITS.txt) | Subaru_WRX_full_model.blend |
| [Toyota Camry TRD](public/camry/CREDITS.txt) | Toyota_Camry_TRD_full_model.blend |
| [Toyota GR GT](public/grgt/CREDITS.txt) | Toyota_GR_2026_full_model.blend |
| [Toyota GT86](public/gt86/CREDITS.txt) | Toyota_GT86_full_model.blend |

### Sketchfab sources

These Sketchfab models were adapted for AutoSchema3D. Changes include scaling, separating moving panels, adjusting materials and integrating mechanical assemblies. Each license link opens the corresponding attribution and modification notes. The same credits are available under **About AutoSchema3D**. The [IS 500 Ultimate Edition](docs/references/is500-ultimate.md) uses a second adaptation of DR1KING100K's IS 350, with a raised hood, extended nose, revised badges and a new lower rear valance.

| Original model | Creator | License and notes |
| --- | --- | --- |
| [2021 Honda Accord](https://sketchfab.com/3d-models/2021-honda-accord-e742636e46814de5af1568542e7c9bdb) | Ddiaz Design | [CC BY-NC-SA 4.0](public/accord/CREDITS.txt) |
| [2021 Porsche Taycan Turbo S Cross Turismo](https://sketchfab.com/3d-models/2021-porsche-taycan-turbo-s-cross-turismo-d5f64b488a9d4978b1665139935ed59e) | Ddiaz Design | [CC BY-NC-SA 4.0](public/taycanct/CREDITS.txt) |
| [2024 Nissan Altima](https://sketchfab.com/3d-models/2024-nissan-altima-911fb81fe0e9417ba486cbfeb4376f58) | DogeAvalon2006 | [Sketchfab Standard](public/altima/CREDITS.txt) |
| [Nissan GTR R34 Skyline - GT-R Skyline](https://sketchfab.com/3d-models/nissan-gtr-r34-skyline-gt-r-skyline-5eed440cfd094c5a8fdc9929eb43ab02) | Pooya_dh | [CC BY 4.0](public/r34/CREDITS.txt) |
| [Nissan GTR R35 Liberty Walk](https://sketchfab.com/3d-models/nissan-gtr-r35-liberty-walk-6c207e792ecf48039d1ebbb4fb8e51bb) | Jan Esch | [CC BY 4.0](public/r35/CREDITS.txt) |
| [2021 Nissan Sentra Sylphy ePower](https://sketchfab.com/3d-models/2021-nissan-sentra-sylphy-epower-92a9cabd5ae94cf1a745748652501307) | Ddiaz Design | [CC BY-NC-SA 4.0](public/sentra/CREDITS.md) |
| [2024 Ford Mustang GT](https://sketchfab.com/3d-models/2024-ford-mustang-gt-16f0753d26a04a089223f2d9107a777f) | Ddiaz Design | [CC BY-NC-SA 4.0](public/mustang/CREDITS.md) |
| [2021 Hyundai Elantra](https://sketchfab.com/3d-models/2021-hyundai-elantra-19ea8faf080140429e83fc6968fcfae1) | KOElkast1007 | [Sketchfab Standard](public/elantra/CREDITS.txt) |
| [2025 Honda CR-V 1.5 VTEC Turbo CVT](https://sketchfab.com/3d-models/2025-honda-cr-v-15-vtec-turbo-cvt-91c6673859444597bf006a0ef8570005) | Palma123 JAAT | [CC BY 4.0](public/crv/CREDITS.txt) |
| [Hyundai Sonata 2024 (SEL and Hybrid Blue)](https://sketchfab.com/3d-models/hyundai-sonata-2024-3fa9a81188344d53b7e2bb893082a3d7) | Nieve5677 | [CC BY 4.0](public/sonata/CREDITS.txt) |
| [Toyota Highlander 2020](https://sketchfab.com/3d-models/toyota-highlander-2020-ff144d062f244a3ebfae71bc2a41564b) | ItsDiyor | [CC BY 4.0](public/highlander/CREDITS.txt) |
| [Toyota Corolla 2020](https://sketchfab.com/3d-models/toyota-corolla-2020-6d7d34ee42734d1ab28a6b1f1c5fc4fc) | ItsDiyor | [CC BY 4.0](public/corolla/CREDITS.txt) |
| [2019 Ford Edge](https://sketchfab.com/3d-models/2019-ford-edge-6812586921b3418b816b4e7906a24b0c) | Nieve5677 | [CC BY 4.0](public/refined/CREDITS.txt) |
| [2020 Mazda 3 Hatchback](https://sketchfab.com/3d-models/2020-mazda-3-hatchback-a72de3f3c1604409a7e6fc6be9854c9d) | Ddiaz Design | [CC BY-NC-SA 4.0](public/refined/CREDITS.txt) |
| [2021 Ford Bronco 2-door](https://sketchfab.com/3d-models/2021-ford-bronco-2-door-98b8590146a8447da52a1fefce064f0b) | Ddiaz Design | [CC BY-NC-SA 4.0](public/refined/CREDITS.txt) |
| [2022 Ford Bronco](https://sketchfab.com/3d-models/2022-ford-bronco-9eda0b20a8454f7b936ac2a393d82e8f) | tonielpro520 | [CC BY 4.0](public/refined/CREDITS.txt) |
| [2022 BMW X6M Competition](https://sketchfab.com/3d-models/2022-bmw-x6m-competition-7e5665c023c24938bc06c2872ea30cc1) | Es-star kings | [CC BY 4.0](public/x6/CREDITS.txt) |
| [2022 Toyota GR86 - EU](https://sketchfab.com/3d-models/2022-toyota-gr86-eu-2724aadbf88b4706a26cf7d1b2332d0c) | Ddiaz Design | [CC BY-NC-SA 4.0](public/gr86/CREDITS.txt) |
| [BMW M3 Competition, modified](https://sketchfab.com/3d-models/bmw-m3-competition-641603169bfa4285a297a59883c653de) | VTX | [CC BY-NC-SA 4.0](public/m3/CREDITS.txt) |
| [Ford Everest Sport 2023](https://sketchfab.com/3d-models/ford-everest-sport-2023-c37bec0353a94f90a3acbe09ceb3aecf) | Asadawut.Kaewma | [CC BY 4.0](public/everest/CREDITS.txt) |
| [2019 Chevrolet Corvette ZR1](https://sketchfab.com/3d-models/2019-chevrolet-corvette-zr1-92b1b185b0d44847b0d099a787f8ed12) | Ddiaz Design | [CC BY 4.0](public/zr1/CREDITS.txt) |
| [2020 Mercedes-Benz G-Class AMG G 63](https://sketchfab.com/3d-models/2020-mercedes-benz-g-class-amg-g-63-64db1862be754722bbf4f23695bf06a5) | Ddiaz Design | [CC BY-NC-SA 4.0](public/g700/CREDITS.txt) |
| [2024 Hyundai Santa Fe](https://sketchfab.com/3d-models/2024-hyundai-santa-fe-a1ee29b80c844b13ba56ac7e28971a53) | KOElkast1007 | [Sketchfab Standard](public/santafe/CREDITS.txt) |
| [2019 Porsche 911 (991.2) GT3 RS Weissach Package](https://sketchfab.com/3d-models/2019-porsche-911-9912-gt3-rs-weissach-package-1ab438e7fc444fedb6f1ee255f21902a) | Ddiaz Design | [CC BY-NC-SA 4.0](public/gt3rs/CREDITS.txt) |
| [2021 Toyota GR Yaris](https://sketchfab.com/3d-models/2021-toyota-gr-yaris-98e6611ad034451982b6a9908c63fc47) | Ddiaz Design | [CC BY-NC-SA 4.0](public/gryaris/CREDITS.txt) |
| [2022 ABT Audi RS7-R](https://sketchfab.com/3d-models/2022-abt-audi-rs7-r-4d9818abd05e4d1aa0115c546a489340) | Ddiaz Design | [CC BY-NC-SA 4.0](public/rs7r/CREDITS.txt) |
| [2023 BMW M2 G87 Coupé](https://sketchfab.com/3d-models/2023-bmw-m2-g87-coupe-7a608716b25b4589a8cc323e9cbd1e8d) | Ddiaz Design | [CC BY-NC-SA 4.0](public/m2/CREDITS.txt) |
| [2023 Honda Civic Type R](https://sketchfab.com/3d-models/2023-honda-civic-type-r-8c9484184a2b4254aafd67418b8c18db) | Ddiaz Design | [CC BY-NC-SA 4.0](public/civictyper/CREDITS.txt) |
| [2023 Lexus GX 550 h Overtrail](https://sketchfab.com/3d-models/2023-lexus-gx-550-h-overtrail-2c8aadc8d0ea4ec180f758cd1361254b) | Ddiaz Design | [CC BY-NC-SA 4.0](public/gx550/CREDITS.txt) |
| [2023 Lexus LS 500h](https://sketchfab.com/3d-models/2023-lexus-ls-500h-457847960fd547f7b9e80d4ce6223283) | Ddiaz Design | [CC BY-NC-SA 4.0](public/ls500h/CREDITS.txt) |
| [2023 RAV4 Hybrid](https://sketchfab.com/3d-models/2023-toyota-rav4-hybrid-ed155ad0cb7d447085a519eaff9aa2df) | Ddiaz Design | [CC BY-NC-SA 4.0](public/rav4/CREDITS.txt) |
| [2023 RS3 Sedan Performance](https://sketchfab.com/3d-models/2023-audi-rs3-sedan-performance-baeb16a9d4234577a0a2ebea8a9e380e) | Ddiaz Design | [CC BY-NC-SA 4.0](public/rs3/CREDITS.txt) |
| [2023 Toyota bZ4X](https://sketchfab.com/3d-models/2023-toyota-bz4x-bae4423cff184f8ebf3a46a1ffaf064a) | Ddiaz Design | [CC BY-NC-SA 4.0](public/bz4x/CREDITS.txt) |
| [2024 BYD Seal](https://sketchfab.com/3d-models/2024-byd-seal-2e82d2aaaa3d47debf39b1160d3fe376) | Ddiaz Design | [CC BY-NC-SA 4.0](public/seal/CREDITS.txt) |
| [2024 BYD Yangwang U9](https://sketchfab.com/3d-models/2024-byd-yangwang-u9-9f9d82e405ca4382a1c9ff442f5862c2) | Ddiaz Design | [CC BY-NC-SA 4.0](public/u9/CREDITS.txt) |
| [2024 Chevrolet Captiva Premier XL](https://sketchfab.com/3d-models/2024-chevrolet-captiva-premier-xl-e951a6fb3c8640cf9090cb7974d080ad) | Ddiaz Design | [CC BY-NC-SA 4.0](public/captiva/CREDITS.txt) |
| [2024 Hyundai Elantra N](https://sketchfab.com/3d-models/2024-hyundai-elantra-n-4ba1b1b0eb844e318cc708ada1f2f51f) | Ddiaz Design | [CC BY-NC-SA 4.0](public/elantran/CREDITS.txt) |
| [2025 Camry Hybrid](https://sketchfab.com/3d-models/2025-toyota-camry-xv80-hybrid-53f8cbf2483940fba956f4e740a3a4ae) | Ddiaz Design | [CC BY-NC-SA 4.0](public/camryhybrid/CREDITS.txt) |
| [2025 Lexus NX 350h Sports Luxury](https://sketchfab.com/3d-models/2025-lexus-nx-350h-sports-luxury-6ec3585436b8434a89e0023d30b877d1) | Ddiaz Design | [CC BY-NC-SA 4.0](public/nx350h/CREDITS.txt) |
| [Kia K5 2025](https://sketchfab.com/3d-models/kia-k5-2025-1fa025db826442f18db0401757f5695a) | Doniyor 3D | [CC BY 4.0](public/k5/CREDITS.txt) |
| [Lexus IS350 F Sport](https://sketchfab.com/3d-models/lexus-is350-f-sport-ce476637a41348edb6a8ee3f9a632338) | DR1KING100K | [CC BY 4.0](public/is350/CREDITS.txt) |
| [M5 CS F90](https://sketchfab.com/3d-models/bmw-m5-cs-f90-8f74fb3420e24213aaeea33dc99450a3) | fvrenbld | [CC BY 4.0](public/f90/CREDITS.txt) |
| [Tesla Model S Plaid (2021)](https://sketchfab.com/3d-models/tesla-model-s-plaid-2021-1dc136976d8746deb1b90700bbd55232) | geyges | [Sketchfab Standard](public/models/CREDITS.txt) |
| [Tesla Model X Plaid (2021)](https://sketchfab.com/3d-models/tesla-model-x-plaid-2021-10e3e02cb14e40419e54151d2144c01a) | geyges | [Sketchfab Standard](public/modelx/CREDITS.txt) |
| [Honda Civic](https://sketchfab.com/3d-models/honda-civic-81317a396a1947d48fa17d1c1cb20108) | ItsDiyor | [CC BY 4.0](public/civic/CREDITS.txt) |
| [Toyota Camry 2020](https://sketchfab.com/3d-models/toyota-camry-2020-236a5a6e2fa6420fbdf641f4800cd544) | ItsDiyor | [CC BY 4.0](public/camry2020/CREDITS.txt) |
| [GR Supra](https://sketchfab.com/3d-models/toyota-gr-supra-371c9c1ded6440699b7c261c0fb82a2c) | J5nnym1r™ | [CC BY-NC 4.0](public/supra/CREDITS.txt) |
| [Tesla Model Y 2025](https://sketchfab.com/3d-models/tesla-model-y-2025-a66f7673a09d4fcb84d37111433f05a9) | joyemeng | [CC BY 4.0](public/juniper/CREDITS.txt) via [Visionless](https://vision-less.com/model-y?lang=en) |
| [Low Poly cars pack](https://sketchfab.com/3d-models/low-poly-cars-pack-1d942e1a2f564690a5d703fdc08657b3) | matisosanimation | [CC BY 4.0](public/THIRD-PARTY-NOTICES.txt) |
| [Honda Civic Type R FK8](https://sketchfab.com/3d-models/honda-civic-type-r-fk8-280996c1edbf4347a7d8b4bb69a0129f) | Nieve5677 | [CC BY 4.0](public/fk8/CREDITS.txt) |
| [Tesla Cybertruck 2025](https://sketchfab.com/3d-models/tesla-cybertruck-2025-0fe4980c8cbc441382bfb7d4cf9f092e) | Nieve5677 | [CC BY 4.0](public/cybertruck/CREDITS.txt) via [Visionless](https://vision-less.com/cybertruck?lang=en) |
| [Ford F150 Raptor](https://sketchfab.com/3d-models/ford-f150-raptor-5bde9684bf6d40e0902ee8e482ad1063) | Outlaw Games™ | [CC BY-NC 4.0](public/raptor/CREDITS.txt) |
| [2022 Toyota Sienna XSE](https://sketchfab.com/3d-models/2022-toyota-sienna-xse-ffaca377098d44c296fd0a1b3167c75f) | OUTPISTON | [CC BY-NC-SA 4.0](public/sienna/CREDITS.txt) |
| [2024 Tesla Model 3](https://sketchfab.com/3d-models/2024-tesla-model-3-fd22be415215453693d67e33aa7812d0) | RBLXSupercars | [CC BY 4.0](public/model3/CREDITS.txt) via [Visionless](https://vision-less.com/model-3?lang=en) |
| [Toyota 4 Runner 2025](https://sketchfab.com/3d-models/toyota-4-runner-2025-edb0feb6fa694be58358d5dad21c17b3) | teenlin3 | [CC BY 4.0](public/4runner/CREDITS.txt) |
| [Mercedes-AMG GT3 Red Bull Racing](https://sketchfab.com/3d-models/mercedes-amg-gt3-red-bull-racing-035f061cb6624effbc483d5f9b5ecaba) | VTX | [CC BY-NC-SA 4.0](public/amggt3/CREDITS.txt) |
| [Audi RS5](https://sketchfab.com/3d-models/audi-rs5-75d636ab26b1423ca61ffd0fd758fd0a) | WillisChiejina | [CC BY 4.0](public/rs5/CREDITS.txt) |
| [2023 Toyota GR Corolla](https://sketchfab.com/3d-models/2023-toyota-gr-corolla-204283fa663d4ccea7f3bdfd1ba6680e) | XENVOR creations | [CC BY 4.0](public/grcorolla/CREDITS.txt) |
