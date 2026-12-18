import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AXIAL_TILT_DEGREES, DENSITY, G, PALETTE, ROTATION_PERIOD_DAYS, TRAIL_MAX } from '../physics/constants.js';

export const radiusFromMass = mass => Math.cbrt((3 * mass) / (4 * Math.PI * DENSITY));
export const massFromRadius = radius => (4 / 3) * Math.PI * radius ** 3 * DENSITY;
const MIN_VISIBLE_RADIUS = 0.06;

export function createBodyData(name, mass, x, y, z, vx, vy, vz, colorIndex, surfaceType = null) {
  const radius = radiusFromMass(mass);
  const rotationPeriod = ROTATION_PERIOD_DAYS[name] ?? ROTATION_PERIOD_DAYS.default;
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2), name, m: mass, x, y, z, vx, vy, vz,
    r: radius, baseRadius: radius, visualScale: 1, renderScale: 1, color: PALETTE[colorIndex % PALETTE.length], trail: [],
    grabbed: false, surfaceType, meshGroup: null, trailLine: null,
    spinRate: (2 * Math.PI) / (rotationPeriod * 86400),
    axialTilt: AXIAL_TILT_DEGREES[name] ?? AXIAL_TILT_DEGREES.default
  };
}

function proceduralTexture(type, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const fill = (hex) => { ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 256); };
  if (type === 'earth') {
    fill('#123e7c');
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 ? '#2d6a4f' : '#3a7d44'; ctx.beginPath();
      ctx.ellipse(Math.random() * 512, 35 + Math.random() * 186, 14 + Math.random() * 44, 10 + Math.random() * 26, Math.random() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8f1f5'; ctx.fillRect(0, 0, 512, 18); ctx.fillRect(0, 238, 512, 18);
  } else if (type === 'moon' || type === 'mars') {
    fill(type === 'moon' ? '#8b9099' : '#b84a27');
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = type === 'moon' ? 'rgba(55,58,64,.45)' : 'rgba(130,42,18,.35)';
      ctx.beginPath(); ctx.arc(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 15, 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === 'gas') {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    ['#c9a679', '#e3c79e', '#a86f44', '#f0dec2', '#b87b4b', '#d9b88f', '#9e7b56'].forEach((c, i) => gradient.addColorStop(i / 6, c));
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 256);
  } else if (type === 'sun') fill('#ffaa00');
  else fill(color || '#5aa9ff');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function createBodyRenderer(context, notify = () => {}) {
  const { scene, THREE: T } = context;
  const sphere = new T.SphereGeometry(1, 36, 24);
  const loader = new GLTFLoader();
  const textureLoader = new T.TextureLoader();
  let trailsVisible = true;
  let debrisMeshes = [];
  let debrisOrbits = [];
  let debrisTime = 0;
  let debrisCenter = null;
  textureLoader.setCrossOrigin('anonymous');

  function clearDebris() {
    for (const mesh of debrisMeshes) scene.remove(mesh);
    debrisMeshes = [];
    debrisOrbits = [];
    debrisCenter = null;
    debrisTime = 0;
  }

  function setDebrisField(presetKey, bodies) {
    clearDebris();
    if (presetKey !== 'solar_system') return;
    const sun = bodies.find(body => body.surfaceType === 'sun');
    if (!sun) return;
    debrisCenter = sun;

    const AU = 1.496e11;
    const bands = [
      { count: 620, kind: 'asteroid', minAU: 2.05, maxAU: 3.35, displayMinAU: 2.05, displayMaxAU: 3.35, thickness: .045, size: .012 },
      { count: 1500, kind: 'oort', minAU: 2000, maxAU: 100000, displayMinAU: 38, displayMaxAU: 90, thickness: 1, size: .009 }
    ];
    const rockGeometry = new T.IcosahedronGeometry(1, 0);
    const rockMaterial = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .96, vertexColors: true });
    const colors = ['#867b70', '#a69a86', '#625e5a', '#b6a58e'].map(color => new T.Color(color));

    for (const band of bands) {
      const mesh = new T.InstancedMesh(rockGeometry, rockMaterial, band.count);
      mesh.name = `${band.kind} debris field`;
      mesh.userData.isDebrisField = true;
      mesh.frustumCulled = false;
      const orbits = [];
      for (let i = 0; i < band.count; i++) {
        const radiusAU = band.minAU + Math.random() * (band.maxAU - band.minAU);
        const radius = radiusAU * AU;
        const displayRadiusAU = band.displayMinAU + ((radiusAU - band.minAU) / (band.maxAU - band.minAU)) * (band.displayMaxAU - band.displayMinAU);
        const angle = Math.random() * Math.PI * 2;
        const inclination = band.kind === 'asteroid' ? (Math.random() - .5) * band.thickness : Math.acos(2 * Math.random() - 1);
        const node = Math.random() * Math.PI * 2;
        const cosNode = Math.cos(node), sinNode = Math.sin(node);
        const cosInclination = Math.cos(inclination), sinInclination = Math.sin(inclination);
        const size = band.size * (.45 + Math.random() * 1.3);
        const rockRotation = new T.Quaternion().setFromEuler(new T.Euler(
          Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI
        ));
        const rockScale = new T.Vector3(size, size * (.5 + Math.random() * .5), size * (.55 + Math.random() * .6));
        orbits.push({
          radius, displayRadius: displayRadiusAU * AU, angle, angularSpeed: Math.sqrt(G * sun.m / radius ** 3), size,
          cosNode, sinNode, cosInclination, sinInclination, rockRotation, rockScale
        });
        mesh.setColorAt(i, colors[Math.floor(Math.random() * colors.length)]);
      }
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count = band.count;
      scene.add(mesh);
      debrisMeshes.push(mesh);
      debrisOrbits.push(orbits);
    }
  }

  function updateDebris(dt, sceneScale) {
    if (!debrisCenter || !dt) return;
    debrisTime += dt;
    const center = new T.Vector3(debrisCenter.x * sceneScale, debrisCenter.z * sceneScale, -debrisCenter.y * sceneScale);
    const matrix = new T.Matrix4();
    const position = new T.Vector3();
    const rotation = new T.Quaternion();
    const scale = new T.Vector3();
    let meshIndex = 0;
    for (const orbits of debrisOrbits) {
      const mesh = debrisMeshes[meshIndex++];
      for (let i = 0; i < orbits.length; i++) {
        const orbit = orbits[i];
        const angle = (orbit.angle + orbit.angularSpeed * debrisTime) % (Math.PI * 2);
        const cosAngle = Math.cos(angle), sinAngle = Math.sin(angle);
        const x = orbit.displayRadius * (orbit.cosNode * cosAngle - orbit.sinNode * sinAngle * orbit.cosInclination);
        const y = orbit.displayRadius * (orbit.sinNode * cosAngle + orbit.cosNode * sinAngle * orbit.cosInclination);
        const z = orbit.displayRadius * sinAngle * orbit.sinInclination;
        position.set(center.x + x * sceneScale, center.y + z * sceneScale, center.z - y * sceneScale);
        rotation.copy(orbit.rockRotation);
        scale.copy(orbit.rockScale);
        matrix.compose(position, rotation, scale);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function buildBlackHole() {
    const model = new T.Group();
    model.name = 'planetModel';

    const diskGeometry = new T.RingGeometry(.68, 2.35, 128, 12);
    const positions = diskGeometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);
    const inner = new T.Color('#fff5d6');
    const mid = new T.Color('#ff9b37');
    const outer = new T.Color('#9c2e14');
    for (let i = 0; i < positions.count; i++) {
      const radius = Math.hypot(positions.getX(i), positions.getY(i));
      const t = T.MathUtils.clamp((radius - .68) / (2.35 - .68), 0, 1);
      const color = t < .34 ? inner.clone().lerp(mid, t / .34) : mid.clone().lerp(outer, (t - .34) / .66);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    diskGeometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    const disk = new T.Mesh(diskGeometry, new T.MeshBasicMaterial({
      vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .92,
      depthWrite: false, toneMapped: false
    }));
    disk.rotation.x = 1.12;
    disk.raycast = () => {};
    model.add(disk);

    const horizon = new T.Mesh(
      new T.SphereGeometry(.48, 48, 32),
      new T.MeshBasicMaterial({ color: 0x010207, toneMapped: false })
    );
    horizon.name = 'blackHoleHorizon';
    model.add(horizon);
    return model;
  }

  function buildMesh(body, type = body.surfaceType) {
    if (type === 'blackhole' || type === 'black-hole') return buildBlackHole();
    if (type === 'satellite') {
      const group = new T.Group();
      group.add(new T.Mesh(new T.BoxGeometry(.7, .7, .9), new T.MeshStandardMaterial({ color: 0xd4af37, metalness: .85, roughness: .25 })));
      const panelMat = new T.MeshStandardMaterial({ color: 0x1b4f9c, metalness: .6, roughness: .2, side: T.DoubleSide });
      for (const x of [-1.5, 1.5]) { const panel = new T.Mesh(new T.BoxGeometry(2.2, .05, .55), panelMat); panel.position.x = x; group.add(panel); }
      group.name = 'planetModel'; return group;
    }
    const sun = type === 'sun';
    const mesh = new T.Mesh(sphere, sun ? new T.MeshBasicMaterial({ map: proceduralTexture(type, body.color) }) : new T.MeshStandardMaterial({ map: proceduralTexture(type, body.color), roughness: .72, metalness: .08 }));
    mesh.name = 'planetModel'; return mesh;
  }

  function attach(body) {
    const group = new T.Group();
    group.userData.body = body;
    const axis = new T.Group();
    axis.rotation.z = T.MathUtils.degToRad(body.axialTilt || 0);
    axis.add(buildMesh(body));
    group.add(axis);
    const halo = new T.Mesh(new T.SphereGeometry(1.18, 24, 16), new T.MeshBasicMaterial({ color: 0x5aa9ff, wireframe: true, transparent: true, opacity: 0 }));
    if (body.surfaceType === 'blackhole' || body.surfaceType === 'black-hole') halo.raycast = () => {};
    halo.name = 'hoverHalo'; group.add(halo);
    scene.add(group); body.meshGroup = group;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
    geometry.setDrawRange(0, 0);
    const line = new T.Line(geometry, new T.LineBasicMaterial({ color: body.color, transparent: true, opacity: .65 }));
    line.userData.isBodyTrail = true;
    line.frustumCulled = false; line.visible = trailsVisible; scene.add(line); body.trailLine = line;
  }
  function remove(body) {
    if (body.meshGroup) scene.remove(body.meshGroup);
    if (body.trailLine) scene.remove(body.trailLine);
  }
  function setSurface(body, type) {
    body.surfaceType = type;
    const old = body.meshGroup.getObjectByName('planetModel');
    if (old) body.meshGroup.remove(old);
    body.meshGroup.add(buildMesh(body, type));
  }
  function applyTexture(body, texture) {
    texture.colorSpace = T.SRGBColorSpace;
    const old = body.meshGroup.getObjectByName('planetModel');
    if (old) body.meshGroup.remove(old);
    const mesh = new T.Mesh(sphere, new T.MeshStandardMaterial({ map: texture, roughness: .75, metalness: .05 }));
    mesh.name = 'planetModel'; body.meshGroup.add(mesh); body.surfaceType = 'custom-texture';
  }
  function applyModel(body, model) {
    const box = new T.Box3().setFromObject(model);
    const center = box.getCenter(new T.Vector3());
    const radius = box.getBoundingSphere(new T.Sphere()).radius || 1;
    model.position.sub(center); model.scale.multiplyScalar(1 / radius);
    model.traverse(child => { if (child.isMesh && child.material) child.material.needsUpdate = true; });
    const old = body.meshGroup.getObjectByName('planetModel'); if (old) body.meshGroup.remove(old);
    model.name = 'planetModel'; body.meshGroup.add(model); body.surfaceType = 'custom-gltf';
  }
  function loadAsset(url, body, kind) {
    const onError = () => notify(kind === 'model' ? 'Failed to load model (check URL or CORS).' : 'Failed to load texture (check URL or CORS).');
    if (kind === 'model') loader.load(url, gltf => { applyModel(body, gltf.scene); notify(`Loaded 3D model onto "${body.name}"`); }, undefined, onError);
    else textureLoader.load(url, texture => { applyTexture(body, texture); notify(`Applied texture to "${body.name}"`); }, undefined, onError);
  }
  function setTrailsVisible(visible) {
    trailsVisible = visible;
    scene.traverse(object => {
      if (object.userData.isBodyTrail) object.visible = visible;
    });
  }
  function update(bodies, dt, sceneScale, simulationDt = dt) {
    let hasSun = false;
    for (const body of bodies) {
      if (!body.meshGroup) continue;
      body.meshGroup.position.set(body.x * sceneScale, body.z * sceneScale, -body.y * sceneScale);
      body.meshGroup.scale.setScalar(Math.max(MIN_VISIBLE_RADIUS, body.r * body.renderScale * sceneScale));
      const model = body.meshGroup.getObjectByName('planetModel');
      if (model && body.surfaceType !== 'blackhole' && body.surfaceType !== 'black-hole' && simulationDt > 0) model.rotation.y += body.spinRate * simulationDt;
      if (body.surfaceType === 'sun' && !hasSun) { context.sunLight.position.copy(body.meshGroup.position); hasSun = true; }
      if (body.trailLine) {
        const attr = body.trailLine.geometry.attributes.position;
        body.trail.forEach((point, i) => attr.setXYZ(i, point[0] * sceneScale, point[2] * sceneScale, -point[1] * sceneScale));
        attr.needsUpdate = true; body.trailLine.geometry.setDrawRange(0, body.trail.length);
      }
    }
    updateDebris(simulationDt, sceneScale);
    context.sunLight.intensity = hasSun ? 3.2 : 0;
  }
  return { attach, remove, setSurface, applyTexture, applyModel, loadAsset, setTrailsVisible, setDebrisField, update };
}
