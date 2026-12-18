export const G = 6.67430e-11;
export const EPS2 = 100;
export const DENSITY = 5500;
export const MAX_STEPS = 3000;
export const TRAIL_MAX = 2200;
export const RESTITUTION = 0.9;

// Sidereal rotation periods in Earth days; negative values rotate retrograde.
export const ROTATION_PERIOD_DAYS = {
  Sun: 25.05,
  Mercury: 58.646,
  Venus: -243.025,
  Earth: 0.99726968,
  Moon: 27.321661,
  Mars: 1.025957,
  Jupiter: 0.41354,
  Saturn: 0.44401,
  Uranus: -0.71833,
  Neptune: 0.67125,
  default: 1
};

// Approximate axial tilt in degrees relative to the orbital plane.
export const AXIAL_TILT_DEGREES = {
  Sun: 7.25,
  Mercury: 0.034,
  Venus: 177.36,
  Earth: 23.44,
  Moon: 6.68,
  Mars: 25.19,
  Jupiter: 3.13,
  Saturn: 26.73,
  Uranus: 97.77,
  Neptune: 28.32,
  default: 0
};

// Positions are entered in km and velocities in km/s, then converted to SI.
export const PRESETS = {
  sat3d: {
    label: 'Earth + Inclined 3D Satellite', warp: 0, hmax: 10, view: 4.5e7, size: 0.1,
    bodies: [
      ['Earth', 5.972e24, 0, 0, 0, 0, 0, 0, 'earth'],
      ['Satellite', 1200, 40871, 0, 0, 0, 3.122879, 0, 'satellite']
    ]
  },
  moon3d: {
    label: 'Earth + Moon (3D Inclined Orbit)', warp: 0, hmax: 60, view: 5.5e8, size: 0.6,
    bodies: [
      ['Earth', 5.972e24, 0, 0, 0, 0, -0.0125, -0.0011, 'earth'],
      ['Moon', 7.342e22, 384400, 0, 0, 0, 1.018, 0.092, 'moon']
    ]
  },
  sun3d: {
    label: 'Sun + Earth + Inclined Comet', warp: 0, hmax: 600, view: 2.8e11, size: 1.35,
    bodies: [
      ['Sun', 1.989e30, 0, 0, 0, 0, -8.94e-5, 0, 'sun'],
      ['Earth', 5.972e24, 1.496e8, 0, 0, 0, 29.78, 0, 'earth'],
      ['Comet', 1e14, -2.1e8, 4.5e7, 8.5e7, 14.5, -16.0, -11.5, 'moon']
    ]
  },
  solar_system: {
    label: 'Solar System', warp: 0, hmax: 600, view: 2.8e11, size: 1.35,
    bodies: [
      ['Sun',     1.9885e30, 0,          0, 0, 0,  0,      0,     'sun'],
      ['Mercury', 3.3011e23, 5.791e7,    0, 0, 0, 47.01,   5.77,  'moon'],
      ['Venus',   4.8675e24, 1.082e8,    0, 0, 0, 34.96,   2.07,  'mars'],
      ['Earth',   5.9724e24, 1.496e8,    0, 0, 0, 29.78,   0.00,  'earth'],
      ['Mars',    6.4171e23, 2.279e8,    0, 0, 0, 24.06,   0.78,  'mars'],
      ['Jupiter', 1.8982e27, 7.785e8,    0, 0, 0, 13.07,   0.30,  'gas'],
      ['Saturn',  5.6834e26, 1.434e9,    0, 0, 0,  9.67,   0.42,  'gas'],
      ['Uranus',  8.6810e25, 2.871e9,    0, 0, 0,  6.80,   0.09,  'earth'],
      ['Neptune', 1.0241e26, 4.495e9,    0, 0, 0,  5.43,   0.17,  'earth']
    ]
  },
  eight3d: {
    label: 'Choreographed Figure-Eight (3-Body)', warp: 0, hmax: 300, view: 2.6e11, size: 1.55,
    bodies: [
      ['Star Alpha', 1.989e30, 145112700, -36365900, 0, 13.8873, 12.8793, 0, 'sun'],
      ['Star Beta', 1.989e30, -145112700, 36365900, 0, 13.8873, 12.8793, 0, 'earth'],
      ['Star Gamma', 1.989e30, 0, 0, 0, -27.7746, -25.7586, 0, 'mars']
    ]
  },
  binary3d: {
    label: 'Binary Stars + Circumbinary Planet', warp: 0, hmax: 500, view: 3.2e11, size: 1.45,
    bodies: [
      ['Star A', 1.5e30, -4.5e7, 0, 0, 0, -23.5, 0, 'sun'],
      ['Star B', 1.5e30, 4.5e7, 0, 0, 0, 23.5, 0, 'mars'],
      ['Tatooine', 6.0e24, 0, 2.3e8, 3.5e7, -41.5, 0, 4.5, 'gas']
    ]
  },
  SgtA: {
    label: 'Sagittarius A* + Orbiting Stars', warp: 0, hmax: 500, view: 3.2e11, size: 1.45,
    bodies: [
      ['Sgr A*',  8.54e36, 0,         0, 0,    0,       0,       0,     'blackhole'],
      ['Star S2', 2.80e31, 1.80e10,   0, 0,    0,  4920.0,  2730.0,    'sun'],
      ['Star S1', 1.50e31, -2.50e10,  0, 0,    0, -3420.0, -3300.0,    'mars']  
    ]
  },
  empty3d: {
    label: 'Empty 3D Space', warp: 0, hmax: 500, view: 3.2e11, size: 1.45, bodies: []
  }
};

export const PALETTE = ['#5aa9ff', '#ff7a59', '#7be08a', '#f2c94c', '#c58bff', '#4fd1c5', '#ff8fb8', '#b0b8c8'];
