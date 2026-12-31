'use strict';
// ============================================================
//  FPS: IMAGEN DE CINE (REALISTA)
//  El mundo se dibuja en una textura de alto rango; encima se calcula la oclusión ambiental (GTAO: las
//  esquinas, la base de los muros, el pie de los árboles y lo que se toca se oscurece como en la vida
//  real) y después se dibuja el arma, que no recibe la oclusión del mundo. Luego brillo solo en lo que de
//  verdad deslumbra (el sol, fogonazos, explosiones), gradación fílmica suave, viñeta ligera y desenfoque
//  de orillas al correr. Solo con una vista local y ART.hi (se apaga en Xbox, en Calidad «Rápida», con
//  «Efectos reducidos» o si el regulador de cuadros detecta un equipo lento).
// ============================================================
const FPS_GRADE = { sat: .97, contrast: 1.07, lift: [-.002, -.001, .003], gain: [1.03, 1, .965], bloom: .13, radius: .55, threshold: 2.2, vig: .26, exposure: .82 };
const FPSPost = {
  composer: null, ao: null, w: 0, h: 0, blur: 0,
  enabled(views) { return views === 1 && KartPost.enabled(); },
  build(renderer) {
    const T = KartGL, w = renderer.domElement.width, h = renderer.domElement.height, G = FPS_GRADE;
    this.dispose();
    const c = this.composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }));
    this.bloom = new T.UnrealBloomPass(new T.Vector2(Math.round(w / 2), Math.round(h / 2)), G.bloom, G.radius, G.threshold);
    this.grade = new T.ShaderPass(KartPost.gradeShader());
    const u = this.grade.uniforms; u.sat.value = G.sat; u.contrast.value = G.contrast; u.lift.value.set(...G.lift); u.gain.value.set(...G.gain); u.vig.value = G.vig;
    c.addPass(new T.ShaderPass(KartPost.cleanShader())); c.addPass(this.bloom); c.addPass(this.grade); c.addPass(new T.OutputPass());
    this.w = w; this.h = h;
  },
  dispose() { if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); this.bloom.dispose(); this.ao?.dispose(); this.ao = null; this.composer = null; } },
  // destino donde quien llama dibuja mundo y arma; null = sin posproceso (dibujar directo)
  begin(renderer, views) {
    if (!this.enabled(views)) { this.dispose(); return null; }
    const w = renderer.domElement.width, h = renderer.domElement.height;
    if (!this.composer || this.w !== w || this.h !== h) this.build(renderer);
    const target = this.composer.readBuffer;
    renderer.setRenderTarget(target); renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.clear();
    return target;
  },
  // después del mundo y antes del arma. Lo que no es sólido (pasto, hojas, cielo, efectos) no entra:
  // sus tarjetas transparentes harían sombras cuadradas.
  occlusion(renderer, scene, camera) {
    const T = KartGL; if (!T.GTAOPass) return;
    // oclusión a media resolución (la suaviza su propio filtro de ruido); necesita la cámara para crearse
    if (!this.ao) {
      this.ao = new T.GTAOPass(scene, camera, Math.round(this.w / 2), Math.round(this.h / 2)); this.ao.blendIntensity = .9;
      this.ao.updateGtaoMaterial({ radius: .85, distanceExponent: 1.6, thickness: 1.4, scale: 1.15, samples: 12 });
      this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    }
    const hidden = [];
    scene.traverse(o => { if (o.visible && o.userData.noAO) { o.visible = false; hidden.push(o); } });
    this.ao.scene = scene; this.ao.camera = camera;
    this.ao.render(renderer, this.composer.writeBuffer, this.composer.readBuffer); this.composer.swapBuffers();
    for (const o of hidden) o.visible = true;
    renderer.setRenderTarget(this.composer.readBuffer);
  },
  finish(renderer, p, paused) {
    const u = this.grade.uniforms, run = p.sprint && !p.dead && !paused && !reducedMotion ? .32 : 0;
    this.blur = lerp(this.blur, run, .1); u.speed.value = this.blur; u.kick.value = 0; u.aspect.value = this.w / this.h;
    renderer.setRenderTarget(null); renderer.toneMappingExposure = FPS_GRADE.exposure;
    this.composer.render();
  },
};
