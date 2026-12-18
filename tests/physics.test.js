import { describe, expect, it } from 'vitest';
import { advance, diagnostics3D } from '../src/physics/integrator.js';
import { mergeCollisions } from '../src/physics/collisions.js';
import { G, PRESETS, ROTATION_PERIOD_DAYS } from '../src/physics/constants.js';
import { createBodyData } from '../src/render/bodies.js';

describe('extracted physics modules', () => {
  it('integrates free motion in SI units', () => {
    const body = { x: 0, y: 0, z: 0, vx: 2, vy: -1, vz: 0.5, m: 1, r: 1, grabbed: false, trail: [] };
    const elapsed = advance([body], 4, 2, () => false);
    expect(elapsed).toBe(4);
    expect(body.x).toBeCloseTo(8);
    expect(body.y).toBeCloseTo(-4);
    expect(body.z).toBeCloseTo(2);
    expect(body.trail).toHaveLength(1);
  });

  it('merges overlapping bodies while conserving mass and momentum', () => {
    const bodies = [
      { id: 'a', name: 'A', m: 2, r: 2, x: 0, y: 0, z: 0, vx: 3, vy: 0, vz: 0, grabbed: false },
      { id: 'b', name: 'B', m: 1, r: 1, x: 1, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grabbed: false }
    ];
    const removed = [];
    expect(mergeCollisions(bodies, mass => mass, (_larger, smaller) => removed.push(smaller.id))).toBe(true);
    expect(bodies).toHaveLength(1);
    expect(bodies[0].m).toBe(3);
    expect(bodies[0].vx).toBe(2);
    expect(removed).toEqual(['b']);
    expect(diagnostics3D(bodies).p).toBe(6);
  });

  it('starts the satellite preset at circular orbital speed', () => {
    const [earth, satellite] = PRESETS.sat3d.bodies;
    const orbitalRadius = satellite[2] * 1e3;
    const circularSpeed = Math.sqrt(G * earth[1] / orbitalRadius);
    const satelliteSpeed = Math.hypot(satellite[5], satellite[6], satellite[7]) * 1e3;
    expect(satelliteSpeed).toBeCloseTo(circularSpeed, 1);
  });

  it('uses the black-hole model for Sagittarius A*', () => {
    expect(PRESETS.SgtA.bodies[0][8]).toBe('blackhole');
  });

  it('uses each planet’s sidereal period and retrograde direction for spin', () => {
    const earth = createBodyData('Earth', 1, 0, 0, 0, 0, 0, 0, 0);
    const jupiter = createBodyData('Jupiter', 1, 0, 0, 0, 0, 0, 0, 0);
    const venus = createBodyData('Venus', 1, 0, 0, 0, 0, 0, 0, 0);

    expect(earth.spinRate).toBeCloseTo((2 * Math.PI) / (ROTATION_PERIOD_DAYS.Earth * 86400));
    expect(jupiter.spinRate).toBeCloseTo((2 * Math.PI) / (ROTATION_PERIOD_DAYS.Jupiter * 86400));
    expect(venus.spinRate).toBeCloseTo((2 * Math.PI) / (ROTATION_PERIOD_DAYS.Venus * 86400));
    expect(venus.spinRate).toBeLessThan(0);
    expect(earth.axialTilt).toBe(23.44);
  });
});
