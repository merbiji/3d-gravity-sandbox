# 3D Gravity Sandbox (Orbitalis 3D)

An interactive, real-time **3D N-Body Astrodynamics & Gravitational Physics Sandbox** built with **Three.js** and a **4th-Order Runge-Kutta (RK4)** numerical integrator.

Explore orbital mechanics in full 3D space—grab and reposition celestial bodies mid-orbit, adjust initial state vectors on the fly, test elastic/inelastic collisions, load custom NASA `.glb`/`.gltf` 3D models onto planets, and monitor energy and angular momentum conservation drift in real time.

---

## Key Features

### Numerical Physics Engine (SI Units)
- **4th-Order Runge-Kutta (RK4) Integrator:** Solves coupled 3D Newtonian equations of motion using contiguous `Float64Array` state buffers (`[x, y, z, vx, vy, vz]`) with adaptive sub-stepping bounded by a configurable maximum step size ($h_{\max}$).
- **Live Conservation Telemetry:** Continuously computes and displays total kinetic energy ($K$), gravitational potential energy ($U$), total mechanical energy ($E = K + U$), linear momentum magnitude ($|\mathbf{p}|$), and 3D angular momentum magnitude ($|\mathbf{L}| = |\mathbf{r} \times \mathbf{p}|$) alongside percentage drift from initial conditions.
- **3D Collision Physics:** Switch seamlessly between **Inelastic Merge** (conserving mass and momentum), **3D Impulse Bounce** (configurable restitution), and **Off**.
- **Curated Orbital Presets:**
  - *Earth + Inclined 3D Satellite*
  - *Earth + Moon (3D Inclined Orbit)*
  - *Sun + Earth + Inclined Comet*
  - *Choreographed Figure-Eight (3-Body)*
  - *Binary Stars + Circumbinary Planet*
  - *Empty 3D Space*

### Interactive 3D Manipulation & Inspector
- **Grab & Reposition in 3D:** Click and drag any body directly in the 3D viewport along the orbital plane, or hold **`Shift`** while dragging to adjust vertical ($Z$-axis) elevation with live drop-line and orbital-plane target ring guides.
- **Live Parameter Inspector & Table:** Select any body in the viewport or state table to edit its **Mass**, **Radius**, **Position** ($x, y, z$), and **Velocity** ($v_x, v_y, v_z$) via direct numeric entry or hold-to-repeat stepper buttons.
- **NASA `.GLB`/`.GLTF` & Texture Pipeline:** Upload local NASA 3D models (`.glb`/`.gltf`) or equirectangular planet textures—automatically centered and normalized to match the target body's physical radius—or apply built-in procedural surfaces (Earth, Moon, Mars, Gas Giant, Glowing Star, Spacecraft).

---

## Controls & Shortcuts

| Input | Action |
| :--- | :--- |
| **Left-Click Body** | Select celestial body |
| **Left-Drag Body** | Move body across the horizontal ($X\text{–}Y$) plane |
| **Hold `Shift` + Drag Body** | Raise or lower body along the vertical ($Z$) axis |
| **Left-Drag Empty Space** | Orbit 3D camera (`Esc` or click empty space to unselect) |
| **Right-Drag** | Pan camera |
| **Scroll Wheel / `+` `-` Keys** | Zoom camera in and out |
| **`W` `A` `S` `D` / `Q` `E`** | Free-fly camera movement (`Shift` for 3× speed) |
| **`Space`** | Play / Pause simulation |
| **`[` / `]`** | Decrease / Increase time-warp speed |
| **`N` / `X`** | Add new body / Delete selected body |

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)

### Installation & Local Development
```bash
# Clone the repository
git clone https://github.com/merbiji/3d-gravity-sandbox.git
cd 3d-gravity-sandbox

# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

### Available Scripts
- `npm run dev` — Starts the Vite development server with hot module replacement.
- `npm run build` — Bundles and minifies the production application into `dist/`.
- `npm run preview` — Serves the production build locally for verification.
- `npm test` — Runs the test suite.

---

## Project Structure

```text
3d-gravity-sandbox/
├── index.html                 # Semantic page markup; no inline app code
├── package.json               # Vite + Three.js project configuration (v1.1.0)
└── src/
  ├── main.js                # Application bootstrap and animation loop
  ├── styles/main.css        # Theme, layout, controls, tables, and steppers
  ├── physics/
  │   ├── constants.js       # Physical constants and orbital presets
  │   ├── integrator.js       # Float64Array state, gravity, RK4, diagnostics
  │   └── collisions.js       # 3D merge and restitution-based bounce logic
  ├── render/
  │   ├── scene.js            # Three.js renderer, camera, lights, and guides
  │   ├── bodies.js           # Body visuals, surfaces, trails, and asset loading
  │   └── interaction.js      # Picking, dragging, and keyboard camera movement
  └── ui/
    ├── inspector.js        # Selected-body inspector and steppers
    ├── table.js            # Editable body list and input synchronization
    └── controls.js         # Presets, speed, zoom, and asset controls
```

The root `index.html` contains only the page structure and links to the stylesheet and ES module entry point. The modules use explicit callbacks to keep physics, rendering, and UI responsibilities navigable without changing the existing Vite dev/build workflow.

---

## Tech Stack
- **Rendering:** [Three.js](https://threejs.org/) (WebGL, `OrbitControls`, `GLTFLoader`, ACES Filmic Tone Mapping)
- **Physics & Math:** Custom 3D RK4 ODE Solver using `Float64Array` typed arrays
- **Tooling:** [Vite](https://vitejs.dev/) & Vanilla ES Modules