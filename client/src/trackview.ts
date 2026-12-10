/**
 * Visualizar pista (só para desenvolvimento): http://localhost:5173/trackview.html
 * Monta o cenário de uma pista com alguns karts parados e põe a câmera num ponto da volta.
 * Parâmetros: ?track=lages  &at=0.785 (fração da volta)  &cam=chase|aerial|side|map  &lat=0 (deslocamento lateral)
 *             &q=baixo|medio|alto (qualidade gráfica)
 *             &bench=1 (mede o custo de desenhar; ver bench())
 */
import * as THREE from "three";
import { buildTrack, CHARACTERS, getTrackDef, pointAt } from "@plasoft/shared";
import { buildKart, CHASE_CAMERA } from "./kartModel";
import { buildWorld } from "./world";
import { QUALITY, type QualityLevel } from "./quality";
import { useCheapMaterials } from "./optimize";

const params = new URLSearchParams(location.search);
const track = buildTrack(getTrackDef(params.get("track") ?? undefined));
const at = Number(params.get("at") ?? 0);
const lat = Number(params.get("lat") ?? 0);
const cam = params.get("cam") ?? "chase";

const quality = QUALITY[(params.get("q") as QualityLevel) ?? "alto"] ?? QUALITY.alto;
const renderer = new THREE.WebGLRenderer({ antialias: quality.antialias, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, quality.maxPixelRatio));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const buildStart = performance.now();
const world = buildWorld(scene, track);
const buildMs = Math.round(performance.now() - buildStart);
world.setShadows(quality.shadows);
const focus = new THREE.Vector3();
const camera = new THREE.PerspectiveCamera(70, 1, 0.5, 2000);

// Karts parados à frente da câmera (como num pelotão)
const d0 = at * track.length;
CHARACTERS.slice(0, 5).forEach((c, i) => {
  const p = pointAt(track, d0 + 10 + i * 7, ((i % 3) - 1) * 5);
  const k = buildKart(c.id, c.name, false);
  k.root.position.set(p.x, track.heights[p.index], p.z);
  k.root.rotation.y = p.heading;
  scene.add(k.root);
});

useCheapMaterials(scene, quality.cheapMaterials);

function place() {
  const p = pointAt(track, d0, lat);
  focus.set(p.x, track.heights[p.index], p.z);
  const y = track.heights[p.index];
  const fx = Math.sin(p.heading);
  const fz = Math.cos(p.heading);
  if (cam === "map") {
    const xs = track.points.map((q) => q.x);
    const zs = track.points.map((q) => q.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    camera.position.set(cx, 520, cz + 260);
    camera.lookAt(cx, 0, cz);
  } else if (cam === "aerial") {
    camera.position.set(p.x - fx * 45, y + 40, p.z - fz * 45);
    camera.lookAt(p.x + fx * 30, y, p.z + fz * 30);
  } else if (cam === "side") {
    camera.position.set(p.x + fz * 60, y + 12, p.z - fx * 60);
    camera.lookAt(p.x, y + 3, p.z);
  } else {
    camera.position.set(p.x - fx * CHASE_CAMERA.back, y + CHASE_CAMERA.height, p.z - fz * CHASE_CAMERA.back);
    camera.lookAt(p.x + fx * CHASE_CAMERA.lookAhead, y + CHASE_CAMERA.lookHeight, p.z + fz * CHASE_CAMERA.lookAhead);
  }
}
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
place();
if (params.has("bench")) bench();
else renderer.setAnimationLoop((t) => {
  world.update(t / 1000, [], focus);
  renderer.render(scene, camera);
});

/**
 * ?bench=1: mede o custo do cenário. Desenha 60 quadros com a câmera de perseguição andando
 * pela volta e escreve o resultado na página (lido pelo Chrome headless com --dump-dom).
 */
function bench() {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  let meshes = 0;
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes++;
  });
  const frames = 60;
  const warmup = 5; // os primeiros quadros compilam shaders e sobem a cena para a GPU
  let calls = 0, tris = 0;
  let t0 = performance.now();
  for (let f = -warmup; f < frames; f++) {
    if (f === 0) {
      t0 = performance.now();
      calls = tris = 0;
    }
    const p = pointAt(track, (Math.max(0, f) / frames) * track.length, 0);
    const y = track.heights[p.index];
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    camera.position.set(p.x - fx * CHASE_CAMERA.back, y + CHASE_CAMERA.height, p.z - fz * CHASE_CAMERA.back);
    focus.set(p.x + fx * CHASE_CAMERA.lookAhead, y + CHASE_CAMERA.lookHeight, p.z + fz * CHASE_CAMERA.lookAhead);
    camera.lookAt(focus);
    world.update(f / 30, [], focus);
    renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // espera a GPU terminar
    calls += renderer.info.render.calls;
    tris += renderer.info.render.triangles;
  }
  const ms = (performance.now() - t0) / frames;
  const out = document.createElement("pre");
  out.id = "bench";
  out.textContent = JSON.stringify({ track: track.def.id, q: params.get("q") ?? "alto", buildMs, meshes, calls: Math.round(calls / frames), tris: Math.round(tris / frames), ms: Math.round(ms * 10) / 10 });
  document.body.appendChild(out);
}
