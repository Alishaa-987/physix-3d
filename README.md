# FSc Class 11 Physics 3D — Interactive Textbook & Practical Lab

An interactive, mobile-friendly **3D Physics Visualization Suite** built for **FSc Part 1 (Class 11) Punjab Curriculum & Textbook Board (PCTB / PTB)** students. Every experiment is designed to look and behave like the **printed textbook diagram brought to life in 3D**—clean `#faf8f3` textbook-paper backdrop, straight-on book framing, live color-coded equations, and **Predict → Test → Verify** learning prompts.

---

## 1. What We Built (6 Interactive 3D Experiments)

Switch between all 6 experiments anytime from the top-bar dropdown (`src/components/ExperimentSwitcher.tsx`):

| # | Experiment | Core Physics & Textbook Visuals | Key Files |
| --- | --- | --- | --- |
| **1** | **Classification of Solids** | Orbitable 3D atomic/molecular structures for **Crystalline** (`NaCl` 4×4×4 lattice + highlighted Unit Cell), **Amorphous** (disordered glass network), and **Polymeric** (long intertwined monomer chains + Crystallite region). Live **Temperature (`25–1050 °C`)** slider + **Heating Curve SVG** showing the sharp melting plateau (`Tₘ = 801 °C`) vs. gradual softening. | [solidsPhysics.ts](src/physics/solidsPhysics.ts)<br>[buildSolidsScene.ts](src/three/buildSolidsScene.ts)<br>[SolidsLab.tsx](src/components/SolidsLab.tsx) |
| **2** | **Bernoulli's Equation (Fig. 5.17)** | Rising tapered borosilicate glass pipe (`End 1 → End 2`), true arc-length (`s`) and cumulative-volume (`∫ πr² ds`) streamline flow obeying Continuity (`A₁v₁ = A₂v₂`), equal-volume fluid slices (`Δx₁`, `Δx₂`), force arrows (`F₁ = P₁A₁`, `F₂ = P₂A₂`), height guides (`h₁`, `h₂`), optional pressure standpipes, and live Work–Energy proof. | [bernoulliPhysics.ts](src/physics/bernoulliPhysics.ts)<br>[buildBernoulliScene.ts](src/three/buildBernoulliScene.ts)<br>[BernoulliLab.tsx](src/components/BernoulliLab.tsx) |
| **3** | **Venturi Relation (`Δh`)** | Symmetrical horizontal Venturi meter (`Wide A₁ → Throat A₂ → Wide`) with two vertical glass manometer tubes, etched graduations, double-headed `Δh` guide, accelerating tracer capsules, and live HUD for `P₁ − P₂ = ½ρ(v₂² − v₁²)` and `ΔP = ρgΔh`. | [venturiPhysics.ts](src/physics/venturiPhysics.ts)<br>[buildVenturiScene.ts](src/three/buildVenturiScene.ts)<br>[VenturiLab.tsx](src/components/VenturiLab.tsx) |
| **4** | **Torricelli's Theorem** | Open-top cylindrical glass tank filled to `h₁`, side orifice at `h₂`, animated parabolic water jet (`x = v₂t`, `y = h₂ − ½gt²`), ground range bracket `R`, optional symmetric-hole trajectory (`h₁ − h₂`), and live HUD for `v₂ = √(2g(h₁ − h₂))`. | [torricelliPhysics.ts](src/physics/torricelliPhysics.ts)<br>[buildTorricelliScene.ts](src/three/buildTorricelliScene.ts)<br>[TorricelliLab.tsx](src/components/TorricelliLab.tsx) |
| **5** | **Archimedes' Principle of Floatation** | Transparent **Eureka / Overflow tank** filled to the spout, animated parabolic spilling water & droplets into a catch beaker on a **live digital weighing scale** (`g` and `N`), sliders for `ρ_obj` and `ρ_fluid`, live 3D force arrows (`W` down, `F_b` up), and `F_b = ρ_fluid · V_displaced · g` HUD. | [archimedesPhysics.ts](src/physics/archimedesPhysics.ts)<br>[buildArchimedesScene.ts](src/three/buildArchimedesScene.ts)<br>[ArchimedesLab.tsx](src/components/ArchimedesLab.tsx) |
| **6** | **Searle's Apparatus (Young's Modulus `Y`)** | Twin parallel wires (`RS` & `PQ`), chamfered brass Frames B & A, borosilicate **Spirit Level** with gliding bubble, draggable 3D **Micrometer Screw** (`10–0–10 mm` pitch + `100`-division drum, `L.C. = 0.01 mm`), `1.0 kg` dead weight, `0.5 kg` slotted discs, **Screw Gauge modal** for `d`, and loading/unloading `m–Δl` graph. | [searlePhysics.ts](src/physics/searlePhysics.ts)<br>[buildSearleScene.ts](src/three/buildSearleScene.ts)<br>[App.tsx](src/App.tsx) |

---

## 2. How We Built It

- **3D Rendering Engine (`Three.js` + WebGL):**
  - Uses `OrbitControls` for smooth touch/mouse orbit & zoom, `PMREMGenerator` + `RoomEnvironment` for studio reflections on brass, steel, and glass (zero external HDRI downloads), and `ACESFilmicToneMapping`.
  - **Custom Procedural Geometry:** Chamfered brass frames (`ExtrudeGeometry`), radially slotted `0.5 kg` weight discs, variable-radius lofted pipes parameterized by true arc-length, and Frenet-frame streamlines.
- **Procedural PBR & Scale Textures (`src/three/textures.ts`):**
  - High-resolution HTML5 Canvas textures for brushed brass, hammer-tone cast iron, diamond knurling, wooden meter rules, and razor-sharp `10–0–10 mm` / `100`-division micrometer scales.
- **Deterministic Textbook Physics (`src/physics/*.ts`):**
  - All solvers use standard Pakistani board constants (`g = 9.8 m/s²`, SI units) with analytical equations—never generic game-engine approximations.
- **Frontend & Mobile UI (`React 19` + `TypeScript` + `Vite`):**
  - Desktop right-hand inspector panel that collapses into a touch-friendly **mobile bottom drawer** on phones (`<= 900px`), plus synthesized **Web Audio API** sound cues (`src/three/audio.ts`) with zero external audio files.
- **Open-Source Parametric CAD (`cad/`):**
  - [searle_apparatus.py](cad/searle_apparatus.py) and [bernoulli_pipe.py](cad/bernoulli_pipe.py) use **`build123d`** (OpenCASCADE) to export real B-Rep `.STEP` and `.STL` engineering solids.

---

## 3. Running Locally

```bash
npm install
npm run dev
```

- Open the printed **Local** URL on your PC (e.g., `http://localhost:5173/` or `5174/`).
- Open the **Network** URL on any phone connected to the same Wi-Fi to test mobile touch controls.

### Production Build

```bash
npm run build
npm run preview
```

---

## 4. What Can Be Improved Further

1. **Code-Splitting & Faster Mobile First Load:**
   - Currently `three` and all 6 lab scenes bundle into one ~985 kB JS chunk. Using `React.lazy()` + `Suspense` per experiment and `manualChunks` in `vite.config.ts` will cut initial mobile load time by 50%+.
2. **Offline PWA Support (`vite-plugin-pwa`):**
   - Caching the app shell and Google Fonts locally lets Pakistani FSc students run every 3D practical offline in college labs or on low-data mobile connections.
3. **Bilingual English / Urdu Textbook Toggle:**
   - Adding an optional Urdu terminology toggle (e.g., *برنولی کی مساوات*, *قلمی اور غیر قلمی ٹھوس*) and Urdu voiceover hints would make it even more accessible across Punjab board schools.
4. **Interactive Viva & Exam Quiz Mode:**
   - Add a 3-question board-exam *Viva Voce* check at the end of each experiment (e.g., *"Why is a reference wire used in Searle's apparatus?"*, *"At what hole height `h₂` is Torricelli range maximum?"*) with instant explanations.
5. **Expand Open-Source CAD Exports (`cad/`):**
   - Add `build123d` `.STEP`/`.STL` generator scripts for the Venturi meter, Eureka tank, and NaCl unit cell so teachers can 3D-print physical classroom demos directly from the same dimensions.
6. **Remaining Class 11 Practicals & Chapters:**
   - Extend the suite with **Chapter 7 (Oscillations)** practicals (*Simple Pendulum `L–T²`*, *Mass-Spring SHM*) and **Chapter 9/10 (Optics)** (*Spectrometer*, *Young's Double Slit*).
