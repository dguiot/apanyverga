'use strict';
// ============================================================
//  FPS: JUGADORES REALISTAS
//  Cada personaje conserva su cabeza (la cara de la persona o la del animal), sus colores y su esqueleto,
//  pero el cuerpo deja de ser caricatura: tronco con anatomía (hombros, pecho, cintura, cadera), mangas y
//  pantalón de tela de uniforme en una versión apagada de su paleta, portaplacas con portacargadores, radio
//  y cinturón en su color de acento, rodilleras, guantes y botas de cuero. La cabeza baja a proporción
//  humana. La estructura (cabeza, cuello, tronco, extremidades de dos segmentos) es la misma que mueve la
//  animación en tercera persona, así que caminar, apuntar, recibir un tiro y caer siguen igual.
// ============================================================
const FPSSoldier = {
  HEAD: .74, // escala de la cabeza respecto a la caricatura
  lathe(name, pts, seg = 20) {
    const key = 'fps-sol-' + name; if (KartModels.geometry.has(key)) return KartModels.geometry.get(key);
    const T = KartGL, g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg); g.computeVertexNormals(); KartModels.geometry.set(key, g); return g;
  },
  // tronco de 1 de alto (y de 0 a -1) y radio 1: hombros, pecho, cintura y cadera
  torsoGeo() { return this.lathe('torso', [[0, .03], [.34, .02], [.7, -.02], [.95, -.09], [1, -.22], [.96, -.4], [.83, -.62], [.8, -.74], [.9, -.88], [.88, -.98], [.5, -1.04], [0, -1.05]], 24); },
  // segmento de extremidad (y de 0 a -1): más grueso arriba, se adelgaza y cierra en las puntas
  limbGeo() { return this.lathe('limb', [[0, .04], [.72, .02], [1, -.07], [.96, -.42], [.8, -.88], [.64, -1], [0, -1.03]], 14); },
  mat(kind, color, repeat) {
    const key = 'fps-sol:' + kind + color + repeat; if (KartModels.materials.has(key)) return KartModels.materials.get(key);
    const m = FPSTex.material(kind, { color, repeat: [repeat, repeat] }).clone(); m.userData.fpsReal = 'soldier'; KartModels.materials.set(key, m); return m;
  },
  plain(color, rough = .6) { const key = 'fps-sol-plain:' + color + rough; if (!KartModels.materials.has(key)) KartModels.materials.set(key, new KartGL.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })); return KartModels.materials.get(key); },
  // la paleta de juguete se vuelve tela teñida: menos saturada, ni blanca ni negra pura
  muted(color, l0 = .1, l1 = .55) { const c = new KartGL.Color(color || '#4a5048'), h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(h.s * .55, .45), clamp(h.l * .85, l0, l1)); return '#' + c.getHexString(); },
  // quita las piezas de caricatura (sus geometrías propias se liberan; las compartidas no)
  clear(group) { const shared = new Set(KartModels.geometry.values()); for (const o of [...group.children]) { group.remove(o); o.traverse(c => { if (c.geometry && !shared.has(c.geometry)) c.geometry.dispose(); }); } },
  mesh(group, geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) { const m = new KartGL.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; group.add(m); return m; },
  dress(model, id) {
    FPSGear.rounded();
    const T = KartGL, u = model.userData, L = u.design, K = skOf(id), B = L.build, w = B.chest / 60, h = K.torso / 60, sp = !!L.species;
    const shirt = this.mat('cloth', this.muted(L.top), 5), pants = this.mat('cloth', this.muted(L.legCol || L.pants || '#3c4136', .08, .4), 5);
    // portaplacas en colores tácticos de verdad (arena, olivo, negro, coyote); el color del personaje va en la camisa y un brazalete
    const TAC = ['#6f604a', '#4b5140', '#2c2d2e', '#7a6a50'], tone = TAC[[...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TAC.length];
    const vest = this.mat('cloth', tone, 7), band = this.mat('cloth', this.muted(L.accent || L.top, .2, .5), 6), web = this.mat('cloth', '#2a2b28', 9), leather = this.mat('leather', '#2e2722', 3), glove = this.mat('leather', '#2a2927', 3);
    const skin = this.plain(this.muted(L.skin || '#c08a64', .2, .7), .62), box = KartModels.geo('fps-rounded');
    // ----- tronco y portaplacas -----
    this.clear(u.torso);
    this.mesh(u.torso, this.torsoGeo(), shirt, [0, .02, -.012], [w * .98, h, w * .62]);
    const g = new T.Group(); g.name = id + ':fps-plate-carrier'; u.torso.add(g);
    for (const side of [1, -1]) {
      this.mesh(g, box, vest, [0, -h * .4, side * w * .56], [w * 1.52, h * .5, w * .16]);                       // placa frontal y trasera
      for (const x of [-1, 1]) this.mesh(g, box, web, [x * w * .5, -h * .08, side * w * .32], [w * .26, h * .1, w * .5]); // hombreras
    }
    this.mesh(g, box, vest, [0, -h * .72, 0], [w * 1.66, h * .16, w * 1.12]);                                          // faja
    for (let i = -1; i <= 1; i++) { this.mesh(g, box, vest, [i * w * .42, -h * .52, w * .67], [w * .36, h * .26, w * .14]); this.mesh(g, box, web, [i * w * .42, -h * .4, w * .73], [w * .32, h * .05, w * .04]); } // portacargadores con tapa
    this.mesh(g, box, web, [w * .86, -h * .55, -w * .1], [w * .16, h * .3, w * .3]);                                   // radio
    this.mesh(g, KartModels.geo('cylinder'), web, [w * .9, -h * .3, -w * .12], [.008, h * .35, .008]);              // antena
    this.mesh(g, box, leather, [0, -h * .97, 0], [w * 1.62, h * .07, w * 1.08]);                                        // cinturón
    this.mesh(g, box, this.plain('#8b8d88', .35), [0, -h * .97, w * .55], [w * .16, h * .055, .015]);                   // hebilla
    this.mesh(g, box, web, [w * .74, -h * 1.08, w * .12], [w * .18, h * .28, w * .3]);                                 // funda en el muslo
    // ----- cuello y cabeza a proporción humana -----
    this.clear(u.neck); this.mesh(u.neck, KartModels.geo('cylinder'), skin, [0, .02, -.01], [.055, .14, .06]);
    u.head.scale.setScalar(this.HEAD);
    const shoulder = u.torso.position.y; u.head.position.y = shoulder + (K.neck + K.headRY * .8 * this.HEAD) / 60; u.neck.position.y = shoulder + .04;
    // ----- brazos y piernas: tela, rodilleras, guantes y botas -----
    const limbs = [['armF', false], ['armB', false], ['legF', true], ['legB', true]];
    for (const [name, leg] of limbs) {
      const part = u.limbs[name], pu = part.userData, k = leg ? B.leg : B.arm;
      const r0 = (leg ? .115 : .07) * k, r1 = (leg ? .088 : .058) * k;
      const upperMat = leg ? pants : L.sleeve === 'none' ? skin : shirt, foreMat = leg ? pants : L.sleeve === 'long' || L.sleeve === undefined ? shirt : skin;
      this.clear(pu.upper); this.mesh(pu.upper, this.limbGeo(), upperMat, [0, 0, 0], [r0, 1, r0 * .95]);
      this.clear(pu.fore); this.mesh(pu.fore, this.limbGeo(), foreMat, [0, 0, 0], [r1, 1, r1 * .95]);
      if (leg) this.mesh(pu.fore, box, web, [0, -.06, r1 * .78], [r1 * 1.5, .22, r1 * .6]); // rodillera (se estira con la espinilla)
      else if (name === 'armB') this.mesh(pu.upper, KartModels.geo('cylinder'), band, [0, -.35, 0], [r0 * 1.06, .12, r0 * 1.02]); // brazalete de identificación
      else this.mesh(pu.fore, box, web, [0, -.04, -r1 * .55], [r1 * 1.4, .14, r1 * .5]);   // codera
      this.clear(pu.end);
      if (leg) {
        if (L.feet === 'claw') { this.mesh(pu.end, box, skin, [0, -.03, .08], [.13, .08, .24]); continue; }
        this.mesh(pu.end, box, leather, [0, -.015, .07], [.12, .12, .27]);           // bota
        this.mesh(pu.end, box, this.plain('#1b1a19', .9), [0, -.075, .075], [.13, .03, .29]); // suela
        this.mesh(pu.end, KartModels.geo('cylinder'), leather, [0, .05, 0], [.07, .1, .07]); // caña
      } else {
        this.mesh(pu.end, box, glove, [0, -.04, .015], [.085, .1, .075]);             // mano con guante
        this.mesh(pu.end, box, glove, [.04, -.03, .05], [.03, .06, .03], [0, 0, -.4]); // pulgar
      }
    }
    // la caricatura del pecho y los botones dibujados no van sobre un portaplacas
    model.traverse(o => { if (o.name && /art-patch|torso-art/.test(o.name)) o.visible = false; });
    model.userData.soldier = true; return model;
  },
};
