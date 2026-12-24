import * as THREE from './../libs/three.module.min.js';

THREE.Cache.enabled = true; // several bodies share texture files

export function SolarSystem (scene, planets, sun) {
	const loader = new THREE.TextureLoader();
	const astrionomicalBodies = [];

	const solarSystem = new THREE.Group();
	scene.add(solarSystem);

	const sunMesh = createBody(sun.name, sun.size, 0, solarSystem, astrionomicalBodies, loader, 0, sun.texturePath, sun.illuminated ?? true);

	planets.forEach(planet => {
		const planetOrbit = createOrbit(solarSystem);
		planet.orbit = planetOrbit;
		planet.mesh = createBody(planet.name, planet.size, planet.distanceX, planetOrbit, astrionomicalBodies, loader, planet.selfTilt, planet.texture, planet.illuminated);
		createOrbitLine(planet.distanceX, scene, planet.revolutionTiltAngle);

		planet.moons.forEach(moon => {
			const moonOrbit = createOrbit(planetOrbit, planet.distanceX);
			moon.orbit = moonOrbit;
			moon.mesh = createBody(moon.name, moon.size, moon.distanceX, moonOrbit, astrionomicalBodies, loader, moon.selfTilt, moon.texture, moon.illuminated);
			// the line lives inside the (already tilted) moon orbit, so it needs no extra tilt
			createOrbitLine(moon.distanceX, moonOrbit, 0, 0.2);
		});
	});

	this.update = function (time) {
		planets.forEach(planet => {
			planet.orbit.rotation.y = time * planet.revolutionSpeed + planet.revolutionSpeedOffset;
			planet.orbit.rotation.x = THREE.MathUtils.degToRad(planet.revolutionTiltAngle || 0);
			planet.mesh.rotation.y = time * planet.rotationSpeed;

			planet.moons.forEach(moon => {
				moon.orbit.rotation.y = time * moon.revolutionSpeed + moon.revolutionSpeedOffset;
				moon.orbit.rotation.x = THREE.MathUtils.degToRad(moon.revolutionTiltAngle || 0);
				moon.mesh.rotation.y = time * moon.rotationSpeed;
			});
		});

		sunMesh.rotation.y = time * 0.1;
	};

	this.getAstrionomicalBodies = function () {
		return astrionomicalBodies;
	};
}

function createOrbit (parent, distanceX = 0) {
	const orbit = new THREE.Group();
	orbit.position.x = distanceX;
	parent.add(orbit);
	return orbit;
}

function createBody (name, size, distanceX, orbit, astrionomicalBodies, loader, selfTilt = 90, texturePath = null, illuminated = false) {
	const geometry = new THREE.SphereGeometry(size, 32, 16);
	const texture = loader.load(texturePath ?? "assets/textures/" + name + ".jpg");
	texture.colorSpace = THREE.SRGBColorSpace; // image files are sRGB; without this they render washed out
	const material = illuminated ? new THREE.MeshBasicMaterial({ map: texture }) : new THREE.MeshPhongMaterial({ map: texture });
	const mesh = new THREE.Mesh(geometry, material);

	mesh.position.set(distanceX, 0, 0);
	mesh.rotation.set(THREE.MathUtils.degToRad(selfTilt), 0, 0);
	mesh.name = name;

	orbit.add(mesh);
	astrionomicalBodies.push(mesh);
	return mesh;
}

function createOrbitLine (distanceX, parent, tilt = 0, orbitLineHalfWidth = 1) {
	const geometry = new THREE.RingGeometry(distanceX - orbitLineHalfWidth, distanceX + orbitLineHalfWidth, 80);
	const material = new THREE.MeshBasicMaterial({
		color: 0xf5e96c,
		opacity: 0.2,
		transparent: true,
		side: THREE.DoubleSide
	});
	const mesh = new THREE.Mesh(geometry, material);
	mesh.rotation.x = THREE.MathUtils.degToRad(tilt + 90);
	parent.add(mesh);
}
