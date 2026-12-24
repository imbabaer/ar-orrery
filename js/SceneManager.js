/*
SceneManager owns the three.js side: scene, renderer, camera, scene subjects and the render loop.
A SceneSubject is one entity in the scene (see sceneSubjects/SceneSubjectTemplate.js).
*/

import * as THREE from './libs/three.module.min.js';
import { SolarSystem } from './sceneSubjects/SolarSystem.js';
import { AmbientLight } from './sceneSubjects/AmbientLight.js';
import { SunLight } from './sceneSubjects/SunLight.js';
import { Stars } from './sceneSubjects/astronomicalBodies/Stars.js';
import { MyCameraControls } from './cameraControls/MyCameraControls.js';
import { ARButton } from './libs/ARButton.js';
import { systems } from './sceneSubjects/systems.js';

// AR: scene units per real meter at session start (1:500 -> outermost orbit ~1.5 m), zoom limits, sun distance ahead of the start pose
const AR_START_SCALE = 500;
const AR_MIN_SCALE = 50;
const AR_MAX_SCALE = 2000;
const SUN_AHEAD = 1.5;

export function SceneManager (canvas) {
	const systemName = new URLSearchParams(window.location.search).get('system_name');
	const currentSystem = systems[systemName] ?? Object.values(systems)[0];
	document.getElementById('title').textContent = (systems[systemName] ? systemName : Object.keys(systems)[0]) + ' System';

	const scene = new THREE.Scene();
	scene.background = new THREE.Color('#000');

	const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
	renderer.xr.enabled = true;

	const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 10000);
	resetCamera();

	// WebXR applies the device pose inside the camera's parent, so scaling this group makes 1 real meter = `scale` scene units
	const dolly = new THREE.Group();
	dolly.add(camera);
	scene.add(dolly);

	const cameraControls = new MyCameraControls(camera, canvas);

	document.body.appendChild(ARButton.createButton(renderer));

	renderer.xr.addEventListener('sessionstart', () => {
		camera.near = 0.01; // XR depth range is in meters
		camera.far = 100;
		setArScale(AR_START_SCALE);
	});
	renderer.xr.addEventListener('sessionend', () => {
		camera.near = 1;
		camera.far = 10000;
		dolly.scale.setScalar(1);
		dolly.position.set(0, 0, 0);
		sunLight.light.intensity = currentSystem.sun.intensity;
		resetCamera();
		camera.updateProjectionMatrix();
	});

	// keeps the sun fixed SUN_AHEAD meters in front of the start pose while zooming
	function setArScale (scale) {
		scale = THREE.MathUtils.clamp(scale, AR_MIN_SCALE, AR_MAX_SCALE);
		dolly.scale.setScalar(scale);
		dolly.position.set(0, 0, SUN_AHEAD * scale);
		// three lights in view space, which the dolly scale turns into meters: undo the 1/d² falloff change
		sunLight.light.intensity = currentSystem.sun.intensity / (scale * scale);
	}

	// pinch zoom in AR: touches land on ARButton's full-screen dom-overlay and bubble to window
	let pinchStartDist = 0;
	let pinchStartScale = 1;
	const touchDist = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
	window.addEventListener('touchstart', (event) => {
		if (!renderer.xr.isPresenting || event.touches.length !== 2) return;
		pinchStartDist = touchDist(event.touches);
		pinchStartScale = dolly.scale.x;
	});
	window.addEventListener('touchmove', (event) => {
		if (!renderer.xr.isPresenting || event.touches.length !== 2 || pinchStartDist === 0) return;
		setArScale(pinchStartScale * pinchStartDist / touchDist(event.touches));
	});
	window.addEventListener('touchend', () => { pinchStartDist = 0; });

	const sunLight = new SunLight(scene, currentSystem.sun);
	const sceneSubjects = [
		new SolarSystem(scene, currentSystem.planets, currentSystem.sun),
		new AmbientLight(scene, currentSystem.ambient),
		sunLight,
		...currentSystem.stars.map(options => new Stars(scene, options)),
	];

	// single loop for both desktop and XR (window rAF is not guaranteed to run during an XR session)
	renderer.setAnimationLoop((time) => {
		time *= 0.001;
		for (const subject of sceneSubjects) subject.update(time);
		if (!renderer.xr.isPresenting) cameraControls.update();
		renderer.render(scene, camera);
	});

	function resetCamera () {
		camera.position.set(0, 300, 750);
		camera.lookAt(0, 0, 0);
	}

	this.onWindowResize = function () {
		if (renderer.xr.isPresenting) return; // three ignores resizes while presenting
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize(window.innerWidth, window.innerHeight);
	};
}
