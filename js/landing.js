// Landing page: one crystal sphere per entry in systems.js, floating in a phlogiston shader.
import * as THREE from './libs/three.module.min.js';
import { systems } from './sceneSubjects/systems.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const list = document.getElementById('spheres');

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

for (const [key, system] of Object.entries(systems)) {
	console.assert(system.planets && system.sun, `system "${key}" needs planets and sun`);
	const name = key[0].toUpperCase() + key.slice(1);
	const moons = system.planets.reduce((sum, p) => sum + (p.moons?.length ?? 0), 0);
	const n = system.planets.length;

	// rings evenly spaced by order: true distances (100..3000) would crush the inner worlds
	const orbits = system.planets.map((p, i) => `
		<span class="orbit" style="--d:${30 + 60 * (i + 1) / n}%; --t:${(8 * (i + 1) ** 1.5).toFixed(1)}s; rotate:${(p.revolutionSpeedOffset * 180 / Math.PI).toFixed(1)}deg">
			<span class="planet" style="--s:${Math.min(3 + p.size * 0.6, 14).toFixed(1)}px; background-image:url('${p.texture}')"></span>
		</span>`).join('');

	const li = document.createElement('li');
	li.innerHTML = `
		<a class="sphere" href="orrery.html?system_name=${encodeURIComponent(key)}">
			<span class="globe">
				<svg viewBox="0 0 200 200" aria-hidden="true">
					<circle class="rim" cx="100" cy="100" r="97" />
					<path id="arc-${key}" d="M -8 100 A 108 108 0 0 1 208 100" fill="none" />
					<text><textPath href="#arc-${key}" startOffset="50%">${name}</textPath></text>
				</svg>
				<span class="sun" style="background-image:url('${system.sun.texturePath}')"></span>
				${orbits}
			</span>
			<span class="enter">Enter ${name}</span>
		</a>
		<p class="count">${plural(n, 'world')}${moons ? ` and ${plural(moons, 'moon')}` : ''}</p>
		${system.tagline ? `<p class="tagline">${system.tagline}</p>` : ''}`;
	list.appendChild(li);
}

// Phlogiston: domain-warped noise through the page palette, with an oily rainbow sheen
const canvas = document.getElementById('ether');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1); // soft background, full resolution is wasted
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const uniforms = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2() } };
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
	uniforms,
	vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
	fragmentShader: `
		uniform float uTime;
		uniform vec2 uRes;
		float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
		float noise(vec2 p){
			vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
			return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
		}
		float fbm(vec2 p){
			float v = 0.0, a = 0.5;
			for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
			return v;
		}
		void main(){
			vec2 uv = gl_FragCoord.xy / uRes.y * 1.4;
			float t = uTime * 0.035;
			vec2 q = vec2(fbm(uv + t), fbm(uv + vec2(5.2, 1.3) - t));
			vec2 r = vec2(fbm(uv + 3.0 * q + vec2(1.7, 9.2) + 1.5 * t), fbm(uv + 3.0 * q + vec2(8.3, 2.8) - t));
			float f = fbm(uv + 3.0 * r);

			vec3 ether = vec3(0.122, 0.047, 0.2);   // #1f0c33
			vec3 rose  = vec3(0.761, 0.251, 0.604); // #c2409a
			vec3 teal  = vec3(0.247, 0.839, 0.776); // #3fd6c6
			vec3 brass = vec3(0.788, 0.635, 0.29);  // #c9a24a

			vec3 col = mix(ether, rose, smoothstep(0.35, 0.8, f));
			col = mix(col, teal, 0.75 * smoothstep(0.55, 1.0, length(q) * f * 1.6));
			col += brass * pow(smoothstep(0.55, 0.9, r.x), 3.0) * 0.5;
			col += 0.08 * (0.5 + 0.5 * cos(6.2831 * (f * 2.5 + vec3(0.0, 0.33, 0.67)))); // oil-on-water sheen
			col *= 0.35 + 0.65 * f;
			gl_FragColor = vec4(col, 1.0);
		}`,
})));

function resize () {
	renderer.setSize(innerWidth, innerHeight, false);
	uniforms.uRes.value.set(innerWidth, innerHeight);
	if (reducedMotion) renderer.render(scene, camera);
}
addEventListener('resize', resize);
uniforms.uTime.value = 40; // start mid-flow, not at the noise origin
resize();
if (!reducedMotion) renderer.setAnimationLoop((time) => {
	uniforms.uTime.value = 40 + time * 0.001;
	renderer.render(scene, camera);
});
