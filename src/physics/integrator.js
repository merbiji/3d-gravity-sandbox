import { EPS2, G, MAX_STEPS, TRAIL_MAX } from './constants.js';

export function pack(bodies) {
  const state = new Float64Array(6 * bodies.length);
  bodies.forEach((body, index) => {
    const offset = index * 6;
    state[offset] = body.x;
    state[offset + 1] = body.y;
    state[offset + 2] = body.z;
    state[offset + 3] = body.vx;
    state[offset + 4] = body.vy;
    state[offset + 5] = body.vz;
  });
  return state;
}

export function unpack(state, bodies) {
  bodies.forEach((body, index) => {
    if (body.grabbed) return;
    const offset = index * 6;
    body.x = state[offset];
    body.y = state[offset + 1];
    body.z = state[offset + 2];
    body.vx = state[offset + 3];
    body.vy = state[offset + 4];
    body.vz = state[offset + 5];
  });
}

export function deriv(state, bodies) {
  const derivative = new Float64Array(state.length);
  for (let i = 0; i < bodies.length; i++) {
    const offset = i * 6;
    if (bodies[i].grabbed) continue;
    derivative[offset] = state[offset + 3];
    derivative[offset + 1] = state[offset + 4];
    derivative[offset + 2] = state[offset + 5];
    let ax = 0, ay = 0, az = 0;
    for (let j = 0; j < bodies.length; j++) {
      if (j === i) continue;
      const other = j * 6;
      const dx = state[other] - state[offset];
      const dy = state[other + 1] - state[offset + 1];
      const dz = state[other + 2] - state[offset + 2];
      const r2 = dx * dx + dy * dy + dz * dz + EPS2;
      const scale = G * bodies[j].m / (r2 * Math.sqrt(r2));
      ax += scale * dx;
      ay += scale * dy;
      az += scale * dz;
    }
    derivative[offset + 3] = ax;
    derivative[offset + 4] = ay;
    derivative[offset + 5] = az;
  }
  return derivative;
}

const offsetState = (state, slope, scale) => Float64Array.from(state, (value, i) => value + scale * slope[i]);

export function rk4(state, h, bodies) {
  const k1 = deriv(state, bodies);
  const k2 = deriv(offsetState(state, k1, h * 0.5), bodies);
  const k3 = deriv(offsetState(state, k2, h * 0.5), bodies);
  const k4 = deriv(offsetState(state, k3, h), bodies);
  return Float64Array.from(state, (value, i) => value + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

export function advance(bodies, simDt, hMax, resolveCollisions) {
  if (!bodies.length || simDt <= 0) return 0;
  const steps = Math.min(Math.ceil(simDt / hMax), MAX_STEPS);
  const h = steps === MAX_STEPS && simDt / hMax > MAX_STEPS ? hMax : simDt / steps;
  let state = pack(bodies);
  for (let step = 0; step < steps; step++) {
    state = rk4(state, h, bodies);
    unpack(state, bodies);
    if (resolveCollisions()) state = pack(bodies);
  }
  for (const body of bodies) {
    if (!body.grabbed) {
      body.trail.push([body.x, body.y, body.z]);
      if (body.trail.length > TRAIL_MAX) body.trail.shift();
    }
  }
  return steps * h;
}

export function diagnostics3D(bodies) {
  let kinetic = 0, potential = 0;
  let lx = 0, ly = 0, lz = 0;
  let px = 0, py = 0, pz = 0;
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    kinetic += 0.5 * a.m * (a.vx ** 2 + a.vy ** 2 + a.vz ** 2);
    lx += a.m * (a.y * a.vz - a.z * a.vy);
    ly += a.m * (a.z * a.vx - a.x * a.vz);
    lz += a.m * (a.x * a.vy - a.y * a.vx);
    px += a.m * a.vx;
    py += a.m * a.vy;
    pz += a.m * a.vz;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (distance > 0) potential -= G * a.m * b.m / distance;
    }
  }
  return { K: kinetic, U: potential, E: kinetic + potential, L: Math.hypot(lx, ly, lz), p: Math.hypot(px, py, pz) };
}
