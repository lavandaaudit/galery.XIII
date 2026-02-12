import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls;
let starField, galleryWall, artwork, ambientLight;
let lights = { left: null, center: null, right: null };
let moveState = { forward: false, backward: false, left: false, right: false };

const moveSpeed = 0.25;
const PLAYER_HEIGHT = 1.6;

let currentType = 'jpg';
let currentIndex = 1;

init();
animate();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.012);

    camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, PLAYER_HEIGHT, 12);

    renderer = new THREE.WebGLRenderer({ antialias: true, stencil: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.05);
    scene.add(ambientLight);

    const targetPos = new THREE.Vector3(0, PLAYER_HEIGHT + 0.5, -2);

    createLights(targetPos);
    createStars();
    createFloor();
    createVolumetricDisplay(targetPos);
    createCurtains();

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 1.7;
    controls.minDistance = 1;
    controls.maxDistance = 35;
    controls.target.copy(targetPos);

    window.addEventListener('resize', onWindowResize, false);

    // UI Exposure
    window.updateLights = updateLights;
    window.moveCamera = moveCamera;
    window.stopCamera = stopCamera;
    window.resetPosition = resetPosition;
    window.nextContent = nextContent;
    window.prevContent = prevContent;
    window.randomContent = randomContent;

    updateUI();
    loadContent();
    setupJoystick();
    setTimeout(hideLoading, 600);
}

function createLights(target) {
    const shadowTarget = new THREE.Object3D();
    shadowTarget.position.copy(target);
    scene.add(shadowTarget);

    const setupLight = (name, xPos, color, intensity) => {
        const light = new THREE.SpotLight(color, intensity);
        light.position.set(xPos, 7, 6);
        light.target = shadowTarget;
        light.angle = 0.55;
        light.penumbra = 0.6;
        light.decay = 1.6;
        light.distance = 45;
        light.castShadow = true;
        scene.add(light);
        lights[name] = light;
    };

    setupLight('left', -6, 0xff0000, 500);
    setupLight('center', 0, 0xffffff, 500);
    setupLight('right', 6, 0x0000ff, 500);
}

function updateLights() {
    ['left', 'center', 'right'].forEach(pos => {
        const colorInput = document.getElementById(`color-${pos}`);
        const intensityInput = document.getElementById(`int-${pos}`);
        if (!colorInput || !intensityInput) return;

        const color = colorInput.value;
        const intensity = intensityInput.value;

        // Update 3D Light
        if (lights[pos]) {
            lights[pos].color.set(color);
            lights[pos].intensity = parseFloat(intensity);
        }

        // Update UI Icon color
        const icon = colorInput.parentElement.querySelector('.c-icon');
        if (icon) icon.style.background = color;
    });
}

function loadContent() {
    const filename = `${currentIndex}.${currentType}`;
    const loader = new THREE.TextureLoader();
    loader.load(filename,
        (texture) => {
            artwork.material.map = texture;
            artwork.material.color.set(0xffffff);
            artwork.material.needsUpdate = true;
        },
        undefined,
        () => generatePlaceholder(filename)
    );
}

function generatePlaceholder(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 10;
    ctx.strokeRect(50, 50, 412, 412);
    ctx.fillStyle = '#444';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.toUpperCase(), 256, 256);
    ctx.font = '24px sans-serif';
    ctx.fillText('COLLECTION ITEM', 256, 310);

    artwork.material.map = new THREE.CanvasTexture(canvas);
    artwork.material.color.set(0xcccccc);
    artwork.material.needsUpdate = true;
}

function nextContent() {
    currentIndex++;
    if (currentIndex > 13) {
        currentIndex = 1;
        currentType = currentType === 'jpg' ? 'gif' : 'jpg';
    }
    updateUI();
    loadContent();
}

function prevContent() {
    currentIndex--;
    if (currentIndex < 1) {
        currentIndex = 13;
        currentType = currentType === 'jpg' ? 'gif' : 'jpg';
    }
    updateUI();
    loadContent();
}

function randomContent() {
    currentIndex = Math.floor(Math.random() * 13) + 1;
    currentType = Math.random() > 0.5 ? 'jpg' : 'gif';
    updateUI();
    loadContent();
}

function updateUI() {
    const typeEl = document.getElementById('current-type');
    const indexEl = document.getElementById('current-index');
    if (typeEl) typeEl.innerText = currentType.toUpperCase();
    if (indexEl) indexEl.innerText = `${currentIndex}/13`;
}

function createStars() {
    const starGeo = new THREE.BufferGeometry();
    const count = 15000;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 1200;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 1200;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 1200;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.6 }));
    scene.add(starField);
}

function createFloor() {
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(500, 500),
        new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 0.1, metalness: 0.7 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
}

function createVolumetricDisplay(pos) {
    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(16, 12, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x080808 })
    );
    wall.position.set(pos.x, pos.y + 1, pos.z - 0.6);
    scene.add(wall);

    const frame = new THREE.Mesh(
        new THREE.BoxGeometry(6.6, 4.6, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.1 })
    );
    frame.position.set(pos.x, pos.y + 0.5, pos.z + 0.1);
    scene.add(frame);

    artwork = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4),
        new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 0.02 })
    );
    artwork.position.set(pos.x, pos.y + 0.5, pos.z + 0.31);
    artwork.castShadow = true;
    scene.add(artwork);
}

function createCurtains() {
    const curtainGeo = new THREE.PlaneGeometry(10, 20, 10, 10);
    const posArr = curtainGeo.attributes.position.array;
    for (let i = 0; i < posArr.length; i += 3) {
        posArr[i + 2] = Math.sin(posArr[i] * 1.5) * 0.5;
    }
    const mat = new THREE.MeshStandardMaterial({ color: 0x050303, side: THREE.DoubleSide });
    const left = new THREE.Mesh(curtainGeo, mat);
    left.position.set(-11, 7, 3); left.rotation.y = Math.PI / 3;
    scene.add(left);
    const right = new THREE.Mesh(curtainGeo, mat);
    right.position.set(11, 7, 3); right.rotation.y = -Math.PI / 3;
    scene.add(right);
}

function moveCamera(dir) { moveState[dir] = true; }
function stopCamera() { Object.keys(moveState).forEach(k => moveState[k] = false); }
function resetPosition() { camera.position.set(0, PLAYER_HEIGHT, 12); controls.target.set(0, PLAYER_HEIGHT + 0.5, -2); }

function setupJoystick() {
    const thumb = document.getElementById('joystick-thumb');
    let active = false;
    let startX, startY;
    if (!thumb) return;
    thumb.addEventListener('mousedown', (e) => { active = true; startX = e.clientX; startY = e.clientY; });
    window.addEventListener('mousemove', (e) => {
        if (!active) return;
        const dx = e.clientX - startX; const dy = e.clientY - startY;
        const dist = Math.min(Math.sqrt(dx * dx + dy * dy), 15);
        const angle = Math.atan2(dy, dx);
        thumb.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
        moveState.forward = dy < -6; moveState.backward = dy > 6;
        moveState.left = dx < -6; moveState.right = dx > 6;
    });
    window.addEventListener('mouseup', () => { active = false; thumb.style.transform = `translate(0px, 0px)`; stopCamera(); });
}

function onWindowResize() { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); }
function hideLoading() { const ls = document.getElementById('loading-screen'); if (ls) { ls.style.opacity = '0'; setTimeout(() => ls.style.display = 'none', 600); } }

function animate() {
    requestAnimationFrame(animate);
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    const side = new THREE.Vector3().crossVectors(camera.up, dir).normalize();

    if (moveState.forward) camera.position.addScaledVector(dir, moveSpeed);
    if (moveState.backward) camera.position.addScaledVector(dir, -moveSpeed);
    if (moveState.left) camera.position.addScaledVector(side, moveSpeed);
    if (moveState.right) camera.position.addScaledVector(side, -moveSpeed);
    camera.position.y = PLAYER_HEIGHT;

    if (starField) {
        starField.rotation.y += 0.0006;
        starField.position.z += Math.sin(Date.now() * 0.001) * 0.1;
    }
    controls.update();
    renderer.render(scene, camera);
}
