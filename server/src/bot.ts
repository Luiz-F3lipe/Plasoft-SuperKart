/** IA simples dos bots: segue a linha central com uma "faixa" própria e usa itens. */
import { pointAt, type InputState, type Track } from "@plasoft/shared";
import type { Kart } from "./RaceRoom.js";

export interface BotBrain {
  /** Deslocamento lateral preferido na pista. */
  lane: number;
  laneTimer: number;
  /** Tempo até decidir usar o item. */
  itemTimer: number;
  stuckTime: number;
  reverseTime: number;
  /** Relógio interno (para o ziguezague na fumaça). */
  clock: number;
}

export function makeBotBrain(): BotBrain {
  return { lane: (Math.random() - 0.5) * 10, laneTimer: 2 + Math.random() * 4, itemTimer: 1 + Math.random() * 3, stuckTime: 0, reverseTime: 0, clock: Math.random() * 10 };
}

function wrapAngle(a: number) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function botInput(kart: Kart, all: Kart[], track: Track, dt: number, useItem: (backward: boolean) => void): InputState {
  if (!kart.brain) kart.brain = makeBotBrain();
  const b = kart.brain;
  const k = kart.phys;

  // Troca de faixa de vez em quando, para não andarem em fila indiana
  b.laneTimer -= dt;
  if (b.laneTimer <= 0) {
    b.lane = (Math.random() - 0.5) * track.halfWidth * 1.1;
    b.laneTimer = 2 + Math.random() * 4;
  }

  b.clock += dt;
  const smoked = kart.smoke > 0;

  // Mira num ponto à frente na pista. Na fumaça enxerga perto e erra a faixa (ziguezague).
  const look = smoked ? 4 + Math.max(0, k.speed) * 0.15 : 9 + Math.max(0, k.speed) * 0.45;
  const wobble = smoked ? Math.sin(b.clock * 2.3) * 7 + Math.sin(b.clock * 5.1) * 2.5 : 0;
  const target = pointAt(track, track.dist[k.trackIndex] + look, b.lane + wobble);
  const desired = Math.atan2(target.x - k.x, target.z - k.z);
  const diff = wrapAngle(desired - k.heading);

  // Destrava se ficar preso no muro
  if (Math.abs(k.speed) < 2) b.stuckTime += dt;
  else b.stuckTime = 0;
  if (b.stuckTime > 1.2) {
    // Preso (no muro ou atrás de alguém parado): dá ré e tenta pelo outro lado
    b.reverseTime = 0.8;
    b.stuckTime = 0;
    b.lane = b.lane > 0 ? -track.halfWidth * 0.45 : track.halfWidth * 0.45;
    b.laneTimer = 3;
  }
  if (b.reverseTime > 0) {
    b.reverseTime -= dt;
    return { up: false, down: true, left: diff < 0, right: diff > 0, lookBack: false };
  }

  // Itens
  if (kart.item) {
    b.itemTimer -= dt;
    if (b.itemTimer <= 0) {
      b.itemTimer = 1 + Math.random() * 3;
      if (kart.item === "cafe") {
        useItem(false);
      } else if (kart.item === "trello") {
        // Cartão teleguiado: só faz sentido com alguém na frente
        if (kart.place > 1) useItem(false);
      } else if (kart.item === "narguile") {
        // Só vale a pena se tiver alguém na frente
        if (kart.place > 1) useItem(false);
      } else {
        // Joga para trás se tiver alguém colado atrás; senão para frente
        const fx = Math.sin(k.heading);
        const fz = Math.cos(k.heading);
        const behind = all.some((o) => {
          if (o === kart) return false;
          const dx = o.phys.x - k.x;
          const dz = o.phys.z - k.z;
          return dx * fx + dz * fz < 0 && Math.hypot(dx, dz) < 25;
        });
        // Banana sempre cai atrás; a bola vai para trás só se tiver alguém colado atrás
        useItem(kart.item === "banana" ? true : behind && Math.random() < 0.5);
      }
    }
  }

  const dead = 0.04;
  // Na fumaça tira o pé: anda a ~60%
  const slowDown = smoked && k.speed > 18;
  return {
    up: Math.abs(diff) < 1.2 && !slowDown,
    down: false,
    left: diff > dead,
    right: diff < -dead,
    lookBack: false,
  };
}
