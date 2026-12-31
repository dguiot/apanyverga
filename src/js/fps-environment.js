'use strict';
// FPS-only art: physical metre UVs, layered landscape, batched foliage and
// architectural details. Collidable cover is always sourced from FPSWorld.
const FPSScenery={
 textures:new Map(),materials:new Map(),
 begin(){this.textures.clear();this.materials.clear();},
 // Material realista por tipo de superficie (texturas de FPSTex con su mosaico en metros). Las piezas usan
 // UV en unidades de 3.5 m; repeat convierte eso al tamaño real de cada patrón.
 TILE:{plaster:2.6,stone:1.6,grass:2.6,earth:2.4,steel:1.6,wood:1.1,roof:3,concrete:3,sandbag:.55,gabion:1.4,supply:1.1,cliff:5,brick:1.3},
 KIND:{plaster:'plaster',stone:'pavers',grass:'grass',earth:'dirt',steel:'metal',wood:'wood',roof:'concrete',concrete:'concrete',sandbag:'fabric',gabion:'gravel',supply:'wood',cliff:'rock',brick:'brick'},
 // los colores de juguete del mundo se vuelven pintura real: menos saturada y sin blancos puros
 real(color,paint){const c=new KartGL.Color(color),h={};c.getHSL(h);c.setHSL(h.h,Math.min(h.s*(paint?.5:.42),paint?.42:.38),paint?clamp(h.l*.95,.5,.86):clamp(h.l*.82,.16,.72));return '#'+c.getHexString();},
 material(kind,color='#ffffff',vertexColors=false){
  const key=kind+color+vertexColors;if(this.materials.has(key))return this.materials.get(key);
  let m;
  if(kind==='window')m=new KartGL.MeshPhysicalMaterial({color:'#1d2a2f',roughness:.04,metalness:0,envMapIntensity:1.35,clearcoat:1,clearcoatRoughness:.02}); // vidrio: refleja el cielo
  else{const r=3.5/(this.TILE[kind]||2.5),tex=this.KIND[kind]||'concrete';
   // la textura ya trae su color: el tinte solo matiza (si no, color × textura oscurece dos veces); el aplanado sí se pinta
   const tint=kind==='grass'||kind==='earth'||kind==='cliff'?color:tex==='plaster'?this.real(color,true):'#'+new KartGL.Color('#ffffff').lerp(new KartGL.Color(this.real(color)),.4).getHexString();
   m=FPSTex.material(tex,{color:tint,repeat:[r,r],vertexColors});}
  this.materials.set(key,m);return m;
 },
 // auto compacto: carrocería con pintura metálica, cabina con vidrios oscuros, llantas, defensas y faros
 car(b,batch){
  // pintura automotriz con barniz (refleja el cielo), cristales oscuros, hule y cromo
  const T=KartGL,pk='fps-car-paint:'+b.color,paint=this.materials.get(pk)||this.materials.set(pk,new T.MeshPhysicalMaterial({color:this.real(b.color||'#f25c54'),metalness:.55,roughness:.38,clearcoat:1,clearcoatRoughness:.06})).get(pk),glass=this.material('window'),rubber=KartModels.mat('#18191a',0,.9),trim=KartModels.mat('#26292b',.3,.6),chrome=KartModels.mat('#b8bec2',.9,.25),lamp=KartModels.mat('#eef3f2',.2,.2,'#2b2b26'),tail=KartModels.mat('#a3241f',.2,.3,'#3a0806');
  const ry=b.rot?Math.PI/2:0,c=Math.cos(ry),s=Math.sin(ry),at=(x,y,z)=>[b.x+x*c+z*s,b.y+y,b.z-x*s+z*c],add=(type,m,p,sc,r=[0,0,0])=>batch.add(type,m,at(...p),sc,[r[0],r[1]+ry,r[2]]);
  FPSGear.rounded();add('fps-rounded',paint,[0,.52,0],[1.82,.66,4.4]);add('fps-rounded',paint,[0,1.1,-.18],[1.6,.56,2.25]);
  add('box',glass,[0,1.1,.98],[1.46,.48,.05],[-.62,0,0]);add('box',glass,[0,1.1,-1.33],[1.42,.44,.05],[.66,0,0]);for(const x of [-1,1])add('box',glass,[x*.805,1.13,-.18],[.03,.38,1.95]);
  for(const x of [-1,1])for(const z of [-1.36,1.36]){add('cylinder',rubber,[x*.82,.33,z],[.33,.24,.33],[0,0,Math.PI/2]);add('cylinder',chrome,[x*.95,.33,z],[.2,.02,.2],[0,0,Math.PI/2]);}
  for(const z of [-1,1])add('fps-rounded',trim,[0,.42,z*2.22],[1.86,.2,.16]);add('box',trim,[0,.66,2.205],[.8,.16,.02]);
  for(const x of [-1,1]){add('box',lamp,[x*.62,.66,2.2],[.32,.12,.03]);add('box',tail,[x*.66,.7,-2.2],[.3,.13,.03]);add('box',trim,[x*.93,1.02,.55],[.08,.06,.18]);}
 },
 // tambo de 200 litros con aros y tapa
 barrel(b,batch){const paint=this.material('steel',b.color||'#2f4f7a'),rim=this.material('steel',shade(b.color||'#2f4f7a',-.25));batch.add('cylinder',paint,[b.x,b.y+.44,b.z],[.29,.88,.29]);for(const y of [.29,.59])batch.add('torus',rim,[b.x,b.y+y,b.z],[.295,.295,.295],[Math.PI/2,0,0]);batch.add('cylinder',rim,[b.x,b.y+.885,b.z],[.27,.012,.27]);},
 box(view,b,batch){
  if(b.type==='trunk')return; // el tronco lo dibuja su árbol (corteza y ramas); la caja solo es colisión
  if(b.type==='car'){this.car(b,batch);return;}if(b.type==='barrel'){this.barrel(b,batch);return;}
  if(['sandbag','gabion','supply'].includes(b.type)){this.cover(b,batch);return;}
  if(b.finish==='window'){batch.add('box',this.material('window','#c6d3d5'),[b.x,b.y+b.h/2,b.z],[b.w,b.h,b.d]);return;}
  const T=KartGL,geo=new T.BoxGeometry(b.w,b.h,b.d),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,(nx>.5?p.getZ(i):p.getX(i))/3.5,(ny>.5?p.getZ(i):p.getY(i))/3.5);}
  // un edificio de cada tres es de ladrillo aparente; los demás, aplanado pintado en tonos de pueblo
  const brick=b.type==='plaster'&&b.building&&Math.abs(Math.round(b.building.x*7+b.building.z*3))%3===0;
  const kind=b.finish==='concrete'||b.finish==='floor'?'concrete':brick?'brick':b.type==='plaster'?'plaster':['steel','container'].includes(b.type)?'steel':b.type==='roof'?'roof':['crate','bridge'].includes(b.type)?'wood':b.type==='barrier'?'concrete':'stone';
  const color=brick?'#c8c0b8':(b.finish==='concrete'?'#c9c5bd':b.finish==='floor'?'#b9b2a6':null)||(b.type==='container'?['#7a3a2c','#2f4a5e','#4b5c3b','#8a6a2e'][Math.abs(Math.round(b.x+b.z))%4]:null)||b.color||({roof:'#bdb8ae',crate:'#a37a4f',barrier:'#c9c4b8',steel:'#6c7278',bridge:'#8f6d4b',stone:'#b8b0a2'}[b.type])||'#c9c4b8';
  batch.geometry(geo,this.material(kind,color),[b.x,b.y+b.h/2,b.z]);
 },
 cover(q,batch){
  const T=KartGL,bag=q.type==='sandbag',rock=q.type==='gabion',mat=this.material(bag?'sandbag':rock?'gabion':'wood',bag?'#f2d896':rock?'#cfd2dc':'#5fc0a8'),rim=this.material('steel','#4f6f8f'),wood=this.material('wood','#f0c070');
  // The dense core fills its collision envelope. The small bevel is cosmetic.
  const geo=new T.BoxGeometry(q.w-(bag?.05:0),q.h-(bag?.3:0),q.d*(bag?.4:1));batch.geometry(geo,mat,[q.x,q.y+q.h/2,q.z]);
  if(bag){
   if(!KartModels.geometry.has('fps-sandbag')){const g=new T.BoxGeometry(1,1,1,4,3,4),p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)),inner=v.clone().clampScalar(-.3,.3),normal=v.clone().sub(inner).normalize();v.copy(inner).addScaledVector(normal,.2);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z);}KartModels.geometry.set('fps-sandbag',g);}
   const count=Math.ceil(q.w/.85),width=q.w/count;for(let row=0;row<4;row++)for(let i=0;i<count+(row%2);i++){const start=Math.max(-q.w/2,-q.w/2+(i-(row%2)*.5)*width),end=Math.min(q.w/2,-q.w/2+(i+1-(row%2)*.5)*width);batch.add('fps-sandbag',mat,[q.x+(start+end)/2,q.y+.155+row*.3,q.z],[(end-start)*1.035,.32,q.d*1.035]);}
  }
  else if(rock){for(const s of [-1,1]){batch.add('box',rim,[q.x+s*q.w/2,q.y+q.h/2,q.z],[.035,q.h,.035]);batch.add('box',rim,[q.x,q.y+q.h,q.z+s*q.d/2],[q.w,.025,.025]);}}
  else{for(const side of [-1,1])for(const k of [-1,1]){batch.add('box',rim,[q.x+k*q.w*.36,q.y+q.h/2,q.z+side*(q.d/2+.025)],[.09,q.h,.05]);batch.add('box',wood,[q.x,q.y+q.h/2+k*(q.h/2-.1),q.z+side*(q.d/2+.04)],[q.w,.13,.08]);}batch.add('box',rim,[q.x,q.y+q.h+.025,q.z],[q.w,.04,q.d]);}
 },
 batch(){const bins=new Map(),T=KartGL;return {geometry(g,mat,pos){g.translate(...pos);if(!bins.has(mat))bins.set(mat,[]);bins.get(mat).push(g);},add(type,mat,pos,scale,rot){const g=KartModels.geo(type).clone().applyMatrix4(KartModels.matrix(pos,scale,rot));if(!bins.has(mat))bins.set(mat,[]);bins.get(mat).push(g);},finish(scene,cast=true){for(const [mat,gs0]of bins){const mixed=gs0.some(g=>!g.index)&&gs0.some(g=>g.index),gs=mixed?gs0.map(g=>{if(!g.index)return g;const n=g.toNonIndexed();g.dispose();return n;}):gs0;gs.forEach(g=>g.clearGroups());const merged=T.mergeGeometries(gs,false),mesh=new T.Mesh(merged,mat);gs.forEach(g=>g.dispose());mesh.castShadow=cast;mesh.receiveShadow=true;scene.add(mesh);}bins.clear();}};},
 build(view){
  this.begin();const T=KartGL,scene=view.scene;FPSSky.build(view);
  // suelo: pesos de pasto/tierra/roca/grava por vértice (pendiente, caminos, orilla del río, manchas) para el sombreador
  const lite=ART.lite||IS_XBOX,buildings=FPSWorld.decor.filter(b=>b.type==='building'),terrain=new T.PlaneGeometry(630,630,180,180),p=terrain.attributes.position,uv=terrain.attributes.uv,colors=[],splat=[];
  const avg=[[.36,.42,.2],[.48,.38,.27],[.47,.45,.41],[.42,.38,.34]];
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=-p.getY(i),h=FPSWorld.height(x,z),building=buildings.find(b=>Math.abs(x-b.x)<b.w/2+1.6&&Math.abs(z-b.z)<b.d/2+1.6);p.setZ(i,building?Math.min(h,building.y-.12):h);uv.setXY(i,x/4,z/4);
   const slope=Math.min(1,Math.hypot(FPSWorld.height(x+1,z)-FPSWorld.height(x-1,z),FPSWorld.height(x,z+1)-FPSWorld.height(x,z-1))/2),river=Math.abs(x+115),path=Math.min(Math.abs(x),Math.abs(z-25)*.8),S=FPSNature.splat(x,z,h,slope,river,path);
   splat.push(...S.w);if(lite){const c=[0,1,2].map(k=>S.w.reduce((a,w,j)=>a+w*avg[j][k],0)*S.tint[k]);colors.push(...c);}else colors.push(...S.tint);}
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.setAttribute('splat',new T.Float32BufferAttribute(splat,4));terrain.computeVertexNormals();
  const ground=view.mesh(terrain,FPSNature.terrainMaterial(lite),[0,0,0]);ground.rotation.x=-Math.PI/2;ground.name='fps-contoured-terrain';
  this.ridges(view);const solids=this.batch();for(const b of FPSWorld.solids)this.box(view,b,solids);solids.finish(scene);
  const batch=this.batch(),stone=this.material('concrete','#b9b4aa'),cream=KartModels.mat('#d8d2c4',0,.7),dark=KartModels.mat('#2b2e31',.5,.55),metal=this.material('steel','#6c7177'),wood=this.material('wood','#a0784e'),blue=this.material('steel','#5b6168');
  for(const b of FPSWorld.decor.filter(b=>b.type==='building'))FPSArchitecture.build(view,b,batch);
  for(const b of FPSWorld.solids.filter(b=>b.type==='container')){for(const z of [-1,1])for(let i=-2;i<=2;i++)batch.add('box',metal,[b.x+i*b.w/6,b.y+1.5,b.z+z*(b.d/2+.05)],[.04,2.6,.07]);batch.add('box',cream,[b.x-2,b.y+1.4,b.z+b.d/2+.07],[1.8,.6,.03]);}
  for(const b of FPSWorld.solids.filter(b=>b.type==='crate'))for(const side of [-1,1]){for(const x of [-1,1])batch.add('box',metal,[b.x+x*(b.w/2-.12),b.y+b.h/2,b.z+side*(b.d/2+.025)],[.12,b.h,.06]);for(const j of [-1,1])batch.add('box',wood,[b.x,b.y+b.h/2+j*(b.h/2-.12),b.z+side*(b.d/2+.08)],[b.w,.18,.09]);batch.add('box',wood,[b.x,b.y+b.h/2,b.z+side*(b.d/2+.05)],[b.w*1.17,.17,.08],[0,0,side*.58]);}
  // The central square is readable from ground level; paving and dirt trails
  // are draped over the same height function used by the player capsule.
  // plaza de adoquín (los caminos de tierra ya salen del propio suelo); jardineras de concreto con arbustos
  this.patch(view,0,0,31,35,'stone','#d8cfc0',.024);this.planters=[];
  for(const [x,z]of [[-20,-19],[20,20],[-28,29],[28,-31]]){const y=FPSWorld.height(x,z);batch.add('box',stone,[x,y+.22,z],[4,.44,3]);batch.add('box',this.material('earth','#5a4632'),[x,y+.45,z],[3.6,.02,2.6]);for(let j=0;j<4;j++)this.planters.push({x:x+(j%2-.5)*1.7,y:y+.4,z:z+(j<2?-.6:.6),yaw:j*1.7,k:.8+j%2*.25});}
  for(const x of [-13,13])for(const z of [-32,32]){const y=FPSWorld.height(x,z);batch.add('branch',dark,[x,y+3.4,z],[.065,6.8,.065]);batch.add('box',dark,[x+.6,y+6.8,z],[1.3,.08,.1]);batch.add('box',KartModels.mat('#e8e2cf',0,.4,'#2a2414'),[x+1.15,y+6.7,z],[.45,.06,.4]);}
  const gate=view.sign('SIERRA  //  DISTRITO 01');gate.scale.set(.9,.8,1);gate.position.set(0,FPSWorld.height(0,-76)+6.7,-74.98);scene.add(gate);
  const tower=FPSWorld.decor.find(b=>b.type==='tower');for(const x of [-3,3])for(const z of [-3,3])batch.add('box',blue,[tower.x+x,tower.y+10.5,tower.z+z],[.12,2.4,.12]);batch.add('box',metal,[tower.x,tower.y+11.7,tower.z],[8,.18,8]);
  batch.finish(scene);this.vegetation(view);this.river(view);this.grounding(view);
 },
 // asentar lo que está en el suelo: sombra de contacto suave bajo coberturas, autos y tambos, y una franja de
 // mugre en la base de los edificios (dejando libres las puertas). Dos mallas en total.
 grounding(view){
  const T=KartGL,tex=(draw)=>{const cv=mkCanvas(128,128),c=cv.getContext('2d');draw(c);const t=new T.CanvasTexture(cv);return t;};
  const blob=tex(c=>{const g=c.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.55,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,128,128);});
  const grime=tex(c=>{const g=c.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(34,29,22,.62)');g.addColorStop(.35,'rgba(40,34,26,.28)');g.addColorStop(1,'rgba(40,34,26,0)');c.fillStyle=g;c.fillRect(0,0,128,128);for(let i=0;i<40;i++){c.fillStyle='rgba(30,25,20,.08)';c.fillRect(Math.random()*128,40+Math.random()*88,1+Math.random()*3,10+Math.random()*40);}});
  const shadows=[],strips=[];
  for(const b of FPSWorld.solids){if(!['car','barrel','crate','sandbag','gabion','supply','container'].includes(b.type))continue;const g=new T.PlaneGeometry(b.w+1.3,b.d+1.3);g.rotateX(-Math.PI/2);g.translate(b.x,FPSWorld.height(b.x,b.z)+.03,b.z);shadows.push(g);}
  for(const b of FPSWorld.decor.filter(b=>b.type==='building'))for(const [axis,side,len]of [['z',1,b.w],['z',-1,b.w],['x',1,b.d],['x',-1,b.d]]){
   const off=(axis==='z'?b.d:b.w)/2+.245,parts=axis==='z'?[[-len/2,-1.65],[1.65,len/2]]:[[-len/2,len/2]];
   for(const [u0,u1]of parts){const g=new T.PlaneGeometry(u1-u0,1.15);if(axis==='x')g.rotateY(side*Math.PI/2);else if(side<0)g.rotateY(Math.PI);const u=(u0+u1)/2;g.translate(axis==='z'?b.x+u:b.x+side*off,b.y+.575,axis==='z'?b.z+side*off:b.z+u);strips.push(g);}}
  for(const [list,map]of [[shadows,blob],[strips,grime]]){if(!list.length)continue;const m=new T.Mesh(T.mergeGeometries(list,false),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));list.forEach(g=>g.dispose());m.renderOrder=1;view.scene.add(m);}
 },
 patch(view,x,z,w,d,kind,color,lift){const T=KartGL,geo=new T.PlaneGeometry(w,d,Math.ceil(w/2),Math.ceil(d/2)),p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const px=p.getX(i)+x,pz=-p.getY(i)+z;p.setZ(i,FPSWorld.height(px,pz)+lift);uv.setXY(i,px/3.5,pz/3.5);}geo.computeVertexNormals();const m=view.mesh(geo,this.material(kind,color),[x,0,z]);m.rotation.x=-Math.PI/2;},
 // cordilleras lejanas: bosque oscuro abajo, roca arriba y nieve en las cumbres altas; la bruma hace el resto
 ridgePalette:[['#6f8a4e','#a7a08a'],['#7a9258','#b0aa96'],['#88986e','#bab4a6']],
 ridges(view){
  const T=KartGL;for(let layer=0;layer<3;layer++){const n=180,rows=16,pos=[],colors=[],ix=[],rng=srand(881+layer),phase=rng()*6;
   const uv=[];for(let row=0;row<=rows;row++)for(let i=0;i<=n;i++){// crestas (1-|sen|): cumbres afiladas y valles redondos, en vez de dientes de sierra
    const angle=i*TAU/n,t=row/rows,envelope=Math.sin(t*Math.PI),rad=350+layer*190+t*(160+layer*50)+Math.sin(angle*19+t*12)*8*envelope,crest=(f,ph)=>1-Math.abs(Math.sin(angle*f+ph));
    const peak=64+layer*48+(Math.sin(angle*5+phase)+1)*26+crest(3,phase*.7)*40+crest(8,phase)*17,h=-13+Math.pow(envelope,1.2)*peak+(Math.sin(angle*23+t*9)*5+Math.cos(angle*41-t*5)*2.5)*envelope;
    pos.push(Math.sin(angle)*rad,h,Math.cos(angle)*rad);uv.push(i/n*60,t*9);
    const up=clamp((h+13)/Math.max(1,peak),0,1),R=this.ridgePalette[layer],c=new T.Color(R[0]).lerp(new T.Color(R[1]),clamp((up-.35)/.4,0,1));
    if(layer&&peak>150&&up>.82)c.lerp(new T.Color('#e4e8ea'),clamp((up-.82)/.1,0,1));c.multiplyScalar(.92+Math.cos(angle-1)*.08);colors.push(c.r,c.g,c.b);if(row<rows&&i<n){const k=row*(n+1)+i;ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
   const mat=FPSTex.material('rock',{vertexColors:true,color:'#ffffff',repeat:[1,1]}).clone();mat.side=T.DoubleSide;mat.userData.fpsReal='ridge';const m=view.mesh(geo,mat,[0,0,0]);m.name='fps-distant-ridge-'+layer;m.castShadow=false;
  }
 },
 // vegetación realista: árboles instanciados (los troncos de colisión los dibuja el árbol), arbustos, rocas y pasto
 vegetation(view){
  const rng=srand(772),clear=(x,z,m=2)=>!(Math.abs(x)<19||Math.abs(z-25)<7||Math.abs(x+115)<17||FPSWorld.solids.some(b=>Math.abs(x-b.x)<b.w/2+m&&Math.abs(z-b.z)<b.d/2+m));
  FPSNature.trees(view,FPSWorld.decor.filter(b=>b.type==='tree'));
  const bushes=[...(this.planters||[])];for(let i=0;i<150;i++){const x=(rng()-.5)*340,z=(rng()-.5)*340;if(!clear(x,z,3))continue;const k=.7+rng()*.8;for(let j=0;j<1+Math.floor(rng()*3);j++){const bx=x+(rng()-.5)*2.2,bz=z+(rng()-.5)*2.2;bushes.push({x:bx,y:FPSWorld.height(bx,bz)-.05,z:bz,yaw:rng()*TAU,k:k*(.8+rng()*.4)});}}
  FPSNature.bushes(view,bushes);
  const rocks=[];for(let i=0;i<90;i++){const x=(rng()-.5)*360,z=(rng()-.5)*360;if(!clear(x,z,4))continue;const s=.25+rng()*.55;rocks.push({x,y:FPSWorld.height(x,z)-s*.2,z,yaw:rng()*TAU,tilt:(rng()-.5)*.4,size:[s*(1+rng()*.6),s,s*(1+rng()*.5)]});}
  for(let i=0;i<130;i++){const z=-300+i*4.6;for(const side of [-1,1]){const x=-115+side*(12+rng()*3),s=.4+rng()*.6;rocks.push({x,y:FPSWorld.height(-115,z)-s*.15,z,yaw:rng()*TAU,tilt:rng()*.3,size:[s*(1.2+rng()),s*.7,s*(1+rng())]});}}
  FPSNature.rocks(view,rocks);
  // pasto: solo con el presupuesto completo; densidad 0 en caminos, río, plaza, edificios y bajo las coberturas
  if(!ART.lite&&!IS_XBOX){
   // huella de todo lo sólido en la misma cuadrícula de 512² del campo (sin buscar objeto por objeto)
   const N=512,cell=630/N,mask=new Uint8Array(N*N),touch=typeof TouchPad!=='undefined'&&TouchPad.active;
   for(const b of FPSWorld.solids){if(b.type==='trunk')continue;const x0=Math.max(0,Math.floor((b.x-b.w/2-.6+315)/cell)),x1=Math.min(N-1,Math.floor((b.x+b.w/2+.6+315)/cell)),z0=Math.max(0,Math.floor((b.z-b.d/2-.6+315)/cell)),z1=Math.min(N-1,Math.floor((b.z+b.d/2+.6+315)/cell));for(let z=z0;z<=z1;z++)mask.fill(1,z*N+x0,z*N+x1+1);}
   FPSNature.grass(view,(x,z,slope,ix,iz)=>{if(mask[iz*N+ix]||Math.abs(x)<17.5&&Math.abs(z)<19.5)return 0;const path=Math.min(Math.abs(x),Math.abs(z-25)*.8);return path<5.4||Math.abs(x+115)<13||slope>.55?0:1;},touch?7000:16000);}
 },
 river(view){
  const T=KartGL,geo=new T.PlaneGeometry(23,610,4,120),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,FPSWorld.waterLevel(-p.getY(i))+.04);geo.computeVertexNormals();
  view.water=FPSNature.water(view,geo);
 },
};
