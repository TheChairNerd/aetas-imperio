// The waves of the sea, computed once when the game starts: a wind sea of 64 x 64 waves that run at their true speeds, bent a little so that the film
// of it closes after LOOP seconds. Nothing has to be loaded for it. Every picture: r g = how steep, b = how high, a = where the crests are sharp.
import * as THREE from 'three/webgpu';
import { TEX } from './textures.js';
import { FILM, filmPixels } from './reckon.js';
export { FILM };
export const LOOP = 5.6;
let film = null;
export function waveFilm(N = 128) {
  if (film?.image.width === N) return film; const px = TEX.film?.w === N ? TEX.film.parts[0] : filmPixels(N);
  film = new THREE.DataArrayTexture(px, N, N, FILM); film.format = THREE.RGBAFormat; film.wrapS = film.wrapT = THREE.RepeatWrapping; film.magFilter = THREE.LinearFilter; film.minFilter = THREE.LinearMipmapLinearFilter; film.generateMipmaps = true; film.anisotropy = 8; film.needsUpdate = true; return film;
}
