
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ================= LIFEBOUND BUILD 03 =================
// Full-file replacement. No other file needs editing.

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa6c9e8);
scene.fog = new THREE.Fog(0xa6c9e8, 65, 230);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 350);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

document.body.style.cssText = `
margin:0;overflow:hidden;background:#a6c9e8;
font-family:Arial,sans-serif;touch-action:none;
`;
document.body.appendChild(renderer.domElement);

// ---------- LIGHTS ----------
scene.add(new THREE.HemisphereLight(0xd9edff, 0x48563b, 2.4));

const sun = new THREE.DirectionalLight(0xffedcf, 3);
sun.position.set(-35, 65, 45);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -45;
sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45;
sun.shadow.camera.bottom = -45;
scene.add(sun);

// ---------- MATERIALS ----------
const material = (color, roughness = 0.9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const grassMat = material(0x667d4f);
const asphaltMat = material(0x34383e);
const concreteMat = material(0xbab8b0);
const lineMat = material(0xe7e2d4);
const windowMat = material(0x83b5ce, 0.28, 0.25);
const darkMat = material(0x272b30);
const barkMat = material(0x72503a);
const leafMat = material(0x386b42);

// ---------- HELPERS ----------
function addBox(w, h, d, mat, x, y, z, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addCylinder(radiusTop, radiusBottom, height, mat, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 12),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

// ---------- WORLD ----------
addBox(350, 0.2, 350, grassMat, 0, -0.16, 0, false);
addBox(16, 0.12, 300, asphaltMat, 0, 0, 0, false);
addBox(3, 0.2, 300, concreteMat, -9.5, 0.04, 0, false);
addBox(3, 0.2, 300, concreteMat, 9.5, 0.04, 0, false);

for (let z = -145; z < 145; z += 12) {
  addBox(0.18, 0.025, 5, lineMat, 0, 0.075, z, false);
}

// ---------- BUILDINGS ----------
const buildingPalette = [
  0xd1bda8, 0xb8c7ce, 0xc7c1b6, 0xb1afa5,
  0xded2bf, 0x9aacab, 0xc3a99a
];

function makeBuilding(x, z, width, height, depth, color) {
  const wall = material(color);
  addBox(width, height, depth, wall, x, height / 2, z);
  addBox(width + 0.35, 0.25, depth + 0.35,
    material(0x5b5b58), x, height + 0.1, z);

  const floors = Math.floor(height / 3);
  const cols = Math.max(2, Math.floor(width / 2.5));

  for (let floor = 0; floor < floors; floor++) {
    for (let col = 0; col < cols; col++) {
      const wx = x - width / 2 + (col + 0.5) * (width / cols);
      const wy = 1.2 + floor * 2.8;
      const front = z + depth / 2 + 0.04;

      addBox(1, 1.45, 0.07, windowMat, wx, wy, front, false);
      addBox(1.08, 0.07, 0.08, lineMat, wx, wy - 0.74, front + 0.03, false);
      addBox(0.07, 1.52, 0.08, lineMat, wx, wy, front + 0.03, false);
    }
  }

  // Entrance
  addBox(1.25, 2.1, 0.14, material(0x594435), x, 1.05, z + depth / 2 + 0.1);
}

for (let z = -120; z <= 120; z += 22) {
  const hLeft = 10 + Math.random() * 13;
  const hRight = 12 + Math.random() * 15;

  makeBuilding(-20, z, 14, hLeft, 12,
    buildingPalette[Math.floor(Math.random() * buildingPalette.length)]);
  makeBuilding(20, z, 14, hRight, 12,
    buildingPalette[Math.floor(Math.random() * buildingPalette.length)]);
}

// ---------- TREES ----------
function makeTree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 3 * scale, 10),
    barkMat
  );
  trunk.position.set(x, 1.5 * scale, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(2 * scale, 14, 12),
    leafMat
  );
  crown.position.set(x, 4 * scale, z);
  crown.castShadow = true;
  scene.add(crown);
}

for (let z = -130; z < 130; z += 12) {
  makeTree(-12, z, 0.9);
  makeTree(12, z + 5, 1.1);
}

// ---------- STREETLIGHTS ----------
function makeLamp(x, z) {
  addCylinder(0.09, 0.13, 6, darkMat, x, 3, z);
  addBox(1.1, 0.18, 0.24, material(0xf0dfab),
    x + (x < 0 ? 0.45 : -0.45), 6.05, z);
}

for (let z = -120; z < 120; z += 24) {
  makeLamp(-10.5, z);
  makeLamp(10.5, z);
}

// ---------- PARKED CARS ----------
function makeCar(x, z, paintColor) {
  const car = new THREE.Group();
  const paint = material(paintColor, 0.35, 0.15);

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 4.3), paint);
  base.position.y = 0.72;
  car.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.8, 2.2), windowMat);
  cabin.position.set(0, 1.3, -0.15);
  car.add(cabin);

  const wheels = [];
  for (const side of [-1, 1]) {
    for (const frontBack of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.25, 16),
        darkMat
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 1.12, 0.4, frontBack * 1.35);
      car.add(wheel);
      wheels.push(wheel);
    }
  }

  car.position.set(x, 0, z);
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(car);
}

makeCar(-7.1, 15, 0x315b95);
makeCar(7.1, -28, 0xa54b40);
makeCar(-7.1, -52, 0xc0c1c4);

// ---------- PLAYER ----------
const player = new THREE.Group();
const skinMat = material(0xe1b392);
const shirtMat = material(0x334f83);
const pantsMat = material(0x282d37);
const hairMat = material(0x30231c);
const shoeMat = material(0x242424);

function playerPart(geo, mat, x, y, z) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  player.add(mesh);
  return mesh;
}

// Torso
playerPart(new THREE.CapsuleGeometry(0.42, 0.75, 5, 12),
  shirtMat, 0, 1.5, 0);

// Neck
playerPart(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 12),
  skinMat, 0, 2.08, 0);

// Head
playerPart(new THREE.SphereGeometry(0.35, 24, 20),
  skinMat, 0, 2.42, 0.03);

// Hair cap
playerPart(new THREE.SphereGeometry(0.36, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
  hairMat, 0, 2.57, 0);

// Hair sides
playerPart(new THREE.BoxGeometry(0.13, 0.4, 0.26), hairMat, -0.30, 2.39, -0.06);
playerPart(new THREE.BoxGeometry(0.13, 0.4, 0.26), hairMat, 0.30, 2.39, -0.06);

// Eyes
const eyeMat = material(0x201815);
playerPart(new THREE.SphereGeometry(0.035, 10, 8), eyeMat, -0.12, 2.45, 0.34);
playerPart(new THREE.SphereGeometry(0.035, 10, 8), eyeMat, 0.12, 2.45, 0.34);

// Legs
const legs = [];
for (const x of [-0.19, 0.19]) {
  const leg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.52, 4, 8), pantsMat
  );
  leg.position.set(x, 0.55, 0);
  leg.castShadow = true;
  player.add(leg);
  legs.push(leg);

  playerPart(new THREE.BoxGeometry(0.27, 0.14, 0.4),
    shoeMat, x, 0.11, 0.08);
}

// Arms
const arms = [];
for (const x of [-0.5, 0.5]) {
  const arm = new THREE.Group();
  arm.position.set(x, 1.82, 0);
  player.add(arm);

  const upper = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.13, 0.42, 4, 8), shirtMat
  );
  upper.position.y = -0.3;
  arm.add(upper);

  const hand = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12), skinMat
  );
  hand.position.y = -0.63;
  arm.add(hand);

  arms.push(arm);
}

scene.add(player);
player.position.set(0, 0, 0);

// ---------- MOBILE JOYSTICK ----------
const joystick = document.createElement('div');
joystick.style.cssText = `
position:fixed;left:22px;bottom:28px;width:120px;height:120px;
border-radius:50%;background:rgba(25,35,45,.35);
border:2px solid rgba(255,255,255,.55);
display:flex;align-items:center;justify-content:center;
touch-action:none;user-select:none;
`;

const knob = document.createElement('div');
knob.style.cssText = `
width:48px;height:48px;border-radius:50%;
background:rgba(255,255,255,.7);
`;
joystick.appendChild(knob);
document.body.appendChild(joystick);

let moveX = 0, moveY = 0, touching = false;

joystick.addEventListener('pointerdown', e => {
  touching = true;
  joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener('pointermove', e => {
  if (!touching) return;
  const r = joystick.getBoundingClientRect();
  moveX = (e.clientX - r.left - r.width / 2) / 42;
  moveY = (e.clientY - r.top - r.height / 2) / 42;
  const len = Math.hypot(moveX, moveY);
  if (len > 1) { moveX /= len; moveY /= len; }
  knob.style.transform = `translate(${moveX * 34}px,${moveY * 34}px)`;
});

function releaseJoystick() {
  touching = false;
  moveX = moveY = 0;
  knob.style.transform = 'translate(0,0)';
}
joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);

// ---------- HUD ----------
const hud = document.createElement('div');
hud.innerHTML = 'LIFEBOUND <span style="font-size:11px;letter-spacing:1px">BUILD 03</span>';
hud.style.cssText = `
position:fixed;top:18px;left:18px;color:white;font:bold 22px Arial;
letter-spacing:2px;text-shadow:0 2px 8px #000;pointer-events:none;
`;
document.body.appendChild(hud);

// ---------- MOVEMENT + CAMERA ----------
const clock = new THREE.Clock();
const cameraTarget = new THREE.Vector3();
let walkPhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const moving = Math.abs(moveX) + Math.abs(moveY) > 0.08;

  if (moving) {
    player.position.x += moveX * 6.5 * dt;
    player.position.z += moveY * 6.5 * dt;
    player.rotation.y = Math.atan2(moveX, moveY);

    walkPhase += dt * 9;
    legs[0].rotation.x = Math.sin(walkPhase) * 0.55;
    legs[1].rotation.x = -Math.sin(walkPhase) * 0.55;
    arms[0].rotation.x = -Math.sin(walkPhase) * 0.4;
    arms[1].rotation.x = Math.sin(walkPhase) * 0.4;
  } else {
    legs.forEach(l => l.rotation.x = 0);
    arms.forEach(a => a.rotation.x = 0);
  }

  player.position.x = THREE.MathUtils.clamp(player.position.x, -8, 8);

  cameraTarget.set(player.position.x, 5, player.position.z + 8);
  camera.position.lerp(cameraTarget, 1 - Math.pow(0.001, dt));
  camera.lookAt(player.position.x, 1.4, player.position.z);

  renderer.render(scene, camera);
}
animate();

// ---------- RESIZE ----------
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
