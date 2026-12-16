import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DENSITY, PALETTE, TRAIL_MAX } from '../physics/constants.js';

export const radiusFromMass = mass => Math.cbrt((3 * mass) / (4 * Math.PI * DENSITY));
export const massFromRadius = radius => (4 / 3) * Math.PI * radius ** 3 * DENSITY;

export function createBodyData(name, mass, x, y, z, vx, vy, vz, colorIndex, surfaceType = null) {
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2), name, m: mass, x, y, z, vx, vy, vz,
    r: radiusFromMass(mass), visualScale: 1, color: PALETTE[colorIndex % PALETTE.length], trail: [],
    grabbed: false, surfaceType, meshGroup: null, trailLine: null, spinRate: 0.35 + Math.random() * 0.4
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
  textureLoader.setCrossOrigin('anonymous');

  function buildMesh(body, type = body.surfaceType) {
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
    group.add(buildMesh(body));
    const halo = new T.Mesh(new T.SphereGeometry(1.18, 24, 16), new T.MeshBasicMaterial({ color: 0x5aa9ff, wireframe: true, transparent: true, opacity: 0 }));
    halo.name = 'hoverHalo'; group.add(halo);
    const ringGeometry = new T.RingGeometry(1.32, 1.48, 48); ringGeometry.rotateX(-Math.PI / 2);
    const ring = new T.Mesh(ringGeometry, new T.MeshBasicMaterial({ color: 0xf2c94c, side: T.DoubleSide, transparent: true, opacity: .9 }));
    ring.name = 'selectionReticle'; ring.visible = false; group.add(ring);
    scene.add(group); body.meshGroup = group;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
    geometry.setDrawRange(0, 0);
    const line = new T.Line(geometry, new T.LineBasicMaterial({ color: body.color, transparent: true, opacity: .65 }));
    line.frustumCulled = false; scene.add(line); body.trailLine = line;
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
  function update(bodies, dt, sceneScale) {
    let hasSun = false;
    for (const body of bodies) {
      if (!body.meshGroup) continue;
      body.meshGroup.position.set(body.x * sceneScale, body.z * sceneScale, -body.y * sceneScale);
      body.meshGroup.scale.setScalar(Math.max(1.2, body.r * body.visualScale * sceneScale));
      const model = body.meshGroup.getObjectByName('planetModel');
      if (model && dt > 0) model.rotation.y += body.spinRate * dt;
      const reticle = body.meshGroup.getObjectByName('selectionReticle');
      if (reticle?.visible) reticle.rotation.z += .8 * dt;
      if (body.surfaceType === 'sun' && !hasSun) { context.sunLight.position.copy(body.meshGroup.position); hasSun = true; }
      if (body.trailLine) {
        const attr = body.trailLine.geometry.attributes.position;
        body.trail.forEach((point, i) => attr.setXYZ(i, point[0] * sceneScale, point[2] * sceneScale, -point[1] * sceneScale));
        attr.needsUpdate = true; body.trailLine.geometry.setDrawRange(0, body.trail.length);
      }
    }
    context.sunLight.intensity = hasSun ? 3.2 : 0;
  }
  return { attach, remove, setSurface, applyTexture, applyModel, loadAsset, update };
}
