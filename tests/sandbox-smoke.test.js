import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

describe('3D gravity sandbox entry', () => {
  it('contains the simulation controls and 3D viewport', () => {
    expect(html).toContain('id="gl-canvas"');
    expect(html).toContain('id="play"');
    expect(html).toContain('id="preset"');
    expect(html).toContain('id="showTrajectories"');
    expect(html).toContain('src="/src/main.js"');
    expect(html).toContain('href="/src/styles/main.css"');
    expect(html).not.toContain('<style>');
    expect(html).not.toContain('style=');
    expect(html).not.toContain('<script type="module">');
  });

  it('keeps physics, rendering, and UI in focused source modules', async () => {
    const [main, integrator, collisions, scene, bodies, interaction, inspector, table, controls, stylesheet] = await Promise.all([
      'src/main.js', 'src/physics/integrator.js', 'src/physics/collisions.js', 'src/render/scene.js',
      'src/render/bodies.js', 'src/render/interaction.js', 'src/ui/inspector.js', 'src/ui/table.js',
      'src/ui/controls.js', 'src/styles/main.css'
    ].map(path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));
    expect(main).toContain("from './physics/integrator.js'");
    expect(integrator).toContain('export function rk4(');
    expect(collisions).toContain('export function mergeCollisions(');
    expect(scene).toContain("from 'three'");
    expect(bodies).toContain('createBodyRenderer');
    expect(bodies).toContain('setDebrisField');
    expect(bodies).toContain('G, PALETTE, ROTATION_PERIOD_DAYS, TRAIL_MAX');
    expect(bodies).toContain('AXIAL_TILT_DEGREES');
    expect(bodies).toContain('minAU: 2000');
    expect(bodies).not.toContain('photonRing');
    expect(interaction).toContain('createInteraction');
    expect(inspector).toContain('createInspector');
    expect(table).toContain('createBodyTable');
    expect(controls).toContain('bindControls');
    expect(stylesheet).toContain('--bg:');
  });

  it('keeps the previous HTML URL as a redirect to the root app', async () => {
    const legacyHtml = await readFile(new URL('../3d_gravity_sandbox(5).html', import.meta.url), 'utf8');
    expect(legacyHtml).toContain('url=./');
    expect(legacyHtml).toContain('href="./"');
  });
});
