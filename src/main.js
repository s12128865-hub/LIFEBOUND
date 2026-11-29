

import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9cce0);
scene.fog = new THREE.Fog(0xb9cce0, 35, 150);

const camera = new THREE.PerspectiveCamera(
  70, window.innerWidth / window.innerHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

// Lighting
const sunlight = new THREE.DirectionalLight(0xffffff, 3);
sunlight.position.set(30, 50, 20);
sunlight.castShadow = true;
scene.add(sunlight);
scene.add(new THREE.HemisphereLight(0xbddcff, 0x66704e, 2));

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: 0x71856c })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Road
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 300),
  new THREE.MeshStandardMaterial({ color: 0x33363b })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
road.receiveShadow = true;
scene.add(road);

// Sidewalks
for (const x of [-8, 8]) {
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 300),
    new THREE.MeshStandardMaterial({ color: 0xaaaaaa })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(x, 0.04, 0);
  scene.add(path);
}

// Trees
function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.3, 3, 8),
    new THREE.MeshStandardMaterial({ color: 0x63452c })
  );
  trunk.position.set(x, 1.5, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x356b39 })
  );
  leaves.position.set(x, 4, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

for (let z = -60; z <= 60; z += 12) {
  createTree(-14, z);
  createTree(14, z);
}

// Buildings
function createBuilding(x, z, color, w, h, d) {
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  );
  building.position.set(x, h / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
}

createBuilding(-24, -15, 0xc8b9a5, 14, 12, 18);
createBuilding(24, -20, 0xd2c5b6, 16, 15, 20);
createBuilding(-25, 20, 0xb6b5c2, 18, 10, 16);
createBuilding(25, 25, 0xc5b4a0, 15, 13, 18);

// Player
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.45, 1, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0xe6d8ca })
);
body.position.y = 1.35;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.32, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xf0d2bc })
);
head.position.y = 2.3;
head.castShadow = true;
player.add(head);

scene.add(player);
player.position.set(0, 0, 5);

// Camera
camera.position.set(0, 5, 10);

// Controls
const keys = {};
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

const joystick = document.createElement('div');
joystick.innerHTML = '◉';
joystick.style.cssText = `
position:fixed;bottom:35px;left:35px;
width:100px;height:100px;border-radius:50%;
background:#ffffff44;border:2px solid #ffffff88;
color:white;display:flex;align-items:center;justify-content:center;
font-size:35px;touch-action:none;z-index:10`;
document.body.appendChild(joystick);

let moveX = 0, moveZ = 0;
joystick.addEventListener('touchmove', e => {
  e.preventDefault();
  const t = e.touches[0];
  const r = joystick.getBoundingClientRect();
  moveX = (t.clientX - (r.left + r.width / 2)) / 45;
  moveZ = (t.clientY - (r.top + r.height / 2)) / 45;
  const len = Math.hypot(moveX, moveZ);
  if (len > 1) { moveX /= len; moveZ /= len; }
}, { passive: false });

joystick.addEventListener('touchend', () => {
  moveX = 0;
  moveZ = 0;
});

function animate() {
  requestAnimationFrame(animate);

  const speed = 0.12;
  player.position.x += moveX * speed;
  player.position.z += moveZ * speed;

  camera.position.x = player.position.x;
  camera.position.z = player.position.z + 9;
  camera.lookAt(player.position.x, 1.5, player.position.z);

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
