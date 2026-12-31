'use strict';
// ============================================================
//  MOVIMIENTO FÍSICO DE LOS LUCHADORES
//  · Transiciones sin saltos: la pose que se dibuja es la pose objetivo más un desfase que se
//    desvanece con un resorte. Cuando el objetivo cambia de golpe (aterrizar, recibir un golpe,
//    arrancar a correr, empezar un ataque) el cuerpo llega con su inercia en vez de teletransportarse.
//    Dentro de un ataque el objetivo se respeta exacto: el puño sigue llegando justo donde pega.
//  · Golpes en movimiento: quien ataca caminando o corriendo se desliza hacia el golpe con los pies
//    frenando, y los golpes con estocada avanzan de verdad.
//  · Cada cuerpo reacciona según su morfología y su peso: rigidez, rebote, giro al volar, cuánto
//    aguanta un golpe sin despegar los pies y cómo se aplasta (el robot casi nada, el ajolote como gelatina).
//  Todo corre dentro de la simulación con paso fijo (determinista: entra igual en rollback y en línea).
// ============================================================
const PM_ARR = ['armF', 'armB', 'legF', 'legB'], PM_SC = ['lean', 'bodyX', 'bodyY', 'head', 'jaw', 'tail', 'wing', 'hat'];
const PM_DT = 1 / 60;
// resorte amortiguado exacto (estable con cualquier rigidez): desfase x y velocidad v → tras un cuadro
function pmSpring(x, v, w, z) {
  if (z >= 0.999) { const e = Math.exp(-w * PM_DT), t = (v + w * x) * PM_DT; return [(x + t) * e, (v - w * t) * e]; }
  const a = z * w, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-a * PM_DT), c = Math.cos(wd * PM_DT), s = Math.sin(wd * PM_DT), B = (v + a * x) / wd;
  const nx = e * (x * c + B * s);
  return [nx, -a * nx + e * wd * (B * c - x * s)];
}

// ---------- cuerpos ----------
// stiff: qué tan rápido regresa el cuerpo · damp: amortiguación al recibir (menos = se bambolea)
// jelly: amortiguación del aplastamiento · squash: cuánto se aplasta · recoil: cuánto latiguea el golpe
// plant: cuánto empuje aguanta en el suelo sin despegar · slide: cuánto patina al aguantarlo
// spin: giro al salir volando · bounce: rebote contra el piso · thud: temblor al caer pesado · fx: qué suelta al recibir
const BODY_DEFAULT = { stiff: 1, damp: 0.6, jelly: 0.65, squash: 0.6, recoil: 1, plant: 1, slide: 1, spin: 1, bounce: 0.55, thud: 0, fx: null };
const BODY = {
  nacho: { stiff: 1.0, damp: 0.62, jelly: 0.7, squash: 0.5, recoil: 0.85, plant: 1.12, slide: 0.9, spin: 0.9, bounce: 0.45, thud: 3 },
  pablo: { stiff: 1.2, damp: 0.7, jelly: 0.75, squash: 0.55, recoil: 1.15, plant: 0.78, slide: 1.1, spin: 1.3, bounce: 0.62 },
  daniel: { stiff: 1.05, damp: 0.6, jelly: 0.7, squash: 0.6, recoil: 1.0, plant: 1.0, slide: 1.0, spin: 1.05, bounce: 0.55, thud: 1 },
  robes: { stiff: 0.85, damp: 0.5, jelly: 0.42, squash: 1.0, recoil: 0.7, plant: 1.4, slide: 0.75, spin: 0.72, bounce: 0.38, thud: 5 },
  nicole: { stiff: 1.1, damp: 0.62, jelly: 0.7, squash: 0.6, recoil: 1.1, plant: 0.88, slide: 1.05, spin: 1.18, bounce: 0.6 },
  torito: { stiff: 0.9, damp: 0.58, jelly: 0.6, squash: 0.55, recoil: 0.75, plant: 1.32, slide: 0.8, spin: 0.8, bounce: 0.4, thud: 4 },
  chispa: { stiff: 1.5, damp: 0.85, jelly: 0.95, squash: 0.15, recoil: 0.7, plant: 1.15, slide: 0.95, spin: 0.9, bounce: 0.3, thud: 3, fx: 'metal' },
  michi: { stiff: 1.25, damp: 0.55, jelly: 0.5, squash: 0.9, recoil: 1.25, plant: 0.62, slide: 1.2, spin: 1.5, bounce: 0.72 },
  chilazo: { stiff: 1.0, damp: 0.45, jelly: 0.4, squash: 0.95, recoil: 1.05, plant: 0.95, slide: 1.0, spin: 1.15, bounce: 0.7, fx: 'juice' },
  mariachi: { stiff: 1.0, damp: 0.62, jelly: 0.7, squash: 0.55, recoil: 1.0, plant: 1.02, slide: 1.0, spin: 1.0, bounce: 0.5, thud: 1 },
  chupa: { stiff: 1.2, damp: 0.55, jelly: 0.55, squash: 0.7, recoil: 1.15, plant: 0.85, slide: 1.1, spin: 1.3, bounce: 0.6 },
  dino: { stiff: 0.8, damp: 0.55, jelly: 0.55, squash: 0.6, recoil: 0.6, plant: 1.5, slide: 0.7, spin: 0.65, bounce: 0.32, thud: 6 },
  luchador: { stiff: 1.0, damp: 0.6, jelly: 0.65, squash: 0.65, recoil: 0.9, plant: 1.08, slide: 0.95, spin: 1.1, bounce: 0.62, thud: 2 },
  axo: { stiff: 0.9, damp: 0.35, jelly: 0.3, squash: 1.35, recoil: 1.2, plant: 0.82, slide: 1.1, spin: 1.25, bounce: 0.85, fx: 'water' },
  puentin: { stiff: 1.15, damp: 0.66, jelly: 0.7, squash: 0.55, recoil: 1.05, plant: 0.9, slide: 1.05, spin: 1.15, bounce: 0.55 },
};
const BODY_CACHE = {};
function bodyOf(f) {
  const id = f && f.id;
  if (BODY_CACHE[id]) return BODY_CACHE[id];
  const b = Object.assign({}, BODY_DEFAULT, BODY[id] || {}), ch = typeof CHARS !== 'undefined' && CHARS[id];
  // empuje que aguanta de pie: crece con el peso (un T-Rex no se levanta con un jab, el gato sí)
  b.plantKb = 5.2 * b.plant * Math.sqrt((ch ? ch.weight : 100) / 100);
  return (BODY_CACHE[id] = b);
}

// piernas frenando mientras el cuerpo se desliza hacia el golpe (adelante o hacia atrás)
const SLIDE_FWD = { legF: [0.85, -0.32], legB: [-0.48, -0.95] }, SLIDE_BACK = { legF: [-0.15, -0.95], legB: [-0.72, -0.25] };
// de pie aguantando el golpe: talones clavados
const STAGGER_LEGS = { hurt: { legF: [0.72, -0.55], legB: [-0.62, -0.35], bodyY: 2 }, hurtHigh: { legF: [0.7, -0.45], legB: [-0.55, -0.4], bodyY: 0 }, hurtLow: { legF: [1.15, -1.55], legB: [0.25, -1.35], bodyY: 7 }, hurtBack: { legF: [0.95, -0.9], legB: [-0.3, -0.7], bodyY: 3 } };

const PoseMotion = {
  thr(c) { return c === 'bodyX' || c === 'bodyY' ? 5 : 0.2; },
  zero() { return { armF: [0, 0], armB: [0, 0], legF: [0, 0], legB: [0, 0], lean: 0, bodyX: 0, bodyY: 0, head: 0, jaw: 0, tail: 0, wing: 0, hat: 0 }; },
  // rigidez por estado: el viejo factor de mezcla k da la escala (más alto = responde más rápido)
  params(f, k, B) {
    if (f.state === 'attack') return [36, 1];
    if (f.state === 'hitstun') return [21 * B.stiff, B.damp];
    if (f.state === 'grabbed' || f.state === 'down') return [24 * B.stiff, Math.min(1, B.damp + 0.2)];
    return [(18 + 30 * k) * (0.85 + 0.15 * B.stiff), 1];
  },
  step(f, tgt, k) {
    const B = bodyOf(f);
    if (f.state === 'attack' && f.move) tgt = this.movingAttack(f, tgt);
    else if (f.state === 'hitstun' && f.grounded) tgt = this.stagger(f, tgt);
    let o = f.po, v = f.pov;
    if (!o) { o = f.po = this.zero(); v = f.pov = this.zero(); }
    const last = f.pt, key = f.state === 'attack' && f.move ? f.move.key + ':' + f.move.bornT : f.state, changed = key !== f.pkey;
    // dentro de un ataque los saltos del objetivo SON el golpe: se respetan exactos
    const smooth = !(f.state === 'attack' && !changed);
    if (last && smooth) {
      for (const c of PM_ARR) for (let i = 0; i < 2; i++) { const d = last[c][i] - tgt[c][i]; if (changed || Math.abs(d) > 0.2) o[c][i] += d; }
      for (const c of PM_SC) { const d = (last[c] || 0) - (tgt[c] || 0); if (changed || Math.abs(d) > this.thr(c)) o[c] += d; }
    }
    // nunca acumula de más (un giro de 2π no se "desenrolla" en la pose)
    for (const c of PM_ARR) for (let i = 0; i < 2; i++) o[c][i] = clamp(o[c][i], -2.6, 2.6);
    const [w, z] = this.params(f, k, B);
    const out = Object.assign({}, tgt), pt = { lean: 0 };
    for (const c of PM_ARR) {
      const a = tgt[c] || BASE_POSE[c], r = [0, 0];
      for (let i = 0; i < 2; i++) { const s = pmSpring(o[c][i], v[c][i], w, z); o[c][i] = s[0]; v[c][i] = s[1]; r[i] = a[i] + s[0]; }
      out[c] = r; pt[c] = [a[0], a[1]];
    }
    for (const c of PM_SC) {
      const a = tgt[c] || 0, s = pmSpring(o[c], v[c], w, z); o[c] = s[0]; v[c] = s[1];
      out[c] = a + s[0]; pt[c] = a;
    }
    f.pt = pt; f.pkey = key;
    return out;
  },
  // golpe dado caminando o corriendo: los pies frenan mientras el cuerpo se desliza; el torso hace el golpe
  movingAttack(f, tgt) {
    if (!f.grounded) return tgt;
    const A = animFor(f, f.move), lim = A.limb || '';
    if (A.spin || /foot|feet|tail/.test(lim) || f.move.def.crouch || A.base === 'crouch') return tgt;
    const sp = Math.abs(f.vx), w = clamp((sp - 1.2) / Math.max(1, f.ch.run * 0.55), 0, 0.85);
    if (w <= 0.01) return tgt;
    const L = f.vx * f.face >= 0 ? SLIDE_FWD : SLIDE_BACK, o = Object.assign({}, tgt);
    for (const c of ['legF', 'legB']) { const a = tgt[c] || BASE_POSE[c]; o[c] = [lerp(a[0], L[c][0], w), lerp(a[1], L[c][1], w)]; }
    if (!BATTLE.resim && sp > 2.6 && f.sf % 4 === 0) spawnFx('dust', f.x - sign(f.vx) * 10, f.y - 4);
    return o;
  },
  // aguantar el golpe de pie: el torso recibe y los talones se clavan
  stagger(f, tgt) {
    const L = STAGGER_LEGS[f.hurtPose] || STAGGER_LEGS.hurt;
    return Object.assign({}, tgt, { grounded: true, legF: L.legF, legB: L.legB, bodyY: L.bodyY, lean: (tgt.lean || 0) * 0.7 });
  },
  // impulso al cuerpo (rad/s; bodyX/bodyY en px/s)
  kick(f, imp) {
    if (!f.pov) { f.po = this.zero(); f.pov = this.zero(); }
    for (const c in imp) { if (Array.isArray(imp[c])) { f.pov[c][0] += imp[c][0]; f.pov[c][1] += imp[c][1]; } else if (c in f.pov) f.pov[c] += imp[c]; }
  },
  // aplastamiento con rebote propio de cada cuerpo (gelatina, robot, panza)
  squash(f, target) {
    const B = bodyOf(f);
    f.sq = lerp(f.sq || 0, target, 0.45);
    const s = pmSpring(f.sqo || 0, f.sqv || 0, 26, B.jelly); f.sqo = clamp(s[0], -0.35, 0.35); f.sqv = s[1];
    return f.sq + f.sqo;
  },
};

// velocidad de la marometa: arranca, se sostiene y frena suave (antes saltaba de 1 a 7 y de 7 a 1)
function rollSpeed(sf, dur) {
  const n = Math.max(8, Math.min(20, (dur || 24) - 4)), k = clamp((sf - 0.5) / n, 0, 1);
  return 7.6 * Math.pow(Math.sin(Math.PI * k), 0.6) + (k >= 1 ? 1 : 0);
}

// ---------- golpes en movimiento ----------
// agarre del piso durante un ataque en suelo: entra deslizando, se planta al pegar
function attackGrip(f) {
  const m = f.move, d = m && m.def;
  if (!d) return 0.8;
  if (d.dashAtk) return 0.3;
  if (!d._hit0) { const hs = d.hits || []; d._hit0 = hs.length ? Math.min(...hs.map(h => h.f0)) : 6; d._hit1 = hs.length ? Math.max(...hs.map(h => h.f1)) : 10; }
  if (m.carry && m.f < d._hit0) return 0.36;
  if (m.f <= d._hit1) return 0.62;
  return 0.95;
}
// estocada: los golpes que se lanzan con el cuerpo (bodyX en la pose de impacto) avanzan de verdad
function moveStep(f, m) {
  const d = m.def;
  if (d._step === undefined) {
    let s = d.step || 0;
    if (!s && !d.air && !d.dashAtk && d.hits && d.hits.length && !String(m.key).startsWith('sp_')) {
      const A = animFor(f, m), bx = A.h && A.h.bodyX || 0;
      if (bx >= 5) s = Math.min(4.2, bx * 0.32);
    }
    d._step = s; d._stepAt = Math.max(1, (d._hit0 || Math.min(...(d.hits || [{ f0: 6 }]).map(h => h.f0))) - 2);
  }
  return d._step;
}
{
  const startMove0 = Fighter.prototype.startMove;
  Fighter.prototype.startMove = function (key) {
    const vx = this.vx, ground = this.grounded;
    startMove0.call(this, key);
    if (this.move && ground && Math.abs(vx) > 1.5) this.move.carry = 1;
  };
  const updateMove0 = Fighter.prototype.updateMove;
  Fighter.prototype.updateMove = function () {
    const m = this.move;
    updateMove0.call(this);
    // patada en picada: mientras pega, baja en diagonal con el pie por delante
    const dv = m && this.move === m && !this.grounded && m.def.dive, h0 = dv && m.def.hits[0];
    if (h0 && m.f >= h0.f0 && m.f <= h0.f1) { this.vx = this.face * dv[0]; this.vy = Math.max(this.vy, dv[1]); }
    if (!m || this.move !== m || !this.grounded || m.stepped) return;
    const s = moveStep(this, m);
    if (s && m.f >= m.def._stepAt) { m.stepped = true; this.vx = clamp(this.vx + this.face * s, -this.ch.run, this.ch.run); }
  };
  // aguantar de pie: el empuje se frena con los talones (más rápido que volando)
  const physics0 = Fighter.prototype.physics;
  Fighter.prototype.physics = function () {
    if (this.state === 'hitstun' && this.grounded && this.lx) {
      this.lx = approach(this.lx, 0, this.tr() * 0.55);
      if (!BATTLE.resim && Math.abs(this.lx) > 2 && this.sf % 3 === 0) spawnFx('dust', this.x - sign(this.lx) * 12, this.y - 4);
    }
    physics0.call(this);
  };
  // caer: el cuerpo se aplasta según su peso y su consistencia; los pesados hacen temblar el piso
  const land0 = Fighter.prototype.land;
  Fighter.prototype.land = function (so) {
    const vy = this.vy + this.ly, st = this.state, B = bodyOf(this);
    land0.call(this, so);
    if (!this.grounded) return;
    this.sqv = (this.sqv || 0) + B.squash * clamp(vy, 0, 26) * 0.16;
    if (B.thud >= 4 && vy > 13 && st !== 'hitstun') shake(B.thud * 0.45);
    if (st === 'hitstun' && this.state === 'down' && B.thud) shake(B.thud);
  };
}

// ---------- reacción al golpe según cuerpo y fuerza ----------
const HitPhysics = {
  react(att, t, hit, dir, was) {
    const B = bodyOf(t), F = Math.hypot(t.lx, t.ly);
    // 1. aguantar de pie: un golpe débil (para este cuerpo) no despega del piso: patina hacia atrás
    if (was.grounded && was.surface && !hit.meteor && F <= B.plantKb && t.ly > -B.plantKb) {
      t.grounded = true; t.surface = was.surface; t.y = was.surface.y;
      t.lx *= B.slide; t.ly = 0; t.tumble = false;
    }
    // 2. latigazo del cuerpo: dónde entró el golpe decide hacia dónde se dobla
    const I = (2.5 + Math.min(F, 26) * 0.7) * B.recoil, side = Math.sign(t.x - (att ? att.x : t.x - dir)) || dir, back = side === t.face;
    const imp = t.hurtPose === 'hurtHigh' ? { lean: -0.9 * I, head: -1.05 * I, armF: [0.6 * I, -0.3 * I], armB: [0.7 * I, 0] }
      : t.hurtPose === 'hurtLow' ? { lean: 0.85 * I, head: 0.45 * I, legF: [0.35 * I, -0.9 * I], bodyY: 14 * I, armF: [-0.4 * I, 0.3 * I] }
      : back || t.hurtPose === 'hurtBack' ? { lean: 1.0 * I, head: -0.9 * I, armF: [-0.6 * I, 0], armB: [-0.7 * I, 0] }
      : { lean: -0.65 * I, head: 0.55 * I, armF: [0.5 * I, 0.6 * I], armB: [0.6 * I, 0.4 * I] };
    imp.tail = (back ? -1.4 : 1.4) * I; imp.jaw = 0.7 * I; imp.hat = -1.1 * I; imp.bodyX = -side * t.face * 9 * I;
    PoseMotion.kick(t, imp);
    t.sqv = (t.sqv || 0) + B.squash * clamp(F, 2, 26) * 0.22;
    // 3. la fuerza de quien pega: los pegadores congelan un instante más el impacto
    const pw = att && att.ch ? att.ch.power : 1, heavy = (hit.dmg || 0) >= 5;
    if (att && heavy && pw >= 1.1 && !was.proj) { const ex = pw >= 1.2 ? 2 : 1; t.hitlag += ex; att.hitlag += ex; if (pw >= 1.2 && F > 10) shake(Math.min(10, F * 0.25)); }
    // 4. lo que suelta cada cuerpo al recibir
    if (!BATTLE.resim && B.fx && (hit.dmg || 0) >= 3) {
      const px = t.x - side * 12, py = t.y - t.h * 0.55;
      if (B.fx === 'metal') for (let i = 0; i < 3 + (hit.dmg >> 2); i++) spawnFx('spark', px, py, { col: i % 2 ? '#9be7ff' : '#fff3b0' });
      else spawnFx('drop', px, py - 6, { col: B.fx === 'juice' ? '#7bd23f' : '#a9def9', life: 26 });
    }
  },
};
{
  const applyHit0 = applyHit;
  applyHit = function (att, t, hit, dir, opts = {}) {
    const was = t ? { grounded: t.grounded, surface: t.surface, proj: !!opts.proj } : null;
    const r = applyHit0(att, t, hit, dir, opts);
    if (r === true && t && t.state === 'hitstun' && !opts.noLaunch) HitPhysics.react(att, t, hit, dir, was);
    return r;
  };
}

// ---------- dibujo: la pose ya es continua, se interpola también entre estados ----------
if (typeof FightView !== 'undefined') {
  const fighter0 = FightView.fighter;
  FightView.fighter = function (f, alpha = GameFeel.alpha) {
    const r = fighter0.call(this, f, alpha);
    if (r === f || r.pose !== f.pose) return r;
    const rec = this.fighters.get(f), p = rec && rec.from;
    if (!p || p.face !== f.face || f.hitlag > 0 || p.dead || f.dead || Math.hypot(f.x - p.x, f.y - p.y) > 100) return r;
    // los cuadros activos de un ataque se quedan exactos: el puño se ve donde pega
    const m = f.state === 'attack' && f.move, active = m && m.def.hits && m.def.hits.some(h => m.f >= h.f0 - 1 && m.f <= h.f1 + 1);
    if (active || ['ledge', 'grabbed', 'holding', 'respawn'].includes(f.state)) return r;
    const pose = blendPose(p.pose, f.pose, alpha); pose.rot = f.pose.rot; pose.face = f.pose.face; pose.grounded = f.pose.grounded; pose.pivot = f.pose.pivot;
    return { x: r.x, y: r.y, pose };
  };
}
