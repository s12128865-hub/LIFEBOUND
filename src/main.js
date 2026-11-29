import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.background = '#9db7cc';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db7cc);
scene.fog = new THREE.Fog(0x9db7cc, 90, 250);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
document.body.appendChild(renderer.domElement);

const loader = new GLTFLoader();

scene.add(new THREE.HemisphereLight(0xffffff, 0x52624b, 2.2));

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// ---------- HUD ----------
const hud = document.createElement('div');
hud.style.cssText = `
position:fixed;top:12px;left:12px;padding:12px 15px;
color:white;background:#111a24cc;border-radius:12px;
font:14px Arial;z-index:10;line-height:1.5;
`;
hud.innerHTML = '<b>LIFEBOUND</b><br>Build 04 — Asset Integration';
document.body.appendChild(hud);

const statusBox = document.createElement('div');
statusBox.style.cssText = `
position:fixed;top:92px;left:12px;max-width:80%;
padding:8px 12px;color:white;background:#111a24cc;
border-radius:8px;font:12px Arial;z-index:10;
`;
document.body.appendChild(statusBox);

const messages = [];
function status(msg) {
  messages.unshift(msg);
  messages.splice(5);
  statusBox.innerHTML = messages.map(m => '• ' + m).join('<br>');
}

// ---------- Helpers ----------
function makeBox(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = true;
  scene.add(m);
  return m;
}

function makeGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0x687d5b })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // Asphalt
  makeBox(12, 0.08, 260, 0x303238, 0, 0.01, -90);

  // Sidewalks
  makeBox(2.6, 0.18, 260, 0x969696, -7.3, 0.09, -90);
  makeBox(2.6, 0.18, 260, 0x969696, 7.3, 0.09, -90);

  // Center lane dashes
  for (let z = 5; z > -250; z -= 12) {
    makeBox(0.14, 0.025, 5, 0xe9e7df, 0, 0.07, z);
  }
}
makeGround();

// ---------- Fallback city ----------
function fallbackBuilding(x, z, color) {
  const building = makeBox(10, 18, 10, color, x, 9, z);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x91b6c8,
    roughness: 0.3,
    metalness: 0.25
  });

  for (let y = 3; y < 16; y += 3) {
    for (let dx = -3; dx <= 3; dx += 2) {
      const windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.7), glass);
      windowMesh.position.set(x + dx, y, z + 5.05);
      scene.add(windowMesh);
    }
  }
  return building;
}

fallbackBuilding(-18, -40, 0x989b9e);
fallbackBuilding(18, -50, 0xb2a99e);
fallbackBuilding(-18, -80, 0xa5aaa2);
fallbackBuilding(18, -95, 0x899ca6);

// ---------- Player ----------
const player = new THREE.Group();
scene.add(player);

const fallback = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.28, 0.65, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0x4b77cc })
);
body.position.y = 1.05;
fallback.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xe1b99c })
);
head.position.y = 1.7;
fallback.add(head);
player.add(fallback);

let mixer = null;
let walkAction = null;
let idleAction = null;

// Center model and resize by its height
function fitModel(model, targetHeight) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  if (size.y < 0.001) return;

  model.scale.multiplyScalar(targetHeight / size.y);

  const scaledBounds = new THREE.Box3().setFromObject(model);
  const center = scaledBounds.getCenter(new THREE.Vector3());

  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBounds.min.y;
}

// Load a single model
function loadModel(path, targetHeight, pos, onSuccess, onFailure) {
  status('Loading ' + path.split('/').pop());

  loader.load(
    path,
    (gltf) => {
      const model = gltf.scene;
      fitModel(model, targetHeight);

      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      model.position.set(pos.x, pos.y, pos.z);
      scene.add(model);

      if (onSuccess) onSuccess(model, gltf);
      status('Loaded ' + path.split('/').pop());
    },
    undefined,
    (error) => {
      console.error(error);
      status('Failed: ' + path.split('/').pop());
      if (onFailure) onFailure(error);
    }
  );
}

// ---------- Female character ----------
loadModel(
  './realistic_human_3d_model_ai-generated.glb',
  1.7,
  { x: 0, y: 0, z: 0 },
  (model, gltf) => {
    player.remove(fallback);
    model.position.set(0, 0, 0);
    player.add(model);

    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      const clips = gltf.animations;

      const walkClip = clips.find(c => /walk|run/i.test(c.name));
      const idleClip = clips.find(c => /idle|stand/i.test(c.name));

      if (walkClip) {
        walkAction = mixer.clipAction(walkClip);
        walkAction.play();
        walkAction.enabled = false;
      }

      if (idleClip) {
        idleAction = mixer.clipAction(idleClip);
        idleAction.play();
      }
    }
  },
  () => status('Fallback player remains active')
);

// ---------- Building ----------
loadModel(
  './full_gameready_city_buildings_hongkong.glb',
  28,
  { x: -20, y: 0, z: -42 }
);

// ---------- Trees: load once, clone ----------
loader.load(
  './realistic_tree_models_for_games.glb',
  (gltf) => {
    const tree = gltf.scene;
    fitModel(tree, 5);

    for (let i = 0; i < 8; i++) {
      const leftTree = tree.clone(true);
      leftTree.position.set(-10, 0, -15 - i * 22);
      scene.add(leftTree);

      const rightTree = tree.clone(true);
      rightTree.position.set(10, 0, -26 - i * 22);
      scene.add(rightTree);
    }
    status('Trees added');
  },
  undefined,
  () => status('Tree model failed to load')
);

// ---------- Car ----------
loadModel(
  './rigged_car_mustang_1965_with_engine_3d_model.glb',
  1.7,
  { x: 4.5, y: 0, z: -12 }
);

// ---------- Road asset ----------
loadModel(
  './tunnel_road.glb',
  12,
  { x: 0, y: 0, z: -65 }
);

// ---------- Touch joystick ----------
const joystick = document.createElement('div');
joystick.style.cssText = `
position:fixed;left:24px;bottom:30px;width:120px;height:120px;
border-radius:50%;background:#ffffff30;border:2px solid #ffffff88;
touch-action:none;z-index:15;
`;
document.body.appendChild(joystick);

const knob = document.createElement('div');
knob.style.cssText = `
position:absolute;left:35px;top:35px;width:50px;height:50px;
border-radius:50%;background:#ffffffbb;
`;
joystick.appendChild(knob);

let moveX = 0;
let moveY = 0;
let activePointer = null;

joystick.addEventListener('pointerdown', e => {
  activePointer = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  handleJoystick(e);
});
joystick.addEventListener('pointermove', e => {
  if (e.pointerId === activePointer) handleJoystick(e);
});

function handleJoystick(e) {
  const r = joystick.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const max = 36;
  const len = Math.hypot(dx, dy);
  if (len > max) {
    dx *= max / len;
    dy *= max / len;
  }
  moveX = dx / max;
  moveY = dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
function resetJoystick() {
  activePointer = null;
  moveX = 0;
  moveY = 0;
  knob.style.transform = 'translate(0,0)';
}
joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

// ---------- Controls & camera ----------
const keys = {};
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

camera.position.set(0, 4, 8);
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  let x = moveX;
  let z = moveY;

  if (keys['w'] || keys['arrowup']) z -= 1;
  if (keys['s'] || keys['arrowdown']) z += 1;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;

  const moving = Math.hypot(x, z) > 0.15;

  if (moving) {
    const direction = new THREE.Vector3(x, 0, z).normalize();
    player.position.addScaledVector(direction, 4.5 * dt);
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  if (mixer) mixer.update(dt);
  if (walkAction) walkAction.enabled = moving;
  if (idleAction) idleAction.enabled = !moving;

  const desiredCamera = new THREE.Vector3(
    player.position.x,
    player.position.y + 4,
    player.position.z + 7
  );
  camera.position.lerp(desiredCamera, 0.08);
  camera.lookAt(player.position.x, player.position.y + 1.1, player.position.z);

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
