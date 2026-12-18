import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createScene(canvas, wrap) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070d');
  const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 50000);
  camera.position.set(0, 140, 220);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.01;
  controls.maxDistance = 50000;

  scene.add(new THREE.AmbientLight(0x4c5d7a, 1.35));
  const directional = new THREE.DirectionalLight(0xffffff, 2.2);
  directional.position.set(150, 250, 180);
  scene.add(directional);
  const sunLight = new THREE.PointLight(0xfff1d6, 3, 0, 0);
  scene.add(sunLight);

  const count = 2800;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 4500 + Math.random() * 4000;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)], i * 3);
    const tint = 0.75 + Math.random() * 0.25;
    colors.set([tint * (Math.random() > 0.8 ? 1 : 0.88), tint * 0.92, tint], i * 3);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ size: 14, vertexColors: true, transparent: true, opacity: 0.85 })));

  const grid = new THREE.GridHelper(600, 30, 0x2a3b59, 0x162033);
  const axes = new THREE.AxesHelper(60);
  scene.add(grid, axes);

  const guideGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const dropLine = new THREE.Line(guideGeometry, new THREE.LineDashedMaterial({ color: 0x5aa9ff, dashSize: 2, gapSize: 1.5, transparent: true, opacity: 0.9 }));
  dropLine.visible = false;
  scene.add(dropLine);
  const ringGeometry = new THREE.RingGeometry(1.2, 1.8, 32);
  ringGeometry.rotateX(-Math.PI / 2);
  const dropRing = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: 0x5aa9ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  dropRing.visible = false;
  scene.add(dropRing);

  function resize() {
    const width = wrap.clientWidth, height = wrap.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  function focus(position, radius = 1.2) {
    const direction = camera.position.clone().sub(controls.target);
    if (direction.lengthSq() < 1e-8) direction.set(0, 0.5, 1);
    direction.normalize();
    const distance = THREE.MathUtils.clamp(radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 2, controls.minDistance, controls.maxDistance);
    controls.target.copy(position);
    camera.position.copy(position).addScaledVector(direction, distance);
    controls.update();
  }
  function fit(points) {
    if (!points.length) return;
    const bounds = new THREE.Box3().setFromPoints(points);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const distance = Math.max(size.x, size.y, size.z, 30) * 1.45;
    controls.target.copy(center);
    camera.position.set(center.x, center.y + distance * 0.65, center.z + distance * 0.95);
    controls.update();
    return camera.position.distanceTo(controls.target);
  }

  window.addEventListener('resize', resize);
  resize();
  return { THREE, renderer, scene, camera, controls, grid, axes, sunLight, dropLine, dropRing, resize, focus, fit };
}
