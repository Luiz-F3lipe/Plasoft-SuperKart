/**
 * Qualidade gráfica: Baixo/Médio/Alto ou Automático (escolhe pelo PC e baixa sozinho se o FPS cair).
 * A escolha fica salva no navegador.
 */
export type QualityLevel = "baixo" | "medio" | "alto";
export type QualitySetting = QualityLevel | "auto";

export interface QualityPreset {
  label: string;
  /** Teto da densidade de pixels (abaixo de 1 desenha em resolução menor e estica). */
  maxPixelRatio: number;
  antialias: boolean;
  /** Sombras: nenhuma, só perto da câmera (mapa menor) ou a pista inteira. */
  shadows: "off" | "near" | "full";
  /** Desfoque atrás dos menus (caro em placa fraca: o jogo continua desenhando atrás). */
  blurMenus: boolean;
  /** Materiais Lambert no lugar dos PBR (sem reflexo; bem mais leve por pixel). */
  cheapMaterials: boolean;
}

export const QUALITY: Record<QualityLevel, QualityPreset> = {
  baixo: { label: "Baixo", maxPixelRatio: 0.75, antialias: false, shadows: "off", blurMenus: false, cheapMaterials: true },
  medio: { label: "Médio", maxPixelRatio: 1, antialias: false, shadows: "near", blurMenus: false, cheapMaterials: false },
  alto: { label: "Alto", maxPixelRatio: 2, antialias: true, shadows: "full", blurMenus: true, cheapMaterials: false },
};
const ORDER: QualityLevel[] = ["baixo", "medio", "alto"];
const KEY = "psk-quality";

function load(): QualitySetting {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "auto" || (v && v in QUALITY)) return v as QualitySetting;
  } catch {}
  return "auto";
}

let setting: QualitySetting = load();
/** Nível em uso no automático (começa pelo PC e só desce). */
let autoLevel: QualityLevel | null = null;

/** Palpite inicial pelo PC: renderização por software ou placa de vídeo integrada antiga. */
function guessLevel(gpu: string): QualityLevel {
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return "baixo";
  const cores = navigator.hardwareConcurrency || 4;
  if (/intel/i.test(gpu) && !/iris xe|arc/i.test(gpu)) return cores <= 4 ? "baixo" : "medio";
  if (cores <= 2) return "baixo";
  return /nvidia|geforce|radeon rx|apple m\d/i.test(gpu) ? "alto" : "medio";
}

export function getQualitySetting() {
  return setting;
}

export function setQualitySetting(v: QualitySetting) {
  setting = v;
  autoLevel = null;
  try {
    localStorage.setItem(KEY, v);
  } catch {}
}

/** Nível em uso agora. `gpu` é o nome da placa (WebGL), usado só no automático. */
export function currentLevel(gpu: string): QualityLevel {
  if (setting !== "auto") return setting;
  return (autoLevel ??= guessLevel(gpu));
}

/** Automático: desce um nível. Devolve false se já está no mínimo (ou não é automático). */
export function stepDown(gpu: string): boolean {
  if (setting !== "auto") return false;
  const i = ORDER.indexOf(currentLevel(gpu));
  if (i <= 0) return false;
  autoLevel = ORDER[i - 1];
  return true;
}

/** Nome da placa de vídeo (quando o navegador informa), num contexto WebGL descartável. */
export function detectGpu(): string {
  try {
    const gl = document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl");
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch {
    return "";
  }
}
