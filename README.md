# Physix 3D

Physix 3D is a browser-based collection of interactive 3D physics demonstrations for FSc/Class 11 topics. Choose an experiment from the selector in the app, change its controls, and see the scene and calculated values update together.

The project contains six demonstrations:

1. **Classification of solids** — Explore crystalline, amorphous, and polymeric structures. Change temperature to see the model's phase/order indicators and heating curve.
2. **Bernoulli's equation** — Explore flow through a pipe that changes diameter and height. The app calculates pressure and velocity terms and can show flow markers, force vectors, and pressure standpipes.
3. **Venturi relation** — Explore flow through a constricted pipe and its two manometer columns. Adjust the fluid, pipe radii, inlet speed, and inlet pressure; inspect the resulting pressure difference and height difference.
4. **Torricelli's theorem** — Change the water level and orifice height to see the efflux speed and jet range. An optional second trajectory compares holes at complementary heights.
5. **Archimedes' principle** — Change the object and fluid densities and object volume to explore floating, sinking, and neutral buoyancy, with displacement and force indicators.
6. **Searle's apparatus** — Explore wire extension under load. Select a wire material and dimensions, add or remove weights, operate the micrometer, record loading/unloading readings, and view the observation table, load-extension graph, and Young's modulus calculation.

The fluid and solids demonstrations include in-app explanations or derivations, and several include guided prediction prompts. These are interactive teaching models; they are not substitutes for taking measurements in a physical laboratory.

## Learning modes

Choose an experiment to see a short illustrated explanation in English and Roman Urdu. Start experiment opens Explore without a quiz lock. Challenge mode is optional until it is selected. From that moment the student is bound to the challenge, must submit all eight questions, and must save a plain-language “What did you learn?” reflection before leaving. Returning students with missed concepts get a focused retest.

- **Explore** lets you type a value or drag a slider. The units and results update with the model. Listen reads the current result using the browser's English speech synthesis. Changing the result stops the old explanation.
- **Inspect** lets you tap a part or choose it from a list. One label follows the selected part. The panel opens in English and offers a Roman Urdu switch, with formulas available under Textbook note. Change the sample in Explore to inspect another solid.
- **Walkthrough** has six scenes. Switch the voice between English and Urdu, pause, reset, seek, mute or turn on captions. Both the English and Roman Urdu explanations stay visible when paused. Try these settings applies the displayed setup to Explore.
- **Challenge** runs the live 3D apparatus. Students compare setups or change the parameters themselves, then submit all their answers together. The final review shows the score, each answer and its explanation, followed by the mandatory Notebook reflection. Each correct answer is worth 10 points.

Open the optional Mistake Book in Notebook to see missed concepts and practise them on the next visit. The saved learning reflection remains with the experiment in Notebook. Progress, notes, and mistakes stay in the browser's local storage. Reloading resumes an unfinished challenge. This is an in-app learning rule. It does not prevent closing the browser, and clearing site data removes progress.

Each experiment has two synchronized MP4s, a preview image and English and Roman Urdu WebVTT files in `public/walkthroughs`. The English recordings use Windows speech synthesis. The Urdu recordings use the [Fasih Urdu voice](https://huggingface.co/IhorShevchuk/piper-voice-ur-fasih) with Piper. Keep the chapter start times and lab presets in `src/learning/chapters.json` in sync with the films. Playback does not require any voice software on the student's device.

The original explanations and examples in `src/learning/parts.ts` follow [Physics 11, Chapter 5, Solids and Fluid Dynamics](https://bisegujranwalaresult.pk/wp-content/uploads/textbooks/class-11-physics.pdf#page=105). The notes also explain features specific to these models, such as the digital balance.

## Chapter 5 derivation studio

Open `/derivations` to work through the textbook derivations on a whiteboard. The studio includes the Chapter 5 sequence for solid classification, stress/strain and elastic constants, strain energy, Archimedes floatation, rate of flow, continuity, Bernoulli/Venturi flow, Torricelli's theorem, Stokes' law and terminal velocity. Each lesson keeps the complete algebra visible, highlights the current line, and uses a small synchronized apparatus preview.

## Run the web app

### Requirements

- Node.js and npm
- A modern browser with WebGL enabled for the 3D scenes

### Development

From the project directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The development server is configured to listen on the network as well, so another device on the same network can open the displayed network URL.

### Production build and preview

```bash
npm run build
npm run preview
```

`npm run build` runs the TypeScript project build and then creates the production site in `dist/`. `npm run preview` serves that built site locally.

## How the project is built

- **React and TypeScript** provide the app and experiment controls.
- **Vite** runs the development server and builds the frontend.
- **Three.js** renders the experiment scenes in the browser. React components pass updated settings to each scene controller; the controllers manage rendering, camera presets, animations, and scene updates.
- The physics calculations are separate TypeScript modules. Each lab uses its calculation module to derive the values displayed in its controls and overlays.
- CSS and HTML overlays provide the panels, labels, formulas, graphs, and responsive layout around the WebGL scene.
- The Searle lab can play synthesized sound cues with the browser's Web Audio API.
- The web app has no backend service configured in this repository; the interactive calculations run in the browser.

## Project layout

```text
src/
  App.tsx                 Selects and displays the active experiment
  components/             Lab interfaces, controls, tables, dialogs, and textbook UI
  config/                 Environment-derived runtime configuration
  fieldbook/              Routes, study pages, notebook, and presentation shell
  learning/               Challenge business rules, reflections, and learning modes
  lib/api/                Typed, reusable HTTP client boundary
  lib/storage/            Safe browser-storage helpers
  physics/                Calculations and result types for each experiment
  three/                  Three.js scene controllers, geometry, and textures
docs/                     Architecture and state-flow documentation
cad/
  bernoulli_pipe.py       Parametric Bernoulli pipe CAD model
  searle_apparatus.py     Parametric Searle apparatus CAD model
index.html                Web app entry point
package.json              Dependencies and npm scripts
vite.config.ts            Vite configuration
```

The experiment selector is defined in `src/components/ExperimentSwitcher.tsx`; the selected lab is rendered by `src/App.tsx`. Each experiment's React interface and physics module share a name (for example, `VenturiLab.tsx` and `venturiPhysics.ts`). Its Three.js scene builder is in `src/three/`.

## CAD models

The two Python scripts use `build123d` to create CAD solids and export STEP and STL files. They are separate from the web app and are not needed to run it.

Install Python and `build123d` in your Python environment, then run either script from the project root:

```bash
python cad/bernoulli_pipe.py
python cad/searle_apparatus.py
```

Each script creates `cad/out/` if needed and writes its STEP and STL exports there. The Searle script exports the apparatus parts; the Bernoulli script exports the pipe model.

## Main code areas

- `src/components/` — Experiment interfaces and reusable panels such as the observation table and micrometer dialog.
- `src/physics/` — Calculation functions, input/result types, and experiment constants.
- `src/three/` — Three.js scenes and shared visual/audio helpers.
- `cad/` — Optional Python CAD generators for physical model exports.

The formulas, constants, and visual assumptions are implemented in the corresponding files under `src/physics/` and `src/three/`. Consult those modules when using the app for coursework or comparing its simplified model with a physical experiment.

See [`docs/architecture.md`](docs/architecture.md) for the state boundaries, challenge lifecycle, environment variables, and API conventions. Copy `.env.example` to `.env.local` when a deployment needs a custom API or textbook URL.
