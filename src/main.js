import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bbbd2);
scene.fog = new THREE.Fog(0x9bbbd2, 65, 230);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

const loader = new GLTFLoader();

scene.add(new THREE.HemisphereLight(0xffffff, 0x64715d, 2));

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(-30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({ color: 0x637a58 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
ground.receiveShadow = true;
scene.add(ground);

// Road and sidewalks
function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

box(12, 0.08, 250, 0x292d32, 0, 0.02, -70);
box(2.5, 0.16, 250, 0x858585, -7.2, 0.08, -70);
box(2.5, 0.16, 250, 0x858585, 7.2, 0.08, -70);

for (let z = 10; z > -230; z -= 12) {
  box(0.16, 0.025, 5.5, 0xe9e9e9, 0, 0.08, z);
}

// Buildings
function fallbackBuilding(x, z, color) {
  const b = box(10, 16, 10, color, x, 8, z);
  const material = new THREE.MeshStandardMaterial({
    color: 0x91b6c8,
    roughness: 0.4
  });

  for (let y = 3; y < 15; y += 2.5) {
    for (let xx = -3.5; xx <= 3.5; xx += 2.2) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), material);
      w.position.set(x + xx, y, z + 5.05);
      scene.add(w);
    }
  }
  return b;
}

fallbackBuilding(-16, -35, 0xb0a89b);
fallbackBuilding(16, -45, 0x9cabb4);
fallbackBuilding(-18, -75, 0x9faaa0);
fallbackBuilding(19, -90, 0xb3a39a);

// Player
const player = new THREE.Group();
scene.add(player);

const fallbackPlayer = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.32, 0.65, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0x426dbe })
);
body.position.y = 1.05;
fallbackPlayer.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xe0b99d })
);
head.position.y = 1.75;
fallbackPlayer.add(head);
player.add(fallbackPlayer);

let characterMixer = null;
let walkAction = null;
let idleAction = null;
let characterLoaded = false;

function fitModel(model, targetHeight) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  if (!size.y) return model;

  model.scale.setScalar(targetHeight / size.y);

  const scaledBounds = new THREE.Box3().setFromObject(model);
  const center = scaledBounds.getCenter(new THREE.Vector3());

  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBounds.min.y;
  return model;
}

function loadAsset(path, targetHeight, position, onLoaded) {
  loader.load(
    path,
    (gltf) => {
      const model = gltf.scene;
      fitModel(model, targetHeight);
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      model.position.set(position.x, position.y, position.z);
      scene.add(model);
      if (onLoaded) onLoaded(model, gltf);
    },
    undefined,
    (err) => {
      console.error('Asset failed:', path, err);
      status(`Could not load: ${path.split('/').pop()}`);
    }
  );
}

// Load female character as the player
loadAsset(
  './realistic_human_3d_model_ai-generated.glb',
  1.75,
  { x: 0, y: 0, z: 0 },
  (model, gltf) => {
    player.remove(fallbackPlayer);
    model.position.set(0, 0, 0);
    player.add(model);
    characterLoaded = true;

    if (gltf.animations && gltf.animations.length) {
      characterMixer = new THREE.AnimationMixer(model);

      const clips = gltf.animations;
      const walkClip = clips.find(c => /walk|run/i.test(c.name)) || clips[0];
      const idleClip = clips.find(c => /idle|stand/i.test(c.name));

      walkAction = characterMixer.clipAction(walkClip);
      walkAction.play();

      if (idleClip) {
        idleAction = characterMixer.clipAction(idleClip);
        idleAction.play();
        walkAction.enabled = false;
      }
    }
    status('Female character loaded');
  }
);

// Load city building asset
loadAsset(
  './full_gameready_city_buildings_hongkong.glb',
  30,
  { x: -22, y: 0, z: -42 }
);

// Trees
for (let z = 0; z > -180; z -= 24) {
  loadAsset(
    './realistic_tree_models_for_games.glb',
    5,
    { x: -10, y: 0, z: z - 10 }
  );
  loadAsset(
    './realistic_tree_models_for_games.glb',
    5,
    { x: 10, y: 0, z: z - 22 }
  );
}

// Car
loadAsset(
  './rigged_car_mustang_1965_with_engine_3d_model.glb',
  2.0,
  { x: 4.5, y: 0, z: -12 }
);

// Road asset (may be a tunnel model; loaded for inspection)
loadAsset(
  './tunnel_road.glb',
  12,
  { x: 0, y: 0, z: -55 }
);

// Mobile joystick
const joystick = document.createElement('div');
joystick.style.cssText = `
  position:fixed;left:25px;bottom:35px;width:130px;height:130px;
  border-radius:50%;background:#ffffff30;border:2px solid #ffffff80;
  touch-action:none;z-index:10;
`;
document.body.appendChild(joystick);

const stick = document.createElement('div');
stick.style.cssText = `
  position:absolute;left:39px;top:39px;width:50px;height:50px;
  border-radius:50%;background:#ffffffbb;
`;
joystick.appendChild(stick);

let joystickX = 0;
let joystickY = 0;
let joyPointer = null;

joystick.addEventListener('pointerdown', e => {
  joyPointer = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  moveStick(e);
});

joystick.addEventListener('pointermove', e => {
  if (e.pointerId === joyPointer) moveStick(e);
});

function moveStick(e) {
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const max = 40;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len > max) {
    dx *= max / len;
    dy *= max / len;
  }
  joystickX = dx / max;
  joystickY = dy / max;
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
}

function resetStick() {
  joyPointer = null;
  joystickX = 0;
  joystickY = 0;
  stick.style.transform = 'translate(0px, 0px)';
}

joystick.addEventListener('pointerup', resetStick);
joystick.addEventListener('pointercancel', resetStick);

// HUD
const hud = document.createElement('div');
hud.style.cssText = `
  position:fixed;top:14px;left:14px;color:white;font:14px Arial;
  background:#0008;padding:12px 16px;border-radius:10px;z-index:10;
`;
hud.innerHTML = '<b>LIFEBOUND</b><br>Build 04 — Asset Test';
document.body.appendChild(hud);

const info = document.createElement('div');
info.style.cssText = `
  position:fixed;bottom:15px;right:15px;color:white;font:13px Arial;
  background:#0009;padding:10px;border-radius:8px;z-index:10;
`;
document.body.appendChild(info);

function status(msg) {
  info.innerText = msg;
}

status('Loading 3D assets...');

// Camera
camera.position.set(0, 5, 9);

const clock = new THREE.Clock();
const keys = {};

window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

function update() {
  requestAnimationFrame(update);
  const dt = Math.min(clock.getDelta(), 0.04);

  let x = joystickX;
  let z = joystickY;
  if (keys['w'] || keys['arrowup']) z -= 1;
  if (keys['s'] || keys['arrowdown']) z += 1;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;

  const moving = Math.abs(x) + Math.abs(z) > 0.12;
  if (moving) {
    const direction = new THREE.Vector3(x, 0, z).normalize();
    player.position.addScaledVector(direction, 5 * dt);
    player.rotation.y = Math.atan2(direction.x, direction.z);

    if (walkAction) walkAction.enabled = true;
    if (idleAction) idleAction.enabled = false;
  } else {
    if (walkAction) walkAction.enabled = false;
    if (idleAction) idleAction.enabled = true;
  }

  if (characterMixer) characterMixer.update(dt);

  const targetCam = new THREE.Vector3(
    player.position.x,
    player.position.y + 4.2,
    player.position.z + 8
  );
  camera.position.lerp(targetCam, 0.08);
  camera.lookAt(player.position.x, player.position.y + 1.2, player.position.z);

  renderer.render(scene, camera);
}

update();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
