
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ac5e6);
scene.fog = new THREE.Fog(0x9ac5e6, 100, 300);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.body.style.cssText = 'margin:0;overflow:hidden;background:#9ac5e6;';
document.body.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xe6f3ff, 0x596347, 2.2));

const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
sun.position.set(-40, 70, 35);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
scene.add(sun);

// MATERIALS
const mat = (color, roughness = 1) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const grassMat = mat(0x617b4d);
const roadMat = mat(0x33373d);
const pavementMat = mat(0xb7b5ad);
const whiteMat = mat(0xe8e6db);
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x80b5ce,
  roughness: 0.28,
  metalness: 0.25
});

// OBJECT HELPER
function box(w, h, d, material, x, y, z, shadows = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = shadows;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// GROUND
box(400, 0.2, 400, grassMat, 0, -0.15, 0, false);

// ROAD + SIDEWALKS
box(16, 0.12, 300, roadMat, 0, 0, 0, false);
box(3, 0.2, 300, pavementMat, -9.5, 0.04, 0, false);
box(3, 0.2, 300, pavementMat, 9.5, 0.04, 0, false);

// Road markings
for (let z = -140; z < 140; z += 12) {
  box(0.18, 0.025, 5, whiteMat, 0, 0.075, z, false);
}

// BUILDINGS WITH WINDOWS
function building(x, z, w, h, depth, color) {
  const wallMat = mat(color);
  box(w, h, depth, wallMat, x, h / 2, z);

  // Roof rim
  box(w + 0.3, 0.25, depth + 0.3, mat(0x5b5b58), x, h + 0.1, z);

  // Windows
  const floors = Math.floor(h / 3);
  const columns = Math.max(2, Math.floor(w / 2.2));

  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < columns; c++) {
      const wx = x - w / 2 + (c + 0.5) * (w / columns);
      const wy = 1.2 + f * 2.8;

      box(
        0.95, 1.45, 0.06,
        glassMat, wx, wy, z + depth / 2 + 0.04, false
      );

      // Window frame
      box(1.05, 0.07, 0.08, whiteMat, wx, wy, z + depth / 2 + 0.08, false);
      box(0.07, 1.52, 0.08, whiteMat, wx, wy, z + depth / 2 + 0.08, false);
    }
  }

  // Door
  box(1.15, 2.2, 0.12, mat(0x4a3829), x, 1.1, z + depth / 2 + 0.1);
}

const buildingColors = [
  0xd4c3ad, 0xb5c4cb, 0xc9c1b6,
  0xaaa99f, 0xe0d5c4, 0x8eaaa9
];

for (let z = -120; z <= 120; z += 22) {
  const h1 = 9 + Math.random() * 12;
  const h2 = 10 + Math.random() * 15;

  building(-19, z, 14, h1, 12, buildingColors[Math.floor(Math.random() * 6)]);
  building(19, z, 14, h2, 12, buildingColors[Math.floor(Math.random() * 6)]);
}

// TREES
function tree(x, z) {
  const trunkMat = mat(0x755039);
  const leafMat = mat(0x376a42);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 3, 8),
    trunkMat
  );
  trunk.position.set(x, 1.5, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 10, 8),
    leafMat
  );
  leaves.position.set(x, 4.1, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

for (let z = -130; z < 130; z += 12) {
  tree(-11.8, z);
  tree(11.8, z + 4);
}

// STREETLIGHTS
function streetLight(x, z) {
  const poleMat = mat(0x43474a);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 6.5, 8),
    poleMat
  );
  pole.position.set(x, 3.25, z);
  scene.add(pole);

  box(1.1, 0.18, 0.25, mat(0xe4d7a1), x + (x < 0 ? 0.4 : -0.4), 6.5, z);
}

for (let z = -120; z < 120; z += 24) {
  streetLight(-10.5, z);
  streetLight(10.5, z);
}

// CARS
function car(x, z, color) {
  const group = new THREE.Group();
  const paint = mat(color, 0.35);
  const dark = mat(0x20262c);

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 4.5), paint);
  base.position.y = 0.75;
  group.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.8, 2.2), glassMat);
  cabin.position.set(0, 1.35, -0.2);
  group.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
  for (const wx of [-1.12, 1.12]) {
    for (const wz of [-1.4, 1.4]) {
      const wheel = new THREE.Mesh(wheelGeo, dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.45, wz);
      group.add(wheel);
    }
  }

  group.position.set(x, 0, z);
  group.castShadow = true;
  scene.add(group);
}

car(-7.2, 12, 0x315c9b);
car(7.2, -25, 0x9a4339);
car(-7.2, -48, 0xb8b8b8);

// PLAYER
const player = new THREE.Group();
const skin = mat(0xe4b899);
const outfit = mat(0x253c75);
const trousers = mat(0x252a32);

const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.5), outfit);
torso.position.y = 1.55;
player.add(torso);

const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), skin);
head.position.y = 2.45;
player.add(head);

const legs = [];
for (const x of [-0.23, 0.23]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 0.35), trousers);
  leg.position.set(x, 0.55, 0);
  player.add(leg);
  legs.push(leg);
}

scene.add(player);
player.position.set(0, 0, 0);

// MOBILE JOYSTICK
const joystick = document.createElement('div');
joystick.style.cssText = `
position:fixed;left:25px;bottom:30px;width:120px;height:120px;
border-radius:50%;background:rgba(30,40,50,.35);
border:2px solid rgba(255,255,255,.65);
touch-action:none;display:flex;align-items:center;justify-content:center;
`;
const knob = document.createElement('div');
knob.style.cssText = `
width:48px;height:48px;border-radius:50%;
background:rgba(255,255,255,.65);
`;
joystick.appendChild(knob);
document.body.appendChild(joystick);

let moveX = 0, moveY = 0, active = false;

joystick.addEventListener('pointerdown', e => {
  active = true;
  joystick.setPointerCapture(e.pointerId);
});
joystick.addEventListener('pointermove', e => {
  if (!active) return;
  const r = joystick.getBoundingClientRect();
  moveX = (e.clientX - r.left - r.width / 2) / 45;
  moveY = (e.clientY - r.top - r.height / 2) / 45;
  const length = Math.hypot(moveX, moveY);
  if (length > 1) { moveX /= length; moveY /= length; }
  knob.style.transform = `translate(${moveX * 35}px,${moveY * 35}px)`;
});
function resetJoystick() {
  active = false;
  moveX = moveY = 0;
  knob.style.transform = 'translate(0,0)';
}
joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

// TITLE
const title = document.createElement('div');
title.innerHTML = 'LIFEBOUND <span style="font-size:11px;opacity:.8">BUILD 03</span>';
title.style.cssText = `
position:fixed;top:20px;left:20px;color:white;
font:bold 22px Arial;letter-spacing:2px;
text-shadow:0 2px 8px #000;pointer-events:none;
`;
document.body.appendChild(title);

// CAMERA + MOVEMENT
const clock = new THREE.Clock();
const targetCamera = new THREE.Vector3();
let walkTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const dx = moveX;
  const dz = moveY;
  const moving = Math.abs(dx) + Math.abs(dz) > 0.08;

  if (moving) {
    player.position.x += dx * 7 * dt;
    player.position.z += dz * 7 * dt;
    player.rotation.y = Math.atan2(dx, dz);
    walkTime += dt * 9;
    legs[0].rotation.x = Math.sin(walkTime) * 0.55;
    legs[1].rotation.x = -Math.sin(walkTime) * 0.55;
  } else {
    legs[0].rotation.x = 0;
    legs[1].rotation.x = 0;
  }

  player.position.x = THREE.MathUtils.clamp(player.position.x, -8, 8);

  targetCamera.set(
    player.position.x,
    5.5,
    player.position.z + 9
  );
  camera.position.lerp(targetCamera, 1 - Math.pow(0.001, dt));
  camera.lookAt(player.position.x, 1.4, player.position.z);

  renderer.render(scene, camera);
}
animate();

// RESIZE
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
  
