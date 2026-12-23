/**
 * Veículos de meme (mesma física e tamanho do kart; só muda o visual):
 * - jetski: Tio Cleiton (baixou as calças para andar de jet ski)
 * - privada: Gabriel (sempre para de trabalhar para ir ao banheiro)
 * - hamburguer: Zela (hambúrguer com rodas de anel de cebola)
 * - milho: José (espiga de milho verde, rodas de rodela de milho, manteiga derretendo)
 * - batido: Felipão (hatch preto de 5 portas todo batido: teto arrancado e enrolado, farol pendurado)
 * - viatura: Mateus (viatura de polícia sem teto, giroflex piscando e garrafa de pinga para todo lado)
 * - motinha: Murilo (scooter pequena demais para ele: arriada, pneu murcho e escapamento raspando)
 * - ricaco: Vorcaro (conversível de luxo com maços, sacos de dinheiro e notas voando)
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

/**
 * Perfil lateral (z = frente, y = altura) extrudado na largura do carro, com borda arredondada.
 * `pts` em sentido anti-horário; `w` = largura total.
 */
function sideProfile(pts: [number, number][], w: number, bevel: number, m: THREE.Material) {
  // O arredondamento cresce para fora do contorno: recua o contorno para o resultado bater com `pts`
  const n = pts.length;
  const inset = pts.map(([z, y], i) => {
    const [pz, py] = pts[(i + n - 1) % n];
    const [nz, ny] = pts[(i + 1) % n];
    const e1 = norm(z - pz, y - py);
    const e2 = norm(nz - z, ny - y);
    // Normal para dentro (anti-horário: à esquerda da aresta)
    const n1 = [-e1[1], e1[0]];
    const n2 = [-e2[1], e2[0]];
    const d = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [z + (bevel * (n1[0] + n2[0])) / d, y + (bevel * (n1[1] + n2[1])) / d] as [number, number];
  });
  const shape = new THREE.Shape();
  shape.moveTo(inset[0][0], inset[0][1]);
  for (const [z, y] of inset.slice(1)) shape.lineTo(z, y);
  shape.closePath();
  const depth = Math.max(0.01, w - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 6 });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2); // x do perfil vira z (frente)
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, m);
}

function norm(x: number, y: number): [number, number] {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

/** Roda de liga preta de 5 raios duplos (como a do 207 da foto). */
function alloyWheel(r: number, w: number, tire: THREE.Material, rim: THREE.Material, bare: boolean) {
  const pivot = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18).rotateZ(Math.PI / 2), tire);
  t.castShadow = true;
  if (bare) {
    // Perdeu a roda de liga: sobrou o miolo de aço
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 10).rotateZ(Math.PI / 2), rim));
    t.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, r * 0.2, r * 1.0), rim));
  } else {
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, w + 0.01, 18).rotateZ(Math.PI / 2), std("#0c0c0e", { roughness: 0.9 })));
    for (let i = 0; i < 5; i++) {
      for (const off of [-0.12, 0.12]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, r * 0.09, r * 1.38), rim);
        spoke.rotation.x = (i / 5) * Math.PI + off;
        t.add(spoke);
      }
    }
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.18, w + 0.06, 10).rotateZ(Math.PI / 2), rim));
  }
  pivot.add(t);
  return { pivot, spin: t };
}

/**
 * Felipão: hatch preto de 5 portas (cara de 207) que vive batido.
 * O teto foi arrancado e ficou enrolado atrás, como tampa de lata de sardinha.
 */
export function buildWreck(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: "#17181c", roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.15 });
  const primer = std("#8a3b32", { roughness: 0.85 }); // porta trocada, de outra cor
  const dentMat = std("#2a2c31", { roughness: 0.7, metalness: 0.3, flatShading: true });
  const scratch = std("#8d9096", { roughness: 0.6, metalness: 0.4 });
  const rust = std("#8b4a1e", { roughness: 1, flatShading: true });
  const plastic = std("#0d0d0f", { roughness: 0.85 });
  const trim = std("#2b2c30", { roughness: 0.9 });
  const chrome = std("#d7dbe0", { roughness: 0.2, metalness: 0.9 });
  const tape = std("#c9c9c9", { roughness: 0.6, metalness: 0.4 });
  const seatMat = std("#2e2a28", { roughness: 0.9 });
  const lens = new THREE.MeshPhysicalMaterial({ color: "#e9eef2", roughness: 0.05, metalness: 0.1, transmission: 0.3, transparent: true, opacity: 0.9 });
  const bulb = std("#fff6c2", { emissive: "#ffe27a", emissiveIntensity: 0.7 });
  const red = std("#c1121f", { emissive: "#7a0a12", emissiveIntensity: 0.5, roughness: 0.3 });
  const W = 1.9;

  // Carroceria: frente baixa e arredondada, capô inclinado subindo até o para-brisa, traseira curta
  const shell = sideProfile(
    [
      [1.98, 0.28],
      [2.04, 0.48],
      [2.03, 0.66],
      [1.94, 0.8],
      [1.65, 0.92],
      [1.2, 1.02],
      [0.72, 1.1],
      [-1.2, 1.13],
      [-1.86, 1.12],
      [-1.94, 0.95],
      [-1.96, 0.5],
      [-1.9, 0.28],
    ],
    W,
    0.12,
    paint,
  );
  add(body, shell);
  // Caixas de roda (arco escuro) e saia preta
  for (const [z] of [[1.2], [-1.15]] as const)
    for (const s of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 6, 16, Math.PI), plastic);
      arch.rotation.y = Math.PI / 2;
      add(body, arch, s * (W / 2 + 0.01), 0.42, z);
    }
  for (const s of [-1, 1]) add(body, rbox(0.06, 0.1, 1.6, 0.03, plastic), s * (W / 2 + 0.02), 0.33, 0.02);
  // Frisos laterais pretos
  for (const s of [-1, 1]) add(body, rbox(0.04, 0.07, 2.0, 0.03, plastic), s * (W / 2 + 0.03), 0.66, -0.05);

  // Cockpit visto de cima (o teto sumiu): forração escura por dentro da lataria
  add(body, rbox(W - 0.3, 0.04, 1.9, 0.02, trim), 0, 1.13, -0.4);

  // Portas: vincos, maçanetas, retrovisores. A da frente esquerda é de outro carro (cor de primer)
  for (const s of [-1, 1]) {
    for (const z of [0.55, -0.35, -1.15]) add(body, new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.7, 0.025), plastic), s * (W / 2 + 0.015), 0.78, z);
    for (const z of [0.0, -0.85]) add(body, rbox(0.05, 0.05, 0.16, 0.02, plastic), s * (W / 2 + 0.02), 0.98, z);
    const mirror = rbox(0.24, 0.16, 0.14, 0.05, plastic);
    mirror.rotation.y = s * 0.2;
    add(body, mirror, s * (W / 2 + 0.1), 1.2, 0.62);
  }
  add(body, rbox(0.05, 0.62, 0.86, 0.03, primer), -(W / 2 + 0.02), 0.8, 0.1);

  // Amassados, arranhados (aparecem bem no preto) e ferrugem
  for (const [x, y, z, s] of [
    [1.0, 0.8, 1.2, 0.3],
    [1.0, 0.62, -1.25, 0.26],
    [-0.97, 0.65, 1.35, 0.22],
    [0.4, 1.04, 1.5, 0.25],
  ] as const) {
    const dent = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dentMat);
    dent.scale.set(Math.abs(x) > 0.9 ? 0.07 : s * 1.1, Math.abs(x) > 0.9 ? s * 0.9 : 0.06, s * 1.2);
    add(body, dent, x, y, z);
  }
  for (const [y, z, rot, len] of [
    [0.85, -0.6, 0.15, 1.1],
    [0.72, -0.45, -0.1, 0.8],
    [0.95, 0.9, 0.3, 0.6],
  ] as const) {
    const sc = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, len), scratch);
    sc.rotation.x = rot;
    add(body, sc, W / 2 + 0.035, y, z);
  }
  for (const [x, y, z] of [
    [-0.99, 0.5, -1.35],
    [0.99, 0.5, 0.75],
  ] as const) {
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 7), rust);
    spot.lookAt(x * 2, y, z);
    add(body, spot, x * 1.02, y, z);
  }

  // Capô amassado: vinco levantado no meio
  const crease = rbox(1.1, 0.1, 0.12, 0.04, paint);
  crease.rotation.set(0.1, 0.25, 0.05);
  add(body, crease, 0.1, 1.06, 1.25);
  const hood = new THREE.Group(); // a ponta do capô que ficou solta (treme com o movimento)
  const flap = rbox(0.7, 0.05, 0.5, 0.02, paint);
  flap.position.set(0, 0, -0.2);
  hood.add(flap);
  add(body, hood, -0.5, 1.03, 1.5);

  // Frente: boca grande da grade embaixo, friso fino em cima com o emblema, faróis de neblina
  add(body, rbox(1.35, 0.3, 0.1, 0.06, plastic), 0, 0.44, 2.0);
  for (let i = 0; i < 4; i++) add(body, new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.02), trim), 0, 0.34 + i * 0.065, 2.05);
  add(body, rbox(0.6, 0.08, 0.06, 0.03, plastic), 0, 0.74, 2.02);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16).rotateX(Math.PI / 2), chrome);
  add(body, badge, 0, 0.75, 2.05);
  for (const s of [-1, 1]) {
    add(body, rbox(0.26, 0.16, 0.08, 0.06, plastic), s * 0.72, 0.42, 1.98);
    add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12).rotateX(Math.PI / 2), lens), s * 0.72, 0.42, 2.03);
  }

  // Faróis grandes puxados para trás em cima do para-lama. O direito está bom; o esquerdo
  // caiu e ficou pendurado pelo fio (sobrou o buraco).
  const lampGeo = new THREE.SphereGeometry(1, 16, 10);
  const right = new THREE.Group();
  const rLens = new THREE.Mesh(lampGeo, lens);
  rLens.scale.set(0.24, 0.08, 0.5);
  right.add(rLens);
  for (const z of [0.12, 0.3]) {
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), bulb);
    rBulb.position.set(0.02, 0, z);
    right.add(rBulb);
  }
  right.rotation.set(0.22, 0.3, 0.15);
  add(body, right, 0.6, 0.92, 1.6);
  const socket = new THREE.Mesh(lampGeo, plastic);
  socket.scale.set(0.22, 0.07, 0.46);
  socket.rotation.set(0.22, -0.3, -0.15);
  add(body, socket, -0.6, 0.91, 1.6);
  const dangle = new THREE.Group(); // balança com o movimento
  add(body, dangle, -0.62, 0.86, 1.98);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 4).translate(0, -0.175, 0), plastic);
  dangle.add(wire);
  const lampOff = new THREE.Mesh(lampGeo, lens);
  lampOff.scale.set(0.24, 0.09, 0.3);
  lampOff.position.y = -0.42;
  lampOff.rotation.z = 0.6;
  dangle.add(lampOff);

  // Lábio do para-choque solto de um lado, arrastando
  const bumper = rbox(1.7, 0.07, 0.2, 0.03, plastic);
  bumper.rotation.z = 0.14;
  add(body, bumper, 0.1, 0.24, 2.0);

  // Vidros: para-brisa bem inclinado (trincado), laterais escuros e o vidro da tampa traseira
  const cowl: [number, number] = [0.7, 1.1];
  const roofFront: [number, number] = [0.02, 1.62];
  const wsAngle = Math.atan2(cowl[0] - roofFront[0], roofFront[1] - cowl[1]);
  const wsLen = Math.hypot(cowl[0] - roofFront[0], roofFront[1] - cowl[1]);
  const wsMid = [(cowl[0] + roofFront[0]) / 2, (cowl[1] + roofFront[1]) / 2];
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, wsLen),
    new THREE.MeshStandardMaterial({ map: crackedGlassTexture(), transparent: true, side: THREE.DoubleSide, roughness: 0.1, depthWrite: false }),
  );
  glass.rotation.x = -wsAngle;
  add(body, glass, 0, wsMid[1], wsMid[0]);
  const tint = new THREE.MeshPhysicalMaterial({ color: "#0b0e12", roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    // Vidro lateral das duas portas e o vidrinho de trás
    const side = sideProfile(
      [
        [0.66, 1.12],
        [-1.22, 1.14],
        [-1.55, 1.5],
        [-1.45, 1.6],
        [0.02, 1.6],
      ],
      0.03,
      0,
      tint,
    );
    add(body, side, s * 0.86, 0, 0);
    // Coluna A (acompanha o para-brisa) e coluna B
    const pa = rbox(0.12, wsLen + 0.06, 0.12, 0.05, paint);
    pa.rotation.x = -wsAngle;
    add(body, pa, s * 0.85, wsMid[1], wsMid[0]);
    add(body, rbox(0.12, 0.5, 0.14, 0.04, plastic), s * 0.87, 1.37, -0.38);
    // Coluna C grossa
    const c = sideProfile(
      [
        [-1.15, 1.1],
        [-1.9, 1.1],
        [-1.75, 1.6],
        [-1.45, 1.62],
      ],
      0.14,
      0.04,
      paint,
    );
    add(body, c, s * 0.86, 0, 0);
    // Calha do teto dos dois lados (o que segurou o teto rasgado)
    add(body, rbox(0.12, 0.08, 1.75, 0.03, paint), s * 0.85, 1.63, -0.7);
  }
  // Vidro da tampa traseira com silver tape em X
  const rearAngle = Math.atan2(0.15, 0.48);
  const rearGlass = rbox(1.5, 0.48, 0.04, 0.02, std("#0b0e12", { roughness: 0.1, metalness: 0.6 }));
  rearGlass.rotation.x = rearAngle;
  add(body, rearGlass, 0, 1.36, -1.86);
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.02), tape);
    strip.rotation.set(rearAngle, 0, 0.45 * s);
    add(body, strip, 0.3, 1.38, -1.89);
  }

  // Teto: sobrou a frente (acima do para-brisa) e a parte de trás com o aerofólio.
  // O meio foi aberto como lata de sardinha e a ponta ficou enrolada para cima.
  add(body, rbox(1.82, 0.07, 0.3, 0.04, paint), 0, 1.64, -0.02);
  add(body, rbox(1.82, 0.07, 0.6, 0.04, paint), 0, 1.64, -1.4);
  add(body, rbox(1.6, 0.06, 0.22, 0.03, paint), 0, 1.66, -1.76); // aerofólio
  add(body, rbox(0.3, 0.03, 0.04, 0.01, red), 0, 1.66, -1.88); // brake light
  // Bordas rasgadas (dentes da lata)
  for (let i = 0; i < 7; i++) {
    const x = -0.75 + i * 0.25;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), paint);
    tooth.rotation.x = Math.PI / 2;
    add(body, tooth, x, 1.65, -0.22 - (i % 2) * 0.03);
  }
  const lid = new THREE.Group(); // ponta solta do teto, enrolada para cima (treme com o movimento)
  add(body, lid, 0, 1.66, -1.1);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6, 14, 1, true, 0, Math.PI * 1.5).rotateZ(Math.PI / 2), paint);
  (roll.material as THREE.Material).side = THREE.DoubleSide;
  roll.position.set(0, 0.2, 0.05);
  roll.rotation.x = 1.2;
  lid.add(roll);

  // Lanternas altas subindo pela coluna (a esquerda quebrada)
  for (const s of [-1, 1]) {
    const tl = rbox(0.26, 0.4, 0.08, 0.04, s > 0 ? red : std("#4a0a0e", { roughness: 0.6 }));
    tl.rotation.x = rearAngle;
    add(body, tl, s * 0.78, 1.22, -1.9);
  }
  // Para-choque traseiro e placa
  add(body, rbox(1.85, 0.2, 0.14, 0.06, plastic), 0, 0.42, -1.96);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshStandardMaterial({ map: textTexture("BAT-1D0", "#e9e9e9", "#1b1b1f") }));
  plate.rotation.y = Math.PI;
  add(body, plate, 0, 0.78, -1.97);

  // Banco e volante
  add(body, rbox(0.9, 0.18, 0.75, 0.06, seatMat), 0, 1.08, -0.45);
  add(body, rbox(0.9, 0.85, 0.16, 0.06, seatMat), 0, 1.47, -0.86);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), plastic);
  column.rotation.x = -0.9;
  add(body, column, 0, 1.18, 0.42);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 18), plastic);
  sw.rotation.x = -0.8;
  add(body, sw, 0, 1.36, 0.24);

  // Rodas de liga pretas: uma perdeu a roda (só o miolo) e a traseira esquerda está torta (cambada)
  const tire = std("#141416", { roughness: 0.9 });
  const rim = std("#1e1f23", { roughness: 0.35, metalness: 0.6 });
  const bareRim = std("#4a4a4f", { roughness: 0.7, metalness: 0.5 });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front, bare, camber] of [
    [-0.95, 1.2, true, false, 0],
    [0.95, 1.2, true, true, 0],
    [-0.95, -1.15, false, false, 0.22],
    [0.95, -1.15, false, false, 0],
  ] as const) {
    const w = alloyWheel(0.4, 0.28, tire, bare ? bareRim : rim, bare);
    w.pivot.rotation.z = camber;
    add(body, w.pivot, x, 0.4, z);
    wheels.push(w.spin);
    if (front) frontWheels.push(w.pivot);
  }

  // Escapamento pendurado
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 10).rotateX(Math.PI / 2), std("#6d6d72", { metalness: 0.7, roughness: 0.5 }));
  pipe.rotation.x = 0.25;
  add(body, pipe, 0.55, 0.3, -1.98);
  const boostFlame = flames([new THREE.Vector3(0.55, 0.26, -2.4)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 1.0, -0.45),
    hands: new THREE.Vector3(0, 1.36, 0.24),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      dangle.rotation.x = Math.sin(t * 11) * 0.35 * (0.2 + v) + v * 0.5;
      dangle.rotation.z = Math.sin(t * 7.3) * 0.2 * (0.2 + v);
      bumper.rotation.z = 0.14 + Math.sin(t * 17) * 0.03 * v;
      hood.rotation.x = -0.12 + Math.sin(t * 13) * 0.06 * v;
      lid.rotation.x = Math.sin(t * 9) * 0.08 * v;
    },
  };
}

// ------------------------------------------------------------------ viatura (Mateus)

/** Fábrica de garrafas de pinga em pé (base em y = 0): geometrias e materiais divididos por todas. */
function pingaBottles() {
  const profile = [[0, 0], [0.12, 0], [0.125, 0.03], [0.125, 0.36], [0.045, 0.5], [0.045, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const glassGeo = new THREE.LatheGeometry(profile, 10);
  const labelGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10, 1, true);
  const capGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8);
  // Opacos de propósito: assim as garrafas paradas viram uma malha só (ver mergeStatic)
  const clear = std("#bfe3d6", { roughness: 0.12, metalness: 0.1 });
  const amber = std("#c9821f", { roughness: 0.12, metalness: 0.1 });
  const label = std("#ffffff", { map: textTexture("PINGA PINGA", "#fff3c4", "#b3131b", 512, 128), roughness: 0.7 });
  const cap = std("#d62828", { roughness: 0.4 });
  return (aged: boolean, open = false) => {
    const g = new THREE.Group();
    add(g, new THREE.Mesh(glassGeo, aged ? amber : clear));
    add(g, new THREE.Mesh(labelGeo, label), 0, 0.2, 0);
    if (!open) add(g, new THREE.Mesh(capGeo, cap), 0, 0.63, 0);
    return g;
  };
}

/** Mateus: foi preso por dirigir bêbado, então corre na própria viatura, cheia de pinga espalhada. */
export function buildPoliceCar(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const white = std(ch.accentColor, { roughness: 0.3, metalness: 0.1 });
  const blue = std(ch.kartColor, { roughness: 0.35, metalness: 0.1 });
  const plastic = std("#141417", { roughness: 0.85 });
  const trim = std("#2b2c30", { roughness: 0.9 });
  const chrome = std("#c9ced6", { roughness: 0.2, metalness: 0.9 });
  const lamp = std("#fff6c2", { emissive: "#ffe27a", emissiveIntensity: 0.7 });
  const tail = std("#c1121f", { emissive: "#7a0a12", emissiveIntensity: 0.5, roughness: 0.3 });
  const wood = std("#a8713a", { roughness: 0.95 });
  const W = 1.9;
  const side = W / 2;

  // Carroceria de sedã: capô, cabine aberta e porta-malas
  add(
    body,
    sideProfile(
      [
        [1.95, 0.28],
        [2.02, 0.5],
        [1.98, 0.78],
        [1.8, 0.9],
        [0.7, 1.04],
        [-1.9, 1.04],
        [-2.0, 0.9],
        [-2.0, 0.45],
        [-1.92, 0.28],
      ],
      W,
      0.1,
      white,
    ),
  );
  add(body, rbox(W - 0.3, 0.04, 1.75, 0.02, trim), 0, 1.04, -0.32); // forro da cabine

  // Faixa azul e "POLÍCIA" nas portas
  const sign = new THREE.MeshStandardMaterial({ map: textTexture("POLÍCIA", ch.kartColor, "#ffffff", 512, 128), roughness: 0.4 });
  for (const s of [-1, 1]) {
    add(body, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 3.6), blue), s * side, 0.72, -0.02);
    const text = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.36), sign);
    text.rotation.y = (s * Math.PI) / 2;
    add(body, text, s * (side + 0.02), 0.72, 0.02);
    const mirror = rbox(0.22, 0.16, 0.14, 0.05, plastic);
    add(body, mirror, s * (side + 0.04), 1.18, 0.62);
    for (const z of [1.2, -1.2]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 6, 14, Math.PI), plastic);
      arch.rotation.y = Math.PI / 2;
      add(body, arch, s * (side + 0.01), 0.42, z);
    }
  }

  // Frente: grade, faróis e quebra-mato
  add(body, rbox(1.0, 0.24, 0.08, 0.04, plastic), 0, 0.62, 2.0);
  for (const s of [-1, 1]) {
    add(body, rbox(0.34, 0.2, 0.1, 0.05, lamp), s * 0.7, 0.66, 1.97);
    add(body, rbox(0.08, 0.55, 0.08, 0.03, plastic), s * 0.42, 0.58, 2.1);
  }
  for (const y of [0.45, 0.76]) add(body, rbox(1.3, 0.08, 0.08, 0.03, plastic), 0, y, 2.12);
  // Traseira: lanternas, para-choques e placa
  for (const s of [-1, 1]) add(body, rbox(0.4, 0.2, 0.08, 0.04, tail), s * 0.68, 0.8, -2.0);
  add(body, rbox(1.85, 0.18, 0.16, 0.06, plastic), 0, 0.38, -2.0);
  add(body, rbox(1.85, 0.18, 0.16, 0.06, plastic), 0, 0.34, 1.98);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshStandardMaterial({ map: textTexture("BEB-4D0", "#e9e9e9", "#1b1b1f") }));
  plate.rotation.y = Math.PI;
  add(body, plate, 0, 0.7, -2.02);

  // Para-brisa inclinado com moldura
  const wind = new THREE.Group();
  wind.rotation.x = -0.6;
  add(body, wind, 0, 1.02, 0.78);
  const glass = new THREE.MeshStandardMaterial({ color: "#a9d3ea", transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  add(wind, new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.5), glass), 0, 0.27, 0);
  add(wind, rbox(1.7, 0.07, 0.08, 0.03, plastic), 0, 0.54, 0);
  for (const s of [-1, 1]) add(wind, rbox(0.08, 0.56, 0.08, 0.03, plastic), s * 0.81, 0.27, 0);

  // Banco e volante
  add(body, rbox(0.9, 0.16, 0.75, 0.06, trim), 0, 1.06, -0.45);
  add(body, rbox(0.9, 0.7, 0.16, 0.06, trim), 0, 1.4, -0.84);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), plastic);
  column.rotation.x = -0.9;
  add(body, column, 0, 1.18, 0.42);
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 18), plastic);
  steering.rotation.x = -0.8;
  add(body, steering, 0, 1.36, 0.24);

  // Santantônio atrás do banco com o giroflex: a cúpula acesa aparece e some por cima da apagada
  for (const s of [-1, 1]) add(body, rbox(0.1, 0.72, 0.1, 0.03, plastic), s * 0.8, 1.38, -1.02);
  add(body, rbox(1.74, 0.1, 0.24, 0.04, plastic), 0, 1.76, -1.02);
  const [redOn, blueOn] = (
    [
      [-1, "#6e0d14", "#ff2a2a"],
      [1, "#10246b", "#3d8bff"],
    ] as const
  ).map(([s, off, on]) => {
    add(body, rbox(0.68, 0.2, 0.24, 0.07, std(off, { roughness: 0.25 })), s * 0.44, 1.9, -1.02);
    const lit = rbox(0.72, 0.24, 0.28, 0.08, new THREE.MeshBasicMaterial({ color: on }));
    lit.position.set(s * 0.44, 1.9, -1.02);
    body.add(lit);
    return lit;
  });

  // Pinga: engradado no porta-malas, garrafas em pé, caídas no capô, na cabine e no porta-malas
  const bottle = pingaBottles();
  const crate = new THREE.Group();
  crate.rotation.y = 0.12;
  add(body, crate, -0.38, 1.05, -1.55);
  add(crate, new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.6), wood), 0, 0.02, 0);
  for (const y of [0.1, 0.25]) {
    for (const s of [-1, 1]) {
      add(crate, new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.04), wood), 0, y, s * 0.29);
      add(crate, new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.6), wood), s * 0.42, y, 0);
    }
  }
  for (let i = 0; i < 6; i++) add(crate, bottle(i % 2 === 0), -0.27 + (i % 3) * 0.27, 0.04, i < 3 ? -0.14 : 0.14);

  // [x, y, z, direção em que caiu (null = em pé), envelhecida, aberta]
  for (const [x, y, z, fallen, aged, open] of [
    [0.3, 1.05, -1.72, null, false, false],
    [0.62, 1.05, -1.4, null, true, false],
    [0.3, 1.17, -1.42, 0.7, false, true],
    [-0.68, 1.18, -0.75, 0.2, true, false],
    [0.7, 1.18, -0.7, -0.3, false, false],
    [0.68, 1.06, 0.2, null, true, false],
    [-0.68, 1.06, 0.1, null, false, true],
    [-0.72, 1.09, 0.95, 0.05, true, true],
    [0.6, 0.98, 1.25, null, false, false],
  ] as const) {
    const b = bottle(aged, open);
    if (fallen !== null) b.rotation.set(Math.PI / 2, fallen, 0, "YXZ");
    add(body, b, x, y, z);
  }
  // Garrafa solta que rola de um lado para o outro no capô (deitada no eixo z, gira ao rolar)
  const rolling = new THREE.Group();
  add(body, rolling, 0, 1.12, 1.3);
  const loose = bottle(false);
  loose.rotation.x = Math.PI / 2 + 0.13; // acompanha a descida do capô
  loose.position.z = -0.3;
  rolling.add(loose);

  // Rodas
  const tire = std("#151515", { roughness: 0.95 });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front] of [
    [-0.95, 1.2, true],
    [0.95, 1.2, true],
    [-0.95, -1.2, false],
    [0.95, -1.2, false],
  ] as const) {
    const w = wheel(0.4, 0.28, tire, chrome);
    add(body, w.pivot, x, 0.4, z);
    wheels.push(w.spin);
    if (front) frontWheels.push(w.pivot);
  }

  const boostFlame = flames([new THREE.Vector3(-0.5, 0.32, -2.4), new THREE.Vector3(0.5, 0.32, -2.4)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 0.98, -0.45),
    hands: new THREE.Vector3(0, 1.36, 0.24),
    animate(t) {
      // Vermelho e azul alternados, 2,5 piscadas por segundo (abaixo de 3, por segurança de fotossensíveis)
      redOn.visible = Math.floor(t * 5) % 2 === 0;
      blueOn.visible = !redOn.visible;
      const x = Math.sin(t * 1.8) * 0.3;
      rolling.position.x = x;
      loose.rotation.y = -x / 0.125; // rola sem escorregar
    },
  };
}

// ------------------------------------------------------------------ motinha (Murilo)

/** Murilo: grandão numa scooter pequena demais, que sofre com o peso. */
export function buildScooter(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const bike = new THREE.Group(); // treme com o motor
  body.add(bike);
  const paint = std(ch.kartColor, { roughness: 0.3, metalness: 0.1 });
  const white = std(ch.accentColor, { roughness: 0.4 });
  const black = std("#1b1b1f", { roughness: 0.85 });
  const chrome = std("#c9ced6", { roughness: 0.2, metalness: 0.9 });
  const lamp = std("#fff6c2", { emissive: "#ffe27a", emissiveIntensity: 0.7 });
  const tail = std("#c1121f", { emissive: "#7a0a12", emissiveIntensity: 0.5, roughness: 0.3 });

  // Traseira arriada, assoalho e escudo da frente
  const rear = rbox(0.62, 0.42, 1.25, 0.16, paint);
  rear.rotation.x = -0.08;
  add(bike, rear, 0, 0.58, -0.72);
  add(bike, rbox(0.56, 0.12, 0.95, 0.05, black), 0, 0.36, 0.3);
  const apron = rbox(0.8, 0.85, 0.12, 0.06, paint);
  apron.rotation.x = -0.22;
  add(bike, apron, 0, 0.78, 0.84);
  const stripe = rbox(0.16, 0.8, 0.13, 0.05, white);
  stripe.rotation.x = -0.22;
  add(bike, stripe, 0, 0.78, 0.86);
  add(bike, rbox(0.6, 0.14, 1.05, 0.06, black), 0, 0.82, -0.6); // banco

  // Guidão, farol e retrovisores
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8), black);
  column.rotation.x = -0.22;
  add(bike, column, 0, 1.22, 0.7);
  add(bike, rbox(0.34, 0.24, 0.26, 0.08, paint), 0, 1.34, 0.72);
  add(bike, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14).rotateX(Math.PI / 2), lamp), 0, 1.34, 0.87);
  add(bike, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8).rotateZ(Math.PI / 2), chrome), 0, 1.38, 0.62);
  for (const s of [-1, 1]) {
    add(bike, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 8).rotateZ(Math.PI / 2), black), s * 0.44, 1.38, 0.62);
    add(bike, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), chrome), s * 0.36, 1.52, 0.66);
    add(bike, rbox(0.2, 0.13, 0.05, 0.02, black), s * 0.38, 1.68, 0.66);
    // Garfo da frente
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), chrome);
    fork.rotation.x = -0.45;
    add(bike, fork, s * 0.17, 0.5, 1.06);
  }
  add(bike, rbox(0.3, 0.08, 0.6, 0.04, paint), 0, 0.74, 1.22); // para-lama

  // Traseira: lanterna, placa e o aviso "a bordo"
  add(bike, rbox(0.4, 0.13, 0.08, 0.03, tail), 0, 0.68, -1.37);
  const back = (text: string, bg: string, fg: string, w: number, h: number, y: number, z: number, px: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, bg, fg, px, 128), roughness: 0.5 }));
    m.rotation.y = Math.PI;
    add(bike, m, 0, y, z);
  };
  back("S0C-0RR0", "#e9e9e9", "#1b1b1f", 0.5, 0.17, 0.48, -1.42, 384);
  add(bike, rbox(0.54, 0.21, 0.03, 0.01, black), 0, 0.48, -1.4);
  add(bike, rbox(1.06, 0.48, 0.04, 0.02, black), 0, 1.02, -1.38);
  back("BUNDUDO", "#ffd23f", "#1b1b1f", 1.0, 0.21, 1.125, -1.405, 610);
  back("A BORDO", "#ffd23f", "#b3131b", 1.0, 0.21, 0.915, -1.405, 610);

  // Rodas pequenas; a de trás murcha (o pivô achata, o pneu gira dentro dele)
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  const front = wheel(0.33, 0.2, black, chrome);
  add(body, front.pivot, 0, 0.33, 1.25);
  const flat = wheel(0.33, 0.24, black, chrome);
  flat.pivot.scale.set(1.4, 0.76, 1.08);
  add(body, flat.pivot, 0, 0.25, -1.0);
  wheels.push(front.spin, flat.spin);
  frontWheels.push(front.pivot);

  // Escapamento caído, raspando e soltando faísca
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.95, 10).rotateX(Math.PI / 2), chrome);
  pipe.rotation.x = -0.18;
  add(bike, pipe, 0.42, 0.2, -1.05);
  const sparks = new THREE.Group();
  sparks.position.set(0.42, 0.08, -1.5);
  body.add(sparks);
  const sparkGeo = new THREE.ConeGeometry(0.03, 0.4, 4).rotateX(-Math.PI / 2).translate(0, 0, -0.2);
  const sparkMat = new THREE.MeshBasicMaterial({ color: "#ffc233" });
  for (const [rx, ry] of [[0.15, -0.5], [0.45, -0.15], [0.2, 0.25], [0.6, 0.5]] as const) {
    const s = new THREE.Mesh(sparkGeo, sparkMat);
    s.rotation.set(rx, ry, 0);
    sparks.add(s);
  }

  const boostFlame = flames([new THREE.Vector3(0.42, 0.25, -2.0)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 0.78, -0.45),
    hands: new THREE.Vector3(0, 1.38, 0.6),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      bike.position.y = Math.sin(t * 23) * 0.012 * (0.4 + v);
      bike.rotation.z = Math.sin(t * 5) * 0.035 * (0.3 + v);
      sparks.scale.setScalar(Math.max(0.001, v * (0.75 + Math.sin(t * 31) * 0.25)));
    },
  };
}

// ------------------------------------------------------------------ conversível de luxo (Vorcaro)

/** Vorcaro: conversível verde e dourado transbordando dinheiro. */
export function buildMoneyCar(ch: CharacterDef): VehicleParts {
  const body = new THREE.Group();
  const paint = std(ch.kartColor, { roughness: 0.25, metalness: 0.2 });
  const gold = std(ch.accentColor, { roughness: 0.25, metalness: 0.55 });
  const black = std("#151517", { roughness: 0.85 });
  const leather = std("#efe3cc", { roughness: 0.8 });
  const lamp = std("#fff6c2", { emissive: "#ffe27a", emissiveIntensity: 0.7 });
  const tail = std("#c1121f", { emissive: "#7a0a12", emissiveIntensity: 0.5, roughness: 0.3 });
  const W = 1.9;
  const side = W / 2;

  // Carroceria comprida e baixa, com friso dourado
  add(
    body,
    sideProfile(
      [
        [1.9, 0.26],
        [2.0, 0.5],
        [1.96, 0.86],
        [1.8, 0.96],
        [0.7, 1.04],
        [-1.8, 1.0],
        [-2.0, 0.84],
        [-1.98, 0.42],
        [-1.88, 0.26],
      ],
      W,
      0.12,
      paint,
    ),
  );
  add(body, rbox(W - 0.35, 0.05, 1.5, 0.02, black), 0, 1.03, -0.2);
  for (const s of [-1, 1]) {
    add(body, rbox(0.05, 0.07, 3.5, 0.02, gold), s * (side + 0.01), 0.78, 0);
    add(body, rbox(0.08, 0.1, 1.5, 0.03, gold), s * (side + 0.01), 0.3, 0);
    add(body, rbox(0.2, 0.14, 0.12, 0.05, gold), s * (side + 0.05), 1.17, 0.62);
    for (const z of [1.2, -1.2]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 6, 14, Math.PI), paint);
      arch.rotation.y = Math.PI / 2;
      add(body, arch, s * (side + 0.01), 0.42, z);
    }
  }

  // Frente: grade dourada alta, faróis redondos e enfeite no capô
  add(body, rbox(0.84, 0.56, 0.1, 0.04, gold), 0, 0.68, 2.0);
  for (let i = 0; i < 6; i++) add(body, new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.03), black), -0.3 + i * 0.12, 0.68, 2.05);
  for (const s of [-1, 1]) {
    add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16).rotateX(Math.PI / 2), gold), s * 0.68, 0.72, 1.97);
    add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 16).rotateX(Math.PI / 2), lamp), s * 0.68, 0.72, 1.98);
    add(body, rbox(0.32, 0.18, 0.08, 0.04, tail), s * 0.7, 0.74, -2.0);
  }
  add(body, rbox(1.85, 0.14, 0.16, 0.05, gold), 0, 0.36, 2.0);
  add(body, rbox(1.85, 0.14, 0.16, 0.05, gold), 0, 0.36, -2.0);
  add(body, new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), gold), 0, 1.04, 1.8);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.21), new THREE.MeshStandardMaterial({ map: textTexture("M1L-HA0", "#e9e9e9", "#1b1b1f", 384, 128) }));
  plate.rotation.y = Math.PI;
  add(body, plate, 0, 0.66, -2.02);

  // Para-brisa
  const wind = new THREE.Group();
  wind.rotation.x = -0.6;
  add(body, wind, 0, 1.0, 0.78);
  const glass = new THREE.MeshStandardMaterial({ color: "#a9d3ea", transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  add(wind, new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.46), glass), 0, 0.25, 0);
  add(wind, rbox(1.66, 0.06, 0.07, 0.03, gold), 0, 0.5, 0);
  for (const s of [-1, 1]) add(wind, rbox(0.07, 0.52, 0.07, 0.03, gold), s * 0.8, 0.25, 0);

  // Banco de couro claro e volante
  add(body, rbox(0.9, 0.16, 0.75, 0.06, leather), 0, 1.06, -0.45);
  add(body, rbox(0.9, 0.7, 0.16, 0.06, leather), 0, 1.4, -0.84);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), black);
  column.rotation.x = -0.9;
  add(body, column, 0, 1.18, 0.42);
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 18), gold);
  steering.rotation.x = -0.8;
  add(body, steering, 0, 1.36, 0.24);

  // Dinheiro: maços com cinta (geometria e materiais divididos; viram poucas malhas em mergeStatic)
  const noteMap = textTexture("R$ 100", "#5fae6e", "#0f3d20", 256, 128);
  const note = std("#ffffff", { map: noteMap, roughness: 0.8, side: THREE.DoubleSide });
  const paper = std("#dcebd3", { roughness: 0.95 });
  const band = std("#f4d35e", { roughness: 0.7 });
  const bundleGeo = new THREE.BoxGeometry(0.42, 0.13, 0.21);
  const bandGeo = new THREE.BoxGeometry(0.09, 0.14, 0.22);
  const bundle = (x: number, y: number, z: number, turn: number) => {
    const g = new THREE.Group();
    add(g, new THREE.Mesh(bundleGeo, [paper, paper, note, note, paper, paper]));
    add(g, new THREE.Mesh(bandGeo, band), 0.12, 0, 0);
    g.rotation.y = turn;
    add(body, g, x, y, z);
  };
  // Pirâmide bagunçada no porta-malas: [colunas, fileiras] por camada
  ([[4, 4], [3, 4], [3, 3], [2, 2]] as const).forEach(([cols, rows], layer) => {
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) bundle((c - (cols - 1) / 2) * 0.44, 1.07 + layer * 0.13, -1.42 + (r - (rows - 1) / 2) * 0.24, Math.sin(layer * 7 + c * 3 + r * 5) * 0.16);
  });
  // Pilhas dos dois lados do piloto e maços largados no capô
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bundle(s * 0.68, 1.12 + (i % 3) * 0.13, i < 3 ? -0.45 : 0.1, Math.PI / 2 + Math.sin(i * 4 + s) * 0.25);
  for (const [x, y, z, turn] of [
    [0.45, 1.05, 1.3, 0.5],
    [0.5, 1.18, 1.28, -0.2],
    [0.1, 1.06, 1.15, -0.7],
  ] as const) bundle(x, y, z, turn);

  // Sacos de dinheiro
  const cloth = std("#c8a36a", { roughness: 1 });
  const rope = std("#6b4a22", { roughness: 1 });
  const cifrao = std("#ffffff", { map: textTexture("$", "#c8a36a", "#14532d", 128, 128), roughness: 1 });
  for (const [x, y, z, faceBack] of [
    [-0.5, 1.24, 1.2, false],
    [0.55, 1.62, -1.45, true],
  ] as const) {
    const bag = new THREE.Group();
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10), cloth);
    sack.scale.y = 0.9;
    add(bag, sack);
    add(bag, new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.08, 0.16, 10), cloth), 0, 0.33, 0);
    add(bag, new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12).rotateX(Math.PI / 2), rope), 0, 0.25, 0);
    add(bag, new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), cifrao), 0, 0, 0.295);
    if (faceBack) bag.rotation.y = Math.PI;
    add(body, bag, x, y, z);
  }

  // Notas voando atrás: dois grupos, cada um vira um desenho só
  const noteGeo = new THREE.PlaneGeometry(0.36, 0.18);
  const flying = [0, 1].map((k) => {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const n = new THREE.Mesh(noteGeo, note);
      n.position.set(-0.66 + i * 0.44, ((i + k) % 3) * 0.17, (i % 2) * 0.3 - 0.15);
      n.rotation.set(-0.9 + i * 0.5, k + i * 1.3, 0.4 - i * 0.3);
      g.add(n);
    }
    g.position.set(0, 1.85, -1.4);
    body.add(g);
    return g;
  });

  // Rodas com calota dourada
  const tire = std("#151515", { roughness: 0.95 });
  const wheels: THREE.Object3D[] = [];
  const frontWheels: THREE.Group[] = [];
  for (const [x, z, front] of [
    [-0.95, 1.2, true],
    [0.95, 1.2, true],
    [-0.95, -1.2, false],
    [0.95, -1.2, false],
  ] as const) {
    const w = wheel(0.4, 0.28, tire, gold);
    add(body, w.pivot, x, 0.4, z);
    wheels.push(w.spin);
    if (front) frontWheels.push(w.pivot);
  }

  const boostFlame = flames([new THREE.Vector3(-0.5, 0.3, -2.4), new THREE.Vector3(0.5, 0.3, -2.4)]);
  body.add(boostFlame);

  return {
    body,
    wheels,
    frontWheels,
    boostFlame,
    seat: new THREE.Vector3(0, 0.98, -0.45),
    hands: new THREE.Vector3(0, 1.36, 0.24),
    animate(t, speed) {
      const v = Math.min(1, Math.abs(speed) / 25);
      flying.forEach((g, k) => {
        const a = t * (2.2 + k * 0.7) + k * 2;
        g.position.y = 1.85 + k * 0.15 + Math.sin(a) * (0.08 + v * 0.12);
        g.rotation.set(Math.sin(a * 1.3) * 0.15, Math.sin(a * 0.6) * 0.3, Math.cos(a) * 0.12);
      });
    },
  };
}
