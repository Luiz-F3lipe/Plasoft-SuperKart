/**
 * Itens das caixas "?".
 * - Bola de papel: vai para FRENTE por padrão; olhando para trás (Q) ao usar, vai para TRÁS.
 * - Casca de banana: sempre cai ATRÁS do kart (não precisa olhar para trás).
 * - Café: turbo instantâneo; no turbo você arremessa quem estiver na frente.
 *   Não protege de itens: ser atingido corta o turbo.
 * - Narguilé: cortina de fumaça em todo mundo que está À FRENTE de quem usou.
 * - Cartão do Trello: task teleguiada que persegue o kart mais próximo à frente.
 * - Camisinha: escudo. O piloto fica "vestido" com ela e o próximo item (bola, banana ou
 *   task) que acertaria o kart estoura nela em vez de fazer rodar.
 * - Consolo: pinto de borracha teleguiado, mais rápido que a task, que vai SÓ no líder.
 *   Não expira: segue até pegar. Quem estiver no caminho é atropelado (roda) e ele continua.
 */
export type ItemType = "bola" | "banana" | "cafe" | "narguile" | "trello" | "camisinha" | "consolo";

/** Itens que viram objeto na pista. */
export type WorldObjectType = "bola" | "banana" | "trello" | "consolo";

export interface ItemDef {
  id: ItemType;
  name: string;
  /** Emoji de reserva (o HUD usa os ícones desenhados em client/src/itemIcons.ts). */
  icon: string;
  throwable: boolean;
}

export const ITEMS: Record<ItemType, ItemDef> = {
  bola: { id: "bola", name: "Bola de papel", icon: "📄", throwable: true },
  banana: { id: "banana", name: "Casca de banana", icon: "🍌", throwable: false },
  cafe: { id: "cafe", name: "Café (turbo)", icon: "☕", throwable: false },
  narguile: { id: "narguile", name: "Narguilé (fumaça)", icon: "💨", throwable: false },
  trello: { id: "trello", name: "Cartão do Trello (teleguiado)", icon: "📋", throwable: false },
  camisinha: { id: "camisinha", name: "Camisinha (escudo)", icon: "🎈", throwable: false },
  consolo: { id: "consolo", name: "Consolo (teleguiado no líder)", icon: "🍆", throwable: false },
};

export const ITEM_TUNING = {
  /** Velocidade da bola de papel. */
  ballSpeed: 55,
  /** Vida útil da bola de papel (s). */
  ballLifetime: 4,
  /** Quanto tempo a banana fica na pista (s). */
  bananaLifetime: 40,
  /** Distância atrás do kart quando jogada para trás. */
  bananaDropBack: 3,
  /** Tempo rodando quando atingido (s). */
  hitSpin: 1.2,
  /** Duração do turbo do café (s). */
  boostTime: 2.6,
  /** Duração do café para o jogador favorecido (IP 70 com o personagem Luiz Felipe). */
  favoredBoostTime: 3.6,
  /** Raio de colisão de cada objeto na pista (do tamanho do desenho). */
  objectRadius: { bola: 0.75, banana: 0.8, trello: 0.95, consolo: 1.0 } as Record<WorldObjectType, number>,
  /** Distância do centro do kart onde o item nasce (fora da caixa do kart). */
  spawnOffset: 3.0,
  /** Tempo para a caixa de item reaparecer (s). */
  boxRespawn: 3,
  /** Tempo de sorteio do item no HUD (s). */
  rouletteTime: 1.2,
  /** Quanto tempo dura a fumaça do narguilé em quem foi atingido (s). */
  smokeTime: 5.5,
  /** Velocidade do cartão do Trello (um pouco mais rápido que o turbo). */
  trelloSpeed: 50,
  /** Vida útil do cartão (s). */
  trelloLifetime: 9,
  /** A partir desta distância do alvo, o cartão para de seguir a pista e mira direto. */
  trelloLockDistance: 10,
  /** Velocidade do consolo (mais rápido que a task; ninguém foge dele). */
  consoloSpeed: 62,
  /** Quanto tempo a camisinha protege se nada acertar (s). Bloqueia um item só. */
  shieldTime: 12,
};

/**
 * Sorteia um item. Quem está mais atrás tem mais chance de turbo, cartão e narguilé.
 * O líder quase nunca ganha café (~1%) e nunca recebe narguilé, cartão nem consolo
 * (não tem ninguém na frente dele): ele fica com banana, bola e camisinha para se defender.
 * O último nunca ganha banana: não tem ninguém atrás para ela atrapalhar.
 * `gapLaps`: quanto o líder está à frente, em voltas (0.5 = meia volta). Quando o líder
 * dispara, quem ficou para trás ganha bem mais café e cartão do Trello.
 */
export function rollItem(position: number, racers: number, gapLaps = 0, favored = false): ItemType {
  const leader = position <= 1;
  const last = racers > 1 && position >= racers;
  const behind = racers <= 1 ? 0 : (position - 1) / (racers - 1); // 0 = líder, 1 = último
  // 0 = perto do líder, 1 = muito longe
  const [from, span, mult] = favored ? [0.08, 0.25, 2] : [0.15, 0.35, 1];
  const far = leader ? 0 : Math.min(1, Math.max(0, (gapLaps - from) / span)) * mult;
  const cafe = leader ? 0.011 : (0.35 + 0.6 * behind + 0.8 * far) * (favored ? 2.5 : 1);
  // Favorecido: mais task, bola e consolo; na frente vem mais bola do que banana
  const [attack, bolaBase, banana] = favored ? [2, 0.6, 0.25] : [1, 0.33, 1];
  let trello = leader ? 0 : (0.08 + 0.18 * behind + 0.4 * far) * attack;
  let bola = bolaBase;
  // Favorecido em 2º: bola e task dividem a mesma chance (a soma das duas não muda)
  if (favored && position === 2) bola = trello = (bola + trello) / 2;
  const consolo = leader ? 0 : (0.01 + 0.04 * behind + 0.12 * far) * attack * 1.5;
  let bananaP = last ? 0 : Math.max(0.03, 0.52 - 0.5 * behind) * banana;
  let camisinha = 0.12;
  // Favorecido líder: camisinha vem um pouco mais que banana (troca as duas)
  if (favored && leader) [bananaP, camisinha] = [camisinha, bananaP];
  const table: [ItemType, number][] = [
    ["cafe", cafe],
    ["narguile", leader ? 0 : 0.02 + 0.06 * behind],
    ["trello", trello],
    ["bola", bola],
    ["banana", bananaP],
    ["camisinha", camisinha],
    // Raro: o consolo pune o líder, então só aparece de vez em quando (mais para quem está longe)
    ["consolo", consolo],
  ];
  const total = table.reduce((t, [, p]) => t + p, 0);
  // Favorecido: café no máximo 45%; o que passar vai, em partes iguais, para task, bola e consolo
  const excess = favored ? Math.max(0, cafe - 0.45 * total) : 0;
  for (const row of table) {
    if (row[0] === "cafe") row[1] -= excess;
    else if (row[0] === "trello" || row[0] === "bola" || row[0] === "consolo") row[1] += excess / 3;
  }
  let r = Math.random() * total;
  for (const [item, p] of table) {
    if ((r -= p) < 0) return item;
  }
  return "bola";
}
