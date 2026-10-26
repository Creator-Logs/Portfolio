import * as THREE from "three";

// Material presets from docs/portfolio/3D_GUIDE.md §4. Starting values — tune live via ?debug.
// Perf: MeshPhysicalMaterial only compiles a clearcoat/sheen/anisotropy pass when the value is > 0, so keep
// those at 0 unless they visibly matter (carbon clearcoat does). They were starving iGPUs during scroll.
// getMaterial() instances are cached per (preset, colour, ao) so every mesh using the same look shares
// one material (3D_GUIDE §7b rule 11). Never mutate a returned material per-mesh.
// Models use createMaterial(): one set per <Model> (it owns + disposes them). Same programs either way.
//
// Shader layer: the pipeline's baked per-vertex AO ("_AO", scripts/models/process.py), applied to indirect light only.
// (The procedural model-space surface detail - SLS grain, carbon twill, brushed streaks, FDM layers - was
// removed: per-fragment 3D noise + derivatives was too costly on the ~1M-triangle hero.)
//

export type Preset =
  | "pla_matte"
  | "pla_silk"
  | "sls_nylon"
  | "plastic_black"
  | "pei_black"
  | "alu_extrusion_black"
  | "alu_machined"
  | "alu_anodized_gold"
  | "steel_polished"
  | "steel_stainless"
  | "steel_black_oxide"
  | "steel_zinc"
  | "brass"
  | "carbon_fiber"
  | "rubber_silicone"
  | "pcb_soldermask"
  | "pcb_gold"
  | "acrylic_clear"
  | "polycarbonate_clear"
  | "screen_glass";

type Params = THREE.MeshPhysicalMaterialParameters;

const presets: Record<Preset, Params> = {
  pla_matte: { metalness: 0, roughness: 0.6 },
  pla_silk: { metalness: 0, roughness: 0.35, sheen: 0.3, clearcoat: 0.3 },
  sls_nylon: { color: "#2a2a2a", metalness: 0, roughness: 0.7 }, // soft sintered sheen (lower shows the grips' source facets)
  plastic_black: { color: "#121212", metalness: 0, roughness: 0.55 }, // glossier than nylon so near-black shapes keep highlights
  pei_black: { color: "#161616", metalness: 0, roughness: 0.82 }, // textured PEI build sheet: matte powder-coat grain
  alu_extrusion_black: { color: "#151515", metalness: 1, roughness: 0.4 },
  alu_machined: { color: "#c8c8c8", metalness: 1, roughness: 0.25 },
  alu_anodized_gold: { color: "#c9a04c", metalness: 1, roughness: 0.3 },
  steel_polished: { color: "#d6d6d6", metalness: 1, roughness: 0.15 },
  steel_stainless: { color: "#b9bbbc", metalness: 1, roughness: 0.22 },
  steel_black_oxide: { color: "#2b2b2d", metalness: 1, roughness: 0.38 },
  steel_zinc: { color: "#c4c6c2", metalness: 1, roughness: 0.3 },
  brass: { color: "#c9a14a", metalness: 1, roughness: 0.25 },
  carbon_fiber: { color: "#333333", metalness: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 },
  rubber_silicone: { metalness: 0, roughness: 0.7 },
  pcb_soldermask: { color: "#0d3b1e", metalness: 0, roughness: 0.35, clearcoat: 0.6 },
  pcb_gold: { color: "#d4a64a", metalness: 1, roughness: 0.25 },
  acrylic_clear: { color: "#ffffff", metalness: 0, roughness: 0.05, transmission: 1, thickness: 0.5, ior: 1.49 },
  // Cheap see-through (no transmission pass): small windows on trinkets.
  polycarbonate_clear: { color: "#dfe7ea", metalness: 0, roughness: 0.04, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false },
  screen_glass: { color: "#000000", metalness: 0, roughness: 0.05, clearcoat: 1 },
};

/** Shared by every preset material; live-tunable from the ?debug panel. */
export const shaderTuning = {
  uAO: { value: 1 }, // baked AO strength (indirect light)
  uAODirect: { value: 0.35 }, // share of AO also applied to direct light (cavities)
};

const VERTEX_PARS = /* glsl */ `
#ifdef USE_VERTEX_AO
  attribute float _ao;
  varying float vAO;
#endif
#ifdef USE_VERTEX_AO_X
  attribute float _ao_x;
  uniform float uAOX;
#endif
`;

const VERTEX_MAIN = /* glsl */ `
  #ifdef USE_VERTEX_AO
    vAO = _ao;
    #ifdef USE_VERTEX_AO_X
      vAO = mix( _ao, _ao_x, uAOX ); // exploded-view GLBs: AO baked assembled (_ao) and fully exploded (_ao_x)
    #endif
  #endif
`;

const FRAGMENT_PARS = /* glsl */ `
uniform float uAO;
uniform float uAODirect;
#ifdef USE_VERTEX_AO
  varying float vAO;
#endif
`;

// Baked AO on indirect light (+ a little on direct, for cavities), with specular occlusion.
const FRAGMENT_AO = /* glsl */ `
#ifdef USE_VERTEX_AO
  float vertexAO = mix( 1.0, vAO, uAO );
  reflectedLight.indirectDiffuse *= vertexAO;
  reflectedLight.directDiffuse *= mix( 1.0, vertexAO, uAODirect );
  reflectedLight.directSpecular *= mix( 1.0, vertexAO, uAODirect );
  #if defined( USE_CLEARCOAT )
    clearcoatSpecularIndirect *= vertexAO;
  #endif
  #if defined( USE_SHEEN )
    sheenSpecularIndirect *= vertexAO;
  #endif
  #if defined( USE_ENVMAP )
    reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), vertexAO, material.roughness );
  #endif
#endif
`;

function decorate(mat: THREE.MeshPhysicalMaterial, ao: boolean, aoX?: THREE.IUniform<number>) {
  mat.defines = {
    ...mat.defines,
    ...(ao && { USE_VERTEX_AO: "" }),
    ...(ao && aoX && { USE_VERTEX_AO_X: "" }),
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shaderTuning, aoX && { uAOX: aoX });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
${VERTEX_PARS}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
${FRAGMENT_PARS}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
${FRAGMENT_AO}`);
  };
  // One onBeforeCompile for every preset: the program differs only by `defines`, which three already
  // includes in the program cache key.
  mat.customProgramCacheKey = () => "creator-logs-preset";
}

/** Uncached instance (caller owns + disposes it); see the note at the top.
 *  `aoX`: the geometry also carries "_ao_x" (exploded-view AO); the uniform mixes _ao -> _ao_x (0..1). */
export function createMaterial(preset: Preset, color?: THREE.ColorRepresentation, ao = false, aoX?: THREE.IUniform<number>) {
  const params = presets[preset];
  const mat = new THREE.MeshPhysicalMaterial({ ...params, ...(color !== undefined && { color }) });
  mat.name = preset;
  decorate(mat, ao, aoX);
  return mat;
}

const cache = new Map<string, THREE.MeshPhysicalMaterial>();

/** `ao`: the mesh's geometry carries the baked "_ao" attribute (without it the shader would read 0 = black). */
export function getMaterial(preset: Preset, color?: THREE.ColorRepresentation, ao = false) {
  const key = `${preset}|${color === undefined ? "" : new THREE.Color(color).getHexString()}|${ao ? "ao" : ""}`;
  let mat = cache.get(key);
  if (!mat) {
    mat = createMaterial(preset, color, ao);
    cache.set(key, mat);
  }
  return mat;
}

export const isPreset = (name: string): name is Preset => name in presets;
