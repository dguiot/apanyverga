'use strict';
// ============================================================
//  VIDA EN LOS MUNDOS QUE YA SE VEÍAN BIEN: templo, barco,
//  estación y estadio. Solo dibujo (con el reloj del escenario y
//  ruido fijo, nunca el azar de la simulación); la geometría,
//  los eventos y la red no se tocan.
// ============================================================
const STAGE_POLISH = {
  temple: {
    // golondrinas en parvada que cruzan entre las nubes
    bg(c, cam) {
      const t = this.t, per = 2200, k = (t % per) / per, lap = Math.floor(t / per);
      const dir = lap % 2 ? -1 : 1, x0 = dir > 0 ? lerp(-260, W + 260, k) : lerp(W + 260, -260, k), y0 = H * (0.2 + 0.1 * hash1(lap, 3)) - cam.y * 0.03;
      c.strokeStyle = 'rgba(40,40,70,.55)'; c.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const row = Math.floor((i + 1) / 2), side = i % 2 ? 1 : -1, bx = x0 - dir * row * 22 + Math.sin(t * 0.02 + i) * 4, by = y0 + side * row * 10 + Math.sin(t * 0.05 + i * 1.3) * 3;
        const fl = Math.sin(t * 0.22 + i * 0.9), s = 1 - row * 0.06;
        c.lineWidth = 1.8 * s; c.beginPath(); c.moveTo(bx - 8 * s, by - fl * 5 * s); c.quadraticCurveTo(bx - 3 * s, by - 2, bx, by); c.quadraticCurveTo(bx + 3 * s, by - 2, bx + 8 * s, by - fl * 5 * s); c.stroke();
      }
    },
  },
  ship: {
    // gaviotas que planean contra el atardecer
    bg(c, cam) {
      const t = this.t;
      for (let i = 0; i < 4; i++) {
        const a = t * (0.004 + i * 0.001) + i * 1.9, gx = W * (0.25 + 0.17 * i) + Math.cos(a) * (90 + i * 25) - cam.x * 0.03, gy = H * (0.18 + 0.05 * (i % 3)) + Math.sin(a * 1.3) * 26 - cam.y * 0.03;
        const fl = Math.sin(t * 0.09 + i * 2) * 0.6;
        c.strokeStyle = 'rgba(250,245,240,.9)'; c.lineWidth = 2.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(gx - 13, gy - 3 - fl * 6); c.quadraticCurveTo(gx - 6, gy - 7, gx, gy); c.quadraticCurveTo(gx + 6, gy - 7, gx + 13, gy - 3 - fl * 6); c.stroke();
        c.strokeStyle = 'rgba(40,30,50,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(gx - 13, gy - 3 - fl * 6); c.lineTo(gx - 9, gy - 4 - fl * 4); c.moveTo(gx + 13, gy - 3 - fl * 6); c.lineTo(gx + 9, gy - 4 - fl * 4); c.stroke();
      }
    },
    // rocío donde la ola revienta contra el casco
    fg(c) {
      const t = this.t, s = this.solids[0];
      for (const sd of [-1, 1]) {
        const hx = sd > 0 ? s.x + s.w + 10 : s.x - 10;
        for (let i = 0; i < 10; i++) {
          const per = 70 + (i * 11) % 30, k = ((t + i * 23 + (sd > 0 ? 35 : 0)) % per) / per;
          const px = hx + sd * (k * (30 + (i % 4) * 14)), py = 168 - Math.sin(k * Math.PI) * (40 + (i % 5) * 12);
          c.fillStyle = `rgba(235,250,255,${0.7 * (1 - k)})`; c.beginPath(); c.arc(px, py, 2 + (i % 3), 0, TAU); c.fill();
        }
        c.globalAlpha = 0.35; c.drawImage(ART.puff('#e8f6ff'), hx - 50 + sd * 10, 120 + Math.sin(t * 0.05 + sd) * 6, 100, 70); c.globalAlpha = 1;
      }
    },
  },
  space: {
    // estrellas fugaces y un cometa lento
    bg(c, cam) {
      const t = this.t;
      for (let i = 0; i < 3; i++) {
        const per = 240 + i * 130, cyc = Math.floor((t + i * 70) / per), k = ((t + i * 70) % per) / per;
        if (k > 0.22) continue;
        const sx = hash1(cyc, 7 + i) * W, sy = hash1(cyc, 9 + i) * H * 0.5, len = 140, q = k / 0.22, a = Math.sin(q * Math.PI);
        const ex = sx + q * 260, ey = sy + q * 110;
        const g = c.createLinearGradient(ex - len, ey - len * 0.42, ex, ey); g.addColorStop(0, 'rgba(180,220,255,0)'); g.addColorStop(1, `rgba(230,245,255,${0.9 * a})`);
        c.strokeStyle = g; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - len, ey - len * 0.42); c.lineTo(ex, ey); c.stroke();
        ART.drawGlow(c, ex, ey, 10, '#cfe8ff', a);
      }
      const ck = (t % 9000) / 9000, cx = lerp(W * 1.1, -W * 0.1, ck) - cam.x * 0.01, cy = H * 0.12 + ck * 60;
      const cg = c.createLinearGradient(cx, cy, cx + 220, cy - 40); cg.addColorStop(0, 'rgba(160,230,255,.45)'); cg.addColorStop(1, 'rgba(160,230,255,0)');
      c.fillStyle = cg; c.beginPath(); c.moveTo(cx, cy - 3); c.lineTo(cx + 220, cy - 52); c.lineTo(cx + 220, cy - 28); c.lineTo(cx, cy + 3); c.closePath(); c.fill();
      ART.drawGlow(c, cx, cy, 16, '#bfefff', 0.8);
    },
    // luces de navegación que parpadean en la orilla de la estación
    fg(c) {
      const t = this.t, s = this.solids[0];
      for (const [x, col, ph] of [[s.x + 6, '#ff3b4f', 0], [s.x + s.w - 6, '#3bff8a', 30]]) {
        const on = (t + ph) % 60 < 8;
        ART.drawGlow(c, x, s.y + 6, on ? 36 : 12, col, on ? 0.95 : 0.35);
      }
    },
  },
  stadium: {
    // papelitos que vuelan desde la tribuna y banderas que ondean
    fg(c) {
      const t = this.t, cols = ['#ffd23f', '#ff4f6d', '#39e0ff', '#ffffff', '#2dc653'];
      for (let i = 0; i < 46; i++) {
        const per = 900 + (i * 53) % 500, k = ((t + i * 97) % per) / per;
        const x = -1400 + hash1(i, 13) * 2800 + Math.sin(t * 0.02 + i) * 40, y = -1050 + k * 1000;
        const sp = t * 0.12 + i, w = 6 * Math.abs(Math.cos(sp));
        c.fillStyle = cols[i % cols.length]; c.globalAlpha = Math.min(1, (1 - k) * 3) * 0.85;
        c.fillRect(x - w / 2, y, Math.max(1, w), 4);
      }
      c.globalAlpha = 1;
    },
  },
};

(function installStagePolish() {
  for (const id of Object.keys(STAGE_POLISH)) {
    const base = STAGE_DEFS[id];
    if (!base || base._polish) continue;
    const P = STAGE_POLISH[id];
    const wrapped = opts => {
      const st = base(opts);
      if (P.bg) { const d = st.drawBG; st.drawBG = function (c, cam) { if (d) d.call(this, c, cam); P.bg.call(this, c, cam); }; }
      if (P.fg) { const d = st.drawFG; st.drawFG = function (c) { if (d) d.call(this, c); P.fg.call(this, c); }; }
      return st;
    };
    wrapped._polish = true; wrapped._mech = base._mech; wrapped._art = base._art;
    STAGE_DEFS[id] = wrapped;
  }
})();
