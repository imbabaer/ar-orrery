import * as THREE from './../libs/three.module.min.js';

export function AmbientLight(scene, ambient) {
    const color = ambient['color'];// 0xFFFFFF;
    const intensity = ambient['intensity'];// 0.018;

    const ambientLight = new THREE.AmbientLight(color, intensity);
    scene.add(ambientLight);

    this.update = function () {}

}