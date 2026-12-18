import { RESTITUTION } from './constants.js';

export function resolveCollisions(bodies, mode, radiusFromMass, onMerge = () => {}) {
  if (mode === 'off') return false;
  return mode === 'bounce'
    ? bounceCollisions(bodies)
    : mergeCollisions(bodies, radiusFromMass, onMerge);
}

export function bounceCollisions(bodies) {
  let hit = false;
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const distance = Math.hypot(dx, dy, dz);
      const combinedRadius = a.r + b.r;
      if (distance >= combinedRadius || distance === 0) continue;
      const nx = dx / distance, ny = dy / distance, nz = dz / distance;
      const overlap = combinedRadius - distance;
      const totalMass = a.m + b.m;
      if (!a.grabbed) {
        const weight = b.grabbed ? 1 : b.m / totalMass;
        a.x -= nx * overlap * weight; a.y -= ny * overlap * weight; a.z -= nz * overlap * weight;
      }
      if (!b.grabbed) {
        const weight = a.grabbed ? 1 : a.m / totalMass;
        b.x += nx * overlap * weight; b.y += ny * overlap * weight; b.z += nz * overlap * weight;
      }
      const relativeNormalSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
      if (relativeNormalSpeed < 0) {
        const invA = a.grabbed ? 0 : 1 / a.m;
        const invB = b.grabbed ? 0 : 1 / b.m;
        if (invA + invB > 0) {
          const impulse = -(1 + RESTITUTION) * relativeNormalSpeed / (invA + invB);
          if (!a.grabbed) { a.vx -= impulse * invA * nx; a.vy -= impulse * invA * ny; a.vz -= impulse * invA * nz; }
          if (!b.grabbed) { b.vx += impulse * invB * nx; b.vy += impulse * invB * ny; b.vz += impulse * invB * nz; }
        }
      }
      hit = true;
    }
  }
  return hit;
}

export function mergeCollisions(bodies, radiusFromMass, onMerge = () => {}) {
  let merged = false;
  let found = true;
  while (found) {
    found = false;
    outer: for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        if (a.grabbed || b.grabbed || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) >= a.r + b.r) continue;
        const larger = a.m >= b.m ? a : b;
        const smaller = larger === a ? b : a;
        const total = a.m + b.m;
        for (const axis of ['x', 'y', 'z', 'vx', 'vy', 'vz']) larger[axis] = (a[axis] * a.m + b[axis] * b.m) / total;
        larger.m = total;
        larger.r = radiusFromMass(total);
        larger.baseRadius = larger.r;
        larger.visualScale = 1;
        bodies.splice(bodies.indexOf(smaller), 1);
        onMerge(larger, smaller);
        merged = found = true;
        break outer;
      }
    }
  }
  return merged;
}
