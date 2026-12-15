# 3D Gravity Sandbox

This Vite workspace uses the supplied browser-based 3D gravity sandbox directly as its root app. The simulation includes 3D Newtonian gravity with an RK4 integrator, collision modes, orbital presets, editable bodies, trails, diagnostics, Three.js rendering, and optional GLTF/texture loading.

## Run

- `npm install` installs dependencies.
- `npm run dev` starts the Vite development server; the root page opens the existing sandbox.
- `npm test` runs the smoke tests.
- `npm run build` builds both the root entry and the standalone sandbox page.
- `npm run preview` serves the production build locally.

The app is served from `index.html`, so its URL is stable and works at the site root without URL-encoding the former parentheses-containing filename. That old HTML URL remains as a redirect for compatibility. Three.js imports are resolved from npm by Vite. The `src/physics/`, `src/render/`, and `src/ui/` directories are reserved for future incremental modularization so existing functionality is not lost during the migration.
