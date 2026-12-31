'use strict';
// ============================================================
//  FPS: NATURALEZA REALISTA
//  · Suelo: pasto, tierra, roca y grava mezclados por vértice (pendiente, caminos, orilla del río, manchas)
//    y leídos en mosaico doble para que no se note la repetición; la roca se proyecta en tres ejes para no
//    estirarse en las laderas.
//  · Árboles: pinos (ramas en pisos que cuelgan) y frondosos (copa de racimos de hojas), con corteza,
//    ramas, hojas que se mecen con el viento y sombra recortada por las hojas. Cada especie tiene varias
//    variantes instanciadas: cientos de árboles cuestan pocas llamadas de dibujo.
//  · Pasto: un campo de matas de hojas reales alrededor de la cámara (la GPU las acomoda sobre el terreno
//    y las repite al caminar), con viento y color que varía; nunca sobre caminos, río ni edificios.
//  · Agua: dos capas de oleaje que se mueven en sentidos distintos y reflejan el cielo.
//  Todo es presentación: la colisión y las balas siguen usando FPSWorld.
// ============================================================
const FPSNature = {
  time: { value: 0 }, grassUniforms: null,
  // ---------- suelo ----------
  terrainMaterial(lite) {
    const T = KartGL, g = FPSTex.get('grass'), d = FPSTex.get('dirt'), r = FPSTex.get('rock'), v = FPSTex.get('gravel');
    const m = new T.MeshStandardMaterial({ map: lite ? null : g.map, normalMap: g.normalMap, normalScale: new T.Vector2(1.1, 1.1), roughness: 1, metalness: 0, vertexColors: true });
    m.userData.fpsReal = 'terrain'; m.customProgramCacheKey = () => 'fps-terrain:' + (lite ? 1 : 0);
    if (lite) return m; // equipos lentos: una textura de pasto teñida por los colores del vértice
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tGA: { value: g.map }, tGN: { value: g.normalMap }, tDA: { value: d.map }, tDN: { value: d.normalMap }, tRA: { value: r.map }, tRN: { value: r.normalMap }, tVA: { value: v.map }, tVN: { value: v.normalMap } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat;varying vec4 vSplat;varying vec3 vWp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat=splat;vWp=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tGA,tGN,tDA,tDN,tRA,tRN,tVA,tVN;varying vec4 vSplat;varying vec3 vWp;
float tnH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tnN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tnH(i),tnH(i+vec2(1,0)),f.x),mix(tnH(i+vec2(0,1)),tnH(i+1.),f.x),f.y);}
vec4 tile2(sampler2D t,vec2 uv,float k){return mix(texture2D(t,uv),texture2D(t,mat2(.8,-.6,.6,.8)*uv*.43+.31),k);}
vec4 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}`)
        .replace('#include <map_fragment>', `vec3 tWN=normalize((vec4(vNormal,0.)*viewMatrix).xyz);vec3 tw=pow(abs(tWN),vec3(4.));tw/=dot(tw,vec3(1.));
float tk=smoothstep(.25,.75,tnN(vWp.xz*.045)+tnN(vWp.xz*.13)*.35-.15);
vec4 sw=vSplat/max(1e-4,dot(vSplat,vec4(1.)));vec2 u0=vWp.xz;
diffuseColor.rgb*=tile2(tGA,u0/2.6,tk).rgb*sw.x+tile2(tDA,u0/2.3,tk).rgb*sw.y+tri(tRA,vWp/4.,tw).rgb*sw.z+tile2(tVA,u0/1.6,tk).rgb*sw.w;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*(sw.x*.95+sw.y*.9+sw.z*.8+sw.w*.86);')
        .replace('#include <normal_fragment_maps>', `vec3 mapN=(tile2(tGN,u0/2.6,tk).xyz*sw.x+tile2(tDN,u0/2.3,tk).xyz*sw.y+tri(tRN,vWp/4.,tw).xyz*sw.z+tile2(tVN,u0/1.6,tk).xyz*sw.w)*2.-1.;
mapN.xy*=normalScale;normal=normalize(tbn*mapN);`);
    };
    return m;
  },
  // pesos por vértice: [pasto, tierra, roca, grava] y un tinte grande (pasto seco / verde / oscuro)
  splat(x, z, h, slope, river, path) {
    const s = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const n1 = Math.sin(x * .021 + Math.sin(z * .017) * 1.6) * Math.cos(z * .019 - Math.sin(x * .013) * 1.4), n2 = Math.sin(x * .093 + z * .061) * Math.cos(z * .087 - x * .049);
    const rock = Math.max(s(.55, .85, slope), s(30, 40, h) * .4), track = 1 - s(4.4, 6.6, path + n2 * .6), bank = 1 - s(12.5, 16.5, river + n2), patch = s(.55, .85, n2 * .6 + n1 * .5) * .45;
    let dirt = Math.max(track, patch) * (1 - rock), gravel = bank * (1 - rock) * (1 - track * .5), grass = Math.max(0, 1 - rock - dirt - gravel);
    const sum = grass + dirt + rock + gravel || 1; grass /= sum; dirt /= sum; gravel /= sum; const rk = rock / sum;
    const tint = [1 + n1 * .06 + s(.3, .9, n1) * .08, 1 + n1 * .03, 1 - s(.3, .9, n1) * .12]; // manchas secas amarillentas / verdes
    return { w: [grass, dirt, rk, gravel], tint };
  },
  // ---------- hojas: texturas pintadas una vez (racimo de hojas y rama de pino), con transparencia ----------
  leafTexture(kind) {
    const key = 'fps-leaf:' + kind, cache = KartModels.textures || (KartModels.textures = new Map()); if (cache.has(key)) return cache.get(key);
    const T = KartGL, n = 256, cv = mkCanvas(n, n), c = cv.getContext('2d'), rng = srand(kind === 'needle' ? 811 : kind === 'bush' ? 517 : 733);
    if (kind === 'needle') {
      // rama de pino: eje de izquierda (tronco) a derecha (punta), agujas a los dos lados apuntando hacia la punta
      c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, n / 2); c.quadraticCurveTo(n * .5, n * .52, n, n * .47); c.stroke();
      for (let i = 0; i < 900; i++) {
        const t = rng(), x = t * n, y = n / 2 + (rng() - .5) * 8, len = (18 + rng() * 22) * (1 - t * .45), side = rng() < .5 ? -1 : 1, a = side * (.55 + rng() * .7);
        c.strokeStyle = ['#1e3517', '#26401b', '#2f4b20', '#3b5a27', '#22391a'][Math.floor(rng() * 5)]; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len * .5 + len * .25, y + Math.sin(a) * len); c.stroke();
      }
    } else {
      // racimo: ramitas y hojas ovaladas de varios verdes (las de afuera más claras), dentro de un círculo
      c.strokeStyle = '#3b2c1c'; c.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(n / 2, n); c.quadraticCurveTo(n / 2 + (rng() - .5) * 60, n * .6, n * (.2 + rng() * .6), n * (.15 + rng() * .4)); c.stroke(); }
      const greens = kind === 'bush' ? ['#2b3f1a', '#36501f', '#425f25', '#4e6c2b', '#5b7731'] : ['#2a4119', '#35501f', '#41602a', '#4d6e2e', '#5d7d35', '#6c8a3a'];
      for (let i = 0; i < 330; i++) {
        const a0 = rng() * TAU, rr = Math.sqrt(rng()) * n * .44, x = n / 2 + Math.cos(a0) * rr, y = n / 2 + Math.sin(a0) * rr, s = 6 + rng() * 7;
        c.save(); c.translate(x, y); c.rotate(rng() * TAU); c.fillStyle = greens[Math.min(greens.length - 1, Math.floor(rng() * greens.length * (.6 + rr / n)))];
        c.beginPath(); c.ellipse(0, 0, s, s * .5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(15,25,8,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s, 0); c.stroke(); c.restore();
      }
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
  },
  foliageMaterial(kind) {
    const T = KartGL, m = new T.MeshStandardMaterial({ map: this.leafTexture(kind), alphaTest: .45, side: T.DoubleSide, roughness: .82, metalness: 0 });
    m.userData.fpsReal = 'foliage'; m.customProgramCacheKey = () => 'fps-foliage';
    const time = this.time;
    // viento: la copa se mece (más arriba, más) y cada hoja tiembla un poco
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float wph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;
#else
float wph=0.;
#endif
float wk=max(0.,transformed.y-.25);transformed.x+=sin(uTime*1.1+wph)*.035*wk;transformed.z+=sin(uTime*.9+wph*1.3)*.025*wk;
transformed+=normal*sin(uTime*4.3+position.x*5.+position.z*4.)*.012;`);
    };
    return m;
  },
  // tarjeta de hojas con normales que salen del centro de la copa: luz suave de volumen, no de plano
  card(list, pos, size, rot, center, uvRect) {
    const T = KartGL, g = new T.PlaneGeometry(size[0], size[1]); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot))); g.translate(...pos);
    const p = g.attributes.position, nrm = g.attributes.normal, v = new T.Vector3(), out = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); out.copy(v).sub(center).normalize(); out.y += .35; out.normalize(); nrm.setXYZ(i, out.x, out.y, out.z); }
    if (uvRect) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uvRect[0] + uv.getX(i) * uvRect[2], uvRect[1] + uv.getY(i) * uvRect[3]); }
    list.push(g);
  },
  // tronco o rama: cilindro que se adelgaza, con la corteza bien orientada
  limb(list, a, b, r0, r1, seg = 7) {
    const T = KartGL, A = new T.Vector3(...a), B = new T.Vector3(...b), len = A.distanceTo(B), g = new T.CylinderGeometry(r1, r0, len, seg, Math.max(1, Math.round(len / 1.5)), true);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * len / 2.2);
    g.translate(0, len / 2, 0); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q); g.translate(A.x, A.y, A.z); list.push(g);
  },
  // Un árbol de 12 m en el origen: {wood, leaves} geometrías listas para instanciar
  treeVariant(species, seed) {
    const T = KartGL, rng = srand(seed), wood = [], leaves = [], H = 12;
    if (species === 'pine') {
      const top = H, base = H * (.22 + rng() * .08); this.limb(wood, [0, -.3, 0], [0, top, 0], .32, .04, 8);
      const center = new T.Vector3(0, H * .55, 0);
      for (let y = base; y < top - .4; y += .55 + rng() * .25) {
        const t = (y - base) / (top - base), len = (1 - t) * 3.4 + .55, count = 5 + Math.round((1 - t) * 4), droop = .28 + t * .2, rot0 = rng() * TAU;
        for (let i = 0; i < count; i++) {
          const a = rot0 + i * TAU / count + (rng() - .5) * .4, dx = Math.cos(a), dz = Math.sin(a), mid = [dx * len * .5, y - Math.sin(droop) * len * .5, dz * len * .5];
          // dos tarjetas cruzadas a lo largo de la rama (se ve de lado y desde abajo)
          for (const roll of [0, Math.PI / 2]) this.card(leaves, mid, [len, .9 + (1 - t) * .5], [roll, -a, -droop], center);
        }
      }
      this.card(leaves, [0, top - .3, 0], [.6, 1.4], [0, rng() * 3, 0], center); this.card(leaves, [0, top - .3, 0], [.6, 1.4], [0, rng() * 3 + 1.57, 0], center);
      return { wood, leaves, kind: 'needle' };
    }
    // frondoso: tronco que se abre en 4-6 ramas y copa ovalada de racimos
    const split = H * (.36 + rng() * .1), crownY = H * .66, rx = H * (.26 + rng() * .06), ry = H * (.24 + rng() * .05), center = new T.Vector3(0, crownY, 0);
    this.limb(wood, [0, -.3, 0], [(rng() - .5) * .4, split, (rng() - .5) * .4], .36, .26, 8);
    const nb = 4 + Math.floor(rng() * 3);
    for (let i = 0; i < nb; i++) {
      const a = i * TAU / nb + rng() * .6, r = rx * (.55 + rng() * .35), end = [Math.cos(a) * r, crownY + (rng() - .2) * ry * .8, Math.sin(a) * r];
      this.limb(wood, [0, split - .2, 0], end, .2, .06, 6);
      const tip = [end[0] * 1.25, end[1] + ry * .3, end[2] * 1.25]; this.limb(wood, end, tip, .07, .025, 5);
    }
    for (let i = 0; i < 46; i++) {
      // racimos sobre la superficie de la copa (algunos adentro para que no se vea hueca)
      const u = rng() * TAU, v = Math.acos(rng() * 1.6 - .6), k = .65 + rng() * .4;
      const pos = [Math.sin(v) * Math.cos(u) * rx * k, crownY + Math.cos(v) * ry * k, Math.sin(v) * Math.sin(u) * rx * k], s = 2.2 + rng() * 1.3;
      this.card(leaves, pos, [s, s], [rng() * TAU, rng() * TAU, rng() * TAU], center);
    }
    return { wood, leaves, kind: 'leaf' };
  },
  trees(view, list) {
    const T = KartGL, scene = view.scene, bark = FPSTex.material('bark', { repeat: [1, 1], normal: 1.2 }), mats = { leaf: this.foliageMaterial('leaf'), needle: this.foliageMaterial('needle') };
    const variants = [...[0, 1, 2].map(i => this.treeVariant('pine', 401 + i * 17)), ...[0, 1, 2].map(i => this.treeVariant('oak', 503 + i * 23))];
    const merged = variants.map(v => { const w = T.mergeGeometries(v.wood, false), l = T.mergeGeometries(v.leaves, false); v.wood.forEach(g => g.dispose()); v.leaves.forEach(g => g.dispose()); return { wood: w, leaves: l, kind: v.kind }; });
    const groups = merged.map(() => []), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const tree of list) { const rng = srand(900 + tree.seed), pine = rng() < .45, idx = (pine ? 0 : 3) + Math.floor(rng() * 3); groups[idx].push({ tree, yaw: rng() * TAU, k: tree.h / 12 * (.9 + rng() * .2) }); }
    groups.forEach((g, i) => {
      if (!g.length) { merged[i].wood.dispose(); merged[i].leaves.dispose(); return; }
      const wood = new T.InstancedMesh(merged[i].wood, bark, g.length), leaves = new T.InstancedMesh(merged[i].leaves, mats[merged[i].kind], g.length);
      g.forEach((e, j) => { q.setFromAxisAngle(up, e.yaw); m4.compose(new T.Vector3(e.tree.x, e.tree.y, e.tree.z), q, new T.Vector3(Math.max(e.k, .95), e.k, Math.max(e.k, .95))); wood.setMatrixAt(j, m4); leaves.setMatrixAt(j, m4); });
      for (const mesh of [wood, leaves]) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingSphere(); scene.add(mesh); view.owned.push(mesh.geometry); }
      leaves.userData.noAO = true; leaves.name = 'fps-tree-leaves'; wood.name = 'fps-tree-wood';
    });
    return merged.length;
  },
  // arbustos: racimos bajos instanciados (sin colisión: no deben parecer cobertura)
  bushes(view, spots) {
    const T = KartGL, list = [], rng = srand(611), center = new T.Vector3(0, .55, 0);
    for (let i = 0; i < 16; i++) { const u = rng() * TAU, r = rng() * .55; this.card(list, [Math.cos(u) * r, .35 + rng() * .45, Math.sin(u) * r], [1.1 + rng() * .5, 1 + rng() * .4], [rng() * TAU, rng() * TAU, rng() * .6], center); }
    const geo = T.mergeGeometries(list, false); list.forEach(g => g.dispose());
    const mesh = new T.InstancedMesh(geo, this.foliageMaterial('bush'), spots.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    spots.forEach((s, j) => { q.setFromAxisAngle(up, s.yaw); m4.compose(new T.Vector3(s.x, s.y, s.z), q, new T.Vector3(s.k, s.k * .8, s.k)); mesh.setMatrixAt(j, m4); });
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.noAO = true; mesh.computeBoundingSphere(); mesh.name = 'fps-bushes'; view.scene.add(mesh); view.owned.push(geo);
  },
  // rocas: icosaedro deformado con ruido, textura de roca
  rocks(view, spots) {
    const T = KartGL, g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); const n = 1 + Math.sin(v.x * 3.1 + v.y * 1.7) * .12 + Math.sin(v.z * 4.3 - v.x * 2.2) * .08 + Math.sin(v.y * 7.7 + v.z * 5.1) * .04; v.multiplyScalar(n); v.y = v.y > 0 ? v.y * .7 : v.y * .4; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.5);
    const mesh = new T.InstancedMesh(g, FPSTex.material('rock', { repeat: [1, 1] }), spots.length), m4 = new T.Matrix4(), q = new T.Quaternion();
    spots.forEach((s, j) => { q.setFromEuler(new T.Euler(s.tilt, s.yaw, 0)); m4.compose(new T.Vector3(s.x, s.y, s.z), q, new T.Vector3(...s.size)); mesh.setMatrixAt(j, m4); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); mesh.name = 'fps-rocks'; view.scene.add(mesh); view.owned.push(g);
  },
  // ---------- pasto alrededor de la cámara ----------
  // mapa de alturas + densidad + sequedad del mapa entero (lo lee la GPU para acomodar cada mata)
  fieldTexture(density) {
    const T = KartGL, n = 512, ext = 630, cell = ext / n, data = new Float32Array(n * n * 4), H = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = FPSWorld.height((x + .5) * cell - ext / 2, (y + .5) * cell - ext / 2);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const wx = (x + .5) * cell - ext / 2, wz = (y + .5) * cell - ext / 2, i = (y * n + x) * 4, at = (a, b) => H[clamp(b, 0, n - 1) * n + clamp(a, 0, n - 1)];
      const slope = Math.hypot(at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1)) / (2 * cell);
      data[i] = H[y * n + x]; data[i + 1] = density(wx, wz, slope, x, y); data[i + 2] = .5 + .5 * Math.sin(wx * .031 + Math.sin(wz * .023) * 2) * Math.cos(wz * .027);
    }
    const t = new T.DataTexture(data, n, n, T.RGBAFormat, T.FloatType); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; return t;
  },
  grass(view, density, count) {
    const T = KartGL, blades = 9, seg = 3, pos = [], nor = [], uv = [], idx = [], rng = srand(4242);
    for (let b = 0; b < blades; b++) {
      const a = rng() * TAU, r = rng() * .2, ox = Math.cos(a) * r, oz = Math.sin(a) * r, h = .13 + rng() * .27, w = .014 + rng() * .01, face = rng() * TAU, lean = (rng() - .5) * .5, base = pos.length / 3;
      for (let s = 0; s <= seg; s++) {
        const t = s / seg, ww = w * (1 - t * .92), bend = lean * t * t * h;
        for (const side of [-1, 1]) { pos.push(ox + Math.cos(face) * ww * side + Math.sin(face) * bend, t * h, oz + Math.sin(face) * ww * side - Math.cos(face) * bend); nor.push(Math.sin(face) * .4, 1, -Math.cos(face) * .4); uv.push(side < 0 ? 0 : 1, t); }
        if (s < seg) { const k = base + s * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
    }
    const S = 64, geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const off = new Float32Array(count * 3); for (let i = 0; i < count; i++) { off[i * 3] = rng() * S; off[i * 3 + 1] = rng() * S; off[i * 3 + 2] = rng(); }
    geo.setAttribute('aOff', new T.InstancedBufferAttribute(off, 3)); geo.instanceCount = count;
    const field = this.fieldTexture(density), U = this.grassUniforms = { uField: { value: field }, uCam: { value: new T.Vector3() }, uSize: { value: S }, uTime: this.time };
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, metalness: 0, side: T.DoubleSide });
    m.userData.fpsReal = 'grass'; m.customProgramCacheKey = () => 'fps-grass';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aOff;uniform sampler2D uField;uniform vec3 uCam;uniform float uSize,uTime;varying float vDry,vT,vR;
vec4 fieldAt(vec2 p){vec2 g=(p+315.)/630.*512.-.5,f=fract(g);ivec2 i=ivec2(floor(g));
 vec4 a=texelFetch(uField,clamp(i,ivec2(0),ivec2(511)),0),b=texelFetch(uField,clamp(i+ivec2(1,0),ivec2(0),ivec2(511)),0),c=texelFetch(uField,clamp(i+ivec2(0,1),ivec2(0),ivec2(511)),0),d=texelFetch(uField,clamp(i+ivec2(1,1),ivec2(0),ivec2(511)),0);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(normal);')
        .replace('#include <begin_vertex>', `vec2 cam=uCam.xz;vec2 gp=cam+mod(aOff.xy-cam+uSize*.5,uSize)-uSize*.5;
vec4 fd=fieldAt(gp);float dist=length(gp-cam),fade=1.-smoothstep(uSize*.3,uSize*.48,dist);
float sc=step(.5,fd.y)*fade*(.65+aOff.z*.7);float ang=aOff.z*6.2832;mat2 R=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));
vec3 transformed=vec3(position);transformed.xz=R*transformed.xz;transformed*=sc;
float hn=position.y/.4,wv=sin(uTime*1.6+gp.x*.31+gp.y*.23)*.6+sin(uTime*2.9+gp.x*.83-gp.y*.4)*.25;
transformed.x+=wv*hn*hn*.16*sc;transformed.z+=wv*hn*hn*.09*sc;transformed.xz+=gp;transformed.y+=fd.x-.02;
vDry=fd.z;vT=position.y/.4;vR=aOff.z;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDry,vT,vR;')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 gG=mix(vec3(.10,.17,.045),vec3(.16,.24,.07),vR),gY=vec3(.30,.28,.11);diffuseColor.rgb=mix(gG,gY,smoothstep(.45,.85,vDry)*.75)*mix(.45,1.15,clamp(vT,0.,1.));`);
    };
    const mesh = view.grass = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.noAO = true; mesh.name = 'fps-grass-field';
    view.scene.add(mesh); view.owned.push(geo); view.grassField = field; return mesh;
  },
  // ---------- agua ----------
  water(view, geo) {
    const T = KartGL, w = FPSTex.get('water'), n1 = w.normalMap.clone(), n2 = w.normalMap.clone(); n1.repeat.set(3, 70); n2.repeat.set(5, 110);
    const m = new T.MeshPhysicalMaterial({ color: '#1b3436', roughness: .06, metalness: 0, transparent: true, opacity: .86, normalMap: n1, normalScale: new T.Vector2(.45, .45), clearcoat: 1, clearcoatRoughness: .04, clearcoatNormalMap: n2, clearcoatNormalScale: new T.Vector2(.35, .35), envMapIntensity: 1.2 });
    m.userData.fpsReal = 'water'; view.waterMaps = [n1, n2]; view.owned.push(n1, n2);
    const mesh = view.mesh(geo, m, [-115, 0, 0]); mesh.rotation.x = -Math.PI / 2; mesh.castShadow = false; mesh.userData.noAO = true; return mesh;
  },
  // por cuadro: viento, oleaje y el campo de pasto centrado en la cámara
  frame(view, camera, time) {
    this.time.value = time;
    if (this.grassUniforms) this.grassUniforms.uCam.value.copy(camera.position);
    if (view.waterMaps) { view.waterMaps[0].offset.set(time * .004, time * .018); view.waterMaps[1].offset.set(-time * .006, time * .011); }
  },
};
