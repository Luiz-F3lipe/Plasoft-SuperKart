/**
 * Veículos de meme (mesma física e tamanho do kart; só muda o visual):
 * - jetski: Tio Cleiton (baixou as calças para andar de jet ski)
 * - privada: Gabriel (sempre para de trabalhar para ir ao banheiro)
 * - hamburguer: Zela (hambúrguer com rodas de anel de cebola)
 * - milho: José (espiga de milho verde, rodas de rodela de milho, manteiga derretendo)
 * - batido: Felipão (hatch velho todo batido: sem teto, capô amassado, farol pendurado)
 *
 * Frente = +z. Cada um devolve onde fica o banco (origem do piloto) e o volante (mãos).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CharacterDef } from "@plasoft/shared";

export interface VehicleParts {
  body: THREE.Group;
  /** Rodas que giram com a velocidade (rotation.x). */
  wheels: THREE.Object3D[];
  /** Pivôs das rodas da frente (esterçam em rotation.y). */
  frontWheels: THREE.Group[];
  boostFlame: THREE.Object3D;
  /** Origem do piloto (banco) e posição do volante, em coordenadas do veículo. */
  seat: THREE.Vector3;
  hands: THREE.Vector3;
  /** Animação própria (água, papel higiênico, bandeirinha…). */
  animate?: (t: number, speed: number) => void;
}

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });

function add<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  o.traverse((c) => ((c as THREE.Mesh).isMesh ? ((c as THREE.Mesh).castShadow = true) : null));
  parent.add(o);
  return o;
}

function rbox(w: number, h: number, d: number, r: number, m: THREE.Material) {
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
}

/** Chamas do turbo saindo de pontos (vira para trás, -z). */
function flames(points: THREE.Vector3[], color = "#ffb703", core = "#fff3b0") {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.16, 1.0, 8).rotateX(-Math.PI / 2);
  const fm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const cm = new THREE.MeshBasicMaterial({ color: core });
  for (const p of points) {
    const f = new THREE.Mesh(geo, fm);
    f.position.copy(p);
    const c = new THREE.Mesh(geo, cm);
    c.scale.setScalar(0.55);
    c.position.copy(p).add(new THREE.Vector3(0, 0, 0.15));
    g.add(f, c);
  }
  g.visible = false;
  return g;
}

/** Roda simples (pneu + calota) num pivô. */
function wheel(r: number, w: number, tire: THREE.Material, hub: THREE.Material) {
  const pivot = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2), tire);
  t.castShadow = true;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 10).rotateZ(Math.PI / 2), hub);
  t.add(h);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, r * 0.2, r * 1.2), hub);
  t.add(spoke);
  pivot.add(t);
  return { pivot, spin: t };
}

function textTexture(text: string, bg: string, fg: string, w = 256, h = 128) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `900 ${Math.floor(h * 0.48)}px "Trebuchet MS", sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------ jet ski (Tio Cleiton)

export function buildJetski(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const hull = new THREE.Group(); // balança na água
  body.add(hull);
  const paint = std(ch.kartColor, { roughness: 0.3, metalness: 0.1 });
  const white = std("#f6f6f6", { roughness: 0.35 });
  const black = std("#1b1b1f", { roughness: 0.8 });
  const chrome = std("#c9ced6", { roughness: 0.2, metalness: 0.9 });

  // Casco
  add(hull, rbox(1.55, 0.55, 2.9, 0.22, paint), 0, 0.48, -0.15);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.25, 20).rotateX(Math.PI / 2), paint);
  nose.scale.set(1, 0.62, 1);
  add(hull, nose, 0, 0.5, 1.85);
  // Faixa branca na lateral e no convés
  add(hull, rbox(1.6, 0.12, 2.7, 0.05, white), 0, 0.3, -0.1);
  add(hull, rbox(0.5, 0.06, 1.6, 0.03, white), 0, 0.77, 0.75);
  // Capô e guidão
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint);
  hood.scale.set(1.1, 0.7, 1.2);
  add(hull, hood, 0, 0.75, 0.75);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8), black);
  column.rotation.x = -0.35;
  add(hull, column, 0, 1.05, 0.6);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8).rotateZ(Math.PI / 2), chrome);
  add(hull, bar, 0, 1.32, 0.52);
  for (const s of [-1, 1]) add(hull, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 8).rotateZ(Math.PI / 2), black), s * 0.5, 1.32, 0.52);
  // Banco comprido
  const seatMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.3, 6, 12).rotateX(Math.PI / 2), black);
  seatMesh.scale.set(1.15, 0.6, 1);
  add(hull, seatMesh, 0, 0.86, -0.45);
  // Bico do jato atrás
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.4, 12).rotateX(Math.PI / 2), chrome);
  add(hull, nozzle, 0, 0.38, -1.7);

  // Água: poça azul + espuma em volta + esteira atrás
  const water = new THREE.Group();
  body.add(water);
  // Poça d'água do tamanho do casco (sem rastro)
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 32), std("#2e86de", { transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }));
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.0, 1.95, 1);
  add(water, pool, 0, 0.05, 0.1);

  const boostFlame = flames([new THREE.Vector3(0, 0.4, -2.0)], "#7fd4ff", "#ffffff");
  hull.add(boostFlame);

  return {
    body,
    wheels: [],
    frontWheels: [],
    boostFlame,
    seat: new THREE.Vector3(0, 0.92, -0.42),
    hands: new THREE.Vector3(0, 1.32, 0.5),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      hull.position.y = Math.sin(t * 3.1) * 0.05 + v * 0.08;
      hull.rotation.x = -v * 0.08 + Math.sin(t * 2.3) * 0.02;
      hull.rotation.z = Math.sin(t * 1.7) * 0.03;
    },
  };
}

// ------------------------------------------------------------------ privada (Gabriel)

export function buildToilet(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const porcelain = std("#fbfbf8", { roughness: 0.15, metalness: 0.05 });
  const paint = std(ch.kartColor, { roughness: 0.35 });
  const accent = std(ch.accentColor, { roughness: 0.4 });
  const dark = std("#1c1c1f", { roughness: 0.85 });
  const chrome = std("#c9ced6", { roughness: 0.2, metalness: 0.9 });

  // Plataforma com rodinhas
  add(body, rbox(1.6, 0.24, 3.1, 0.1, paint), 0, 0.42, 0);
  add(body, rbox(1.9, 0.14, 0.3, 0.06, accent), 0, 0.4, 1.6);

  // Vaso (lathe = perfil girado), oval
  const profile = [
    [0.3, 0],
    [0.27, 0.18],
    [0.3, 0.32],
    [0.48, 0.5],
    [0.62, 0.7],
    [0.66, 0.82],
    [0.6, 0.84],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), porcelain);
  bowl.scale.set(1, 1, 1.3);
  add(body, bowl, 0, 0.54, -0.1);
  // Assento (tampa do assento) e "água" lá dentro
  const seatRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 10, 28), porcelain);
  seatRing.rotation.x = Math.PI / 2;
  seatRing.scale.set(1, 1.3, 0.7);
  add(body, seatRing, 0, 1.4, -0.1);
  const waterIn = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), std("#8fd0ff", { roughness: 0.05 }));
  waterIn.rotation.x = -Math.PI / 2;
  waterIn.scale.set(1, 1.3, 1);
  add(body, waterIn, 0, 1.2, -0.1);
  // Caixa acoplada (encosto) e tampa levantada
  add(body, rbox(1.15, 0.95, 0.45, 0.1, porcelain), 0, 1.62, -1.1);
  add(body, rbox(1.25, 0.12, 0.55, 0.05, porcelain), 0, 2.13, -1.1);
  add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.25, 8).rotateZ(Math.PI / 2), chrome), 0.6, 1.95, -0.95);
  const lid = rbox(0.95, 1.15, 0.08, 0.04, porcelain);
  lid.rotation.x = -0.18;
  add(body, lid, 0, 1.95, -0.82);
  // Cano do vaso até a plataforma
  add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10), porcelain), 0, 1.0, -1.05);

  // Rolo de papel higiênico na lateral, com uma ponta voando
  const holder = new THREE.Group();
  add(body, holder, 0.98, 1.0, 0.0);
  holder.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), chrome));
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 16).rotateZ(Math.PI / 2), std("#ffffff", { roughness: 0.9 }));
  roll.position.set(0.22, 0, 0);
  holder.add(roll);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.4, 1, 6), std("#ffffff", { roughness: 0.9, side: THREE.DoubleSide }));
  strip.geometry.translate(0, -0.7, 0);
  strip.position.set(0.22, -0.1, -0.2);
  holder.add(strip);

  // Desentupidor de "antena" atrás
  const plunger = new THREE.Group();
  add(body, plunger, -0.72, 1.0, -1.45);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8), std("#c89b5a"));
  stick.position.y = 0.9;
  stick.scale.y = 1.3;
  plunger.add(stick);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std("#d62828", { roughness: 0.6, side: THREE.DoubleSide }));
  cup.rotation.x = Math.PI;
  cup.position.y = 1.95;
  plunger.add(cup);

  // Volante numa coluna saindo da frente
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 8), dark);
  column.rotation.x = -0.54; // da frente da plataforma subindo até o volante
  add(body, column, 0, 1.15, 0.93);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 18), dark);
  sw.rotation.x = -0.8;
  add(body, sw, 0, 1.78, 0.55);

  // Rodas
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  const tire = std("#151515", { roughness: 0.95 });
  for (const [x, z, front] of [
    [-0.95, 1.05, true],
    [0.95, 1.05, true],
    [-0.98, -1.05, false],
    [0.98, -1.05, false],
  ] as const) {
    const w = wheel(0.4, 0.42, tire, accent);
    add(body, w.pivot, x, 0.4, z);
    wheels.push(w.spin);
    if (front) frontWheels.push(w.pivot);
  }

  // Canos de PVC como escapamento
  const pvc = std("#e9e9e2", { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10).rotateX(Math.PI / 2), pvc);
    add(body, pipe, s * 0.35, 0.65, -1.7);
  }
  const boostFlame = flames([new THREE.Vector3(-0.35, 0.65, -2.1), new THREE.Vector3(0.35, 0.65, -2.1)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 1.32, -0.25),
    hands: new THREE.Vector3(0, 1.76, 0.5),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      // Papel voando para trás conforme a velocidade
      strip.rotation.x = -0.15 - v * 1.25 + Math.sin(t * 14) * 0.12 * v;
      strip.rotation.z = Math.sin(t * 9) * 0.1 * v;
      // Desentupidor balançando
      plunger.rotation.x = -v * 0.35 + Math.sin(t * 7) * 0.12 * (0.3 + v);
      plunger.rotation.z = Math.sin(t * 5.3) * 0.1;
    },
  };
}

// ------------------------------------------------------------------ hambúrguer (Zela)

export function buildBurger(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const bun = std("#d9933f", { roughness: 0.7 });
  const bunTop = std("#c97a2c", { roughness: 0.6 });
  const patty = std("#5a3519", { roughness: 0.95, flatShading: true });
  const cheese = std("#ffc71f", { roughness: 0.5 });
  const lettuce = std("#4caf3a", { roughness: 0.8, flatShading: true });
  const tomato = std("#e0392b", { roughness: 0.5 });

  // Pão de baixo, carne, queijo, alface, tomate
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.38, 0.5, 32), bun);
  bottom.scale.z = 1.18;
  add(body, bottom, 0, 0.72, 0);
  const meat = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.34, 16), patty);
  meat.scale.z = 1.18;
  add(body, meat, 0, 1.12, 0);
  const lettuceRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.13, 6, 22), lettuce);
  lettuceRing.rotation.x = Math.PI / 2;
  lettuceRing.scale.set(1, 1.18, 0.6);
  add(body, lettuceRing, 0, 1.3, 0);
  const cheeseSlice = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.07, 2.6), cheese);
  cheeseSlice.rotation.y = Math.PI / 4;
  add(body, cheeseSlice, 0, 1.33, 0);
  // Cantos do queijo derretendo para baixo
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const drip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.45), cheese);
    drip.position.set(Math.cos(a) * 1.75, 1.18, Math.sin(a) * 1.95);
    drip.rotation.y = -a;
    drip.rotation.z = 0.9;
    add(body, drip, drip.position.x, drip.position.y, drip.position.z);
  }
  for (const x of [-0.7, 0.05, 0.8]) {
    const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16), tomato);
    add(body, slice, x, 1.4, 1.25);
  }

  // Pão de cima: meia cúpula na frente (capô), com gergelim
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 14, 0, Math.PI, 0, Math.PI / 2), bunTop);
  dome.scale.set(1, 0.34, 0.85);
  add(body, dome, 0, 1.38, 0.75);
  const seedGeo = new THREE.SphereGeometry(0.07, 6, 4);
  const seeds = new THREE.InstancedMesh(seedGeo, std("#fff6d8"), 40);
  const m = new THREE.Matrix4();
  let n = 0;
  for (let i = 0; i < 40; i++) {
    const phi = 0.15 + (i * 2.399) % (Math.PI - 0.3); // só a metade da frente
    const th = 0.15 + ((i * 0.618) % 1) * 1.25;
    const x = -Math.cos(phi) * Math.sin(th) * 1.55;
    const z = Math.sin(phi) * Math.sin(th) * 1.55 * 0.85;
    const y = Math.cos(th) * 1.55 * 0.34;
    m.compose(new THREE.Vector3(x, 1.38 + y + 0.02, 0.75 + z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0.6)), new THREE.Vector3(1, 0.55, 1.6));
    seeds.setMatrixAt(n++, m);
  }
  body.add(seeds);
  // Pedaço do pão de cima atrás, como encosto
  const back = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 10, Math.PI, Math.PI, 0, Math.PI / 2), bunTop);
  back.scale.set(1, 0.75, 0.6);
  add(body, back, 0, 1.38, -1.05);

  // Palito com bandeirinha "X-ZELA"
  const pick = new THREE.Group();
  add(body, pick, 0.75, 1.9, -1.3);
  pick.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), std("#e6c48a")));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: textTexture("X-ZELA", "#d62828", "#ffffff"), side: THREE.DoubleSide }));
  flag.geometry.translate(0.45, 0, 0);
  flag.position.y = 0.55;
  pick.add(flag);
  const olive = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), std("#3f6e2a"));
  olive.position.y = 0.82;
  pick.add(olive);

  // Volante saindo do pão
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), std("#1c1c1f"));
  column.rotation.x = -0.94; // sai do pão e sobe até o volante
  add(body, column, 0, 1.72, 0.55);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 18), std("#1c1c1f"));
  sw.rotation.x = -0.8;
  add(body, sw, 0, 1.9, 0.34);

  // Rodas de anel de cebola
  const ring = std("#d7a24a", { roughness: 0.9, flatShading: true });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front] of [
    [-1.3, 1.1, true],
    [1.3, 1.1, true],
    [-1.3, -1.1, false],
    [1.3, -1.1, false],
  ] as const) {
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    const onion = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.15, 8, 14), ring);
    onion.rotation.y = Math.PI / 2;
    spin.add(onion);
    pivot.add(spin);
    add(body, pivot, x, 0.45, z);
    wheels.push(spin);
    if (front) frontWheels.push(pivot);
  }

  // Ketchup e mostarda de escapamento
  for (const [x, color] of [
    [-0.45, "#d62828"],
    [0.45, "#ffcc00"],
  ] as const) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.7, 12).rotateX(Math.PI / 2), std(color, { roughness: 0.4 }));
    add(body, bottle, x, 0.85, -1.85);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 10).rotateX(-Math.PI / 2), std("#f4f4f4"));
    add(body, tip, x, 0.85, -2.3);
  }
  const boostFlame = flames([new THREE.Vector3(-0.45, 0.85, -2.7), new THREE.Vector3(0.45, 0.85, -2.7)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 1.48, -0.55),
    hands: new THREE.Vector3(0, 1.88, 0.32),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      flag.rotation.y = Math.PI + Math.sin(t * 10) * 0.25 * (0.3 + v) - v * 0.2;
    },
  };
}

// ------------------------------------------------------------------ espiga de milho (José)

export function buildCorn(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const cobMat = std("#f2c230", { roughness: 0.6 });
  const kernelMat = std("#ffd84a", { roughness: 0.35 });
  const husk = std("#6fae3c", { roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const huskLight = std("#a9cf5a", { roughness: 0.8, side: THREE.DoubleSide, flatShading: true });

  // Espiga deitada (frente = ponta da espiga)
  const R = 0.72;
  const L = 2.0;
  const cy = 0.98;
  const cob = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), cobMat);
  cob.scale.set(R, R * 0.85, L);
  add(body, cob, 0, cy, 0);

  // Grãos: fileiras em volta da espiga (menores perto das pontas)
  const cols = 18;
  const rows = 24;
  const kernels = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), kernelMat, cols * rows);
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let n = 0;
  for (let r = 0; r < rows; r++) {
    const t = -0.88 + (r / (rows - 1)) * 1.76; // ao longo da espiga (-1..1)
    const ring = Math.sqrt(1 - t * t);
    for (let c = 0; c < cols; c++) {
      const a = ((c + (r % 2) * 0.5) / cols) * Math.PI * 2;
      const x = Math.cos(a) * R * ring * 1.02;
      const y = Math.sin(a) * R * 0.85 * ring * 1.02;
      const sz = 0.1 * (0.55 + ring * 0.45);
      q.setFromEuler(new THREE.Euler(0, 0, a));
      mtx.compose(new THREE.Vector3(x, cy + y, t * L), q, new THREE.Vector3(sz * 0.75, sz, sz * 0.9));
      kernels.setMatrixAt(n++, mtx);
    }
  }
  kernels.castShadow = true;
  body.add(kernels);

  // Palha abrindo para trás, como "saia" (e o talo de escapamento)
  const leafGeo = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(leafGeo, i % 2 ? husk : huskLight);
    leaf.scale.set(0.34, 0.05, 1.05);
    const g = new THREE.Group();
    g.rotation.set(0, 0, a);
    leaf.position.set(0, R * 0.78, -0.55);
    leaf.rotation.x = 0.35; // abre para fora atrás
    g.add(leaf);
    add(body, g, 0, cy, -1.25);
  }
  const stalkMat = std("#7c9a3a", { roughness: 0.9 });
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 10).rotateX(Math.PI / 2), stalkMat);
  add(body, stalk, 0, cy, -2.05);

  // Cabelo do milho saindo da ponta (balança com o vento)
  const silk = new THREE.Group();
  add(body, silk, 0, cy + 0.05, L * 0.97);
  const silkMat = std("#c9925a", { roughness: 0.9 });
  const strands: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.01, 0.75, 4).translate(0, 0.37, 0), silkMat);
    s.rotation.set(1.1 + (i % 3) * 0.12, ((i - 4) / 4) * 0.6, 0);
    silk.add(s);
    strands.push(s);
  }

  // Manteiga derretendo em cima, na frente
  const butterMat = std("#fff1a8", { roughness: 0.25, emissive: "#3a3000" });
  const butter = rbox(0.5, 0.2, 0.36, 0.06, butterMat);
  butter.rotation.set(0.25, 0.3, 0);
  add(body, butter, 0.1, cy + R * 0.78, 1.0);
  const melt = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), butterMat);
  melt.scale.set(0.42, 0.05, 0.55);
  add(body, melt, 0.05, cy + R * 0.72, 0.9);

  // Coluna de direção (um palito de espeto) e volante
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), std("#c8a06a"));
  column.rotation.x = -0.9;
  add(body, column, 0, cy + R * 0.95, 0.42);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 18), std("#1c1c1f"));
  sw.rotation.x = -0.8;
  add(body, sw, 0, cy + R * 1.2, 0.22);

  // Rodas: rodelas de milho (grãos em volta e miolo claro)
  const sliceSide = std("#fff0b8", { roughness: 0.8 });
  const sliceRim = std("#f5c52e", { roughness: 0.6, flatShading: true });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front] of [
    [-0.98, 1.15, true],
    [0.98, 1.15, true],
    [-0.98, -1.1, false],
    [0.98, -1.1, false],
  ] as const) {
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14).rotateZ(Math.PI / 2), [sliceRim, sliceSide, sliceSide]);
    spin.add(slice);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 10).rotateZ(Math.PI / 2), std("#e9dcae"));
    spin.add(core);
    pivot.add(spin);
    add(body, pivot, x, 0.42, z);
    wheels.push(spin);
    if (front) frontWheels.push(pivot);
  }

  const boostFlame = flames([new THREE.Vector3(-0.15, cy, -2.45), new THREE.Vector3(0.15, cy, -2.45)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, cy + R * 0.55, -0.55),
    hands: new THREE.Vector3(0, cy + R * 1.2, 0.22),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      strands.forEach((s, i) => (s.rotation.x = 1.1 + (i % 3) * 0.12 + v * 0.5 + Math.sin(t * 9 + i) * 0.12 * (0.3 + v)));
    },
  };
}

// ------------------------------------------------------------------ carro batido (Felipão)

/** Vidro trincado: transparente com rachaduras saindo de um ponto de impacto. */
function crackedGlassTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(170,210,230,0.35)";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(255,255,255,0.95)";
  g.lineWidth = 2;
  const cx = 170;
  const cy = 90;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rnd() * 0.3;
    let x = cx;
    let y = cy;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += Math.cos(a + (rnd() - 0.5) * 0.8) * (14 + rnd() * 22);
      y += Math.sin(a + (rnd() - 0.5) * 0.8) * (14 + rnd() * 22);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (const r of [10, 24]) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildWreck(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const paint = std("#b8bcc2", { roughness: 0.45, metalness: 0.35 });
  const dull = std("#9a9ea5", { roughness: 0.7, metalness: 0.2 });
  const primer = std("#8a3b32", { roughness: 0.85 }); // porta trocada, de outra cor
  const dentMat = std("#6f737a", { roughness: 0.8, metalness: 0.2, flatShading: true });
  const rust = std("#8b4a1e", { roughness: 1, flatShading: true });
  const black = std("#1b1b1f", { roughness: 0.8 });
  const tape = std("#c9c9c9", { roughness: 0.6, metalness: 0.4 });
  const seatMat = std("#2e2a28", { roughness: 0.9 });

  // Carroceria (sem teto: arrancaram)
  add(body, rbox(1.95, 0.62, 3.7, 0.18, paint), 0, 0.72, 0);
  // Portas: a esquerda é de outro carro
  add(body, rbox(0.06, 0.5, 1.2, 0.03, primer), -0.99, 0.82, -0.1);
  add(body, rbox(0.06, 0.5, 1.2, 0.03, paint), 0.99, 0.82, -0.1);
  // Amassados (afundados na lataria) e ferrugem
  for (const [x, y, z, s] of [
    [1.0, 0.8, 1.15, 0.32],
    [1.0, 0.62, -1.25, 0.26],
    [-1.0, 0.65, 1.3, 0.22],
  ] as const) {
    const dent = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dentMat);
    dent.scale.set(0.07, s * 0.9, s * 1.2);
    add(body, dent, x, y, z);
  }
  for (const [x, y, z] of [
    [-0.99, 0.5, -1.35],
    [0.99, 0.5, 0.75],
    [0.6, 1.03, -1.55],
  ] as const) {
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 7), rust);
    spot.lookAt(x * 2, y, z);
    add(body, spot, x * 1.005, y, z);
  }

  // Capô amassado, levantado de um lado
  const hood = rbox(1.85, 0.1, 1.1, 0.04, dull);
  hood.rotation.set(-0.16, 0, 0.07);
  add(body, hood, 0.02, 1.1, 1.25);
  const crease = rbox(1.2, 0.14, 0.12, 0.04, dull);
  crease.rotation.set(0, 0.2, 0.07);
  add(body, crease, 0.05, 1.2, 1.15);

  // Traseira de hatch e "tampa" com silver tape em X
  const hatch = rbox(1.85, 0.6, 0.18, 0.06, paint);
  hatch.rotation.x = -0.35;
  add(body, hatch, 0, 1.25, -1.72);
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.02), tape);
    strip.rotation.set(-0.35, 0, 0.5 * s);
    add(body, strip, 0.35, 1.27, -1.83);
  }

  // Para-brisa trincado e colunas; o teto foi embora (sobrou o toco das colunas)
  const pillarMat = paint;
  for (const s of [-1, 1]) {
    const a = rbox(0.09, 0.85, 0.09, 0.03, pillarMat);
    a.rotation.x = -0.55;
    add(body, a, 0.88 * s, 1.42, 0.62);
    const b = rbox(0.09, 0.32, 0.09, 0.03, pillarMat);
    b.rotation.z = 0.35 * s;
    add(body, b, 0.9 * s, 1.17, -0.75);
  }
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.8),
    new THREE.MeshStandardMaterial({ map: crackedGlassTexture(), transparent: true, side: THREE.DoubleSide, roughness: 0.1, depthWrite: false }),
  );
  glass.rotation.x = -0.55;
  add(body, glass, 0, 1.42, 0.62);

  // Banco
  add(body, rbox(0.9, 0.18, 0.75, 0.06, seatMat), 0, 1.06, -0.45);
  add(body, rbox(0.9, 0.85, 0.16, 0.06, seatMat), 0, 1.45, -0.86);

  // Volante
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), black);
  column.rotation.x = -0.9;
  add(body, column, 0, 1.2, 0.48);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 18), black);
  sw.rotation.x = -0.8;
  add(body, sw, 0, 1.4, 0.28);

  // Frente: grade genérica, um farol bom e outro pendurado pelo fio
  add(body, rbox(1.0, 0.24, 0.08, 0.04, black), 0, 0.82, 1.86);
  const lampOn = std("#fff6c2", { emissive: "#ffe27a", emissiveIntensity: 0.6 });
  add(body, rbox(0.42, 0.18, 0.08, 0.05, lampOn), 0.68, 0.9, 1.85);
  const dangle = new THREE.Group(); // balança com o movimento
  add(body, dangle, -0.68, 0.92, 1.86);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4).translate(0, -0.175, 0), black);
  dangle.add(wire);
  const lampOff = rbox(0.36, 0.16, 0.08, 0.05, std("#d8d2b0", { roughness: 0.3 }));
  lampOff.position.y = -0.42;
  lampOff.rotation.z = 0.5;
  dangle.add(lampOff);

  // Para-choque da frente caído de um lado
  const bumper = rbox(2.0, 0.18, 0.22, 0.07, black);
  bumper.rotation.z = 0.16;
  add(body, bumper, 0.05, 0.47, 1.95);
  // Placa
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshStandardMaterial({ map: textTexture("BAT-1D0", "#e9e9e9", "#1b1b1f") }));
  plate.rotation.y = Math.PI;
  add(body, plate, 0, 0.82, -1.87);

  // Rodas: uma sem calota e a traseira esquerda torta (cambada)
  const tire = std("#1d1d20", { roughness: 0.9 });
  const hubOk = std("#c9ced6", { roughness: 0.3, metalness: 0.8 });
  const hubBare = std("#4a4a4f", { roughness: 0.7, metalness: 0.5 });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front, bare, camber] of [
    [-1.0, 1.2, true, false, 0],
    [1.0, 1.2, true, true, 0],
    [-1.0, -1.15, false, false, 0.22],
    [1.0, -1.15, false, false, 0],
  ] as const) {
    const w = wheel(0.42, 0.3, tire, bare ? hubBare : hubOk);
    w.pivot.rotation.z = camber;
    add(body, w.pivot, x, 0.42, z);
    wheels.push(w.spin);
    if (front) frontWheels.push(w.pivot);
  }

  // Escapamento pendurado
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10).rotateX(Math.PI / 2), std("#6d6d72", { metalness: 0.7, roughness: 0.5 }));
  pipe.rotation.x = 0.25;
  add(body, pipe, 0.55, 0.38, -1.95);
  const boostFlame = flames([new THREE.Vector3(0.55, 0.32, -2.35)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 0.98, -0.45),
    hands: new THREE.Vector3(0, 1.4, 0.28),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      dangle.rotation.x = Math.sin(t * 11) * 0.35 * (0.2 + v) + v * 0.5;
      dangle.rotation.z = Math.sin(t * 7.3) * 0.2 * (0.2 + v);
      bumper.rotation.z = 0.16 + Math.sin(t * 17) * 0.03 * v;
      hood.rotation.x = -0.16 + Math.sin(t * 13) * 0.03 * v;
    },
  };
}
