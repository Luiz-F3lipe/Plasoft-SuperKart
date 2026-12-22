/**
 * Cenário de "Itajaí x Navegantes": o Rio Itajaí-Açu corta o mapa de oeste para leste (z = 0)
 * e deságua no mar a leste, entre os molhes. Itajaí fica ao sul e Navegantes ao norte.
 * - Itajaí: Av. Beira-Rio com as capivaras no gramado da margem, Igreja Matriz, o porto
 *   (guindastes, contêineres e navio) e os prédios de Balneário Camboriú lá no fundo.
 * - Navegantes: Igreja Matriz com o barco azul e branco, praia na Av. Beira-Mar e o avião
 *   chegando no aeroporto.
 * - No rio: as duas pontes quebradas (os pulos), ferry boats, barcos de pesca e o farol.
 */
import * as THREE from "three";
import type { Track } from "@plasoft/shared";
import { besideTrack, palm } from "./plasoftScenery";

/** Meia largura do rio (margens em z = ±RIVER). */
const RIVER = 60;
/** Onde começa o mar (x) e a faixa de areia da praia de Navegantes antes dele. */
const SEA_X = 395;
const BEACH_X = 364;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function textTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function shadowed<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) c.castShadow = c.receiveShadow = true;
  });
  return o;
}

/** Placa com até duas linhas de texto (frente = +z, as duas faces mostram o texto). */
function sign(lines: string[], w: number, h: number, bg: string, fg: string) {
  const tex = textTexture(1024, Math.round((1024 * h) / w), (g) => {
    const H = g.canvas.height;
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, H);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((text, i) => {
      const rowH = i === 0 ? (lines.length > 1 ? H * 0.6 : H) : H * 0.4;
      const y0 = i === 0 ? 0 : H * 0.6;
      let size = rowH * 0.72;
      do g.font = `900 ${(size -= 3)}px Trebuchet MS, sans-serif`;
      while (g.measureText(text).width > 1024 * 0.92);
      g.fillText(text, 512, y0 + rowH / 2 + 3);
    });
  });
  const face = new THREE.MeshBasicMaterial({ map: tex });
  const edge = new THREE.MeshStandardMaterial({ color: bg });
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), [edge, edge, edge, edge, face, face]);
}

/** Placa em dois postes (frente = +z). */
function postSign(lines: string[], w: number, h: number, bg: string, fg: string, height = 5) {
  const g = new THREE.Group();
  const board = sign(lines, w, h, bg, fg);
  board.position.y = height + h / 2;
  g.add(board);
  const post = new THREE.MeshStandardMaterial({ color: "#5d5d5d" });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, height + h, 6), post);
    p.position.set(s * w * 0.42, (height + h) / 2, -0.25);
    g.add(p);
  }
  return shadowed(g);
}

/** Água com marolas: um plano retangular de (x0, z0) a (x1, z1), UV pelo mundo. */
function waterPlane(x0: number, z0: number, x1: number, z1: number, mat: THREE.Material) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + (x0 + x1) / 2) / 30, (p.getZ(k) + (z0 + z1) / 2) / 30);
  const m = new THREE.Mesh(geo, mat);
  m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ capivara

const CAPY = "#8a5a3b";

/**
 * Capivara cabeçuda (frente = +z). O grupo `head` abaixa para pastar e levanta para olhar
 * os karts. Às vezes tem um passarinho na cabeça e filhotes do lado.
 */
function capybara(rand: () => number) {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: CAPY, roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: "#4a2e1d", roughness: 1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), fur);
  body.scale.set(0.62, 0.55, 1);
  body.position.y = 0.75;
  g.add(body);
  for (const [x, z] of [[-0.35, 0.55], [0.35, 0.55], [-0.35, -0.55], [0.35, -0.55]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.45, 6), fur);
    leg.position.set(x, 0.22, z);
    g.add(leg);
  }
  const head = new THREE.Group();
  head.position.set(0, 0.95, 0.85);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.55, 0.85), fur);
  skull.position.z = 0.3;
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.25), dark);
  snout.position.set(0, -0.05, 0.75);
  head.add(snout);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: "#111" }));
    eye.position.set(s * 0.3, 0.12, 0.38);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), dark);
    ear.position.set(s * 0.22, 0.3, 0.05);
    head.add(eye, ear);
  }
  // Passarinho (anu) de carona na cabeça
  if (rand() < 0.3) {
    const bird = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshStandardMaterial({ color: "#1b1b1b" }));
    bird.scale.set(0.8, 0.9, 1.4);
    bird.position.set(0, 0.36, 0.2);
    head.add(bird);
  }
  g.add(head);
  return { group: g, head };
}

/** Bando de capivaras (adultas e filhotes) espalhadas em volta de um ponto. */
function capybaraFamily(rand: () => number, count: number) {
  const g = new THREE.Group();
  const heads: { head: THREE.Group; phase: number; speed: number }[] = [];
  for (let k = 0; k < count; k++) {
    const c = capybara(rand);
    const baby = k > 1 && rand() < 0.5;
    c.group.scale.setScalar(baby ? 0.75 : 1.4 + rand() * 0.3);
    c.group.position.set((rand() - 0.5) * 14, 0, (rand() - 0.5) * 9);
    c.group.rotation.y = rand() * Math.PI * 2;
    g.add(c.group);
    heads.push({ head: c.head, phase: rand() * 10, speed: 0.6 + rand() * 0.6 });
  }
  return { group: shadowed(g), heads };
}

function animateCapybaras(heads: { head: THREE.Group; phase: number; speed: number }[], t: number) {
  for (const h of heads) {
    // Pasta (cabeça baixa) e de vez em quando levanta para olhar o movimento
    const s = Math.sin(t * h.speed + h.phase);
    h.head.rotation.x = s > 0.2 ? 0.55 + Math.sin(t * 6 + h.phase) * 0.05 : -0.1;
    h.head.rotation.y = s <= 0.2 ? Math.sin(t * 0.7 + h.phase) * 0.4 : 0;
  }
}

// ------------------------------------------------------------------ igrejas

function church(wall: string, trim: string, roof: string, twin: boolean) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.9 });
  const tm = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.8 });
  const rm = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: "#3a5f8f", roughness: 0.3, emissive: "#14243a" });
  // Nave: frente (fachada) virada para +z
  const nave = new THREE.Mesh(new THREE.BoxGeometry(16, 13, 34), wm);
  nave.position.set(0, 6.5, -17);
  g.add(nave);
  const roofGeo = new THREE.CylinderGeometry(0.01, 10, 34, 4, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 4);
  const r = new THREE.Mesh(roofGeo, rm);
  r.scale.set(1.15, 0.55, 1);
  r.position.set(0, 16.5, -17);
  g.add(r);
  // Fachada com frontão, porta e rosácea
  const front = new THREE.Mesh(new THREE.BoxGeometry(17, 15, 1.2), tm);
  front.position.set(0, 7.5, 0.2);
  g.add(front);
  const door = new THREE.Mesh(new THREE.BoxGeometry(4, 6.5, 0.3), new THREE.MeshStandardMaterial({ color: "#5a3a22" }));
  door.position.set(0, 3.25, 0.9);
  const rose = new THREE.Mesh(new THREE.CircleGeometry(2.2, 16), glass);
  rose.position.set(0, 10.5, 0.85);
  g.add(door, rose);
  const towers = twin ? [-7, 7] : [0];
  for (const x of towers) {
    const h = twin ? 26 : 34;
    const tw = new THREE.Mesh(new THREE.BoxGeometry(5, h, 5), wm);
    tw.position.set(x, h / 2, -1);
    const bell = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3, 5.4), tm);
    bell.position.set(x, h - 3, -1);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 9, 4), rm);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(x, h + 4.5, -1);
    const cross = new THREE.Group();
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 0.3), tm);
    const hz = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.3), tm);
    hz.position.y = 0.4;
    cross.add(v, hz);
    cross.position.set(x, h + 10, -1);
    g.add(tw, bell, spire, cross);
  }
  return shadowed(g);
}

/** O barco da Igreja Matriz de Navegantes: casco azul e branco, com o nome da padroeira. */
function churchBoat() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#f5f7fa", roughness: 0.6 });
  const blue = new THREE.MeshStandardMaterial({ color: "#1e5fae", roughness: 0.6 });
  // Casco: caixa afinada na proa (frente = +x local)
  const hullGeo = new THREE.BoxGeometry(20, 4, 7, 4, 1, 1);
  const p = hullGeo.getAttribute("position");
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k);
    const y = p.getY(k);
    if (x > 4) p.setZ(k, p.getZ(k) * Math.max(0.05, 1 - (x - 4) / 6.5));
    if (y < 0) p.setZ(k, p.getZ(k) * 0.7);
  }
  hullGeo.computeVertexNormals();
  const hull = new THREE.Mesh(hullGeo, blue);
  hull.position.y = 2;
  const stripe = new THREE.Mesh(hullGeo, white);
  stripe.scale.set(1.01, 0.3, 1.02);
  stripe.position.y = 3.7;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 5), white);
  cabin.position.set(-3, 6, 0);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 5.6), blue);
  cabinRoof.position.set(-3, 8.2, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), white);
  mast.position.set(2, 7.5, 0);
  g.add(hull, stripe, cabin, cabinRoof, mast);
  for (const s of [-1, 1]) {
    const name = sign(["N. SRA. DOS NAVEGANTES"], 9, 1.2, "#1e5fae", "#ffffff");
    name.position.set(-1, 2.6, s * 3.2);
    name.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(name);
  }
  // Pedestal de pedra: o barco fica "navegando" na praça
  const base = new THREE.Mesh(new THREE.BoxGeometry(22, 1, 9), new THREE.MeshStandardMaterial({ color: "#9a9a92" }));
  base.position.y = 0.5;
  g.add(base);
  for (const c of g.children) if (c !== base) c.position.y += 1;
  return shadowed(g);
}

// ------------------------------------------------------------------ barcos

/** Ferry boat (comprido em x local, frente = +x), com a cabine numa ponta. */
function ferryBoat(i: number) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(48, 1.6, 13), new THREE.MeshStandardMaterial({ color: i % 2 ? "#1f4e8c" : "#c8102e" }));
  hull.position.y = 0.3;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(48, 0.25, 13.4), new THREE.MeshStandardMaterial({ color: "#f2f2f2" }));
  rail.position.y = 1.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4, 4.5, 6), new THREE.MeshStandardMaterial({ color: "#f2f2f2" }));
  cabin.position.set(22, 3.2, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.2, 6.1), new THREE.MeshStandardMaterial({ color: "#26415e" }));
  glass.position.set(22, 4.4, 0);
  g.add(hull, rail, cabin, glass);
  return shadowed(g);
}

/** Barco de pesca de Itajaí (frente = +x local). */
function fishingBoat(color: string) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 5), new THREE.MeshStandardMaterial({ color }));
  hull.position.y = 0.6;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), new THREE.MeshStandardMaterial({ color: "#f4f1e8" }));
  deck.position.set(-3, 3.4, 0);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 5), new THREE.MeshStandardMaterial({ color: "#333" }));
  boom.position.set(3, 5.5, 0);
  boom.rotation.z = -0.5;
  g.add(hull, deck, boom);
  return shadowed(g);
}

/** Navio de contêineres atracado no porto (comprido em x). */
function containerShip(rand: () => number) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(150, 12, 24), new THREE.MeshStandardMaterial({ color: "#20252d" }));
  hull.position.y = 3;
  const red = new THREE.Mesh(new THREE.BoxGeometry(150.2, 3, 24.2), new THREE.MeshStandardMaterial({ color: "#a3241d" }));
  red.position.y = -1.6;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 22), new THREE.MeshStandardMaterial({ color: "#f2f2f2" }));
  bridge.position.set(-62, 17, 0);
  g.add(hull, red, bridge);
  addContainers(g, rand, -50, 70, 9, 22, 4);
  return shadowed(g);
}

const BOX_COLORS = ["#c0392b", "#2471a3", "#1e8449", "#d68910", "#7d3c98", "#ecf0f1", "#5d6d7e"];
/** Pilhas de contêineres de x0 a x1, centradas em z, começando na altura y. */
function addContainers(g: THREE.Group, rand: () => number, x0: number, x1: number, y: number, depth: number, maxStack: number) {
  const mats = BOX_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const geo = new THREE.BoxGeometry(12, 2.6, 2.4);
  for (let x = x0; x < x1; x += 12.5)
    for (let z = -depth / 2 + 1.2; z < depth / 2; z += 2.6) {
      const n = 1 + Math.floor(rand() * maxStack);
      for (let k = 0; k < n; k++) {
        const b = new THREE.Mesh(geo, mats[Math.floor(rand() * mats.length)]);
        b.position.set(x + 6, y + 1.3 + k * 2.6, z);
        g.add(b);
      }
    }
}

/** Guindaste de cais (pórtico), lança sobre o rio (-z local). */
function portCrane() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: "#c0392b", roughness: 0.7 });
  const white = new THREE.MeshStandardMaterial({ color: "#ecf0f1", roughness: 0.7 });
  for (const x of [-7, 7])
    for (const z of [-8, 8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 34, 1.2), red);
      leg.position.set(x, 17, z);
      g.add(leg);
    }
  const top = new THREE.Mesh(new THREE.BoxGeometry(16, 4, 18), white);
  top.position.y = 35;
  const boom = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 70), red);
  boom.position.set(0, 36, -20);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), white);
  cab.position.set(0, 33, -26);
  g.add(top, boom, cab);
  return shadowed(g);
}

/** Avião (frente = +x local). */
function airplane() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#f5f5f5" });
  const blue = new THREE.MeshStandardMaterial({ color: "#1d4fa0" });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 30, 10).rotateZ(Math.PI / 2), white);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 10).rotateZ(-Math.PI / 2), white);
  nose.position.x = 17;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 34), white);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 0.4), blue);
  tail.position.set(-13, 3.5, 0);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 11), white);
  stab.position.set(-13, 0.8, 0);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.82, 30, 10, 1, true).rotateZ(Math.PI / 2), blue);
  stripe.scale.set(1, 0.25, 1);
  g.add(body, nose, wing, tail, stab, stripe);
  return g;
}

// ------------------------------------------------------------------ praia

function beachUmbrella(rand: () => number) {
  const g = new THREE.Group();
  const cols = ["#e63946", "#ffbe0b", "#3a86ff", "#06d6a0", "#ff006e"];
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), new THREE.MeshStandardMaterial({ color: "#eee" }));
  pole.position.y = 1.3;
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8), new THREE.MeshStandardMaterial({ color: cols[Math.floor(rand() * cols.length)] }));
  top.position.y = 2.7;
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 1.6), new THREE.MeshStandardMaterial({ color: "#f4f1e8" }));
  chair.position.set(0.9, 0.35, 0.3);
  chair.rotation.x = 0.3;
  g.add(pole, top, chair);
  return g;
}

// ------------------------------------------------------------------ cenário

export function buildItajaiScenery(track: Track, isClear: (x: number, z: number, r: number) => boolean) {
  const group = new THREE.Group();
  const rand = rng(4788);
  const L = track.length;

  // --- Rio Itajaí-Açu e mar: água com marolas
  const ripples = textTexture(256, 256, (c) => {
    c.fillStyle = "#4b7f8f";
    c.fillRect(0, 0, 256, 256);
    const r = rng(7);
    for (let k = 0; k < 110; k++) {
      const x = r() * 256;
      const y = r() * 256;
      c.strokeStyle = `rgba(225,245,255,${0.12 + r() * 0.3})`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 9, y - 3, x + 20, y);
      c.stroke();
    }
  });
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
  const waterMat = new THREE.MeshStandardMaterial({ map: ripples, roughness: 0.2, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const seaMat = waterMat.clone();
  seaMat.color.set("#cfe8ee");
  group.add(waterPlane(-1100, -RIVER, SEA_X, RIVER, waterMat));
  group.add(waterPlane(SEA_X, -1100, 1600, 1100, seaMat));
  // Cais de pedra nas duas margens
  const quay = new THREE.MeshStandardMaterial({ color: "#8d8a80", roughness: 1 });
  for (const s of [-1, 1]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(SEA_X + 1100, 0.8, 2), quay);
    q.position.set((SEA_X - 1100) / 2, 0.2, s * (RIVER + 1));
    group.add(q);
  }
  // Areia da praia de Navegantes (norte da barra) e da praia do lado de Itajaí
  const sand = new THREE.MeshStandardMaterial({ color: "#ecdcb0", roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  for (const [z0, z1] of [[-1100, -RIVER - 2], [RIVER + 2, 1100]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(SEA_X - BEACH_X, z1 - z0).rotateX(-Math.PI / 2), sand);
    b.position.set((SEA_X + BEACH_X) / 2, 0.003, (z0 + z1) / 2);
    b.receiveShadow = true;
    group.add(b);
  }
  // Molhes da barra, com o farolzinho na ponta
  for (const s of [-1, 1]) {
    const molhe = new THREE.Group();
    const rock = new THREE.MeshStandardMaterial({ color: "#6f6d68", flatShading: true });
    for (let x = 0; x < 180; x += 6) {
      const r = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rand() * 1.5, 0), rock);
      r.position.set(x, 0.5, (rand() - 0.5) * 3);
      r.rotation.set(rand() * 3, rand() * 3, 0);
      molhe.add(r);
    }
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 12, 10), new THREE.MeshStandardMaterial({ color: s > 0 ? "#c0392b" : "#2e7d32" }));
    tower.position.set(180, 7, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: "#ffd34d" }));
    lamp.position.set(180, 13.6, 0);
    molhe.add(tower, lamp);
    molhe.position.set(SEA_X - 20, 0, s * (RIVER + 4));
    group.add(shadowed(molhe));
  }

  // --- Ferry boats: dois atracados na margem de Navegantes e um fazendo a travessia entre as pontes
  for (const [x, z] of [[-110, -RIVER + 9], [-60, -RIVER + 9]]) {
    const f = ferryBoat(x > -100 ? 1 : 0);
    f.position.set(x, 0, z);
    group.add(f);
  }
  const ferry = ferryBoat(0);
  group.add(ferry);
  const ferrySign = postSign(["FERRY BOAT: FILA DE 2 HORAS", "PULA A PONTE QUE É MAIS RÁPIDO"], 18, 5, "#c8102e", "#ffffff", 3);
  ferrySign.position.set(-85, 0, -RIVER - 22);
  ferrySign.rotation.y = Math.PI;
  group.add(ferrySign);

  // --- Pontes quebradas: placas avisando antes de cada rampa
  const warnings: [string[], string[]][] = [
    [["PONTE ITAJAÍ–NAVEGANTES", "PROMETIDA DESDE 1990 • ACELERA E REZA"], ["⚠ FIM DA PONTE ⚠", "TEM QUE PULAR"]],
    [["PONTE NAVEGANTES–ITAJAÍ", "A OUTRA METADE FICOU PRA 2030"], ["⚠ OBRA PARADA ⚠", "PULA QUE DÁ"]],
  ];
  track.gaps.forEach((gap, k) => {
    const [big, small] = warnings[k % warnings.length];
    const d = track.dist[gap.from];
    const warn = postSign(big, 22, 6, "#f4c20d", "#1b1b1b", 4);
    besideTrack(track, warn, d - 150, 1, track.wallDist + 8, 0.5);
    group.add(warn);
    const warn2 = postSign(small, 12, 4.5, "#d62828", "#ffffff", 3);
    besideTrack(track, warn2, d - 105, -1, track.wallDist + 6, 0.5);
    group.add(warn2);
  });

  // --- Barcos no rio: pesca (Itajaí é porto pesqueiro) e um rebocador
  const boats: { obj: THREE.Object3D; phase: number }[] = [];
  for (const [x, z, rot, c] of [
    [-90, -25, 0.2, "#2471a3"],
    [-40, 30, 2.9, "#c0392b"],
    [40, -38, -0.3, "#f4f4f4"],
    [300, 25, 3.3, "#1e8449"],
    [320, -30, 0.1, "#d68910"],
  ] as [number, number, number, string][]) {
    const b = fishingBoat(c);
    b.position.set(x, 0, z);
    b.rotation.y = rot;
    group.add(b);
    boats.push({ obj: b, phase: x * 0.03 });
  }

  // --- Porto de Itajaí (margem sul, rio acima): guindastes, contêineres e navio atracado
  const port = new THREE.Group();
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(380, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#7c7c78", roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
  yard.position.set(0, 0.01, 45);
  port.add(yard);
  addContainers(port, rand, -180, 170, 0, 60, 4);
  port.children.slice(1).forEach((c) => (c.position.z += 55));
  for (const x of [-140, -60, 20, 100]) {
    const c = portCrane();
    c.position.set(x, 0, 8);
    port.add(c);
  }
  const ship = containerShip(rand);
  ship.position.set(-20, 0, -15);
  port.add(ship);
  port.position.set(-500, 0, RIVER + 2);
  group.add(shadowed(port));

  // --- Av. Beira-Rio (Itajaí): calçadão, coqueiros e as capivaras no gramado da margem
  const capyHeads: { head: THREE.Group; phase: number; speed: number }[] = [];
  const startD = 0;
  for (let d = startD - 60; d < startD + 230; d += 24) {
    const p = palm(0, 0);
    besideTrack(track, p, d, -1, track.wallDist + 3, 0);
    p.scale.setScalar(1.3 + rand() * 0.4);
    if (p.position.z > RIVER + 6) group.add(p);
  }
  for (const [x, z, n] of [
    [-120, 95, 5],
    [-35, 88, 4],
    [30, 100, 6],
    [-180, 82, 3],
    [-150, -95, 4], // do lado de Navegantes também tem
    [60, -90, 3],
  ] as [number, number, number][]) {
    if (!isClear(x, z, track.wallDist + 5)) continue;
    const fam = capybaraFamily(rand, n);
    fam.group.position.set(x, 0, z);
    group.add(fam.group);
    capyHeads.push(...fam.heads);
  }
  const capySign = postSign(["⚠ CUIDADO: CAPIVARAS", "ELAS TÊM PREFERÊNCIA"], 12, 4.5, "#f4c20d", "#1b1b1b", 2.5);
  besideTrack(track, capySign, 40, -1, track.wallDist + 4, 0.4);
  group.add(capySign);
  const beiraRio = postSign(["AV. BEIRA-RIO", "ITAJAÍ x NAVEGANTES"], 22, 6, "#0b4f8a", "#ffffff", 5);
  besideTrack(track, beiraRio, L * 0.03, 1, track.wallDist + 9, 0.35);
  group.add(beiraRio);

  // --- Igreja Matriz de Itajaí, de frente para a Beira-Rio
  const matrizItj = church("#efe2c4", "#d9c39a", "#8a3b2e", true);
  besideTrack(track, matrizItj, L * 0.02, 1, track.wallDist + 34);
  group.add(matrizItj);

  // --- Navegantes: Igreja Matriz e o barco na praça, de frente para quem desce para os ferries
  // (descida para a ponte oeste, a segunda ponte quebrada)
  const dWest = track.gaps.length > 1 ? track.dist[track.gaps[1].from] : L * 0.84;
  const matrizNav = church("#ffffff", "#cfe0f5", "#1e5fae", false);
  besideTrack(track, matrizNav, dWest - 200, 1, track.wallDist + 26);
  group.add(matrizNav);
  const boat = churchBoat();
  besideTrack(track, boat, dWest - 150, 1, track.wallDist + 14);
  group.add(boat);
  const navSign = postSign(["NAVEGANTES", "CIDADE DOS NAVEGANTES"], 18, 5.5, "#1e5fae", "#ffffff", 4);
  besideTrack(track, navSign, dWest - 260, -1, track.wallDist + 6, 0.4);
  group.add(navSign);

  // --- Praia de Navegantes: guarda-sóis, quiosques e coqueiros na areia
  for (let z = -1000; z < -RIVER - 10; z += 9) {
    if (rand() < 0.35) continue;
    const u = beachUmbrella(rand);
    u.position.set(BEACH_X + 6 + rand() * 22, 0, z + rand() * 5);
    group.add(u);
  }
  for (let z = -900; z < -RIVER - 20; z += 40) {
    const p = palm(BEACH_X + 3, z + rand() * 10);
    p.scale.setScalar(1.3 + rand() * 0.5);
    group.add(p);
  }
  for (const [z, name, color] of [[-300, "QUIOSQUE DO PESCADOR", "#e76f51"], [-180, "CAMARÃO NA MORANGA", "#2a9d8f"]] as [number, string, string][]) {
    const q = new THREE.Group();
    const hut = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 6), new THREE.MeshStandardMaterial({ color: "#f4f1e8" }));
    hut.position.y = 1.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 2.5, 4), new THREE.MeshStandardMaterial({ color }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.4;
    const s = sign([name], 7.5, 1.2, color, "#ffffff");
    s.position.set(0, 2.6, 3.1);
    q.add(hut, roof, s);
    q.position.set(BEACH_X + 8, 0, z);
    q.rotation.y = -Math.PI / 2;
    group.add(shadowed(q));
  }
  const praia = postSign(["PRAIA DE NAVEGANTES", "ÁGUA DO MAR (ESSA TEM SAL)"], 20, 6, "#06a3c4", "#ffffff", 4);
  praia.position.set(BEACH_X + 4, 0, -330);
  praia.rotation.y = -Math.PI / 2;
  group.add(praia);

  // --- Cidades: casas e prédios nos dois lados (sem cair no rio, na praia ou na pista)
  const facade = textTexture(64, 128, (g) => {
    g.fillStyle = "#f3ead8";
    g.fillRect(0, 0, 64, 128);
    for (let y = 6; y < 128; y += 16)
      for (let x = 6; x < 64; x += 16) {
        g.fillStyle = "#4a6f95";
        g.fillRect(x, y, 10, 9);
      }
  });
  facade.wrapS = facade.wrapT = THREE.RepeatWrapping;
  const facadeMat = new THREE.MeshStandardMaterial({ map: facade });
  const roofs = ["#b5523b", "#9b4a37", "#7b7b7b"].map((c) => new THREE.MeshStandardMaterial({ color: c }));
  const boxUv = (w: number, h: number) => {
    const g = new THREE.BoxGeometry(w, h, w);
    const uv = g.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (w / 10), uv.getY(k) * (h / 14));
    return g;
  };
  for (let k = 0; k < 260; k++) {
    const x = -650 + rand() * (BEACH_X - 10 + 650);
    const z = (rand() < 0.5 ? -1 : 1) * (RIVER + 25 + rand() * 520);
    const tall = rand() < 0.25;
    const w = 10 + rand() * 10;
    const h = tall ? 20 + rand() * 30 : 6 + rand() * 6;
    if (!isClear(x, z, track.wallDist + w)) continue;
    if (z > 0 && x < -300 && z < RIVER + 110) continue; // porto
    const b = new THREE.Mesh(boxUv(w, h), facadeMat);
    b.position.set(x, h / 2, z);
    group.add(b);
    if (!tall) {
      const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 3, 4), roofs[k % roofs.length]);
      r.rotation.y = Math.PI / 4;
      r.position.set(x, h + 1.5, z);
      group.add(r);
    }
  }
  // Balneário Camboriú lá no fundo: os espigões na beira do mar
  const bcMat = new THREE.MeshStandardMaterial({ color: "#d9dde3", roughness: 0.6 });
  for (let k = 0; k < 18; k++) {
    const h = 90 + rand() * 120;
    const t = new THREE.Mesh(new THREE.BoxGeometry(14, h, 14), bcMat);
    t.position.set(150 + k * 16 + rand() * 6, h / 2, 640 + rand() * 60);
    group.add(t);
  }

  // --- Avião descendo para o aeroporto de Navegantes (cruza o mapa de leste para oeste)
  const plane = airplane();
  plane.scale.setScalar(1.3);
  group.add(plane);

  return {
    group,
    update(time: number) {
      ripples.offset.set(time * 0.012, time * 0.004);
      animateCapybaras(capyHeads, time);
      for (const b of boats) {
        b.obj.position.y = Math.sin(time * 1.2 + b.phase) * 0.15;
        b.obj.rotation.z = Math.sin(time * 1.0 + b.phase) * 0.04;
      }
      // Ferry indo e voltando entre as margens (entre as duas pontes)
      const f = (time % 50) / 50;
      const across = f < 0.5 ? f * 2 : 2 - f * 2;
      const ease = across * across * (3 - 2 * across);
      ferry.position.set(-20, Math.sin(time * 1.1) * 0.1, (ease - 0.5) * (RIVER * 2 - 30));
      ferry.rotation.y = f < 0.5 ? -Math.PI / 2 : Math.PI / 2;
      // Uma passada a cada 40 s, descendo de 160 m para 60 m
      const u = (time % 40) / 40;
      plane.position.set(900 - u * 1800, 160 - u * 100, -520);
      plane.rotation.set(0, Math.PI, -0.05);
    },
  };
}
