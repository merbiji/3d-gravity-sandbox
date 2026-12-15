import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

describe('3D gravity sandbox entry', () => {
  it('contains the simulation controls and 3D viewport', () => {
    expect(html).toContain('id="gl-canvas"');
    expect(html).toContain('id="play"');
    expect(html).toContain('id="preset"');
    expect(html).toContain('function rk4(');
  });

  it('loads Three.js through Vite-resolved ES module imports', () => {
    expect(html).toContain("from 'three'");
    expect(html).not.toContain('type="importmap"');
  });

  it('keeps the previous HTML URL as a redirect to the root app', async () => {
    const legacyHtml = await readFile(new URL('../3d_gravity_sandbox(5).html', import.meta.url), 'utf8');
    expect(legacyHtml).toContain('url=./');
    expect(legacyHtml).toContain('href="./"');
  });
});
