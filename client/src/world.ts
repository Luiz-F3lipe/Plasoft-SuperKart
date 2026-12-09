/** Cenário: pista, zebras, muros, largada, caixas de item, árvores e prédios. */
import * as THREE from "three";
import { BOOST_PAD, itemBoxPositions, JONAS_RAMOS_PARK, pointAt, type Track } from "@plasoft/shared";
import { BRAND, brandTexture, buildHills, buildPlasoftScenery, drawLogo } from "./plasoftScenery";
import { buildJonasRamosScenery } from "./jonasRamosScenery";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Faixa ao longo da pista entre dois deslocamentos laterais. */
function ribbon(track: Track, inner: number, outer: number, y: number, colorAt: (i: number) => THREE.Color, stride = 1) {
  const pos: number[] = [];
  const col: number[] = [];
  const n = track.points.length;
  for (let i = 0; i < n; i += stride) {
    const j = (i + stride) % n;
    const a = track.points[i];
    const b = track.points[j];
    const ta = track.tangents[i];
    const tb = track.tangents[j];
    const ra = { x: -ta.z, z: ta.x };
    const rb = { x: -tb.z, z: tb.x };
    const p1 = [a.x + ra.x * inner, y, a.z + ra.z * inner];
    const p2 = [a.x + ra.x * outer, y, a.z + ra.z * outer];
    const p3 = [b.x + rb.x * inner, y, b.z + rb.z * inner];
    const p4 = [b.x + rb.x * outer, y, b.z + rb.z * outer];
    pos.push(...p1, ...p3, ...p2, ...p2, ...p3, ...p4);
    const c = colorAt(i);
    for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Muro vertical ao longo da pista. */
function wall(track: Track, lateral: number, height: number, colorAt: (i: number) => THREE.Color) {
  const pos: number[] = [];
  const col: number[] = [];
  const n = track.points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = track.points[i];
    const b = track.points[j];
    const ta = track.tangents[i];
    const tb = track.tangents[j];
    const ax = a.x - ta.z * lateral;
    const az = a.z + ta.x * lateral;
    const bx = b.x - tb.z * lateral;
    const bz = b.z + tb.x * lateral;
    pos.push(ax, 0, az, bx, 0, bz, ax, height, az, ax, height, az, bx, 0, bz, bx, height, bz);
    const c = colorAt(i);
    for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export interface World {
  group: THREE.Group;
  itemBoxes: THREE.Group[];
  update(time: number, activeBoxes: boolean[]): void;
  /** Tira o cenário da cena e libera a memória da GPU (troca de pista). */
  dispose(): void;
}

export function buildWorld(scene: THREE.Scene, track: Track): World {
  const group = new THREE.Group();
  scene.add(group);
  const vc = (o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, ...o });

  // Bounds da pista
  const xs = track.points.map((p) => p.x);
  const zs = track.points.map((p) => p.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));

  // Céu e luz
  scene.background = new THREE.Color("#9fd0ff");
  scene.fog = new THREE.Fog("#cfe6ff", 160, 720);
  group.add(new THREE.HemisphereLight("#ffffff", "#5c8a3a", 1.1));
  const sun = new THREE.DirectionalLight("#fff4dd", 2.2);
  sun.position.set(80, 140, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  const half = span / 2 + 60;
  sc.left = -half;
  sc.right = half;
  sc.top = half;
  sc.bottom = -half;
  sc.far = 700;
  sun.position.set(cx + 120, 220, cz + 70);
  sun.target.position.set(cx, 0, cz);
  group.add(sun, sun.target);

  // Grama
  // Subdividida e empurrada para trás no depth: triângulos gigantes perdiam para o asfalto
  // (0,04 m acima) e a grama aparecia por cima da pista em alguns ângulos.
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(span * 4, span * 4, 48, 48),
    new THREE.MeshStandardMaterial({ color: "#6fbf4a", roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(cx, -0.02, cz);
  grass.receiveShadow = true;
  group.add(grass);

  // Asfalto
  const asphaltA = new THREE.Color("#4a4a52");
  const asphaltB = new THREE.Color("#47474f");
  const road = new THREE.Mesh(
    ribbon(track, -track.halfWidth, track.halfWidth, 0.02, (i) => (Math.floor(i / 6) % 2 ? asphaltA : asphaltB)),
    vc(),
  );
  road.receiveShadow = true;
  group.add(road);

  // Faixa central tracejada
  const white = new THREE.Color("#f2f2f2");
  const dashGeo = ribbon(track, -0.25, 0.25, 0.04, () => white, 1);
  // remove metade dos segmentos para tracejar
  const dpos = dashGeo.getAttribute("position").array as Float32Array;
  const keep: number[] = [];
  for (let s = 0; s < dpos.length / 18; s++) if (Math.floor(s / 3) % 2 === 0) keep.push(...dpos.slice(s * 18, s * 18 + 18));
  const dash = new THREE.BufferGeometry();
  dash.setAttribute("position", new THREE.Float32BufferAttribute(keep, 3));
  dash.computeVertexNormals();
  group.add(new THREE.Mesh(dash, new THREE.MeshStandardMaterial({ color: "#f2f2f2", side: THREE.DoubleSide })));

  // Zebras
  const red = new THREE.Color("#d62828");
  const curbColor = (i: number) => (Math.floor(i / 2) % 2 ? red : white);
  group.add(new THREE.Mesh(ribbon(track, track.halfWidth, track.halfWidth + 1.4, 0.05, curbColor), vc()));
  group.add(new THREE.Mesh(ribbon(track, -track.halfWidth - 1.4, -track.halfWidth, 0.05, curbColor), vc()));

  // Muros nas cores da Plasoft (azul-marinho, branco e vermelho)
  const wallColors = [new THREE.Color(BRAND.navy), new THREE.Color(BRAND.white), new THREE.Color(BRAND.red), new THREE.Color(BRAND.white)];
  const wallColor = (i: number) => wallColors[Math.floor(i / 3) % 4];
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(wall(track, side * track.wallDist, 1.1, wallColor), vc());
    m.castShadow = true;
    group.add(m);
  }

  // Linha de largada (quadriculado)
  const checker = canvasTexture(256, 32, (g) => {
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 2; y++) {
        g.fillStyle = (x + y) % 2 ? "#111" : "#fff";
        g.fillRect(x * 16, y * 16, 16, 16);
      }
  });
  const t0 = track.tangents[0];
  const p0 = track.points[0];
  const heading0 = Math.atan2(t0.x, t0.z);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(track.halfWidth * 2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: checker }));
  line.rotation.y = heading0;
  line.position.set(p0.x, 0.06, p0.z);
  group.add(line);

  // Pórtico da largada
  const gantry = new THREE.Group();
  gantry.position.set(p0.x, 0, p0.z);
  gantry.rotation.y = heading0;
  const pillarTex = canvasTexture(32, 256, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#111" : "#fff";
      g.fillRect(0, i * 32, 32, 32);
    }
  });
  const pillarMat = new THREE.MeshStandardMaterial({ map: pillarTex });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), pillarMat);
    p.position.set(s * (track.halfWidth + 2), 5.5, 0);
    p.castShadow = true;
    gantry.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(track.halfWidth * 2 + 6, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: BRAND.navyDark }));
  beam.position.y = 11;
  gantry.add(beam);
  // Faixa do pórtico: logo oficial + "SUPERKART"
  const bannerTex = brandTexture(1024, 192, (g) => {
    g.fillStyle = BRAND.navy;
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = BRAND.red;
    g.fillRect(0, 172, 1024, 20);
    drawLogo(g, "white", 250, 92, 400);
    g.font = "italic 900 92px Trebuchet MS, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffcc00";
    g.fillText("SUPERKART", 730, 96);
  });
  // Placa como caixa fina: cada face grande mostra o texto do jeito certo para quem olha dela
  const bannerFace = new THREE.MeshBasicMaterial({ map: bannerTex });
  const bannerEdge = new THREE.MeshBasicMaterial({ color: BRAND.navy });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(track.halfWidth * 1.7, 3.2, 0.3), [
    bannerEdge, bannerEdge, bannerEdge, bannerEdge, bannerFace, bannerFace,
  ]);
  banner.position.set(0, 8.9, 0);
  gantry.add(banner);
  group.add(gantry);

  // Caixas de item
  const qTex = canvasTexture(128, 128, (g) => {
    const grd = g.createLinearGradient(0, 0, 128, 128);
    grd.addColorStop(0, "#ff7eb3");
    grd.addColorStop(0.5, "#7afcff");
    grd.addColorStop(1, "#feff9c");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#fff";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 118, 118);
    g.fillStyle = "#fff";
    g.font = "bold 90px Trebuchet MS, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("?", 64, 70);
  });
  const boxMat = new THREE.MeshStandardMaterial({ map: qTex, transparent: true, opacity: 0.85, emissive: "#333", roughness: 0.3 });
  const itemBoxes = itemBoxPositions(track).map((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, 1.3, p.z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), boxMat);
    m.castShadow = true;
    g.add(m);
    group.add(g);
    return g;
  });

  // Placas de turbo: setas no asfalto que "correm" para frente
  const padTex = canvasTexture(64, 128, (g) => {
    g.fillStyle = "#ff8a00";
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#ffe14d";
    for (const y of [0, 64]) {
      g.beginPath();
      g.moveTo(8, y + 52);
      g.lineTo(32, y + 14);
      g.lineTo(56, y + 52);
      g.lineTo(44, y + 58);
      g.lineTo(32, y + 38);
      g.lineTo(20, y + 58);
      g.closePath();
      g.fill();
    }
  });
  padTex.wrapT = THREE.RepeatWrapping;
  padTex.repeat.set(1, 1.5);
  const padMat = new THREE.MeshStandardMaterial({ map: padTex, emissive: "#ff7a00", emissiveIntensity: 0.55, roughness: 0.4 });
  const padGeo = new THREE.PlaneGeometry(BOOST_PAD.halfWidth * 2, BOOST_PAD.halfLength * 2).rotateX(-Math.PI / 2);
  for (const pad of track.boostPads) {
    const p = pointAt(track, pad.d, pad.lateral);
    const m = new THREE.Mesh(padGeo, padMat);
    m.position.set(p.x, 0.07, p.z);
    m.rotation.y = p.heading + Math.PI; // a seta do desenho aponta para -Z
    m.receiveShadow = true;
    group.add(m);
  }

  // Cenário da Plasoft (prédio, arquibancada, outdoors, logo na grama) e serra ao fundo
  const rand = rng(42);
  const farFromTrack = (x: number, z: number, min: number) =>
    track.points.every((p, i) => i % 4 !== 0 || (p.x - x) ** 2 + (p.z - z) ** 2 > min * min);
  let animateScenery: ((time: number) => void) | undefined;
  let scenery: THREE.Group;
  if (track.def.id === JONAS_RAMOS_PARK.id) {
    const park = buildJonasRamosScenery(track, farFromTrack);
    scenery = park.group;
    animateScenery = park.update;
  } else {
    scenery = buildPlasoftScenery(track, farFromTrack);
  }
  group.add(scenery);
  group.add(buildHills(cx, cz, span * 1.15));
  // Áreas ocupadas pelo cenário (sem árvores em cima)
  scenery.updateMatrixWorld(true);
  const blocked = scenery.children.map((c) => new THREE.Box3().setFromObject(c).expandByScalar(4));
  const freeSpot = (x: number, z: number) => !blocked.some((b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z);
  const leaf = new THREE.MeshStandardMaterial({ color: "#2e8b3a", flatShading: true });
  const leaf2 = new THREE.MeshStandardMaterial({ color: "#3fa34d", flatShading: true });
  const trunk = new THREE.MeshStandardMaterial({ color: "#7a4a24", flatShading: true });
  for (let i = 0; i < 520; i++) {
    const x = cx + (rand() - 0.5) * span * 1.5;
    const z = cz + (rand() - 0.5) * span * 1.5;
    if (!farFromTrack(x, z, track.wallDist + 4) || !freeSpot(x, z)) continue;
    const t = new THREE.Group();
    const s = 0.8 + rand() * 0.9;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), trunk);
    tr.position.y = 1;
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 0), rand() > 0.5 ? leaf : leaf2);
    top.position.y = 3.3;
    tr.castShadow = top.castShadow = true;
    t.add(tr, top);
    t.scale.setScalar(s);
    t.position.set(x, 0, z);
    group.add(t);
  }
  const windows = canvasTexture(64, 128, (g) => {
    g.fillStyle = "#f0e6d2";
    g.fillRect(0, 0, 64, 128);
    for (let y = 6; y < 128; y += 16)
      for (let x = 6; x < 64; x += 16) {
        g.fillStyle = "#3b6ea5";
        g.fillRect(x, y, 10, 9);
      }
  });
  windows.wrapS = windows.wrapT = THREE.RepeatWrapping;
  for (let i = 0; i < 90; i++) {
    const ang = rand() * Math.PI * 2;
    const r = span * 0.85 + rand() * span * 0.35;
    const x = cx + Math.cos(ang) * r;
    const z = cz + Math.sin(ang) * r;
    const h = 12 + rand() * 40;
    const w = 10 + rand() * 12;
    const tex = windows.clone();
    tex.repeat.set(w / 10, h / 14);
    tex.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ map: tex }));
    b.position.set(x, h / 2, z);
    group.add(b);
  }

  return {
    group,
    itemBoxes,
    update(time, activeBoxes) {
      animateScenery?.(time);
      padTex.offset.y = -((time * 1.8) % 1);
      itemBoxes.forEach((b, i) => {
        b.visible = activeBoxes[i] ?? true;
        b.rotation.y = time * 1.5;
        b.rotation.x = Math.sin(time * 2 + i) * 0.3;
        b.position.y = 1.3 + Math.sin(time * 3 + i) * 0.2;
      });
    },
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        if (o instanceof THREE.Light) o.dispose();
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
          m.dispose();
        }
      });
    },
  };
}
