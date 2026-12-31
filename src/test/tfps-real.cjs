// FPS realista: cielo físico y luz del mismo cielo, tono fílmico solo en el FPS, suelo mezclado por pendiente,
// caminos y río, árboles en cada tronco de colisión, pasto fuera de caminos y edificios, texturas sin costura,
// jugadores con cuerpo y equipo táctico, armas sin colores de juguete, sin tinta, solo primera persona y un
// modo ligero barato. Kart y peleas conservan la caricatura.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.addInitScript(()=>{requestAnimationFrame=()=>0;navigator.getGamepads=()=>[];});await p.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.APYV_CONFIG={};'}));await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);
 const checks=await p.evaluate(()=>{
  const out=[],ok=(name,pass,details)=>out.push({name,pass:!!pass,details});Audio8.sfx=()=>{};FPSAudio.play=()=>{};Rumble.play=()=>{};
  const count=(root,test)=>{let n=0;root?.traverse(o=>{if(test(o))n++;});return n;},T=()=>KartGL;
  ART.hi=true;ART.lite=false;Prefs.fx='full';
  const start=()=>{const m=new FPSMatch([{id:'daniel',gun:2,bot:false},{id:'torito',gun:3,bot:true},{id:'axo',gun:0,bot:true}]);APP.fps=m;APP.go('fpsGame');GameFeel.alpha=1;GameFeel.dt=1/60;const a=m.players[0];Object.assign(a,{x:0,z:6,y:FPSWorld.height(0,6),yaw:0,pitch:0});FPSView.draw(m);return m;};
  // ---------- luz, cielo y tono ----------
  const kartKey=KartModels.mat('#ff0000').customProgramCacheKey();let m=start(),view=FPSView,s=view.scene,r=Kart3D.renderer;
  ok('inside the FPS the shared cartoon shading is switched off',Style3D.real===true&&KartModels.mat('#ff0000').customProgramCacheKey()==='esmash:real'&&kartKey!=='esmash:real',{kartKey});
  ok('the sky is a physical sky dome and its own filtered copy lights and reflects the world',s.getObjectByName('fps-real-sky')&&s.environment===view.envRT.texture&&view.weaponScene.environment===view.envRT.texture&&s.fog?.isFogExp2);
  const tone=[];const render=r.render.bind(r);r.render=(sc,cam)=>{tone.push(r.toneMapping);return render(sc,cam);};FPSView.draw(m);r.render=render;
  ok('the FPS draws with filmic (ACES) tone mapping and hands the renderer back in neutral',tone.length&&tone.every(t=>t===T().ACESFilmicToneMapping)&&r.toneMapping===7,{tone:[...new Set(tone)],after:r.toneMapping});
  ok('no cartoon ink hull is attached to the world, players or weapons',count(s,o=>o.userData.esInk)===0&&count(view.weaponScene,o=>o.userData.esInk)===0);
  // ---------- suelo ----------
  const ground=s.getObjectByName('fps-contoured-terrain'),sp=ground.geometry.attributes.splat;
  let sums=true;for(let i=0;i<sp.count;i+=37){const t=sp.getX(i)+sp.getY(i)+sp.getZ(i)+sp.getW(i);if(Math.abs(t-1)>.02)sums=false;}
  ok('the ground blends grass, dirt, rock and gravel with weights that add up',sp&&sp.itemSize===4&&sums&&ground.material.userData.fpsReal==='terrain');
  const w=(x,z)=>{const h=FPSWorld.height(x,z),slope=Math.min(1,Math.hypot(FPSWorld.height(x+1,z)-FPSWorld.height(x-1,z),FPSWorld.height(x,z+1)-FPSWorld.height(x,z-1))/2);return FPSNature.splat(x,z,h,slope,Math.abs(x+115),Math.min(Math.abs(x),Math.abs(z-25)*.8)).w;};
  const path=w(0,-60),bank=w(-115+13.5,40),steep=FPSNature.splat(60,60,5,.9,200,200).w,meadow=FPSNature.splat(60,60,5,.05,200,200).w;
  ok('paths are dirt, the river bank is gravel, cliffs are rock and meadows are grass',path[1]>.6&&bank[3]>.5&&steep[2]>.9&&meadow[0]>.5,{path,bank,steep,meadow});
  // ---------- texturas ----------
  const g=FPSTex.get('rock'),d=g.normalMap.image.data,n=g.normalMap.image.width;let edge=0,inner=0;
  for(let y=0;y<n;y+=4){const a=(y*n+n-1)*4,b=y*n*4,c=(y*n+n/2-1)*4,e=(y*n+n/2)*4;edge+=Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1]);inner+=Math.abs(d[c]-d[e])+Math.abs(d[c+1]-d[e+1]);}
  ok('generated textures tile without a seam (the wrap edge is as smooth as the middle)',edge<inner*1.6+n,{edge,inner});
  const again=FPSTex.RECIPES.grass,o1={c:[0,0,0]},o2={c:[0,0,0]};again(.3,.7,o1,FPSTex,{});again(.3,.7,o2,FPSTex,{});
  ok('texture recipes are deterministic',o1.c.join()===o2.c.join()&&o1.h===o2.h);
  const tint=FPSScenery.real('#35b3c9',true),hsl={};new (T().Color)(tint).getHSL(hsl);
  ok('toy paint colours become muted real paint',hsl.s<=.31,{tint,s:hsl.s});
  // ---------- vegetación ----------
  const trees=FPSWorld.decor.filter(b=>b.type==='tree'),inst=[];s.traverse(o=>{if(o.isInstancedMesh&&o.name==='fps-tree-wood')inst.push(o);});
  const placed=inst.reduce((a,o)=>a+o.count,0),leaves=[];s.traverse(o=>{if(o.isInstancedMesh&&o.name==='fps-tree-leaves')leaves.push(o);});
  ok('every collision trunk gets a real tree (bark, branches and leaves) and trunks are not drawn as boxes',placed===trees.length&&leaves.every(l=>l.material.alphaTest>0&&l.castShadow&&l.userData.noAO)&&leaves.length===inst.length,{trees:trees.length,placed});
  let near=0;const mm=new (T().Matrix4)(),pos=new (T().Vector3)();for(const o of inst)for(let i=0;i<o.count;i++){o.getMatrixAt(i,mm);pos.setFromMatrixPosition(mm);if(trees.some(t=>Math.hypot(t.x-pos.x,t.z-pos.z)<.01))near++;}
  ok('trees stand exactly on their collision trunks',near===placed,{near,placed});
  const field=view.grassField,fd=field?.image.data,fN=field?.image.width,at=(x,z)=>{const i=(Math.floor((z+315)/630*fN)*fN+Math.floor((x+315)/630*fN))*4;return fd[i+1];};
  const crate=FPSWorld.solids.find(q=>q.type==='crate');
  ok('grass grows on meadows but never on paths, the river, the square or under cover',view.grass&&at(60,60)+at(-60,80)+at(80,-90)>=2&&at(0,-60)===0&&at(-115,0)===0&&at(0,0)===0&&at(crate.x,crate.z)===0,{meadows:[at(60,60),at(-60,80),at(80,-90)]});
  // ---------- jugadores y armas ----------
  const soldier=FPSView.models[1].userData;
  ok('players keep their own head but wear a realistic body, plate carrier and boots',soldier.soldier&&soldier.head.scale.x<.8&&!!soldier.torso.getObjectByName('torito:fps-plate-carrier')&&count(FPSView.models[1],o=>o.isMesh&&o.material?.userData?.fpsReal==='soldier')>12);
  const sat=hex=>{const h={};new (T().Color)(hex).getHSL(h,T().SRGBColorSpace);return h;};
  ok('weapons wear real finishes (no saturated toy colours)',FPSWeaponArt.SKINS.every(k=>Object.entries(k).every(([part,c])=>part==='wood'?sat(c).l<.4:sat(c).s<.4&&sat(c).l<.5)),{skins:FPSWeaponArt.SKINS.map(k=>k.black)});
  const gun=[...view.guns.values()][0];let toy=0;gun.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial&&!o.material.transparent){const h=sat('#'+o.material.color.getHexString());if(h.s>.55&&h.l>.3)toy++;}});
  ok('the first-person weapon and arms carry no toy colour',toy===0,{toy});
  // ---------- primera persona ----------
  ok('it is first person only: no shoulder camera and your own body is never drawn',typeof FPSCam==='undefined'&&(()=>{const r=Kart3D.renderer,draw=r.render.bind(r),seen=[];r.render=(sc,c)=>{if(sc===FPSView.scene)seen.push(FPSView.models[0].visible);return draw(sc,c);};FPSView.draw(m);r.render=draw;return seen.length&&seen.every(v=>!v);})()&&Math.abs(view.views.get(0).camera.position.y-(m.players[0].y+FPSBody.eyeHeight(m.players[0])))<.2);
  // ---------- salir y modo ligero ----------
  FPSMenu.exit();ok('leaving the FPS restores the cartoon look for Kart and fights',Style3D.real===false&&KartModels.mat('#ff0000').customProgramCacheKey()===kartKey);
  ART.lite=true;m=start();
  ok('the light budget skips the grass field and uses the single-texture ground',!FPSView.grass&&FPSView.scene.getObjectByName('fps-contoured-terrain').material.customProgramCacheKey()==='fps-terrain:1'&&FPSPost.composer===null);
  FPSMenu.exit();ART.lite=false;
  return out;
 });
 for(const c of checks)console.log((c.pass?'PASS ':'FAIL ')+c.name+' '+JSON.stringify(c.details||''));console.log((errors.length?'FAIL ':'PASS ')+'no browser errors '+JSON.stringify(errors.slice(0,3)));
 console.log(JSON.stringify({passed:checks.filter(c=>c.pass).length+!errors.length,total:checks.length+1}));if(checks.some(c=>!c.pass)||errors.length)process.exitCode=1;
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
