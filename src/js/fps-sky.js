'use strict';
// ============================================================
//  FPS: CIELO, SOL Y LUZ REALISTAS
//  Cielo con atmósfera (azul profundo arriba, horizonte lechoso, halo del sol), nubes suaves iluminadas
//  por el sol con panza en sombra y orilla plateada, y un disco solar que el posproceso hace brillar.
//  Del mismo cielo sale la luz ambiental y los reflejos (mapa de entorno filtrado): el metal de las armas,
//  los vidrios y el agua reflejan el cielo que ves. Tono fílmico (ACES) solo mientras se juega el FPS.
// ============================================================
const FPSSky = {
  SUN: [-.52, .62, -.58], // dirección hacia el sol (alto de media mañana): sombras largas pero sin noche
  FOG: '#a8bccb',
  material(time) {
    const T = KartGL;
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { sunDir: { value: new T.Vector3(...this.SUN).normalize() }, time: { value: time || 0 }, cover: { value: .48 } },
      vertexShader: 'varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vDir;uniform vec3 sunDir;uniform float time,cover;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,-.6,.6,.8);for(int i=0;i<6;i++){v+=a*noise(p);p=r*p*2.03+vec2(3.1,1.7);a*=.5;}return v;}
vec3 atmosphere(vec3 d){
 float h=clamp(d.y,0.,1.),sd=max(dot(d,sunDir),0.);
 vec3 zen=vec3(.055,.17,.46),hor=vec3(.50,.62,.75);
 vec3 c=mix(hor,zen,pow(h,.42));
 c=mix(c,vec3(.72,.74,.73),exp(-h*16.)*.55);            // bruma del horizonte
 c+=vec3(1.,.82,.58)*(pow(sd,6.)*.28+pow(sd,48.)*.65);   // halo del sol (dispersión hacia delante)
 if(d.y<0.)c=mix(c,vec3(.30,.33,.31),clamp(-d.y*4.,0.,1.));
 return c;}
float density(vec2 uv){vec2 w=vec2(fbm(uv*.7+time*.002),fbm(uv*.7+5.2-time*.002));return fbm(uv+w*1.3);}
void main(){vec3 d=normalize(vDir);vec3 col=atmosphere(d);float sd=max(dot(d,sunDir),0.);
 float sunDisk=smoothstep(.99955,.99985,sd);
 if(d.y>0.){
  vec2 uv=d.xz/(d.y+.09)*1.6+vec2(time*.004,time*.0015);
  float n=density(uv),c=smoothstep(cover,cover+.28,n)*smoothstep(.0,.16,d.y);
  vec2 toSun=normalize(sunDir.xz+1e-4)*.18;float lit=clamp(1.-(density(uv+toSun)-n)*3.2,0.,1.);
  vec3 belly=vec3(.42,.46,.52),top=vec3(1.05,1.,.94)*1.25;
  vec3 cc=mix(belly,top,lit*.85+.15);cc+=vec3(1.,.9,.7)*pow(sd,8.)*(1.-smoothstep(cover+.05,cover+.3,n))*1.4; // orilla plateada
  cc=mix(cc,col,exp(-d.y*7.)*.65);                         // las lejanas se pierden en la bruma
  col=mix(col,cc,c*.95);sunDisk*=1.-c;}
 col+=vec3(1.,.93,.8)*sunDisk*24.;
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    });
  },
  // cielo visible + luz + mapa de entorno sacado del mismo cielo
  build(view) {
    const T = KartGL, scene = view.scene, r = Kart3D.renderer, dir = new T.Vector3(...this.SUN).normalize();
    const sky = view.sky = new T.Mesh(new T.SphereGeometry(4000, 48, 24), this.material(0)); sky.frustumCulled = false; sky.renderOrder = -1; sky.name = 'fps-real-sky'; sky.userData.noAO = true; scene.add(sky); view.owned.push(sky.geometry);
    scene.fog = new T.FogExp2(this.FOG, .0017);
    // entorno: el cielo (con sus nubes) proyectado en un cubo y filtrado para reflejos y luz ambiental
    const envScene = new T.Scene(), envSky = new T.Mesh(new T.SphereGeometry(50, 32, 16), this.material(0)); envScene.add(envSky);
    const pm = new T.PMREMGenerator(r), rt = view.envRT = pm.fromScene(envScene, 0, .1, 100); pm.dispose(); envSky.geometry.dispose(); envSky.material.dispose();
    scene.environment = rt.texture; scene.environmentIntensity = .85;
    // sol cálido y relleno del cielo/suelo (el resto de la luz ambiental la pone el entorno)
    scene.add(new T.HemisphereLight('#c3d6ea', '#5d5240', .45));
    const sun = view.sun = new T.DirectionalLight('#fff0d8', 3.1); sun.position.copy(dir).multiplyScalar(90); sun.castShadow = true;
    const big = !IS_XBOX && !ART.lite, phone = typeof Phone !== 'undefined' && Phone.active(), size = big ? (phone ? 2048 : 4096) : 1024; // teléfono: 2048 px
    sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: .5, far: 260 });
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 1.5; scene.add(sun, sun.target);
    view.sunDir = dir;
  },
  // por cuadro: el cielo sigue a la cámara y la sombra se centra en el jugador (encajada a texeles: no tiembla)
  frame(view, camera, v, time) {
    const sun = view.sun; if (!sun) return; view.sky.position.copy(camera.position); view.sky.material.uniforms.time.value = time;
    const step = 84 / sun.shadow.mapSize.x, x = Math.round(v.x / step) * step, z = Math.round(v.z / step) * step;
    sun.target.position.set(x, v.y, z); sun.position.set(x, v.y, z).addScaledVector(view.sunDir, 120); sun.target.updateMatrixWorld();
  },
  dispose(view) { view.envRT?.dispose(); view.envRT = null; },
};
