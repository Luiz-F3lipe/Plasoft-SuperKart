/**
 * Pilotos do Plasoft Superkart: a galera da empresa, em versão caricatura.
 * Todos têm os mesmos atributos; só muda a aparência.
 *
 * Para adicionar alguém: inclua uma entrada nesta lista. O kart é o mesmo modelo para todos
 * (muda só `kart`), e o boneco é montado a partir de `look` em client/src/caricature.ts.
 */

export type HairStyle =
  /** Liso, curtinho, com franja penteada de lado. */
  | "liso-curto"
  /** Curto meio bagunçado. */
  | "curto"
  /** Crespo baixinho (máquina), com textura de cachinhos. */
  | "crespo-baixo"
  /** Cacheado com bastante volume. */
  | "cacheado"
  /** Laterais em degradê e topete em cima. */
  | "topete-degrade"
  | "careca";

export type BeardStyle = "nenhuma" | "cheia" | "curta" | "cavanhaque";
export type EyeStyle = "aberto" | "sorrindo";
export type MouthStyle = "sorrisao" | "sorriso" | "neutro";
export type OutfitStyle = "camiseta" | "camisa" | "jaqueta";

export interface CharacterLook {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  beard: BeardStyle;
  /** Cor da barba (padrão: cor do cabelo). */
  beardColor?: string;
  eyes: EyeStyle;
  /** Cor da íris. */
  iris: string;
  /** Espessura da sobrancelha (1 = normal). */
  brows: number;
  mouth: MouthStyle;
  /** Tamanho do nariz (1 = normal). */
  nose: number;
  /** Proporções do cabeção (1 = padrão). */
  head: { w: number; h: number; d: number };
  /** Bochechas salientes (sorriso largo). */
  cheeks: boolean;
  /** Largura do corpo (1 = normal). */
  build: number;
  outfit: {
    style: OutfitStyle;
    color: string;
    /** Segunda cor: estampa da camisa, camiseta por baixo da jaqueta, logo da camiseta. */
    detail?: string;
    /** Estampa floral na camisa. */
    floral?: boolean;
    pants: string;
  };
  /** Cor das lentes, se usa óculos escuros. */
  sunglasses?: string;
  chain?: boolean;
  neckTattoo?: boolean;
}

export interface CharacterDef {
  id: string;
  name: string;
  /** Cor principal do kart (também usada na plaquinha de nome e no minimapa). */
  kartColor: string;
  /** Cor de detalhe do kart (faixas, aerofólio, rodas). */
  accentColor: string;
  /** Número pintado no bico do kart. */
  number: number;
  look: CharacterLook;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: "tio-cleiton",
    name: "Tio Cleiton",
    kartColor: "#d62828",
    accentColor: "#f4f4f4",
    number: 1,
    look: {
      skin: "#f0c4a2",
      hair: "#2b1a12",
      hairStyle: "liso-curto",
      beard: "nenhuma",
      eyes: "aberto",
      iris: "#5a3b22",
      brows: 1.5,
      mouth: "sorrisao",
      nose: 1.05,
      head: { w: 1.08, h: 1.02, d: 1 },
      cheeks: true,
      build: 1.05,
      outfit: { style: "camiseta", color: "#c9c9c9", detail: "#c0392b", pants: "#2f3b52" },
    },
  },
  {
    id: "gabriel-coelho",
    name: "Gabriel Coelho",
    kartColor: "#2f7be6",
    accentColor: "#ffd23f",
    number: 2,
    look: {
      skin: "#dcaa84",
      hair: "#1c1410",
      hairStyle: "curto",
      beard: "cheia",
      eyes: "aberto",
      iris: "#3b2a1c",
      brows: 1.7,
      mouth: "neutro",
      nose: 1.1,
      head: { w: 1.06, h: 1.04, d: 1 },
      cheeks: false,
      build: 1.2,
      outfit: { style: "jaqueta", color: "#1f2a44", detail: "#151515", pants: "#22252b" },
    },
  },
  {
    id: "zelazowki",
    name: "Zelazowki",
    kartColor: "#2a9d3f",
    accentColor: "#111111",
    number: 3,
    look: {
      skin: "#efc6ad",
      hair: "#5b4331",
      hairStyle: "cacheado",
      beard: "nenhuma",
      eyes: "aberto",
      iris: "#2a1d14",
      brows: 1.3,
      mouth: "neutro",
      nose: 1.3,
      head: { w: 0.98, h: 1.1, d: 1 },
      cheeks: false,
      build: 0.95,
      outfit: { style: "camiseta", color: "#3d4752", pants: "#2b2f36" },
    },
  },
  {
    id: "frantchelle",
    name: "Frantchelle",
    kartColor: "#7b2cbf",
    accentColor: "#ffb703",
    number: 4,
    look: {
      skin: "#a8704c",
      hair: "#141010",
      hairStyle: "crespo-baixo",
      beard: "curta",
      eyes: "sorrindo",
      iris: "#1d140e",
      brows: 1.1,
      mouth: "sorrisao",
      nose: 1.1,
      head: { w: 1, h: 1.06, d: 1 },
      cheeks: true,
      build: 1,
      outfit: { style: "camisa", color: "#161616", detail: "#2a2a2a", pants: "#1d1d1d" },
    },
  },
  {
    id: "luiz-felipe",
    name: "Luiz Felipe",
    kartColor: "#a4133c",
    accentColor: "#d9d9d9",
    number: 5,
    look: {
      skin: "#ddb08f",
      hair: "#1b1411",
      hairStyle: "topete-degrade",
      beard: "cavanhaque",
      eyes: "aberto",
      iris: "#2a1d14",
      brows: 1,
      mouth: "neutro",
      nose: 1,
      head: { w: 0.94, h: 1.08, d: 0.98 },
      cheeks: false,
      build: 0.9,
      outfit: { style: "camisa", color: "#6b1730", detail: "#3a0a18", floral: true, pants: "#c9c2b2" },
      sunglasses: "#d0102b",
      chain: true,
      neckTattoo: true,
    },
  },
];

export function getCharacter(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
