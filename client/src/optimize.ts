/**
 * Otimização da cena para PC fraco: junta as malhas que não se mexem numa malha só por material.
 *
 * Cada malha custa uma chamada de desenho (e outra na sombra). O cenário tem milhares de
 * peças pequenas (árvores, janelas, bonecos), e é isso que derruba o FPS em PC sem placa de
 * vídeo. Depois de juntar, sobram algumas dezenas de chamadas.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Objetos que a animação mexe: roda `animate` em alguns instantes e compara posição,
 * rotação, escala e visibilidade de tudo. Assim o cenário não precisa marcar o que é animado.
 */
export function findAnimated(root: THREE.Object3D, animate: (t: number, i: number) => void): Set<THREE.Object3D> {
  const state = (o: THREE.Object3D) => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.visible ? 1 : 0].join();
  const seen = new Map<THREE.Object3D, string>();
  const moved = new Set<THREE.Object3D>();
  [0.37, 1.91, 4.53].forEach((t, i) => {
    animate(t, i);
    root.traverse((o) => {
      const s = state(o);
      const before = seen.get(o);
      if (before !== undefined && before !== s) moved.add(o);
      seen.set(o, s);
    });
  });
  return moved;
}

/** Propriedades que fazem dois materiais desenharem igual (os repetidos viram um só). */
const MATERIAL_PROPS = [
  "type", "color", "emissive", "emissiveIntensity", "roughness", "metalness", "map", "emissiveMap", "alphaMap",
  "normalMap", "side", "flatShading", "vertexColors", "opacity", "alphaTest", "depthWrite", "depthTest",
  "polygonOffset", "polygonOffsetFactor", "polygonOffsetUnits", "toneMapped", "fog", "wireframe",
] as const;
const SHAREABLE = new Set(["MeshStandardMaterial", "MeshBasicMaterial", "MeshLambertMaterial", "MeshPhongMaterial"]);

function materialKey(m: THREE.Material): string {
  if (!SHAREABLE.has(m.type) || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return m.uuid;
  const r = m as unknown as Record<string, unknown>;
  return MATERIAL_PROPS.map((p) => {
    const v = r[p] as { isColor?: boolean; isTexture?: boolean; uuid?: string; getHexString?: () => string } | undefined;
    if (v?.isColor) return v.getHexString!();
    if (v?.isTexture) return v.uuid;
    return String(v);
  }).join("|");
}

/** Atributos que sobrevivem à junção (o resto não é usado por esses materiais). */
const KEEP_ATTRS = ["position", "normal", "uv", "color"];

/** Pedaço da malha (um grupo de material) já sem índice e na posição final. */
function piece(geo: THREE.BufferGeometry, start: number, count: number, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  const out = new THREE.BufferGeometry();
  const end = Math.min(start + count, flat.getAttribute("position").count);
  for (const name of KEEP_ATTRS) {
    const a = flat.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const arr = new Float32Array(a.array.slice(start * a.itemSize, end * a.itemSize));
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
  if (!out.getAttribute("normal")) out.computeVertexNormals();
  out.applyMatrix4(matrix);
  // Escala negativa (peça espelhada): desvira os triângulos para a face continuar para fora
  if (matrix.determinant() < 0) {
    for (const name of Object.keys(out.attributes)) {
      const a = out.getAttribute(name) as THREE.BufferAttribute;
      const n = a.itemSize;
      for (let v = 0; v + 2 < a.count; v += 3)
        for (let k = 0; k < n; k++) {
          const tmp = a.array[(v + 1) * n + k];
          a.array[(v + 1) * n + k] = a.array[(v + 2) * n + k];
          a.array[(v + 2) * n + k] = tmp;
        }
    }
  }
  return out;
}

/**
 * Junta as malhas estáticas de `root` (fora de `keep` e dos objetos escondidos) numa malha por
 * material. Fica uma malha grande por material, sempre desenhada inteira: em placa fraca, cada
 * chamada de desenho custa bem mais que os triângulos a mais (o cenário é low poly).
 * Transparentes, instanciadas e skinned ficam como estão (ordem de desenho).
 *
 * Os objetos de `keep` que também estão em `inside` (achados por `findAnimated`) se mexem
 * inteiros: as peças paradas dentro deles são juntadas do mesmo jeito, presas a eles.
 */
export function mergeStatic(root: THREE.Object3D, keep: Set<THREE.Object3D> = new Set(), inside: Set<THREE.Object3D> = new Set()) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const materials = new Map<string, THREE.Material>();
  const buckets = new Map<string, { material: THREE.Material; geos: THREE.BufferGeometry[]; cast: boolean; receive: boolean }>();
  const merged: THREE.Mesh[] = [];

  const nested: THREE.Object3D[] = [];
  const visit = (o: THREE.Object3D) => {
    if (!o.visible) return;
    if (keep.has(o)) {
      if (inside.has(o)) nested.push(o);
      return;
    }
    const mesh = o as THREE.Mesh;
    // Malha com filhos fica inteira (os filhos podem ser animados); os filhos ainda são visitados
    if (mesh.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh && !o.children.length) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (mats.every((m) => !m.transparent) && mesh.geometry.getAttribute("position")) {
        const matrix = toRoot.clone().multiply(mesh.matrixWorld);
        const total = mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.getAttribute("position").count;
        const groups = Array.isArray(mesh.material) && mesh.geometry.groups.length ? mesh.geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
        for (const g of groups) {
          const original = mats[g.materialIndex ?? 0] ?? mats[0];
          const mk = materialKey(original);
          if (!materials.has(mk)) materials.set(mk, original);
          const geo = piece(mesh.geometry, g.start, g.count, matrix);
          const attrs = Object.keys(geo.attributes).sort().join();
          const key = `${mk}#${attrs}#${mesh.castShadow}${mesh.receiveShadow}`;
          let b = buckets.get(key);
          if (!b) buckets.set(key, (b = { material: materials.get(mk)!, geos: [], cast: mesh.castShadow, receive: mesh.receiveShadow }));
          b.geos.push(geo);
        }
        merged.push(mesh);
        return;
      }
    }
    for (const c of o.children) visit(c);
  };
  for (const c of root.children) visit(c);
  for (const o of nested) mergeStatic(o, keep, inside);
  if (merged.length < 2) return;

  for (const m of merged) m.removeFromParent();
  for (const b of buckets.values()) {
    const geo = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos);
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, b.material);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mesh.name = "merged";
    root.add(mesh);
  }
  pruneEmpty(root, keep);
}

/** Tira os grupos que ficaram vazios (cada objeto na cena custa um pouco por quadro). */
function pruneEmpty(o: THREE.Object3D, keep: Set<THREE.Object3D>): boolean {
  for (const c of [...o.children]) if (pruneEmpty(c, keep)) c.removeFromParent();
  return o.type === "Group" && !o.children.length && !keep.has(o);
}

/** Repete a textura na geometria (UV) em vez de clonar a textura: todas as peças dividem o material. */
export function repeatUv(geo: THREE.BufferGeometry, sx: number, sy: number) {
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geo;
}

const cheapCache = new WeakMap<THREE.Material, THREE.Material>();

/** Versão Lambert (sem reflexo/rugosidade) de um material PBR: bem mais barata por pixel. */
function cheap(m: THREE.Material): THREE.Material {
  const s = m as THREE.MeshStandardMaterial;
  if (!s.isMeshStandardMaterial) return m;
  let c = cheapCache.get(m);
  if (!c) {
    c = new THREE.MeshLambertMaterial({
      color: s.color, map: s.map, emissive: s.emissive, emissiveMap: s.emissiveMap, emissiveIntensity: s.emissiveIntensity,
      alphaMap: s.alphaMap, vertexColors: s.vertexColors, flatShading: s.flatShading, side: s.side, transparent: s.transparent,
      opacity: s.opacity, alphaTest: s.alphaTest, depthWrite: s.depthWrite, depthTest: s.depthTest, fog: s.fog,
      polygonOffset: s.polygonOffset, polygonOffsetFactor: s.polygonOffsetFactor, polygonOffsetUnits: s.polygonOffsetUnits,
    });
    cheapCache.set(m, c);
  }
  return c;
}

/**
 * Qualidade baixa: troca os materiais PBR (MeshStandard) de `root` por Lambert; `false` volta os
 * originais. O original fica guardado em `userData.fullMaterial` (a limpeza da cena libera os dois).
 */
export function useCheapMaterials(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const full: THREE.Material | THREE.Material[] = (mesh.userData.fullMaterial ??= mesh.material);
    mesh.material = !on ? full : Array.isArray(full) ? full.map(cheap) : cheap(full);
  });
}
