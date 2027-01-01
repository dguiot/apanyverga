'use strict';
// ============================================================
//  CELULAR FLUIDO Y FÁCIL
//  · Calidad de teléfono desde el arranque (con Calidad «Automática»). Antes el teléfono empezaba con
//    todo al máximo —oclusión ambiental, brillo, sombras de 4096 px en el FPS y la escena 3D a ~1.4×— y la
//    calidad automática solo bajaba después de 3 s trabado; el tamaño de las sombras además nunca bajaba.
//    Ahora: sin posproceso pesado, Kart a 1× y FPS a 0.85×, sombras del FPS de 2048 px. «Nítida» lo deja como antes.
//  · La música agenda más adelante cuando los cuadros van lentos: un tirón ya no la corta.
//  · FPS táctil: disparo automático cuando la mira está sobre un rival visible (se apaga con el botón AUTO).
//  · Kart táctil: asistencia de dirección activa por omisión (si nunca la cambiaste en el garaje).
// ============================================================
const Phone = {
  is: (() => {
    if (IS_XBOX) return false;
    const m = q => !!(window.matchMedia && matchMedia(q).matches);
    return (m('(pointer: coarse)') && !m('(any-pointer: fine)')) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  })(),
  // el perfil de teléfono manda solo con Calidad «Automática»
  active() { return this.is && Prefs.quality === 'auto'; },
};
{
  const apply = Prefs.apply;
  Prefs.apply = function () { apply.call(this); if (Phone.active()) ART.hi = false; };
  if (Phone.active()) ART.hi = false;
  // escena 3D (Kart y FPS) a 1× en el teléfono: antes ~1.4× (el doble de pixeles que pintar)
  const sync = Kart3D.syncSize;
  Kart3D.syncSize = function () {
    if (!Phone.active()) return sync.call(this);
    const el = this.renderer.domElement; el.style.display = 'none';
    const k = Math.min(VIEW.k || 1, APP.screen === 'fpsGame' ? .85 : 1), w = Math.round(W * k), h = Math.round(H * k); // FPS realista: materiales pesados, 0.85×
    if (el.width !== w || el.height !== h) this.renderer.setSize(w, h, false);
    canvas.style.background = '';
  };
}

// ---- música: cuánto se agenda por adelantado según qué tan lentos vayan los cuadros ----
{
  const tick = KartMusic.tick;
  KartMusic.tick = function () {
    const a = Audio8;
    if (a.ready && this.mood && this.context === a.ctx && this.live) {
      const now = a.ctx.currentTime, gap = this.lastTickAt != null ? now - this.lastTickAt : 0; this.lastTickAt = now;
      // el doble del último hueco entre cuadros (tope 2 s); se relaja despacio cuando todo va bien
      this.ahead = clamp(Math.max(gap * 2, (this.ahead || .16) * .985), .16, 2);
      // si se quedó atrás (un cuadro larguísimo), se retoma desde ahora en lugar de tocar notas viejas
      if (this.next < now - .2) this.next = now + .035;
      const sp = 60 / ((this.themes[this.mood] || this.themes.menu).bpm * (STAGE_SCORE[this.mood] ? this.tempo : 1)) / 4;
      let n = 0; while (this.next < now + this.ahead && n++ < 256) { this.schedule(a.ctx, this.live, this.step++, this.next, this.mood); this.next += sp; }
    }
    return tick.call(this);
  };
}

// ---- FPS táctil: disparo automático ----
const FPSAutoFire = {
  on: true,
  load() { try { this.on = localStorage.getItem('esmash-fps-autofire') !== 'off'; } catch (e) { this.on = true; } },
  set(v) { this.on = !!v; try { localStorage.setItem('esmash-fps-autofire', v ? 'on' : 'off'); } catch (e) { /* modo privado */ } },
  // ¿hay un rival visible justo bajo la mira y al alcance del arma?
  target(m, p) {
    if (!m || !p || p.dead || p.reloading > 0) return null;
    const g = FPS_GUNS[p.gun], eye = { x: p.x, y: p.y + FPSBody.eyeHeight(p), z: p.z };
    if (p.gun === 4 && p.ads < .8) return null; // el francotirador solo con la mira puesta
    const cone = p.ads > .5 ? .03 : .045, range = Math.min(g.range, p.gun === 3 ? 30 : 95);
    for (const q of m.players) {
      if (q === p || q.dead || q.invuln > 0) continue;
      const dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz); if (d < .5 || d > range) continue;
      for (const h of [.62, .9]) {
        const ty = q.y + FPSBody.bodyHeight(q) * h, yaw = Math.atan2(dx, -dz), pitch = Math.atan2(eye.y - ty, d);
        const ey = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)), ep = pitch - p.pitch, half = Math.atan2(.32, d); // medio cuerpo de ancho
        if (Math.abs(ey) > Math.max(cone, half) || Math.abs(ep) > Math.max(cone, Math.atan2(.45, d))) continue;
        const dir = { x: dx, y: ty - eye.y, z: dz }, len = Math.hypot(dir.x, dir.y, dir.z); dir.x /= len; dir.y /= len; dir.z /= len;
        if (FPSWorld.wallHit(eye, dir, len - .4)) continue;
        return q;
      }
    }
    return null;
  },
};
FPSAutoFire.load();
FPSTouch.BUTTONS.push({ a: 'autofire', label: 'AUTO', col: '#5c677d', dx: .64, dy: .86, r: .06 });
{
  const read = FPSTouch.read;
  FPSTouch.read = function () {
    const T = TouchPad; if (T.tapped.has('autofire')) { FPSAutoFire.set(!FPSAutoFire.on); T.tapped.delete('autofire'); if (typeof Toasts !== 'undefined') Toasts.push(FPSAutoFire.on ? 'Disparo automático: sí' : 'Disparo automático: no'); }
    const out = read.call(this);
    if (out.touch && FPSAutoFire.on && !out.fire && FPSAutoFire.target(APP.fps, APP.fps?.player)) { out.fire = true; out.autoFired = true; }
    return out;
  };
  // el botón AUTO se ve encendido mientras está activo (y su etiqueta lo dice)
  const draw = TouchPad.draw;
  TouchPad.draw = function () {
    if (this.L?.fps && this.shown()) { const b = this.L.btns.find(q => q.a === 'autofire'); if (b) { b.label = FPSAutoFire.on ? 'AUTO ✓' : 'AUTO'; b.col = FPSAutoFire.on ? '#2ec4b6' : '#5c677d'; } }
    return draw.call(this);
  };
}

// ---- Kart táctil: asistencia de dirección por omisión ----
{
  const activate = TouchPad.activate;
  TouchPad.activate = function () {
    const first = !this.active; activate.call(this);
    if (!first) return;
    let saved = null; try { saved = localStorage.getItem('esmash-kart-garage-v1'); } catch (e) { /* sin almacenamiento */ }
    if (!saved) KartMenu.assist = true;
  };
}

// ---- pausa: en pantallas sin franjas a los lados (16:9, como el iPhone SE) el ⏸ de la esquina tapaba la
//      munición del FPS, el minimapa del Kart y la última tarjeta de la pelea: ahí va arriba al centro ----
{
  const measure = TouchPad.measure;
  TouchPad.measure = function () {
    measure.call(this); const L = this.L; if (!L) return;
    const r = canvas.getBoundingClientRect(), bar = L.vw - r.right;
    if (bar < L.pause.r * 2 + 10) { L.pause.x = r.left + r.width / 2; L.pause.y = r.top + 122 / H * r.height; L.pause.inside = true; }
  };
  if (TouchPad.el) TouchPad.measure();
}
