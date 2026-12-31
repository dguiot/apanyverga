'use strict';
// ============================================================
//  FPS: TEXTURAS REALISTAS HECHAS EN EL NAVEGADOR
//  Cada material trae color, relieve (mapa normal) y rugosidad, en mosaico sin costuras: pasto, tierra,
//  roca, grava, concreto, aplanado, ladrillo, adoquín, lámina acanalada, madera, corteza, costal y agua.
//  Se generan una vez con ruido fractal y celular de periodo entero (por eso no se nota la unión) y se
//  reutilizan en todo el mapa. No se descarga ninguna imagen: el juego sigue siendo un solo archivo.
// ============================================================
const FPSTex = {
  cache: new Map(), mats: new Map(),
  hash(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  // ruido de valor con periodo (px, py celdas): el borde derecho empata con el izquierdo
  value(x, y, px, py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = this.hash(x0, y0, s), b = this.hash(x1, y0, s), c = this.hash(x0, y1, s), d = this.hash(x1, y1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  // fractal: u, v en [0, 1); bx, by = celdas de la primera octava (estirar uno da vetas)
  fbm(u, v, bx, by, oct, s, gain = .5) {
    let sum = 0, amp = .5, norm = 0, px = bx, py = by;
    for (let o = 0; o < oct; o++) { sum += amp * this.value(u * px, v * py, px, py, s + o * 31); norm += amp; amp *= gain; px *= 2; py *= 2; }
    return sum / norm;
  },
  // celular: distancia al punto más cercano (f1), al segundo (f2) y un número estable por celda
  cell(u, v, px, py, s, out) {
    const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, wx = ((cx % px) + px) % px, wy = ((cy % py) + py) % py;
      const dx = cx + this.hash(wx, wy, s) - x, dy = cy + this.hash(wx, wy, s + 7) - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; id = this.hash(wx, wy, s + 13); } else if (d < f2) f2 = d;
    }
    out.f1 = f1; out.f2 = f2; out.id = id; return out;
  },
  mix(a, b, t) { return a + (b - a) * t; },
  smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  // color de diseño (sRGB) → lineal, que es como se mezcla la luz; al final se vuelve a codificar
  rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(c => Math.pow(c / 255, 2.2)); },
  // Recetas: cada una llena, por pixel, color (r,g,b en 0-1), altura (h), rugosidad (ro), metal (me) y oclusión (ao)
  RECIPES: {
    grass(u, v, o, T) {
      const clump = T.fbm(u, v, 6, 6, 4, 11), dry = T.fbm(u, v, 3, 3, 3, 23), blade = T.fbm(u, v, 96, 24, 2, 37), fine = T.fbm(u, v, 48, 48, 3, 41);
      const g = T.rgb('#3f5a24'), y = T.rgb('#7b7334'), d = T.rgb('#24331a'), l = T.rgb('#6d8a3a');
      const t = T.smooth(.35, .75, dry), shade = T.smooth(.25, .8, blade * .6 + fine * .4);
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(T.mix(T.mix(g[k], l[k], clump), y[k], t * .7), d[k], (1 - shade) * .55);
      o.h = blade * .7 + clump * .3; o.ro = .9 + (1 - shade) * .08; o.ao = .75 + shade * .25;
    },
    dirt(u, v, o, T, C) {
      const n = T.fbm(u, v, 5, 5, 5, 51), m = T.fbm(u, v, 24, 24, 3, 53), c = T.cell(u, v, 22, 22, 57, C), peb = T.smooth(.42, .2, c.f1) * (c.id > .45 ? 1 : 0);
      const a = T.rgb('#5e4630'), b = T.rgb('#8a6c48'), dk = T.rgb('#3c2c1d'), st = T.rgb('#9b917f');
      for (let k = 0; k < 3; k++) { o.c[k] = T.mix(T.mix(a[k], b[k], n), dk[k], T.smooth(.55, .8, m) * .5); o.c[k] = T.mix(o.c[k], st[k] * (.75 + c.id * .4), peb * .85); }
      o.h = n * .45 + m * .2 + peb * .5; o.ro = .92 - peb * .2; o.ao = .7 + n * .3;
    },
    rock(u, v, o, T, C) {
      // estratos ondulados, grietas finas y escasas, liquen en manchas: nada de losas
      const warp = T.fbm(u, v, 3, 3, 4, 61), strata = .5 + .5 * Math.sin((v * 5 + warp * 2.6) * Math.PI * 2), n = T.fbm(u, v, 6, 6, 6, 63), big = T.fbm(u, v, 2, 2, 3, 64);
      const c = T.cell(u + warp * .08, v + warp * .05, 5, 4, 67, C), crack = T.smooth(.035, 0, c.f2 - c.f1) * T.smooth(.45, .6, T.fbm(u, v, 4, 4, 3, 66)), lich = T.smooth(.68, .8, T.fbm(u, v, 8, 8, 4, 69));
      const a = T.rgb('#625d55'), b = T.rgb('#8d857a'), dk = T.rgb('#2f2c28'), li = T.rgb('#7d7d4a');
      for (let k = 0; k < 3; k++) { o.c[k] = T.mix(a[k], b[k], n * .6 + strata * .25 + big * .15); o.c[k] = T.mix(T.mix(o.c[k], dk[k], crack * .85), li[k], lich * .5); }
      o.h = n * .6 + strata * .25 + big * .15 - crack * .35; o.ro = .8 + crack * .12 - lich * .04; o.ao = .65 + n * .25 + (1 - crack) * .1;
    },
    gravel(u, v, o, T, C) {
      const c = T.cell(u, v, 34, 34, 71, C), stone = T.smooth(.5, .18, c.f1), n = T.fbm(u, v, 16, 16, 3, 73);
      const base = T.rgb('#6b6156'), s = .55 + c.id * .55;
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(base[k] * .6, base[k] * s * 1.25, stone) * (.85 + n * .3);
      o.h = stone * .8 + n * .2; o.ro = .88 - stone * .1; o.ao = .45 + stone * .55;
    },
    concrete(u, v, o, T) {
      const n = T.fbm(u, v, 4, 4, 5, 81), stain = T.smooth(.55, .85, T.fbm(u, v, 3, 7, 4, 83)), pores = T.hash(Math.floor(u * 512), Math.floor(v * 512), 85) > .985 ? 1 : 0, grain = T.fbm(u, v, 64, 64, 2, 87);
      const a = T.rgb('#9d9a94'), dk = T.rgb('#6f6c66');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(a[k] * (.9 + n * .2), dk[k], stain * .45) * (1 - pores * .35) * (.96 + grain * .08);
      o.h = n * .3 + grain * .3 - pores * .4; o.ro = .86 + stain * .06; o.ao = 1 - pores * .5;
    },
    plaster(u, v, o, T) {
      const stucco = T.fbm(u, v, 40, 40, 3, 91), n = T.fbm(u, v, 3, 3, 4, 93), drip = T.smooth(.62, .85, T.fbm(u, v, 6, 3, 5, 95)) * .7;
      for (let k = 0; k < 3; k++) o.c[k] = (.88 + n * .1 + stucco * .05) * (1 - drip * .22) * [1, .985, .955][k];
      o.h = stucco * .8 + n * .2; o.ro = .9; o.ao = .92 + stucco * .08;
    },
    brick(u, v, o, T) {
      const rows = 10, cols = 4, y = v * rows, row = Math.floor(y), x = u * cols + (row % 2) * .5, col = Math.floor(x), bx = x - col, by = y - row;
      const id = T.hash(((col % cols) + cols) % cols, row, 101), mortar = Math.min(T.smooth(0, .045, bx), T.smooth(1, .955, bx), T.smooth(0, .09, by), T.smooth(1, .91, by));
      const n = T.fbm(u, v, 32, 32, 3, 103), chip = T.smooth(.72, .8, T.fbm(u, v, 16, 16, 3, 105)), soot = T.smooth(.5, .9, T.fbm(u, v, 3, 3, 3, 107));
      const a = T.rgb('#8a3f2c'), b = T.rgb('#a85a3d'), c = T.rgb('#6a3326'), m = T.rgb('#a8a297');
      for (let k = 0; k < 3; k++) { const bc = id < .33 ? a[k] : id < .66 ? b[k] : c[k]; o.c[k] = T.mix(m[k] * (.85 + n * .2), bc * (.85 + n * .3) * (1 - chip * .15), mortar) * (1 - soot * .25); }
      o.h = mortar * (.75 + n * .25) - chip * mortar * .2; o.ro = .88 + (1 - mortar) * .06; o.ao = .55 + mortar * .45;
    },
    pavers(u, v, o, T) {
      const n4 = 4, x = u * n4, row = Math.floor(v * n4), sx = x + (row % 2) * .5, col = Math.floor(sx), fx = sx - col, fy = v * n4 - row;
      const id = T.hash(((col % n4) + n4) % n4, row, 111), edge = Math.min(T.smooth(0, .05, fx), T.smooth(1, .95, fx), T.smooth(0, .05, fy), T.smooth(1, .95, fy));
      const n = T.fbm(u, v, 24, 24, 4, 113), moss = T.smooth(.3, 0, edge) * T.smooth(.5, .75, T.fbm(u, v, 8, 8, 3, 115));
      const a = T.rgb('#a09a8e'), b = T.rgb('#8b8478'), gap = T.rgb('#3b3a33'), mo = T.rgb('#4f5a2e');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(T.mix(gap[k], T.mix(a[k], b[k], id) * (.9 + n * .2), edge), mo[k], moss * .6);
      o.h = edge * (.8 + n * .2); o.ro = .82 + (1 - edge) * .12; o.ao = .5 + edge * .5;
    },
    metal(u, v, o, T) {
      const rib = .5 + .5 * Math.cos(u * Math.PI * 2 * 10), streak = T.fbm(u, v, 24, 2, 4, 121), rust = T.smooth(.62, .82, T.fbm(u, v, 6, 3, 4, 123) + (1 - v) * .1), n = T.fbm(u, v, 32, 32, 2, 125);
      const r = T.rgb('#6b3a1e');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix((.78 + n * .1) * (1 - streak * .18) * (.92 + rib * .08), r[k], rust * .7);
      o.h = rib; o.ro = .5 + rust * .4 + streak * .1; o.me = .35 * (1 - rust); o.ao = .75 + rib * .25;
    },
    wood(u, v, o, T) {
      const planks = 5, x = u * planks, p = Math.floor(x), fx = x - p, id = T.hash(p % planks, 0, 131), warp = T.fbm(u, v, 4, 8, 3, 133 + p);
      const grain = .5 + .5 * Math.sin((fx * 6 + warp * 5 + id * 9) * Math.PI * 2), gap = Math.min(T.smooth(0, .04, fx), T.smooth(1, .96, fx)), knot = T.smooth(.86, .95, T.fbm(u, v, 8, 4, 3, 137 + p));
      const a = T.rgb('#7a5a3a'), b = T.rgb('#a3805a'), dk = T.rgb('#3e2b1b');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(dk[k], T.mix(a[k], b[k], grain * .6 + id * .4) * (1 - knot * .4), gap);
      o.h = gap * (.7 + grain * .2) - knot * .1; o.ro = .78 + (1 - gap) * .15; o.ao = .5 + gap * .5;
    },
    bark(u, v, o, T, C) {
      // corteza: fisuras verticales largas y placas angostas entre ellas
      const warp = T.fbm(u, v, 3, 1, 4, 140), fis = Math.abs(Math.sin((u * 9 + warp * 1.6) * Math.PI)), c = T.cell(u, v, 9, 2, 141, C);
      const ridge = T.smooth(.04, .5, fis) * (.7 + .3 * T.smooth(0, .2, c.f2 - c.f1)), n = T.fbm(u, v, 16, 4, 4, 143), moss = T.smooth(.62, .78, T.fbm(u, v, 4, 4, 3, 145));
      const a = T.rgb('#4a3b2e'), b = T.rgb('#6e5f50'), dk = T.rgb('#211812'), m = T.rgb('#4b5a2c');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(T.mix(dk[k], T.mix(a[k], b[k], n), ridge), m[k], moss * .5);
      o.h = ridge * .8 + n * .2; o.ro = .94; o.ao = .4 + ridge * .6;
    },
    fabric(u, v, o, T) {
      const w = .5 + .25 * (Math.sin(u * Math.PI * 2 * 96) + Math.sin(v * Math.PI * 2 * 96)), n = T.fbm(u, v, 6, 6, 4, 151), dirt = T.smooth(.55, .85, T.fbm(u, v, 4, 4, 3, 153));
      const a = T.rgb('#a8946a'), d = T.rgb('#5e5139');
      for (let k = 0; k < 3; k++) o.c[k] = T.mix(a[k] * (.9 + n * .15) * (.9 + w * .1), d[k], dirt * .5);
      o.h = w * .7 + n * .3; o.ro = .96; o.ao = .8 + w * .2;
    },
    // tela de uniforme (sarga diagonal) en tono neutro: el material le pone el color de cada personaje
    cloth(u, v, o, T) {
      const twill = .5 + .5 * Math.sin((u + v) * Math.PI * 2 * 64), weave = .5 + .5 * Math.sin(u * Math.PI * 2 * 128) * Math.sin(v * Math.PI * 2 * 128), n = T.fbm(u, v, 4, 4, 4, 171), wear = T.smooth(.6, .85, T.fbm(u, v, 6, 6, 3, 173));
      for (let k = 0; k < 3; k++) o.c[k] = (.62 + n * .12 + twill * .05) * (1 + wear * .18);
      o.h = twill * .55 + weave * .3 + n * .15; o.ro = .92 - wear * .05; o.ao = .85 + twill * .15;
    },
    // cuero de botas y guantes: poro fino y arrugas
    leather(u, v, o, T, C) {
      const c = T.cell(u, v, 60, 60, 181, C), pore = T.smooth(.0, .35, c.f1), crease = T.smooth(.55, .75, T.fbm(u, v, 3, 9, 4, 183)), n = T.fbm(u, v, 8, 8, 3, 185);
      for (let k = 0; k < 3; k++) o.c[k] = (.5 + n * .12) * (1 - crease * .25) * (.95 + pore * .05);
      o.h = pore * .5 + (1 - crease) * .5; o.ro = .62 + crease * .2; o.ao = .8 + pore * .2;
    },
    water(u, v, o, T) {
      o.h = T.fbm(u, v, 6, 6, 4, 161) * .6 + T.fbm(u, v, 18, 18, 2, 163) * .4; o.c[0] = o.c[1] = o.c[2] = .5; o.ro = .05;
    },
  },
  // normal más marcado = relieve más profundo
  STRENGTH: { grass: 2.2, dirt: 3.5, rock: 5, gravel: 4.5, concrete: 1.6, plaster: 1.4, brick: 4, pavers: 4, metal: 3, wood: 2.4, bark: 6, fabric: 2.5, cloth: 1.8, leather: 2.2, water: 3 },
  // Genera (o devuelve de caché) {map, normalMap, ormMap} de un tipo
  // Generación por partes: filas hasta agotar el presupuesto (ms). Así se preparan en segundo plano después de
  // cargar el juego y entrar al FPS no congela la pantalla (ni corta la voz y la cámara en línea).
  jobs: new Map(),
  job(kind, size) {
    const key = kind + ':' + size; if (this.jobs.has(key)) return this.jobs.get(key); const n = size;
    const j = { key, kind, n, y: 0, recipe: this.RECIPES[kind] || this.RECIPES.concrete, H: new Float32Array(n * n), col: new Uint8Array(n * n * 4), orm: new Uint8Array(n * n * 4), o: { c: [0, 0, 0], h: 0, ro: .8, me: 0, ao: 1 }, C: {} };
    this.jobs.set(key, j); return j;
  },
  step(j, budget) {
    const t0 = performance.now(), { n, recipe, H, col, orm, o, C } = j;
    while (j.y < n) {
      const y = j.y++;
      for (let x = 0; x < n; x++) {
        o.me = 0; o.ao = 1; recipe((x + .5) / n, (y + .5) / n, o, this, C);
        const i = y * n + x, q = i * 4; H[i] = o.h;
        for (let k = 0; k < 3; k++) col[q + k] = Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, o.c[k]), 1 / 2.2) * 255)));
        col[q + 3] = 255; orm[q] = Math.round(Math.max(0, Math.min(1, o.ao)) * 255); orm[q + 1] = Math.round(Math.max(.02, Math.min(1, o.ro)) * 255); orm[q + 2] = Math.round(Math.max(0, Math.min(1, o.me)) * 255); orm[q + 3] = 255;
      }
      if (performance.now() - t0 > budget) return false;
    }
    return true;
  },
  finish(j) {
    const T = KartGL, { n, H, col, orm, kind } = j, nrm = new Uint8Array(n * n * 4);
    // relieve → normal (diferencias centrales con vuelta en los bordes)
    const s = (this.STRENGTH[kind] || 2.5) * n / 512;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const l = H[y * n + (x - 1 + n) % n], r = H[y * n + (x + 1) % n], t = H[((y - 1 + n) % n) * n + x], b = H[((y + 1) % n) * n + x];
      let nx = (l - r) * s, ny = (t - b) * s, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const q = (y * n + x) * 4; nrm[q] = Math.round((nx * .5 + .5) * 255); nrm[q + 1] = Math.round((ny * .5 + .5) * 255); nrm[q + 2] = Math.round((nz * .5 + .5) * 255); nrm[q + 3] = 255;
    }
    const tex = (data, srgb) => { const t = new T.DataTexture(data, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = IS_XBOX ? 2 : 8; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t; };
    const set = { map: tex(col, true), normalMap: tex(nrm, false), ormMap: tex(orm, false), kind };
    this.jobs.delete(j.key); this.cache.set(j.key, set); return set;
  },
  // Genera (o devuelve de caché) {map, normalMap, ormMap}; si ya iba a medias en segundo plano, solo termina
  get(kind, size = 512) {
    const key = kind + ':' + size; if (this.cache.has(key)) return this.cache.get(key);
    const j = this.job(kind, size); this.step(j, Infinity); return this.finish(j);
  },
  // en segundo plano: pedazos de 6 ms entre cuadros hasta tener todas las texturas del FPS
  warm() {
    if (this.warming || typeof KartGL === 'undefined') return; this.warming = true;
    const kinds = Object.keys(this.RECIPES), next = () => {
      const kind = kinds.find(k => !this.cache.has(k + ':512')); if (!kind) { this.warming = false; return; }
      const j = this.job(kind, 512); if (this.step(j, 6)) this.finish(j);
      setTimeout(next, 16);
    };
    setTimeout(next, 16);
  },
  // Material físico con los tres mapas; color tiñe la textura (aplanado de color, lámina pintada)
  material(kind, o = {}) {
    const key = kind + ':' + JSON.stringify(o); if (this.mats.has(key)) return this.mats.get(key);
    const T = KartGL, t0 = this.get(kind, o.size || 512), t = { ...t0 };
    // mosaico por material: clon que comparte la imagen (una sola subida a la GPU) con su propia repetición
    if (o.repeat) for (const k of ['map', 'normalMap', 'ormMap']) { t[k] = t0[k].clone(); t[k].repeat.set(...o.repeat); t[k].needsUpdate = true; }
    const m = new T.MeshStandardMaterial({
      color: o.color || '#ffffff', map: t.map, normalMap: t.normalMap, normalScale: new T.Vector2(o.normal ?? 1, o.normal ?? 1),
      roughnessMap: t.ormMap, roughness: o.roughness ?? 1, metalnessMap: t.ormMap, metalness: o.metalness ?? 1, vertexColors: !!o.vertexColors,
      side: o.side ?? T.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1,
    });
    m.userData.fpsReal = kind; this.mats.set(key, m); return m;
  },
  // al salir del FPS: se libera la memoria de la GPU pero se conservan los datos (la siguiente partida no regenera nada)
  release() {
    for (const s of this.cache.values()) for (const k of ['map', 'normalMap', 'ormMap']) s[k].dispose();
    for (const m of this.mats.values()) { for (const k of ['map', 'normalMap', 'roughnessMap']) m[k]?.dispose(); m.dispose(); }
  },
};
// se preparan solas un par de segundos después de cargar (antes de que alguien entre al FPS)
setTimeout(() => FPSTex.warm(), 2000);
