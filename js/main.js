// Entry point: SceneManager runs the render loop itself (renderer.setAnimationLoop).
// run node server:  http-server --cors -o -c-1
import { SceneManager } from './SceneManager.js';

const sceneManager = new SceneManager(document.querySelector('#canvas'));
window.addEventListener('resize', () => sceneManager.onWindowResize());
