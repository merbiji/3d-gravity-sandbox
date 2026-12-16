export const G = 6.67430e-11;
export const EPS2 = 100;
export const DENSITY = 5500;
export const MAX_STEPS = 3000;
export const TRAIL_MAX = 2200;
export const RESTITUTION = 0.9;

// Positions are entered in km and velocities in km/s, then converted to SI.
export const PRESETS = {
  sat3d: {
    label: 'Earth + Inclined 3D Satellite', warp: 3.5, hmax: 10, view: 4.5e7, size: 0.1,
    bodies: [
      ['Earth', 5.972e24, 0, 0, 0, 0, 0, 0, 'earth'],
      ['Satellite', 1200, 40871, 0, 0, 0, 6.2, 6.8, 'satellite']
    ]
  },
  moon3d: {
    label: 'Earth + Moon (3D Inclined Orbit)', warp: 5.1, hmax: 60, view: 5.5e8, size: 0.6,
    bodies: [
      ['Earth', 5.972e24, 0, 0, 0, 0, -0.0125, -0.0011, 'earth'],
      ['Moon', 7.342e22, 384400, 0, 0, 0, 1.018, 0.092, 'moon']
    ]
  },
  sun3d: {
    label: 'Sun + Earth + Inclined Comet', warp: 6.1, hmax: 600, view: 2.8e11, size: 1.35,
    bodies: [
      ['Sun', 1.989e30, 0, 0, 0, 0, -8.94e-5, 0, 'sun'],
      ['Earth', 5.972e24, 1.496e8, 0, 0, 0, 29.78, 0, 'earth'],
      ['Comet', 1e14, -2.1e8, 4.5e7, 8.5e7, 14.5, -16.0, -11.5, 'moon']
    ]
  },
  eight3d: {
    label: 'Choreographed Figure-Eight (3-Body)', warp: 6.0, hmax: 300, view: 2.6e11, size: 1.55,
    bodies: [
      ['Star Alpha', 1.989e30, 145112700, -36365900, 0, 13.8873, 12.8793, 0, 'sun'],
      ['Star Beta', 1.989e30, -145112700, 36365900, 0, 13.8873, 12.8793, 0, 'earth'],
      ['Star Gamma', 1.989e30, 0, 0, 0, -27.7746, -25.7586, 0, 'mars']
    ]
  },
  binary3d: {
    label: 'Binary Stars + Circumbinary Planet', warp: 6.0, hmax: 500, view: 3.2e11, size: 1.45,
    bodies: [
      ['Star A', 1.5e30, -4.5e7, 0, 0, 0, -23.5, 0, 'sun'],
      ['Star B', 1.5e30, 4.5e7, 0, 0, 0, 23.5, 0, 'mars'],
      ['Tatooine', 6.0e24, 0, 2.3e8, 3.5e7, -41.5, 0, 4.5, 'gas']
    ]
  },
  empty3d: {
    label: 'Empty 3D Space', warp: 6.0, hmax: 500, view: 3.2e11, size: 1.45, bodies: []
  }
};

export const PALETTE = ['#5aa9ff', '#ff7a59', '#7be08a', '#f2c94c', '#c58bff', '#4fd1c5', '#ff8fb8', '#b0b8c8'];
