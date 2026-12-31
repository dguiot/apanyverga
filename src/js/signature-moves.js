'use strict';
// ============================================================
//  GOLPES PROPIOS DE CADA PERSONAJE
//  Antes varios personajes compartían la misma animación (la patada aérea
//  genérica, el giro de piernas, el pisotón, la palmada, el zarpazo...).
//  Aquí cada uno de los 15 golpes normales de cada personaje sale de su
//  cuerpo: el toro cornea y cocea, el ajolote pega con la cola y las aletas,
//  el robot con pistones y descargas, el gato con zarpazos rápidos, el
//  mariachi con la guitarra, el torero con el capote y el estoque...
//
//  Los golpes se escriben a escala base y pasan por el ritmo de cada
//  personaje (KIT_TEMPO), igual que los genéricos que reemplazan: el balance
//  medido (CHAR_BAL) se conserva. Cada golpe guarda el daño y el empuje de
//  su ranura; lo que cambia es de dónde sale, su forma y sus propiedades
//  (varios golpes, meteoro, tropiezo, robo de vida, descarga, quemadura).
// ============================================================

// ---------- animaciones ----------
// ángulos: 0 = hacia abajo, 1.57 = al frente, 3.14 = arriba, negativo = atrás
Object.assign(A2, {
  // ===== TORITO: cuernos, pezuñas y coces =====
  tr_derrote: { limb: 'head', w: { lean: -0.15, bodyX: -3, head: -0.2, legF: [0.6, -0.8], legB: [-0.4, -0.3] }, h: { lean: 0.85, bodyX: 8, head: 0.35, bodyY: 2, legF: [1.0, -0.9], legB: [-0.9, -0.1], face: 'angry' }, x: { lean: 0.55, head: -0.25, bodyY: -2 }, f: { lean: 0.45 } },
  tr_scoop: { limb: 'head', heavy: 1, w: { lean: 1.05, bodyY: 12, head: 0.3, armF: [-0.4, 0.8], armB: [-0.6, 0.8], legF: [1.2, -1.5], legB: [-0.4, -0.6], face: 'angry' }, h: { lean: 0.35, bodyY: 2, head: -0.2, legF: [0.6, -0.5], legB: [-0.5, -0.2], face: 'angry' }, x: { lean: -0.55, bodyY: -8, head: -0.4, armF: [2.4, 0.5], armB: [2.2, 0.6] }, f: { lean: -0.4, bodyY: -5 } },
  tr_buck: { limb: 'feet', heavy: 1, w: { lean: 0.1, bodyY: 4, armF: [1.4, 1.2], armB: [1.2, 1.3], legF: [1.1, -1.8], legB: [-0.2, -1.2] }, h: { lean: 1.0, bodyY: 8, armF: [1.2, 0.3], armB: [1.0, 0.3], legB: [-1.75, -0.05], legF: [0.95, -0.1], face: 'angry' }, f: { lean: 0.9, legB: [-1.5, -0.3], legF: [0.8, -0.3] } },
  tr_buckAir: { limb: 'feet', air: 1, w: { lean: 0.3, legF: [1.4, -2.2], legB: [0.9, -2.1], armF: [1.6, 1.4], armB: [1.4, 1.5] }, h: { lean: 0.1, legF: [1.45, -0.08], legB: [-1.6, -0.06], armF: [1.0, 0.35], armB: [0.8, 0.4], head: 0.25, face: 'angry' }, f: { legF: [1.3, -0.5], legB: [-1.4, -0.4] } },
  tr_airGore: { limb: 'head', air: 1, heavy: 1, w: { lean: -0.4, head: -0.3, legF: [1.2, -1.6], legB: [0.4, -1.2], armF: [2.2, 0.8], armB: [2.0, 0.9] }, h: { lean: 1.1, bodyX: 6, head: 0.4, legF: [0.2, -0.4], legB: [-0.6, -0.4], armF: [0.4, 0.8], armB: [0.2, 0.9], face: 'angry' }, f: { lean: 0.9 } },
  tr_hindKick: { limb: 'footB', air: 1, w: { lean: -0.2, legB: [0.4, -2.2], legF: [1.0, -1.5], armF: [1.4, 1.0] }, h: { lean: 0.8, legB: [-2.05, -0.04], legF: [0.7, -1.4], armF: [1.9, 0.5], armB: [1.5, 0.7], head: 0.35, face: 'angry' }, f: { lean: 0.65, legB: [-1.8, -0.3] } },
  tr_hornHook: { limb: 'head', air: 1, w: { lean: 0.6, head: 0.4, legF: [1.3, -1.8], legB: [0.6, -1.4] }, h: { lean: -0.75, head: -0.5, armF: [0.6, 1.0], armB: [0.4, 1.1], legF: [0.6, -0.9], legB: [0.1, -0.6], face: 'angry' }, f: { lean: -0.6 } },
  tr_hoofDrop: { limb: 'hands', air: 1, heavy: 1, w: { lean: -0.2, armF: [2.8, 0.5], armB: [2.7, 0.5], legF: [1.2, -1.6], legB: [0.5, -1.4], face: 'angry' }, h: { lean: 0.5, armF: [0.25, 0.05], armB: [0.15, 0.08], legF: [0.6, -0.9], legB: [-0.2, -0.6], bodyY: -4, face: 'angry' }, f: { lean: 0.45, armF: [0.3, 0.2], armB: [0.2, 0.25] } },

  // ===== DANIEL: capoeira =====
  cp_galope: { limb: 'handF', w: { armF: [2.4, 0.9], armB: [0.6, 1.6], lean: -0.1, legF: [0.5, -0.6], legB: [-0.5, -0.3] }, h: { armF: [1.45, 0.25], armB: [0.4, 1.7], lean: 0.3, legF: [0.7, -0.8], legB: [-0.6, -0.2] }, f: { armF: [1.2, 0.4] } },
  cp_rabo: { limb: 'feet', heavy: 1, w: { lean: 0.9, bodyY: 14, armF: [1.0, 0.3], armB: [0.8, 0.4], legF: [1.0, -1.8], legB: [0.3, -1.5] }, h: { lean: 0.6, bodyY: 18, armF: [0.5, 0.2], armB: [0.3, 0.3], legF: [1.48, -0.03], legB: [0.4, -1.6], face: 'angry' }, x: { lean: -0.4, bodyY: 18, armF: [-0.3, 0.2], armB: [-0.5, 0.3], legB: [-1.5, -0.03], legF: [0.6, -1.4], face: 'angry' }, f: { lean: -0.2, bodyY: 14 } },
  cp_parafuso: { limb: 'feet', air: 1, spin: { turns: 2, from: 'h', to: 'x' }, w: { legF: [1.1, -1.9], legB: [0.7, -1.7], armF: [2.4, 0.7], armB: [2.3, 0.7] }, h: { legF: [1.75, -0.05], legB: [-1.2, -0.3], armF: [3.0, 0.3], armB: [2.9, 0.3], lean: -0.2, face: 'angry' }, f: { legF: [1.2, -1.2], legB: [0.4, -1.2] } },
  cp_chapa: { limb: 'footB', air: 1, w: { lean: 0.2, legB: [0.6, -2.1], legF: [1.0, -1.4], armF: [1.4, 1.0] }, h: { lean: 1.35, legB: [-1.55, -0.02], legF: [0.5, -1.3], armF: [0.6, 0.3], armB: [0.4, 0.35], head: 0.3, face: 'angry' }, f: { lean: 1.1, legB: [-1.4, -0.3] } },
  cp_queixadaAir: { limb: 'footF', air: 1, w: { legF: [1.0, -1.5], legB: [0.4, -1.2], lean: 0.25, armF: [1.3, 1.1] }, h: { legF: [2.6, -0.04], legB: [0.6, -1.4], lean: -0.3, armF: [0.5, 1.2], armB: [-0.5, 1.2], face: 'angry' }, x: { legF: [3.45, -0.04], lean: -0.4 }, f: { legF: [2.4, -1.0], lean: -0.2 } },
  cp_pisao: { limb: 'footF', air: 1, heavy: 1, w: { legF: [1.8, -2.3], legB: [0.5, -1.2], armF: [2.4, 1.0], armB: [2.2, 1.1], lean: -0.1 }, h: { legF: [0.22, -0.02], legB: [1.0, -1.6], armF: [2.8, 0.6], armB: [-2.4, 0.6], lean: 0.15, face: 'angry' }, f: { legF: [0.35, -0.2] } },

  // ===== CHILAZO: chile jarocho, zapateado y picor =====
  ch_flick: { limb: 'handF', w: { armF: [0.9, 1.9], armB: [1.6, 1.7], lean: -0.05 }, h: { armF: [1.6, 0.1], armB: [1.2, 1.8], lean: 0.22, legF: [0.5, -0.6], legB: [-0.4, -0.2] }, f: { armF: [1.5, 0.3] } },
  ch_backhand: { limb: 'handB', w: { armB: [0.2, 1.2], armF: [1.3, 1.4], lean: -0.15 }, h: { armB: [1.7, 0.15], armF: [0.4, 1.7], lean: 0.35, legF: [0.6, -0.7], legB: [-0.5, -0.2] }, f: { armB: [2.0, 0.3] } },
  ch_taconazo: { limb: 'footF', w: { legF: [1.4, -2.4], legB: [-0.1, -0.3], lean: -0.2, armF: [2.2, 0.8], armB: [2.0, 0.9] }, h: { legF: [1.2, -0.05], legB: [-0.3, -0.15], lean: -0.35, armF: [2.6, 0.5], armB: [-2.4, 0.6], face: 'angry' }, f: { legF: [1.0, -0.3] } },
  ch_tallo: { limb: 'head', w: { lean: 0.5, bodyY: 8, armF: [1.2, 1.4], armB: [1.0, 1.5] }, h: { lean: -0.3, bodyY: -6, armF: [0.9, 1.0], armB: [0.8, 1.1], face: 'angry' }, x: { lean: -0.38, bodyY: -8 }, f: { lean: -0.2, bodyY: -3 } },
  ch_tacon: { limb: 'footF', base: 'crouch', w: { lean: 0.3, bodyY: 8, legF: [1.3, -2.4], legB: [0.4, -1.6], armF: [1.6, 1.0] }, h: { lean: 0.25, bodyY: 8, legF: [0.75, -0.1], legB: [0.5, -1.8], armF: [2.2, 0.6], face: 'angry' }, f: { legF: [0.7, -0.3] } },
  ch_giro: { limb: 'handF', heavy: 1, spin: { turns: 1, from: 'w', to: 'h' }, w: { armF: [0.4, 1.6], armB: [1.0, 1.3], lean: -0.1, face: 'angry' }, h: { armF: [1.6, 0.05], armB: [-1.2, 0.5], lean: 0.45, bodyX: 8, legF: [1.0, -0.9], legB: [-0.9, -0.1], face: 'angry' }, f: { armF: [1.5, 0.15], lean: 0.5, bodyX: 9 } },
  ch_flama: { limb: 'hands', heavy: 1, w: { bodyY: 10, lean: 0.2, armF: [0.5, 1.4], armB: [0.4, 1.5], legF: [1.3, -2.2], legB: [0.6, -1.9] }, h: { bodyY: -10, lean: -0.1, armF: [2.9, 0.15], armB: [2.8, 0.2], legF: [0.2, -0.2], legB: [-0.1, -0.3], face: 'angry' }, x: { bodyY: -14, armF: [3.1, 0.05], armB: [3.0, 0.1] }, f: { bodyY: -8 } },
  ch_zapateado: { limb: 'feet', heavy: 1, w: { bodyY: 2, legF: [1.0, -1.9], legB: [-0.3, -0.4], armF: [2.4, 0.8], armB: [-2.2, 0.8] }, h: { legF: [0.5, -0.1], legB: [-0.4, -0.1], bodyY: 4, armF: [2.6, 0.6], armB: [-2.4, 0.6], face: 'angry' }, m: { legF: [0.3, -0.6], legB: [-0.6, -0.05], bodyY: 2 }, x: { legF: [0.75, -0.05], legB: [-0.75, -0.05], bodyY: 7, armF: [2.0, 0.4], armB: [-2.0, 0.4] }, f: { bodyY: 5 } },
  ch_rehilete: { air: 1, spin: { turns: 2, from: 'h', to: 'x' }, w: { armF: [2.6, 0.6], armB: [0.6, 1.0], legF: [1.2, -1.6] }, h: { armF: [3.0, 0.05], armB: [0.1, 0.05], legF: [0.9, -1.2], legB: [0.3, -0.9], face: 'angry' }, f: { armF: [2.4, 0.4], armB: [0.6, 0.6] } },
  ch_taconAire: { limb: 'footF', air: 1, heavy: 1, w: { legF: [2.8, -0.2], legB: [0.4, -1.2], lean: -0.3, armF: [1.2, 1.0] }, h: { legF: [1.6, -0.05], lean: 0.2, face: 'angry' }, x: { legF: [0.9, -0.05], lean: 0.35 }, f: { legF: [0.8, -0.4] } },
  ch_trasero: { limb: 'chest', air: 1, w: { lean: -0.3, bodyX: 3, legF: [1.2, -1.6], legB: [0.6, -1.4] }, h: { lean: 0.85, bodyX: -10, legF: [0.5, -0.8], legB: [-0.7, -0.4], armF: [1.4, 0.6], armB: [1.2, 0.7], head: 0.4, face: 'happy' }, f: { lean: 0.6, bodyX: -6 } },
  ch_sombreroUp: { limb: 'handF', air: 1, w: { armF: [-0.8, 0.6], lean: 0.2, legF: [1.1, -1.5] }, h: { armF: [2.6, 0.1], lean: -0.15, face: 'angry' }, x: { armF: [3.5, 0.1], lean: -0.25 }, f: { armF: [3.8, 0.2] } },
  ch_trompo: { limb: 'footF', air: 1, spin: { turns: 2, from: 'h', to: 'x' }, w: { legF: [1.5, -2.2], legB: [1.0, -2.0], armF: [2.6, 0.4], armB: [2.5, 0.4] }, h: { legF: [0.08, -0.02], legB: [0.9, -1.8], armF: [1.6, 0.15], armB: [-1.6, 0.15], face: 'angry' }, f: { legF: [0.2, -0.3] } },

  // ===== NICOLE: taekwondo con chispa =====
  ni_starBurst: { limb: 'hands', base: 'crouch', heavy: 1, w: { bodyY: 6, armF: [2.6, 0.6], armB: [2.5, 0.6], lean: -0.1 }, h: { bodyY: 16, lean: 0.7, armF: [0.7, 0.1], armB: [0.6, 0.15], legF: [1.4, -2.2], legB: [0.4, -1.8], face: 'angry' }, f: { bodyY: 14, lean: 0.6 } },
  tk_crescentAir: { limb: 'footF', air: 1, spin: { turns: 1, from: 'w', to: 'x' }, w: { legF: [0.8, -1.5], legB: [0.4, -1.3], lean: 0.1, armF: [1.4, 1.2], armB: [1.2, 1.3] }, h: { legF: [2.2, -0.05], legB: [0.2, -0.8], lean: -0.3, armF: [0.6, 1.2], armB: [-0.6, 1.2], face: 'angry' }, x: { legF: [1.2, -0.05], lean: -0.1 }, f: { legF: [1.0, -0.8] } },
  tk_yeopChagi: { limb: 'footF', air: 1, heavy: 1, w: { legF: [1.6, -2.5], legB: [0.4, -1.3], lean: -0.4, armF: [0.8, 1.6], armB: [0.6, 1.5] }, h: { legF: [1.45, -0.02], legB: [0.2, -0.9], lean: -0.95, armF: [0.2, 1.3], armB: [-0.4, 1.4], face: 'angry' }, f: { legF: [1.4, -0.3], lean: -0.8 } },
  tk_dwiHuryeo: { limb: 'footB', air: 1, spin: { turns: 1, from: 'w', to: 'h' }, w: { legB: [0.4, -1.8], legF: [0.9, -1.3], lean: 0.1 }, h: { legB: [-2.1, -0.05], legF: [0.6, -1.1], lean: 0.55, armF: [1.6, 0.8], armB: [0.8, 1.2], head: 0.3, face: 'angry' }, f: { legB: [-1.8, -0.3], lean: 0.4 } },
  tk_axeAir: { limb: 'footF', air: 1, heavy: 1, w: { legF: [2.95, -0.05], legB: [0.4, -1.0], lean: -0.4, armF: [1.0, 1.3], armB: [0.8, 1.4] }, h: { legF: [0.7, -0.02], legB: [0.6, -1.4], lean: 0.25, face: 'angry' }, f: { legF: [0.5, -0.3] } },

  // ===== DINOMITA: mandíbula, cola y bracitos =====
  dn_armSwipe: { limb: 'hands', w: { lean: 0.2, jaw: 0.3, armF: [2.4, 0.6], armB: [2.2, 0.7] }, h: { lean: 0.9, bodyX: 8, jaw: 0.8, armF: [1.2, 0.1], armB: [1.0, 0.2], legF: [1.0, -0.9], legB: [-0.8, -0.2], face: 'angry' }, f: { lean: 0.8, jaw: 0.5, bodyX: 7 } },
  dn_lowBite: { limb: 'head', base: 'crouch', w: { lean: 0.6, bodyY: 10, jaw: 1, head: 0.2 }, h: { lean: 1.2, bodyY: 14, jaw: 0, head: 0.45, bodyX: 6, face: 'angry' }, f: { lean: 1.0, bodyY: 12, jaw: 0.3 } },
  dn_stampede: { limb: 'head', w: { lean: 0.5, jaw: 0.8, bodyY: 4 }, h: { lean: 0.95, jaw: 0.9, bodyX: 8, legF: [1.1, -1.0], legB: [-1.0, -0.2], face: 'angry' }, x: { lean: 0.85, jaw: 0, bodyX: 12 }, f: { lean: 0.7, jaw: 0.1 } },
  dn_bodySpin: { limb: 'tail', air: 1, spin: { turns: 1, from: 'h', to: 'x' }, w: { lean: 0.2, tail: -0.3, legF: [1.2, -1.6], legB: [0.6, -1.3] }, h: { lean: 0.4, tail: 0.3, legF: [1.0, -1.4], legB: [0.6, -1.2], jaw: 0.5, face: 'angry' }, f: { tail: 0.1, jaw: 0.2 } },
  dn_skyBite: { limb: 'head', air: 1, heavy: 1, w: { lean: -0.2, jaw: 1, legF: [1.2, -1.6], legB: [0.4, -1.2], face: 'angry' }, h: { lean: 0.95, jaw: 0, bodyX: 8, head: 0.3, face: 'angry' }, f: { lean: 0.8, jaw: 0.15 } },
  dn_stompAir: { limb: 'feet', air: 1, heavy: 1, w: { legF: [1.8, -2.4], legB: [1.6, -2.3], lean: -0.15, jaw: 0.6, tail: 0.6 }, h: { legF: [0.2, -0.02], legB: [0.05, -0.02], lean: 0.1, jaw: 0.2, tail: -0.3, bodyY: -4, face: 'angry' }, f: { legF: [0.25, -0.2], legB: [0.1, -0.2] } },

  // ===== MARIACHI: la guitarra en todas partes =====
  mr_guitarSweep: { limb: 'guitar', heavy: 1, w: { armF: [-1.0, 0.5], armB: [-0.9, 0.6], lean: 0.3, bodyY: 8, legF: [1.2, -1.8], legB: [0.3, -1.2], face: 'angry' }, h: { armF: [1.1, 0.05], armB: [1.0, 0.1], lean: 0.7, bodyY: 12, face: 'angry' }, x: { armF: [-1.2, 0.05], armB: [-1.1, 0.1], lean: -0.2, bodyY: 10 }, f: { armF: [-1.3, 0.2], lean: -0.1, bodyY: 8 } },
  mr_guitarSpin: { limb: 'guitar', air: 1, spin: { turns: 1, from: 'h', to: 'x' }, w: { armF: [0.6, 0.8], armB: [0.5, 0.9], legF: [1.2, -1.6], legB: [0.5, -1.3] }, h: { armF: [1.6, 0.05], armB: [1.5, 0.1], legF: [0.9, -1.4], legB: [0.3, -1.1], face: 'angry' }, f: { armF: [1.3, 0.3], armB: [1.2, 0.35] } },
  mr_guitarBack: { limb: 'guitar', air: 1, heavy: 1, w: { armF: [2.0, 0.4], armB: [1.8, 0.5], lean: 0.2, legF: [1.2, -1.6] }, h: { armF: [-1.3, 0.05], armB: [-1.2, 0.1], lean: -0.5, face: 'angry' }, f: { armF: [-1.5, 0.1], armB: [-1.4, 0.15], lean: -0.4 } },
  mr_guitarArc: { limb: 'guitar', air: 1, w: { armF: [1.4, 0.3], armB: [1.3, 0.35], lean: 0.25, legF: [1.2, -1.6], legB: [0.5, -1.3] }, h: { armF: [2.7, 0.05], armB: [2.6, 0.1], lean: -0.15, face: 'angry' }, x: { armF: [3.7, 0.05], armB: [3.6, 0.1], lean: -0.35 }, f: { armF: [4.1, 0.15], armB: [4.0, 0.2], lean: -0.3 } },
  mr_guitarDrop: { limb: 'guitar', air: 1, heavy: 1, w: { armF: [3.0, 0.3], armB: [2.9, 0.35], lean: -0.3, legF: [1.0, -1.5], legB: [0.4, -1.2], face: 'angry' }, h: { armF: [0.2, 0.05], armB: [0.1, 0.1], lean: 0.45, face: 'angry' }, f: { armF: [0.3, 0.15], armB: [0.2, 0.2] } },

  // ===== NACHO: boxeo =====
  bx_airOverhand: { limb: 'handF', air: 1, heavy: 1, w: { armF: [2.9, 1.0], armB: [1.6, 1.9], lean: -0.25, legF: [1.1, -1.5], legB: [0.4, -1.2], face: 'angry' }, h: { armF: [1.35, 0.15], armB: [1.4, 1.9], lean: 0.5, face: 'angry' }, f: { armF: [1.0, 0.3], lean: 0.55 } },
  bx_downPunch: { limb: 'handF', air: 1, heavy: 1, w: { armF: [2.4, 1.6], armB: [1.6, 2.4], lean: -0.1, legF: [1.1, -1.4], legB: [0.6, -1.4] }, h: { armF: [0.1, 0.02], armB: [1.6, 2.4], lean: 0.35, legF: [0.9, -1.6], legB: [0.4, -1.5], face: 'angry' }, f: { armF: [0.2, 0.2] } },

  // ===== AXO: aletas, cola y agua =====
  ax_paddle: { limb: 'handF', w: { armF: [2.2, 0.6], armB: [0.9, 1.3], lean: -0.05 }, h: { armF: [1.3, 0.2], lean: 0.25, legF: [0.5, -0.6], legB: [-0.4, -0.2] }, f: { armF: [1.0, 0.3] } },
  ax_gillToss: { limb: 'head', w: { lean: 0.45, bodyY: 6, head: 0.3 }, h: { lean: -0.35, bodyY: -4, head: -0.4, armF: [1.2, 1.0], armB: [1.0, 1.1], face: 'angry' }, x: { lean: -0.45, head: -0.5, bodyY: -6 }, f: { lean: -0.25 } },
  ax_mudSlap: { limb: 'handF', base: 'crouch', w: { lean: 0.6, bodyY: 10, armF: [2.2, 0.8] }, h: { lean: 0.75, bodyY: 12, armF: [1.0, 0.05], armB: [0.6, 1.0], face: 'angry' }, f: { armF: [0.9, 0.2] } },
  ax_bellySlide: { limb: 'hands', w: { lean: 0.6, bodyY: 8, armF: [1.8, 0.5], armB: [1.7, 0.5] }, h: { lean: 1.4, bodyY: 24, armF: [1.75, 0.05], armB: [1.65, 0.1], legF: [-1.2, -0.1], legB: [-1.4, -0.1], face: 'happy' }, m: { lean: 1.4, bodyY: 24 }, f: { lean: 1.0, bodyY: 16 } },
  ax_bigSplash: { limb: 'hands', heavy: 1, w: { lean: -0.45, bodyX: -6, armF: [2.6, 0.8], armB: [2.4, 0.9], head: -0.3, face: 'angry' }, h: { lean: 0.75, bodyX: 12, armF: [1.4, 0.05], armB: [1.3, 0.1], head: 0.15, legF: [1.1, -0.8], legB: [-1.0, -0.05], face: 'angry' }, f: { lean: 0.7, bodyX: 13 } },
  ax_bubbleUp: { limb: 'head', heavy: 1, w: { lean: 0.5, bodyY: 8, head: 0.4 }, h: { lean: -0.45, bodyY: -6, head: -0.6, armF: [1.0, 1.2], armB: [0.9, 1.3], face: 'angry' }, x: { lean: -0.5, bodyY: -8 }, f: { lean: -0.35, bodyY: -4 } },
  ax_tailSweep: { heavy: 1, w: { lean: -0.2, bodyY: 4, tail: 0.9, armF: [2.6, 0.6], armB: [2.4, 0.7] }, h: { lean: 0.55, bodyY: 12, tail: -0.75, armF: [0.95, 0.05], armB: [0.7, 0.2], legF: [1.2, -1.8], legB: [-0.2, -1.0], face: 'angry' }, f: { lean: 0.45, bodyY: 10, tail: -0.6 } },
  ax_curl: { air: 1, spin: { turns: 2, from: 'h', to: 'x' }, w: { lean: 0.4, legF: [1.5, -2.1], legB: [1.2, -2.0] }, h: { lean: 0.9, legF: [1.9, -2.4], legB: [1.7, -2.3], armF: [1.9, 1.9], armB: [1.8, 1.9], tail: 1.0, face: 'happy' }, f: { lean: 0.4 } },
  ax_flipperSlap: { limb: 'hands', air: 1, heavy: 1, w: { armF: [3.0, 0.5], armB: [2.9, 0.6], lean: -0.3, tail: 0.4 }, h: { armF: [1.5, 0.1], armB: [1.4, 0.15], lean: 0.35, tail: -0.2, face: 'angry' }, f: { armF: [0.9, 0.3], armB: [0.8, 0.35], lean: 0.45 } },
  ax_tailBack: { limb: 'tail', air: 1, w: { lean: -0.3, tail: 1.0 }, h: { lean: 0.5, tail: -0.1, legF: [1.0, -1.4], face: 'angry' }, f: { lean: 0.4, tail: -0.2 } },
  ax_flipperClap: { limb: 'hands', air: 1, w: { armF: [1.0, 1.2], armB: [-1.0, 1.2], legF: [1.1, -1.5] }, h: { armF: [2.9, 0.1], armB: [-2.9, 0.1], lean: -0.1, face: 'angry' }, f: { armF: [2.7, 0.3], armB: [-2.7, 0.3] } },
  ax_splashDown: { limb: 'chest', air: 1, heavy: 1, w: { lean: -0.3, armF: [2.8, 0.4], armB: [2.7, 0.4], tail: 0.6 }, h: { lean: 1.3, armF: [2.3, 0.2], armB: [-1.6, 0.2], tail: 0.3, legF: [-0.5, -0.3], legB: [-0.7, -0.3], face: 'happy' }, f: { lean: 1.1 } },

  // ===== PUENTIN: capote y estoque =====
  to_chicuelina: { limb: 'capote', air: 1, spin: { turns: 1, from: 'h', to: 'x' }, w: { armF: [0.8, 0.4], armB: [-0.35, 2.3], legF: [1.1, -1.4] }, h: { armF: [1.6, 0.05], armB: [-0.35, 2.3], legF: [0.6, -0.8], legB: [0.2, -0.6], face: 'angry' }, f: { armF: [1.9, 0.2] } },
  to_capoteBack: { limb: 'capote', air: 1, w: { armF: [1.6, 0.2], armB: [-0.35, 2.3], lean: 0.15, legF: [1.1, -1.4] }, h: { armF: [-1.4, 0.05], lean: -0.35, face: 'angry' }, f: { armF: [-1.7, 0.1], lean: -0.3 } },
  to_descabello: { limb: 'estoque', air: 1, heavy: 1, w: { armF: [2.8, -0.6], armB: [1.2, 1.2], lean: -0.2, legF: [1.0, -1.5], legB: [0.4, -1.2], face: 'angry' }, h: { armF: [0.15, 0.02], armB: [2.2, 0.8], lean: 0.3, face: 'angry' }, f: { armF: [0.2, 0.1] } },

  // ===== CHISPA: pistones, chispas y propulsores =====
  cs_legPiston: { limb: 'footF', base: 'crouch', w: { lean: 0.3, bodyY: 8, legF: [1.2, -2.3], legB: [0.5, -1.8] }, h: { lean: 0.2, bodyY: 9, legF: [1.48, 0], legB: [0.6, -2.0], face: 'angry' }, f: { legF: [1.45, -0.15] } },
  cs_rocketDash: { limb: 'chest', w: { lean: 0.2, armF: [-0.6, 0.4], armB: [-0.8, 0.4], bodyY: 4 }, h: { lean: 0.9, armF: [-1.0, 0.2], armB: [-1.1, 0.2], legF: [0.8, -0.6], legB: [-0.7, -0.2], bodyX: 8, face: 'angry' }, m: { lean: 0.9, bodyX: 10 }, f: { lean: 0.5 } },
  cs_spring: { limb: 'head', heavy: 1, w: { bodyY: 16, lean: 0.2, legF: [1.4, -2.4], legB: [0.6, -2.2], armF: [0.4, 1.6], armB: [0.3, 1.6] }, h: { bodyY: -16, lean: -0.05, legF: [0.05, 0], legB: [-0.05, 0], armF: [0.2, 0.3], armB: [0.15, 0.3], face: 'angry' }, x: { bodyY: -20 }, f: { bodyY: -10 } },
  cs_magnetPulse: { limb: 'hands', heavy: 1, w: { bodyY: 4, armF: [2.8, 0.4], armB: [-2.8, 0.4] }, h: { bodyY: 12, lean: 0, armF: [0.9, 0.05], armB: [-0.9, 0.05], legF: [1.0, -1.6], legB: [-0.6, -1.2], face: 'angry' }, f: { bodyY: 10 } },
  cs_sawSpin: { air: 1, spin: { turns: 3, from: 'h', to: 'x' }, w: { armF: [1.2, 1.2], armB: [-1.2, 1.2] }, h: { armF: [1.6, 0.02], armB: [-1.6, 0.02], legF: [0.2, -0.3], legB: [-0.1, -0.3], face: 'angry' }, f: { armF: [1.4, 0.4], armB: [-1.4, 0.4] } },
  cs_drillAir: { limb: 'handF', air: 1, w: { armF: [0.8, 1.8], lean: 0, legF: [1.0, -1.4] }, h: { armF: [1.57, 0], armB: [0.6, 1.6], lean: 0.25, legF: [1.0, -1.4], legB: [0.3, -1.2], face: 'angry' }, f: { armF: [1.5, 0.2] } },
  cs_backPiston: { limb: 'handB', air: 1, w: { armB: [1.0, 1.9], armF: [1.2, 1.2], legF: [1.1, -1.4] }, h: { armB: [-1.55, 0], armF: [1.4, 0.8], lean: 0.35, face: 'angry' }, f: { armB: [-1.45, 0.1] } },
  cs_antennaZap: { limb: 'head', air: 1, w: { lean: 0.3, legF: [1.2, -1.6], legB: [0.5, -1.3] }, h: { lean: -0.2, head: -0.3, armF: [0.4, 0.8], armB: [0.3, 0.9], legF: [0.7, -1.2], legB: [0.2, -0.9], face: 'angry' }, f: { lean: -0.1 } },
  cs_groundPound: { limb: 'hands', air: 1, heavy: 1, w: { armF: [2.6, 0.3], armB: [2.5, 0.3], lean: -0.2, legF: [1.6, -2.3], legB: [1.4, -2.3] }, h: { armF: [0.05, 0], armB: [-0.05, 0], lean: 0.1, legF: [1.4, -2.2], legB: [1.2, -2.2], face: 'angry' }, f: { armF: [0.15, 0.15], armB: [0.05, 0.15] } },

  // ===== MICHI: zarpazos rápidos =====
  mc_swatUp: { limb: 'hands', w: { armF: [1.0, 1.4], armB: [0.9, 1.5], bodyY: 4, lean: 0.15 }, h: { armF: [2.7, 0.4], armB: [1.6, 1.2], lean: -0.1, face: 'angry' }, x: { armF: [2.0, 1.0], armB: [2.9, 0.3], lean: -0.15 }, f: { armF: [2.2, 0.8], armB: [2.4, 0.6] } },
  mc_lowScratch: { limb: 'handF', base: 'crouch', w: { lean: 0.8, bodyY: 14, armF: [1.8, 0.9] }, h: { lean: 0.95, bodyY: 16, armF: [0.9, 0.05], armB: [0.8, 1.2], face: 'angry' }, f: { armF: [0.7, 0.3] } },
  mc_zoomies: { limb: 'hands', w: { lean: 0.6, bodyY: 8 }, h: { lean: 1.0, bodyY: 14, armF: [1.6, 0.2], armB: [1.5, 0.3], legF: [-0.6, -0.5], legB: [-1.1, -0.2], face: 'angry' }, m: { armF: [1.2, 0.7], armB: [1.75, 0.1] }, x: { lean: 1.0, bodyY: 14, armF: [1.7, 0.1], armB: [1.2, 0.6] }, f: { lean: 0.6, bodyY: 8 } },
  mc_arch: { limb: 'head', heavy: 1, w: { bodyY: 8, lean: 0.5 }, h: { bodyY: -8, lean: -0.2, armF: [0.2, 0.05], armB: [0.1, 0.05], legF: [0.15, -0.02], legB: [-0.15, -0.02], head: -0.3, face: 'angry' }, x: { bodyY: -12, lean: -0.3 }, f: { bodyY: -6 } },
  mc_splitScratch: { limb: 'hands', heavy: 1, w: { lean: 0.4, bodyY: 8, armF: [2.4, 0.6], armB: [-2.4, 0.6] }, h: { lean: 0.6, bodyY: 12, armF: [1.0, 0.05], armB: [-2.0, 0.6], face: 'angry' }, x: { lean: 0.2, bodyY: 12, armF: [1.8, 0.6], armB: [-1.0, 0.05], face: 'angry' }, f: { bodyY: 10 } },
  mc_flurry: { limb: 'hands', air: 1, w: { armF: [1.0, 1.5], armB: [0.9, 1.6], legF: [1.3, -1.9], legB: [0.7, -1.7] }, h: { armF: [1.6, 0.1], armB: [0.8, 1.6], lean: 0.2, face: 'angry' }, m: { armF: [0.8, 1.6], armB: [1.6, 0.1], lean: 0.25 }, x: { armF: [1.6, 0.1], armB: [0.8, 1.6], lean: 0.2 }, f: { armF: [1.2, 0.8], armB: [1.1, 0.9] } },
  mc_pounceAir: { limb: 'hands', air: 1, heavy: 1, w: { lean: -0.3, armF: [2.7, 0.6], armB: [2.6, 0.6], legF: [1.4, -2.0] }, h: { lean: 0.7, armF: [1.2, 0.05], armB: [1.1, 0.1], legF: [-0.3, -0.4], legB: [-0.6, -0.3], face: 'angry' }, f: { lean: 0.6 } },
  mc_backSwipe: { limb: 'handB', air: 1, w: { armB: [0.6, 1.8], armF: [1.5, 1.0], lean: 0.1 }, h: { armB: [-1.7, 0.1], armF: [1.6, 0.6], lean: -0.35, head: -0.2, face: 'angry' }, f: { armB: [-2.0, 0.2] } },
  mc_scratchUp: { limb: 'hands', air: 1, w: { armF: [1.4, 1.2], armB: [1.3, 1.3], legF: [1.2, -1.7] }, h: { armF: [2.9, 0.3], armB: [2.5, 0.8], lean: -0.15, face: 'angry' }, m: { armF: [2.5, 0.8], armB: [2.9, 0.3] }, x: { armF: [2.9, 0.3], armB: [2.5, 0.8] }, f: { armF: [2.6, 0.5], armB: [2.6, 0.5] } },
  mc_pawDrop: { limb: 'hands', air: 1, w: { lean: -0.2, armF: [2.6, 0.5], armB: [2.5, 0.5], legF: [1.2, -1.8], legB: [0.6, -1.6] }, h: { lean: 0.9, armF: [0.5, 0.05], armB: [0.35, 0.1], legF: [-0.4, -0.4], legB: [-0.7, -0.3], face: 'angry' }, f: { lean: 0.75 } },

  // ===== ROBES: el luchador grande, con todo el peso =====
  wr_slam: { limb: 'hands', heavy: 1, w: { armF: [3.0, 0.5], armB: [2.9, 0.5], lean: -0.2, bodyY: -2, face: 'angry' }, h: { armF: [0.6, 0.1], armB: [0.5, 0.15], lean: 0.9, bodyY: 18, legF: [1.4, -2.0], legB: [-0.2, -1.0], face: 'angry' }, f: { lean: 0.8, bodyY: 16 } },
  wr_airLariat: { limb: 'handF', air: 1, heavy: 1, w: { armF: [-1.0, 0.2], armB: [0.6, 1.6], lean: -0.3, legF: [1.0, -1.5], legB: [0.4, -1.2] }, h: { armF: [1.6, 0.02], armB: [0.3, 1.8], lean: 0.4, face: 'angry' }, f: { armF: [2.2, 0.05], lean: 0.45 } },
  wr_dropkickBack: { limb: 'feet', air: 1, heavy: 1, w: { lean: -0.2, legF: [1.2, -2.0], legB: [1.0, -2.0] }, h: { lean: 1.2, legF: [-1.4, -0.05], legB: [-1.5, -0.05], armF: [2.2, 0.5], armB: [2.0, 0.6], face: 'angry' }, f: { lean: 1.0, legF: [-1.3, -0.3], legB: [-1.4, -0.3] } },
  wr_bellyUp: { limb: 'chest', air: 1, heavy: 1, w: { lean: 0.4, armF: [1.2, 1.2], armB: [1.1, 1.3] }, h: { lean: -1.0, armF: [-0.8, 0.6], armB: [-1.0, 0.6], legF: [0.8, -1.0], legB: [0.4, -0.8], face: 'angry' }, f: { lean: -0.8 } },
  wr_senton: { limb: 'chest', air: 1, heavy: 1, w: { lean: 0.3, legF: [1.4, -2.0], legB: [1.2, -1.9], armF: [2.6, 0.6], armB: [2.5, 0.6] }, h: { lean: -0.45, legF: [1.45, -0.2], legB: [1.35, -0.25], armF: [2.4, 0.4], armB: [2.3, 0.45], bodyY: -6, face: 'angry' }, f: { lean: -0.35 } },

  // ===== LUCHADOR: lucha libre =====
  lx_bigBoot: { limb: 'footF', w: { legF: [1.5, -2.4], legB: [-0.1, -0.3], lean: -0.2, armF: [1.2, 1.4], armB: [0.8, 1.5] }, h: { legF: [1.85, -0.02], legB: [-0.3, -0.1], lean: -0.6, armF: [0.3, 1.2], armB: [-0.6, 1.2], face: 'angry' }, f: { legF: [1.7, -0.3], lean: -0.5 } },
  lx_euroUpper: { limb: 'handF', w: { armF: [0.3, 2.0], lean: 0.4, bodyY: 6, legF: [0.9, -1.2] }, h: { armF: [2.6, 1.2], lean: -0.15, bodyY: -4, face: 'angry' }, x: { armF: [3.0, 0.8], lean: -0.25, bodyY: -5 }, f: { armF: [2.8, 1.0], lean: -0.15 } },
  lx_chopBlock: { limb: 'footF', w: { lean: 0.2, bodyY: 6, legF: [1.2, -2.0] }, h: { lean: -0.6, bodyY: 22, legF: [1.5, -0.02], legB: [1.0, -1.6], armF: [-0.6, 0.4], armB: [-0.8, 0.4], face: 'angry' }, f: { lean: -0.5, bodyY: 20 } },
  lx_flipUp: { limb: 'footF', heavy: 1, spin: { turns: -1, from: 'h', to: 'x' }, w: { bodyY: 12, lean: 0.4, legF: [1.3, -2.2], legB: [0.6, -2.0], armF: [2.6, 0.6], armB: [2.5, 0.6] }, h: { bodyY: -8, lean: -0.5, legF: [2.5, -0.05], legB: [0.5, -0.4], armF: [-0.6, 0.5], armB: [-0.8, 0.5], face: 'angry' }, f: { bodyY: -2 } },
  lx_kipUp: { limb: 'feet', heavy: 1, w: { lean: -0.6, bodyY: 18, legF: [1.6, -2.2], legB: [1.4, -2.2], armF: [2.6, 1.6], armB: [2.5, 1.6] }, h: { lean: -1.2, bodyY: 24, legF: [1.6, -0.05], legB: [-1.6, -0.05], armF: [2.8, 1.8], armB: [2.7, 1.8], face: 'angry' }, f: { lean: -0.8, bodyY: 18 } },
  lx_crossbody: { air: 1, heavy: 1, w: { lean: 0.4, armF: [2.2, 0.8], armB: [2.0, 0.9], legF: [1.2, -1.8] }, h: { lean: 1.45, armF: [2.4, 0.15], armB: [0.8, 0.2], legF: [-0.8, -0.1], legB: [-1.4, -0.1], face: 'angry' }, f: { lean: 1.2 } },
  lx_rearSpin: { limb: 'handB', air: 1, spin: { turns: 1, from: 'w', to: 'h' }, w: { armB: [0.8, 1.4], armF: [1.2, 1.2], legF: [1.1, -1.5] }, h: { armB: [-1.6, 0.05], armF: [1.6, 0.6], lean: -0.2, face: 'angry' }, f: { armB: [-1.8, 0.2] } },
  lx_headscissor: { limb: 'feet', air: 1, w: { legF: [1.0, -1.8], legB: [0.6, -1.6], lean: 0.3 }, h: { legF: [2.85, -0.05], legB: [2.1, -0.4], lean: -0.4, armF: [0.5, 1.1], armB: [-0.4, 1.1], face: 'angry' }, x: { legF: [2.4, -0.3], legB: [2.9, -0.05] }, f: { legF: [1.6, -1.0], legB: [1.4, -1.0] } },

  // ===== PABLO: ninja =====
  nj_whirl: { limb: 'footF', air: 1, spin: { turns: 2, from: 'h', to: 'x' }, w: { legF: [1.2, -2.1], legB: [0.8, -1.9], armF: [1.6, 1.8], armB: [1.4, 1.9] }, h: { legF: [1.6, -0.05], legB: [1.2, -2.0], armF: [1.8, 1.8], armB: [1.6, 1.9], face: 'angry' }, f: { legF: [1.2, -1.0] } },
  nj_backCut: { limb: 'handB', air: 1, w: { armB: [2.6, 0.3], armF: [1.2, 1.4], lean: 0.2, legF: [1.1, -1.5] }, h: { armB: [-1.0, 0.05], armF: [1.4, 1.0], lean: -0.3, face: 'angry' }, f: { armB: [-0.7, 0.2] } },
  nj_diveKick: { limb: 'footF', air: 1, heavy: 1, w: { legF: [1.6, -2.3], legB: [0.6, -1.6], lean: -0.1, armF: [2.2, 1.0] }, h: { legF: [0.7, -0.02], legB: [1.5, -1.9], lean: -0.55, armF: [2.4, 0.6], armB: [-1.0, 0.8], face: 'angry' }, m: { legF: [0.7, -0.02], lean: -0.55 }, f: { legF: [0.8, -0.4], lean: -0.4 } },

  // ===== CHUPACABRAS: garras, púas, cola y colmillos =====
  cb_rake1: { limb: 'handF', w: { armF: [2.6, 0.4], armB: [0.8, 1.6], lean: -0.1 }, h: { armF: [1.2, 0.1], lean: 0.3, legF: [0.6, -0.7], legB: [-0.5, -0.2], face: 'angry' }, f: { armF: [0.9, 0.3] } },
  cb_rake2: { limb: 'handB', w: { armB: [2.6, 0.4], armF: [0.8, 1.6], lean: -0.1 }, h: { armB: [1.1, 0.1], lean: 0.35, legF: [0.6, -0.7], legB: [-0.5, -0.2], face: 'angry' }, f: { armB: [0.85, 0.3] } },
  cb_rake: { limb: 'handF', w: { armF: [0.2, 1.2], lean: 0.4, bodyY: 4 }, h: { armF: [1.6, 0.2], lean: 0.25, face: 'angry' }, x: { armF: [2.4, 0.1], lean: 0.05 }, f: { armF: [2.5, 0.3] } },
  cb_clawUp: { limb: 'handF', w: { armF: [-0.6, 1.0], lean: 0.3, bodyY: 4 }, h: { armF: [2.4, 0.05], lean: -0.15, face: 'angry' }, x: { armF: [3.0, 0.1], lean: -0.25 }, f: { armF: [3.1, 0.3] } },
  cb_dig: { limb: 'hands', base: 'crouch', w: { lean: 0.9, bodyY: 14, armF: [1.6, 1.0], armB: [1.2, 1.2] }, h: { lean: 1.0, bodyY: 16, armF: [0.9, 0.1], armB: [1.6, 1.0], face: 'angry' }, m: { armF: [1.6, 1.0], armB: [0.9, 0.1] }, x: { armF: [0.9, 0.1], armB: [1.6, 1.0] }, f: { lean: 0.9 } },
  cb_lunge: { limb: 'head', w: { lean: 0.5, bodyY: 4, armF: [-0.4, 0.8], armB: [-0.6, 0.8] }, h: { lean: 1.05, bodyX: 12, armF: [-0.8, 0.4], armB: [-1.0, 0.4], legF: [1.2, -1.0], legB: [-1.1, -0.2], face: 'angry' }, m: { lean: 1.0, bodyX: 13 }, f: { lean: 0.7, bodyX: 10 } },
  cb_leapBite: { limb: 'head', heavy: 1, w: { bodyY: 14, lean: 0.5, legF: [1.3, -2.2], legB: [0.6, -2.0] }, h: { bodyY: -14, lean: -0.7, head: -0.5, armF: [1.8, 0.8], armB: [1.6, 0.9], legF: [0.1, -0.1], legB: [-0.1, -0.2], face: 'angry' }, x: { bodyY: -18, lean: -0.8 }, f: { bodyY: -8, lean: -0.5 } },
  cb_quills: { base: 'crouch', heavy: 1, w: { lean: 0.4, bodyY: 6 }, h: { lean: 1.0, bodyY: 14, armF: [0.4, 0.3], armB: [0.3, 0.3], legF: [1.3, -2.0], legB: [0.4, -1.6], face: 'angry' }, f: { lean: 0.9, bodyY: 12 } },
  cb_spinesOut: { air: 1, spin: { turns: 1, from: 'h', to: 'x' }, w: { lean: 0.3, legF: [1.4, -2.0], legB: [1.0, -1.8] }, h: { lean: 0.9, legF: [1.8, -2.3], legB: [1.6, -2.2], armF: [2.2, 0.3], armB: [-2.2, 0.3], face: 'angry' }, f: { lean: 0.5 } },
  cb_biteAir: { limb: 'head', air: 1, heavy: 1, w: { lean: -0.3, armF: [2.2, 0.8], armB: [2.0, 0.9], legF: [1.2, -1.6] }, h: { lean: 1.0, bodyX: 6, armF: [1.4, 0.3], armB: [1.2, 0.4], face: 'angry' }, f: { lean: 0.85 } },
  cb_sting: { limb: 'tail', air: 1, w: { lean: -0.2, tail: 0.9, legF: [1.2, -1.6] }, h: { lean: 0.55, tail: -0.05, legF: [1.0, -1.4], legB: [0.4, -1.2], face: 'angry' }, f: { lean: 0.45, tail: 0.1 } },
  cb_spineUp: { air: 1, w: { lean: 0.2, legF: [1.2, -1.6], legB: [0.5, -1.3] }, h: { lean: 0.8, bodyY: 4, armF: [0.8, 1.2], armB: [0.6, 1.3], face: 'angry' }, f: { lean: 0.6 } },
  cb_stingDown: { limb: 'tail', air: 1, heavy: 1, w: { lean: -0.2, tail: 1.2, legF: [1.4, -2.0], legB: [1.2, -1.9] }, h: { lean: 0.15, tail: -1.25, legF: [0.9, -1.4], legB: [0.5, -1.2], face: 'angry' }, f: { lean: 0.1, tail: -1.0 } },
});

// ---------- golpes ----------
// Una cadena es solo animación cuando el golpe propio ya existía y lo único repetido era cómo se veía.
// HB(cuadro inicial, cuadro final, x, y, radio, daño, ángulo, empuje base, crecimiento, opciones)
const SIG_MOVES = {
  torito: {
    ftilt: { anim: 'tr_derrote', dur: 30, hits: [HB(7, 10, 46, -82, 24, 10, 40, 6.5, 10)] },
    usmash: { anim: 'tr_scoop', dur: 48, chargeAt: 7, hits: [HB(11, 13, 42, -62, 26, 12, 80, 8, 14), HB(13, 17, 10, -118, 30, 15, 88, 8.5, 16, { sfx: 'bighit' })] },
    // coz: pisa al frente y patea atrás con las dos patas
    dsmash: { anim: 'tr_buck', dur: 50, chargeAt: 7, hits: [HB(12, 15, -50, -34, 24, 15, 150, 8, 15.5, { sfx: 'bighit' }), HB(12, 15, 40, -10, 24, 12, 35, 7.5, 14)] },
    nair: { anim: 'tr_buckAir', dur: 36, hits: [HB(5, 9, 44, -40, 24, 10, 45, 6, 10), HB(5, 9, -46, -40, 24, 10, 135, 6, 10)] },
    fair: { anim: 'tr_airGore', dur: 42, hits: [HB(11, 14, 46, -60, 26, 14, 40, 7.5, 14), HB(11, 14, 40, -30, 20, 14, 290, 5, 11, { meteor: 1 })] },
    bair: { anim: 'tr_hindKick', dur: 34, land: 10, hits: [HB(7, 10, -50, -60, 26, 13, 145, 8, 13.5, { sfx: 'bighit' })] },
    uair: { anim: 'tr_hornHook', dur: 32, land: 8, hits: [HB(6, 10, 10, -118, 30, 10, 86, 6.5, 11)] },
    dair: { anim: 'tr_hoofDrop', dur: 44, land: 17, hits: [HB(12, 16, 10, -10, 26, 14, 270, 6, 12, { meteor: 1, sfx: 'bighit' })] },
  },
  daniel: {
    jab1: 'cp_galope',
    // rabo de arraia: barre al frente y luego atrás, con las manos en el piso
    dsmash: { anim: 'cp_rabo', dur: 48, chargeAt: 6, hits: [HB(10, 13, 46, -10, 22, 14, 28, 8, 15.5), HB(15, 18, -46, -10, 22, 14, 152, 8, 15.5)] },
    nair: { anim: 'cp_parafuso', dur: 36, hits: [HB(4, 8, 0, -52, 40, 10, 45, 6, 10), HB(9, 20, 0, -52, 36, 6, 45, 4, 7)] },
    bair: { anim: 'cp_chapa', dur: 32, hits: [HB(6, 9, -48, -40, 24, 12, 145, 7.5, 13.5)] },
    uair: { anim: 'cp_queixadaAir', dur: 32, hits: [HB(5, 10, 14, -112, 28, 9, 86, 6.5, 11)] },
    dair: { anim: 'cp_pisao', dur: 42, hits: [HB(12, 16, 6, -4, 24, 13, 270, 6, 12, { meteor: 1 })] },
  },
  chilazo: {
    jab1: 'ch_flick', jab2: 'ch_backhand',
    ftilt: { anim: 'ch_taconazo', dur: 28, hits: [HB(6, 9, 48, -30, 22, 9, 40, 6, 10)] },
    utilt: { anim: 'ch_tallo', dur: 28, hits: [HB(5, 8, 14, -108, 24, 8, 88, 6.5, 9.5), HB(8, 11, 0, -120, 26, 8, 92, 6.5, 9.5)] },
    dtilt: { anim: 'ch_tacon', dur: 22, hits: [HB(5, 8, 42, -6, 20, 7, 80, 5.5, 6.5)] },
    fsmash: { anim: 'ch_giro', dur: 50, chargeAt: 8, hits: [HB(16, 19, 54, -60, 26, 16, 38, 8.5, 17, { sfx: 'bighit' })] },
    // la llama sube del chile como columna
    usmash: { anim: 'ch_flama', dur: 46, chargeAt: 6, hits: [HB(11, 13, 20, -90, 26, 14, 88, 8.5, 16), HB(13, 17, 0, -128, 34, 15, 90, 8.5, 16, { sfx: 'bighit', vfx: 1 })] },
    // zapateado: varios taconazos y el remate a los dos lados
    dsmash: { anim: 'ch_zapateado', dur: 50, chargeAt: 6, hits: [HB(9, 15, 0, -12, 40, 2, 80, 3, 0, { rehit: 3, grp: 1, vfx: 1 }), HB(16, 18, 40, -10, 24, 10, 30, 8, 15), HB(16, 18, -40, -10, 24, 10, 150, 8, 15)] },
    nair: { anim: 'ch_rehilete', dur: 36, hits: [HB(4, 8, 0, -56, 42, 10, 45, 6, 10), HB(9, 20, 0, -56, 36, 6, 45, 4, 7)] },
    fair: { anim: 'ch_taconAire', dur: 42, hits: [HB(11, 13, 44, -80, 24, 12, 45, 7, 13), HB(14, 17, 40, -30, 22, 14, 285, 5, 11, { meteor: 1 })] },
    // pompazo: empuja para atrás con el cuerpo de chile
    bair: { anim: 'ch_trasero', dur: 32, hits: [HB(6, 9, -34, -42, 28, 12, 145, 7.5, 13.5, { vfx: 1 })] },
    uair: { anim: 'ch_sombreroUp', dur: 30, hits: [HB(5, 9, 10, -115, 30, 9, 86, 6.5, 11)] },
    // trompo: gira sobre el tacón y taladra hacia abajo
    dair: { anim: 'ch_trompo', dur: 44, land: 16, hits: [HB(10, 18, 0, -8, 24, 2, 270, 3, 0, { rehit: 3, grp: 1 }), HB(19, 21, 0, -8, 26, 8, 270, 6, 12, { meteor: 1, vfx: 1 })] },
  },
  nicole: {
    dsmash: { anim: 'ni_starBurst', dur: 48, chargeAt: 6, hits: [HB(10, 13, 50, -10, 26, 14, 28, 8, 15.5, { vfx: 1, effect: 'elec' }), HB(10, 13, -50, -10, 26, 14, 152, 8, 15.5, { vfx: 1, effect: 'elec' })] },
    nair: { anim: 'tk_crescentAir', dur: 36, hits: [HB(4, 8, 0, -60, 40, 10, 45, 6, 10), HB(9, 18, 0, -60, 34, 6, 45, 4, 7)] },
    // patada lateral: la punta del pie manda lejos y de lado, sin meteoro
    fair: { anim: 'tk_yeopChagi', dur: 40, land: 12, hits: [HB(10, 12, 52, -58, 24, 14, 38, 7.5, 14), HB(13, 17, 46, -58, 22, 8, 45, 5.5, 8)] },
    bair: { anim: 'tk_dwiHuryeo', dur: 34, hits: [HB(7, 10, -46, -62, 24, 12, 145, 7.5, 13.5)] },
    dair: { anim: 'tk_axeAir', dur: 42, hits: [HB(12, 16, 30, -20, 24, 13, 270, 6, 12, { meteor: 1 })] },
  },
  dino: {
    ftilt: { anim: 'dn_armSwipe', dur: 30, hits: [HB(7, 10, 50, -70, 24, 10, 36, 6, 10, { effect: 'slash' })] },
    dtilt: { anim: 'dn_lowBite', dur: 24, hits: [HB(6, 9, 52, -14, 22, 8, 75, 5.5, 6.5)] },
    dash: { anim: 'dn_stampede', dur: 38, hits: [HB(6, 10, 40, -60, 26, 10, 55, 7.5, 8.5), HB(13, 16, 52, -70, 26, 8, 45, 7, 8, { sfx: 'bighit' })] },
    nair: { anim: 'dn_bodySpin', dur: 38, hits: [HB(5, 9, 0, -50, 46, 11, 45, 6.5, 10.5), HB(10, 20, 0, -50, 40, 6, 45, 4, 7)] },
    fair: { anim: 'dn_skyBite', dur: 44, hits: [HB(11, 14, 52, -60, 28, 14, 40, 7.5, 14, { sfx: 'bighit' }), HB(11, 14, 44, -30, 22, 14, 285, 5, 11, { meteor: 1 })] },
    dair: { anim: 'dn_stompAir', dur: 44, land: 18, hits: [HB(13, 17, 0, -4, 30, 14, 270, 6, 12.5, { meteor: 1, sfx: 'bighit' })] },
  },
  mariachi: {
    dsmash: { anim: 'mr_guitarSweep', guitar: 1, dur: 48, chargeAt: 6, hits: [HB(10, 13, 52, -14, 26, 14, 28, 8, 15.5), HB(15, 18, -52, -14, 26, 13, 152, 8, 15.5)] },
    nair: { anim: 'mr_guitarSpin', guitar: 1, dur: 36, hits: [HB(5, 9, 0, -60, 44, 10, 45, 6, 10), HB(10, 20, 0, -60, 38, 6, 45, 4, 7)] },
    bair: { anim: 'mr_guitarBack', guitar: 1, dur: 34, hits: [HB(7, 10, -54, -55, 28, 13, 145, 7.5, 13.5, { sfx: 'bighit' })] },
    uair: { anim: 'mr_guitarArc', guitar: 1, dur: 32, hits: [HB(5, 10, 14, -115, 30, 9, 86, 6.5, 11)] },
    dair: { anim: 'mr_guitarDrop', guitar: 1, dur: 42, hits: [HB(12, 16, 10, -6, 28, 14, 270, 6, 12, { meteor: 1, sfx: 'bighit' })] },
  },
  nacho: {
    fair: { anim: 'bx_airOverhand', dur: 42, hits: [HB(10, 13, 44, -66, 25, 14, 40, 7.5, 14, { sfx: 'bighit' }), HB(10, 13, 40, -36, 22, 14, 285, 5, 11, { meteor: 1 })] },
    dair: { anim: 'bx_downPunch', dur: 40, hits: [HB(11, 15, 14, -10, 24, 13, 270, 6, 12, { meteor: 1, sfx: 'bighit' })] },
  },
  axo: {
    jab1: 'ax_paddle',
    utilt: { anim: 'ax_gillToss', dur: 28, hits: [HB(5, 7, 24, -84, 22, 8, 88, 6.5, 9.5), HB(7, 10, 6, -108, 24, 8, 92, 6.5, 9.5)] },
    dtilt: { anim: 'ax_mudSlap', dur: 22, hits: [HB(5, 8, 50, -8, 22, 7, 78, 5.5, 6.5, { col: '#a9def9' })] },
    // panzazo resbalando como en el agua
    dash: { anim: 'ax_bellySlide', dur: 38, hits: [HB(5, 14, 40, -20, 24, 2, 60, 3, 0, { rehit: 4, grp: 1 }), HB(15, 18, 44, -20, 26, 7, 40, 7, 7)] },
    fsmash: { anim: 'ax_bigSplash', dur: 48, chargeAt: 8, hits: [HB(15, 18, 56, -50, 28, 16, 38, 8.5, 17, { sfx: 'bighit' })] },
    usmash: { anim: 'ax_bubbleUp', dur: 46, chargeAt: 6, hits: [HB(11, 13, 16, -90, 26, 13, 88, 8.5, 16), HB(13, 18, 0, -130, 34, 15, 90, 8.5, 16, { vfx: 1, col: '#a9def9', sfx: 'bighit' })] },
    dsmash: { anim: 'ax_tailSweep', dur: 48, chargeAt: 6, hits: [HB(10, 13, 46, -12, 24, 14, 28, 8, 15.5, { vfx: 1 }), HB(12, 15, -46, -12, 24, 14, 152, 8, 15.5, { vfx: 1 })] },
    nair: { anim: 'ax_curl', dur: 36, hits: [HB(4, 8, 0, -45, 40, 10, 45, 6, 10), HB(9, 20, 0, -45, 34, 6, 45, 4, 7)] },
    fair: { anim: 'ax_flipperSlap', dur: 42, hits: [HB(11, 14, 44, -66, 26, 13, 40, 7.5, 13.5), HB(11, 14, 38, -34, 22, 13, 285, 5, 11, { meteor: 1 })] },
    bair: { anim: 'ax_tailBack', dur: 32, hits: [HB(6, 9, -46, -40, 26, 12, 145, 7.5, 13.5)] },
    uair: { anim: 'ax_flipperClap', dur: 30, hits: [HB(5, 9, 4, -114, 30, 9, 86, 6.5, 11)] },
    dair: { anim: 'ax_splashDown', dur: 42, hits: [HB(12, 16, 0, -10, 30, 13, 270, 6, 12, { meteor: 1, col: '#a9def9' })] },
  },
  puentin: {
    nair: { anim: 'to_chicuelina', dur: 36, hits: [HB(5, 9, 0, -60, 42, 10, 45, 6, 10), HB(10, 20, 0, -60, 36, 6, 45, 4, 7)] },
    bair: { anim: 'to_capoteBack', dur: 32, hits: [HB(6, 9, -50, -50, 26, 12, 145, 7.5, 13.5)] },
    // descabello: el estoque hacia abajo
    dair: { anim: 'to_descabello', estoque: 1, dur: 42, hits: [HB(12, 15, 6, -6, 18, 13, 270, 6, 12, { meteor: 1, effect: 'slash' })] },
  },
  chispa: {
    dtilt: { anim: 'cs_legPiston', dur: 22, hits: [HB(5, 8, 52, -10, 18, 7, 78, 5.5, 6.5, { effect: 'elec' })] },
    dash: { anim: 'cs_rocketDash', dur: 36, hits: [HB(6, 10, 34, -50, 26, 10, 55, 7.5, 8.5, { effect: 'elec' }), HB(11, 16, 34, -50, 22, 6, 60, 5, 5, { effect: 'elec' })] },
    usmash: { anim: 'cs_spring', dur: 46, chargeAt: 6, hits: [HB(11, 13, 10, -110, 28, 14, 88, 8.5, 16, { effect: 'elec' }), HB(13, 16, 0, -135, 32, 15, 90, 8.5, 16, { effect: 'elec', sfx: 'bighit', vfx: 1 })] },
    dsmash: { anim: 'cs_magnetPulse', dur: 46, chargeAt: 6, hits: [HB(10, 13, 46, -12, 24, 14, 28, 8, 15.5, { effect: 'elec' }), HB(10, 13, -46, -12, 24, 14, 152, 8, 15.5, { effect: 'elec' })] },
    // sierra: tres vueltas que muelen y una que suelta
    nair: { anim: 'cs_sawSpin', dur: 38, hits: [HB(4, 14, 0, -60, 40, 2, 45, 3, 0, { rehit: 3, grp: 1 }), HB(15, 17, 0, -60, 42, 6, 45, 6.5, 9)] },
    fair: { anim: 'cs_drillAir', dur: 42, hits: [HB(9, 16, 46, -62, 22, 1.5, 50, 2.5, 0, { rehit: 3, grp: 1, effect: 'elec' }), HB(17, 19, 50, -62, 25, 7, 40, 7, 12, { effect: 'elec' })] },
    bair: { anim: 'cs_backPiston', dur: 32, hits: [HB(6, 9, -46, -50, 24, 12, 145, 7.5, 13.5, { effect: 'elec' })] },
    uair: { anim: 'cs_antennaZap', dur: 30, hits: [HB(5, 9, 0, -118, 30, 9, 86, 6.5, 11, { effect: 'elec' })] },
    dair: { anim: 'cs_groundPound', dur: 42, hits: [HB(12, 16, 4, -6, 26, 13, 270, 6, 12, { meteor: 1 })] },
  },
  michi: {
    utilt: { anim: 'mc_swatUp', dur: 26, hits: [HB(4, 6, 24, -84, 22, 7, 88, 6, 9), HB(7, 10, 8, -108, 24, 8, 92, 6.5, 9.5)] },
    dtilt: { anim: 'mc_lowScratch', dur: 20, hits: [HB(4, 7, 46, -8, 18, 6, 80, 5, 6)] },
    // zarpazos corriendo, como gato con prisa
    dash: { anim: 'mc_zoomies', dur: 34, hits: [HB(5, 13, 38, -30, 24, 2, 65, 3, 0, { rehit: 4, grp: 1, effect: 'slash' }), HB(14, 17, 40, -30, 24, 6, 45, 7, 7, { effect: 'slash' })] },
    usmash: { anim: 'mc_arch', dur: 44, chargeAt: 6, hits: [HB(11, 13, 12, -92, 28, 13, 88, 8.5, 16), HB(13, 16, 0, -112, 32, 14, 90, 8.5, 16, { sfx: 'bighit' })] },
    dsmash: { anim: 'mc_splitScratch', dur: 44, chargeAt: 6, hits: [HB(9, 12, 46, -12, 22, 12, 28, 8, 15, { effect: 'slash' }), HB(13, 16, -46, -12, 22, 12, 152, 8, 15, { effect: 'slash' })] },
    nair: { anim: 'mc_flurry', dur: 34, hits: [HB(4, 16, 24, -58, 32, 2, 60, 2.5, 0, { rehit: 3, grp: 1, effect: 'slash' }), HB(17, 19, 26, -58, 32, 5, 45, 6.5, 8, { effect: 'slash' })] },
    fair: { anim: 'mc_pounceAir', dur: 40, hits: [HB(9, 12, 44, -50, 24, 12, 40, 7, 13), HB(9, 12, 38, -26, 20, 12, 285, 5, 10, { meteor: 1 })] },
    bair: { anim: 'mc_backSwipe', dur: 30, hits: [HB(5, 8, -44, -55, 22, 11, 145, 7.5, 13)] },
    uair: { anim: 'mc_scratchUp', dur: 30, hits: [HB(4, 10, 8, -112, 28, 2, 86, 3, 0, { rehit: 3, grp: 1 }), HB(11, 13, 8, -115, 30, 5, 88, 6.5, 11)] },
    dair: { anim: 'mc_pawDrop', dur: 40, hits: [HB(10, 14, 16, -10, 24, 12, 270, 6, 11.5, { meteor: 1 })] },
  },
  robes: {
    // golpe a la lona: la onda sale a los dos lados
    dsmash: { anim: 'wr_slam', dur: 52, chargeAt: 7, hits: [HB(12, 15, 48, -10, 26, 15, 28, 8.5, 15.5, { vfx: 1, sfx: 'bighit' }), HB(12, 15, -48, -10, 26, 14, 152, 8, 15.5, { vfx: 1 })] },
    fair: { anim: 'wr_airLariat', dur: 44, hits: [HB(11, 14, 50, -66, 28, 14, 40, 7.5, 14, { sfx: 'bighit' }), HB(11, 14, 40, -34, 22, 14, 285, 5, 11, { meteor: 1 })] },
    bair: { anim: 'wr_dropkickBack', dur: 36, land: 11, hits: [HB(7, 10, -50, -40, 28, 13, 145, 8, 13.5, { sfx: 'bighit' })] },
    uair: { anim: 'wr_bellyUp', dur: 32, hits: [HB(6, 10, -4, -104, 32, 10, 86, 6.5, 11)] },
    // sentón: cae sentado con todo el peso
    dair: { anim: 'wr_senton', dur: 46, land: 18, hits: [HB(12, 16, 0, -12, 32, 14, 270, 6.5, 12, { meteor: 1, vfx: 1, sfx: 'bighit' })] },
  },
  luchador: {
    ftilt: { anim: 'lx_bigBoot', dur: 28, hits: [HB(6, 9, 52, -70, 22, 9, 36, 6, 10)] },
    utilt: { anim: 'lx_euroUpper', dur: 28, hits: [HB(5, 7, 30, -82, 22, 8, 88, 6.5, 9.5), HB(7, 10, 10, -108, 24, 8, 92, 6.5, 9.5)] },
    // barrida a la rodilla: lo tumba
    dtilt: { anim: 'lx_chopBlock', dur: 26, hits: [HB(6, 9, 50, -10, 20, 6, 80, 4, 2, { trip: 1 })] },
    fsmash: 'lariat',
    usmash: { anim: 'lx_flipUp', dur: 48, chargeAt: 6, hits: [HB(11, 13, 24, -84, 26, 14, 88, 8.5, 16), HB(13, 16, 0, -116, 30, 15, 90, 8.5, 16, { sfx: 'bighit', vfx: 1 })] },
    dsmash: { anim: 'lx_kipUp', dur: 48, chargeAt: 6, hits: [HB(10, 13, 44, -20, 24, 14, 40, 8, 15.5), HB(10, 13, -44, -20, 24, 14, 140, 8, 15.5)] },
    nair: { anim: 'lx_crossbody', dur: 38, hits: [HB(5, 9, 0, -46, 44, 11, 45, 6.5, 10.5), HB(10, 20, 0, -46, 38, 6, 45, 4, 7)] },
    bair: { anim: 'lx_rearSpin', dur: 34, hits: [HB(7, 10, -48, -56, 24, 12, 145, 7.5, 13.5)] },
    uair: { anim: 'lx_headscissor', dur: 32, hits: [HB(5, 8, 16, -112, 28, 6, 86, 5, 6), HB(9, 12, -10, -112, 28, 7, 92, 6.5, 11)] },
  },
  pablo: {
    nair: { anim: 'nj_whirl', dur: 34, hits: [HB(4, 8, 0, -56, 40, 9, 45, 6, 10), HB(9, 18, 0, -56, 34, 5, 45, 4, 7)] },
    bair: { anim: 'nj_backCut', dur: 30, hits: [HB(5, 8, -46, -50, 24, 11, 145, 7.5, 13.5)] },
    // patada en picada: baja en diagonal y sale con el pie por delante
    dair: { anim: 'nj_diveKick', dur: 36, land: 12, dive: [4.5, 9], hits: [HB(10, 18, 34, -14, 22, 10, 300, 5.5, 10, { meteor: 1 })] },
  },
  chupa: {
    jab1: 'cb_rake1', jab2: 'cb_rake2',
    ftilt: { anim: 'cb_rake', dur: 28, hits: [HB(6, 9, 46, -48, 22, 9, 40, 6, 10)] },
    utilt: { anim: 'cb_clawUp', dur: 28, hits: [HB(5, 7, 30, -80, 22, 8, 88, 6.5, 9.5, { effect: 'slash' }), HB(7, 10, 8, -108, 24, 8, 92, 6.5, 9.5, { effect: 'slash' })] },
    // escarba: le avienta tierra a los pies
    dtilt: { anim: 'cb_dig', dur: 24, hits: [HB(5, 12, 44, -8, 20, 1.5, 70, 2.5, 0, { rehit: 3, grp: 1 }), HB(13, 15, 46, -8, 22, 4, 75, 5.5, 6)] },
    dash: { anim: 'cb_lunge', dur: 36, hits: [HB(6, 10, 40, -55, 24, 10, 55, 7.5, 8.5, { drain: 0.15 }), HB(11, 16, 40, -55, 20, 6, 60, 5, 5)] },
    usmash: { anim: 'cb_leapBite', dur: 46, chargeAt: 6, hits: [HB(11, 13, 18, -96, 26, 14, 88, 8.5, 16, { drain: 0.2 }), HB(13, 16, 0, -120, 30, 15, 90, 8.5, 16, { sfx: 'bighit' })] },
    // eriza las púas de la espalda: pegan a los dos lados
    dsmash: { anim: 'cb_quills', dur: 46, chargeAt: 6, hits: [HB(10, 13, 46, -16, 24, 14, 28, 8, 15.5, { vfx: 1, effect: 'slash' }), HB(10, 13, -46, -16, 24, 14, 152, 8, 15.5, { vfx: 1, effect: 'slash' })] },
    nair: { anim: 'cb_spinesOut', dur: 36, hits: [HB(4, 8, 0, -50, 42, 10, 45, 6, 10, { effect: 'slash' }), HB(9, 20, 0, -50, 36, 6, 45, 4, 7, { effect: 'slash' })] },
    fair: { anim: 'cb_biteAir', dur: 42, hits: [HB(11, 14, 46, -62, 26, 13, 40, 7.5, 13.5, { drain: 0.25 }), HB(11, 14, 40, -32, 22, 13, 285, 5, 11, { meteor: 1 })] },
    bair: { anim: 'cb_sting', dur: 32, hits: [HB(6, 9, -50, -44, 22, 12, 145, 7.5, 13.5, { effect: 'slash' })] },
    uair: { anim: 'cb_spineUp', dur: 30, hits: [HB(5, 9, -6, -112, 32, 9, 86, 6.5, 11, { vfx: 1, effect: 'slash' })] },
    dair: { anim: 'cb_stingDown', dur: 42, hits: [HB(12, 16, -6, -4, 22, 13, 270, 6, 12, { meteor: 1, effect: 'slash' })] },
  },
};

// el golpe propio pasa por el ritmo del personaje, como el genérico al que reemplaza
const _applyMoveKitSig = applyMoveKit;
applyMoveKit = function (id, base) {
  _applyMoveKitSig(id, base);
  const sig = SIG_MOVES[id], T = KIT_TEMPO[id];
  if (!sig) return;
  for (const k in sig) {
    const s = sig[k];
    if (typeof s === 'string') continue; // solo cambia cómo se ve
    const b = base[k] || {}, m = Object.assign({}, s, { hits: s.hits.map(h => Object.assign({}, h)) });
    for (const f of ['air', 'land', 'crouch', 'dashAtk', 'smash', 'chargeAt']) if (m[f] === undefined && b[f] !== undefined) m[f] = b[f];
    if (T) { retime(m, T.s, T.a, T.r); reforce(m, T.dmg, T.kb, T.rad); }
    base[k] = m;
  }
};
for (const id in SIG_MOVES) {
  const st = STYLE[id] = Object.assign({}, STYLE[id] || {});
  for (const k in SIG_MOVES[id]) { const s = SIG_MOVES[id][k]; st[k] = typeof s === 'string' ? s : s.anim; }
}
