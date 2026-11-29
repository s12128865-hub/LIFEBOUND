
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cc8e8);
scene.fog = new THREE.Fog(0x9cc8e8, 100, 400);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 800);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

document.body.style.cssText = 'margin:0;overflow:hidden;background:#9cc8e8;font-family:Arial;';
document.body.appendChild(renderer.domElement);
renderer.domElement.style.cssText = 'display:block;width:100vw;height:100vh;touch-action:none;';

const loader = new GLTFLoader();

const hemi = new THREE.HemisphereLight(0xe4f3ff, 0x5c4933, 2.0);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff0d5, 3);
sun.position.set(70, 100, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(600, 600),
  new THREE.MeshStandardMaterial({ color: 0x6c9860 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.04;
ground.receiveShadow = true;
scene.add(ground);

// Roads and sidewalks
function makeRoad(x, z, w, d, color) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.12, d),
    new THREE.MeshStandardMaterial({ color })
  );
  m.position.set(x, 0.02, z);
  m.receiveShadow = true;
  scene.add(m);
}

makeRoad(0, -18, 14, 300, 0x34383c);
makeRoad(-18, 0, 300, 12, 0x34383c);

// Road markings
for (let z = -150; z < 150; z += 12) {
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.04, 5),
    new THREE.MeshBasicMaterial({ color: 0xf4f0dc })
  );
  stripe.position.set(0, 0.1, z);
  scene.add(stripe);
}

// Simple city blocks as backup environment
function createBuilding(x, z, w, d, h, color) {
  const group = new THREE.Group();
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  );
  building.position.y = h / 2;
  building.castShadow = true;
  building.receiveShadow = true;
  group.add(building);

  // Windows
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x9dc8d9,
    roughness: 0.25,
    metalness: 0.25
  });
  for (let y = 2; y < h - 1; y += 3) {
    for (let wx = -w / 2 + 1; wx < w / 2 - 0.5; wx += 2.5) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, 0.08), windowMat);
      win.position.set(wx, y, d / 2 + 0.06);
      group.add(win);
    }
  }
  group.position.set(x, 0, z);
  scene.add(group);
}

for (let i = 0; i < 7; i++) {
  createBuilding(-27 - i * 9, -20 - i * 24, 8, 12, 16 + (i % 3) * 7, 0x8a929a);
  createBuilding(27 + i * 9, -20 - i * 24, 8, 12, 20 + (i % 4) * 6, 0xb4a18e);
}

// Asset loader
function loadAsset(filename, targetHeight, position, label) {
  return new Promise((resolve) => {
    const path = './src/' + filename;
    loader.load(
      path,
      (gltf) => {
        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());

        if (!isFinite(size.y) || size.y <= 0) {
          console.error('Invalid model dimensions:', filename);
          resolve(null);
          return;
        }

        model.scale.setScalar(targetHeight / size.y);
        model.updateMatrixWorld(true);

        // Place model inside a wrapper so centering isn't lost.
        const wrapper = new THREE.Group();
        model.position.set(
          -center.x * model.scale.x,
          -bounds.min.y * model.scale.y,
          -center.z * model.scale.z
        );
        wrapper.add(model);
        wrapper.position.set(position.x, position.y, position.z);

        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) obj.material.side = THREE.DoubleSide;
          }
        });

        scene.add(wrapper);
        console.log('Loaded:', label);
        resolve(wrapper);
      },
      undefined,
      (error) => {
        console.error('Asset failed:', filename, error);
        showError(label + ' failed to load');
        resolve(null);
      }
    );
  });
}

// Player
const player = new THREE.Group();
scene.add(player);
player.position.set(4, 0, 4);

let girlModel = null;

function makeFallbackPlayer() {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb98b75 });
  const clothesMat = new THREE.MeshStandardMaterial({ color: 0xe8e3da });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x27394c });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.8, 6, 12), clothesMat);
  body.position.y = 1.1;
  body.castShadow = true;
  player.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), bodyMat);
  head.position.y = 1.95;
  player.add(head);

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 12), pantsMat);
  legs.position.y = 0.35;
  player.add(legs);
}

function addTree(x, z, model = null) {
  if (model) {
    const tree = model.clone(true);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(1);
    scene.add(tree);
    return;
  }

  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x62452c })
  );
  trunk.position.y = 2;
  group.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x3c7843 })
  );
  leaves.position.y = 5;
  leaves.castShadow = true;
  group.add(leaves);
  group.position.set(x, 0, z);
  scene.add(group);
}
// Load uploaded 3D assets
async function loadWorldAssets() {
  // City building
  await loadAsset(
    'full_gameready_city_buildings_hongkong.glb',
    32,
    { x: -22, y: 0, z: -50 },
    'City building'
  );

  // Tree
  const treeTemplate = await loadAsset(
    'realistic_tree_models_for_games.glb',
    7,
    { x: 0, y: 0, z: 0 },
    'Tree'
  );

  if (treeTemplate) {
    scene.remove(treeTemplate);
    for (let i = 0; i < 12; i++) {
      addTree(-12, -10 - i * 13, treeTemplate);
      addTree(12, -10 - i * 13, treeTemplate);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      addTree(-12, -10 - i * 13);
      addTree(12, -10 - i * 13);
    }
  }

  // Road model
  await loadAsset(
    'tunnel_road.glb',
    5,
    { x: 28, y: 0, z: -70 },
    'Road asset'
  );

  // Car
  await loadAsset(
    'rigged_car_mustang_1965_with_engine_3d_model.glb',
    2,
    { x: 7, y: 0, z: -12 },
    'Mustang car'
  );

  // Main female character
  girlModel = await loadAsset(
    'realistic_human_3d_model_ai-generated.glb',
    1.7,
    { x: 0, y: 0, z: 0 },
    'Girl character'
  );

  if (girlModel) {
    // Remove any player fallback pieces before adding the model.
    player.clear();
    girlModel.position.set(0, 0, 0);
    player.add(girlModel);
  } else {
    makeFallbackPlayer();
  }

  // Male model uploaded, but not used in this scene yet.
}

loadWorldAssets();

// Loading/error banner
const status = document.createElement('div');
status.style.cssText = `
  position:fixed;top:12px;left:50%;transform:translateX(-50%);
  color:white;background:#101923c9;padding:10px 15px;border-radius:12px;
  font-size:13px;z-index:10;text-align:center;max-width:90vw;
`;
status.textContent = 'LIFEBOUND • Loading 3D world...';
document.body.appendChild(status);

let errorMessages = [];
function showError(message) {
  errorMessages.push(message);
  status.textContent = 'LIFEBOUND • ' + errorMessages.slice(-2).join(' | ');
}
setTimeout(() => {
  if (errorMessages.length === 0) status.textContent = 'LIFEBOUND • World loaded';
}, 12000);

// Controls
const controls = document.createElement('div');
controls.innerHTML = `
<div id="joystick" style="
  position:fixed;left:22px;bottom:32px;width:120px;height:120px;
  background:#ffffff30;border:2px solid #ffffff70;border-radius:50%;
  touch-action:none;z-index:20;">
  <div id="stick" style="
    position:absolute;left:35px;top:35px;width:46px;height:46px;
    background:#ffffffa0;border-radius:50%;"></div>
</div>
<div id="lookArea" style="
  position:fixed;right:0;top:0;width:55%;height:70%;
  touch-action:none;z-index:5;"></div>
<div style="
  position:fixed;right:20px;bottom:25px;color:white;
  background:#0008;padding:12px 16px;border-radius:12px;
  font-size:12px;z-index:10;">
  DRAG TO MOVE • DRAG RIGHT TO LOOK
</div>
`;
document.body.appendChild(controls);

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const lookArea = document.getElementById('lookArea');

let moveX = 0;
let moveZ = 0;
let joyActive = false;
let joyId = null;

joystick.addEventListener('pointerdown', (e) => {
  joyActive = true;
  joyId = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  updateJoystick(e);
});

joystick.addEventListener('pointermove', (e) => {
  if (joyActive && e.pointerId === joyId) updateJoystick(e);
});

function endJoystick(e) {
  if (e.pointerId !== joyId) return;
  joyActive = false;
  joyId = null;
  moveX = 0;
  moveZ = 0;
  stick.style.left = '35px';
  stick.style.top = '35px';
}

joystick.addEventListener('pointerup', endJoystick);
joystick.addEventListener('pointercancel', endJoystick);

function updateJoystick(e) {
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  let dx = e.clientX - cx;
  let dy = e.clientY - cy;

  const max = 38;
  const length = Math.hypot(dx, dy);
  if (length > max) {
    dx = dx / length * max;
    dy = dy / length * max;
  }

  stick.style.left = (35 + dx) + 'px';
  stick.style.top = (35 + dy) + 'px';

  moveX = dx / max;
  moveZ = dy / max;
}

// Camera look controls
let cameraAngle = 0;
let lookActive = false;
let lookId = null;
let lastLookX = 0;

lookArea.addEventListener('pointerdown', (e) => {
  lookActive = true;
  lookId = e.pointerId;
  lastLookX = e.clientX;
  lookArea.setPointerCapture(e.pointerId);
});

lookArea.addEventListener('pointermove', (e) => {
  if (!lookActive || e.pointerId !== lookId) return;
  const delta = e.clientX - lastLookX;
  cameraAngle -= delta * 0.006;
  lastLookX = e.clientX;
});

function endLook(e) {
  if (e.pointerId !== lookId) return;
  lookActive = false;
  lookId = null;
}

lookArea.addEventListener('pointerup', endLook);
lookArea.addEventListener('pointercancel', endLook);

// Camera follow
const cameraOffset = new THREE.Vector3(0, 4, 7);
const desiredCamera = new THREE.Vector3();

function updateCamera() {
  const sin = Math.sin(cameraAngle);
  const cos = Math.cos(cameraAngle);

  desiredCamera.set(
    player.position.x + cameraOffset.x * cos + cameraOffset.z * sin,
    player.position.y + cameraOffset.y,
    player.position.z + cameraOffset.z * cos - cameraOffset.x * sin
  );

  camera.position.lerp(desiredCamera, 0.12);
  camera.lookAt(player.position.x, player.position.y + 1.2, player.position.z);
}

// Game loop
const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Movement relative to camera direction
  forward.set(-Math.sin(cameraAngle), 0, -Math.cos(cameraAngle));
  right.set(Math.cos(cameraAngle), 0, -Math.sin(cameraAngle));

  const direction = new THREE.Vector3()
    .addScaledVector(forward, -moveZ)
    .addScaledVector(right, moveX);

  if (direction.lengthSq() > 0.01) {
    direction.normalize();
    player.position.addScaledVector(direction, 5 * dt);
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  updateCamera();
  renderer.render(scene, camera);
}

animate();

// Resize
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
