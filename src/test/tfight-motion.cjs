// Peleas más fluidas: los golpes en movimiento conservan el impulso y deslizan los pies, cada personaje
// tiene sus propios golpes normales, el cuerpo reacciona según su peso y su forma (los pesados se plantan,
// los ligeros salen volando), la patada en picada baja en diagonal, quedan los 8 escenarios y dibujarlos
// nunca toca la simulación. Todo sigue siendo determinista para el online.
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await p.addInitScript(()=>{requestAnimationFrame=()=>0;navigator.getGamepads=()=>[];});await p.route('**/config.js',r=>r.fulfill({body:'window.APYV_CONFIG={};'}));await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);
 const checks=await p.evaluate(()=>{
  const out=[],ok=(name,pass,details)=>out.push({name,pass:!!pass,details});Audio8.sfx=()=>{};Audio8.playSong=()=>{};Rumble.play=()=>{};
  // pelea de dos, sin cerebro, los dos parados en el piso principal
  const duel=(char,victim,stage='stadium')=>{APP.startBattle({players:[{port:0,char,dev:'kb1'},{port:1,char:victim,dev:'kb2'}],stage,rules:{mode:'stock',stocks:3,items:0}});const B=APP.battle;B.phase='fight';B.t=400;const [a,t]=B.fighters;a.brain=t.brain=null;
   const ground=(f,gx)=>{const sf=B.stage.surfaces().filter(q=>!q.plat&&gx>=q.x&&gx<=q.x+q.w).sort((q,r)=>q.y-r.y)[0];f.x=gx;if(sf){f.y=sf.y;f.grounded=true;f.surface=sf;}};
   for(const f of [a,t]){f.state='idle';f.vx=f.vy=0;f.invuln=0;f.shieldHp=999;}ground(a,0);a.face=1;ground(t,400);t.face=-1;return {B,a,t,ground};};
  // 1. los dos mundos más nuevos ya no están; quedan ocho
  const ids=STAGE_INFO.map(s=>s.id);
  ok('the Mercado and Sierra arenas are gone and the 8 classic stages remain',ids.length===8&&!ids.some(i=>/mercado|sierra/.test(i))&&!STAGE_DEFS.mercado&&!STAGE_DEFS.sierra,{ids});
  // 2. golpes únicos: ninguna animación de los 15 golpes normales se repite entre personajes
  const keys=['jab1','jab2','jab3','ftilt','utilt','dtilt','dash','fsmash','usmash','dsmash','nair','fair','bair','uair','dair'],use={};
  for(const id of CHAR_ORDER){const mv=buildMoveset(id);for(const k of keys){if(!mv[k])continue;const a=(STYLE[id]&&STYLE[id][k])||mv[k].anim||k;(use[a]=use[a]||new Set()).add(id);}}
  const shared=Object.entries(use).filter(([,s])=>s.size>1).map(([a,s])=>a+':'+[...s].join('/'));
  ok('every character throws its own normals: no animation is shared across the roster',shared.length===0&&CHAR_ORDER.length>=15,{chars:CHAR_ORDER.length,shared});
  const sigHits=Object.keys(SIG_MOVES).every(id=>{const mv=buildMoveset(id);return Object.entries(SIG_MOVES[id]).every(([k,s])=>typeof s==='string'||(mv[k]&&mv[k].hits.length>=s.hits.length&&mv[k].hits.every(h=>h.f1>=h.f0&&h.r>0)));});
  ok('signature moves keep their own hit boxes through tempo and balance scaling (extra capote areas allowed)',sigHits);
  // 3. reacciones por cuerpo: el mismo golpe planta al pesado y levanta al ligero
  const react=(victim,key,pct)=>{const {B,a,t,ground}=duel('daniel',victim);const s=a.size();ground(t,a.x+(48+t.hurtbox().w*0.35)*s);t.percent=pct;a.startMove(key);
   let hit=-1,n=0,gr=0,x0=t.x;for(let i=0;i<150;i++){B.advance();if(hit<0&&t.state==='hitstun'){hit=i;x0=t.x;}if(hit>=0){if(t.state!=='hitstun'&&n>4)break;n++;if(t.grounded)gr++;}}
   return {hit:hit>=0,ground:n?gr/n:0,slide:Math.round(Math.abs(t.x-x0))};};
  const heavy=['dino','torito','chispa'].map(v=>[v,react(v,'ftilt',0)]),light=['michi','axo','nicole','pablo'].map(v=>[v,react(v,'ftilt',0)]);
  ok('a tilt at 0% leaves heavy bodies planted on their heels',heavy.every(([,r])=>r.hit&&r.ground>=0.8),{heavy});
  ok('the same tilt pops light bodies off their feet',light.every(([,r])=>r.hit&&r.ground<=0.5),{light});
  const fsD=react('dino','fsmash',60),fsM=react('michi','fsmash',60);
  ok('a smash at 60% sends a light cat much farther than a heavy dinosaur',fsD.hit&&fsM.hit&&fsM.slide>fsD.slide*1.6,{dino:fsD,michi:fsM});
  // 4. golpes en movimiento: correr y pegar conserva el impulso y los pies se deslizan
  const swing=(running)=>{const {B,a}=duel('nacho','torito');if(running){a.state='run';a.vx=a.ch.run;}const x0=a.x;a.startMove('ftilt');let legs=null;
   for(let i=0;i<10;i++){B.advance();if(i===3)legs=a.pose&&a.pose.legF&&a.pose.legF.slice();}return {dx:Math.round(a.x-x0),carry:!!(a.move&&a.move.carry),legs};};
  const still=swing(false),run=swing(true);
  ok('an attack thrown while running keeps its momentum instead of stopping dead',run.carry&&run.dx>still.dx+15,{still:still.dx,running:run.dx});
  ok('while it slides, the legs brace in a slide instead of standing still',run.legs&&still.legs&&Math.abs(run.legs[0]-still.legs[0])+Math.abs(run.legs[1]-still.legs[1])>0.12,{still:still.legs,running:run.legs});
  // 5. la patada en picada de Pablo baja en diagonal con el pie por delante
  const dive=(()=>{const {B,a}=duel('pablo','torito');a.y-=320;a.grounded=false;a.surface=null;a.state='air';a.vx=0;a.vy=0;a.startMove('dair');const h=a.move.def.hits[0];let x0=null,y0=null,x1=0,y1=0;
   for(let i=0;i<40&&a.move;i++){B.advance();if(!a.move)break;if(a.move.f===h.f0){x0=a.x;y0=a.y;}if(a.move.f<=h.f1){x1=a.x;y1=a.y;}}return {dx:Math.round(x1-x0),dy:Math.round(y1-y0)};})();
  ok("Pablo's dive kick travels down and forward while it hits",dive.dx>20&&dive.dy>25,dive);
  // 6. dibujar los escenarios (normal, ligero y miniatura) no toca la simulación ni falla
  const drawErr=[],drift=[];
  for(const id of ids){
   const sim=draw=>{const B=new Battle({seed:777,stage:id,players:[{port:0,char:'chupa',cpu:9},{port:1,char:'dino',cpu:9}],rules:{mode:'stock',stocks:99,items:0,time:0}},{demo:true});
    for(let i=0;i<240;i++){B.update();if(draw&&i%3===0){try{ART.lite=i%2===0;B.draw();}catch(e){drawErr.push(id+': '+e.message);}}}ART.lite=false;return B.checksum();};
   if(sim(false)!==sim(true))drift.push(id);
   try{ART.lowRes=0.25;const B=new Battle({seed:1,stage:id,players:[{port:0,char:'daniel',cpu:5},{port:1,char:'axo',cpu:5}],rules:{mode:'stock',stocks:3,items:0}},{demo:true});B.update();B.draw();}catch(e){drawErr.push(id+' (miniatura): '+e.message);}finally{ART.lowRes=0;}
  }
  ok('every stage draws in normal, light and thumbnail modes without errors',drawErr.length===0,{drawErr});
  ok('drawing the stages never changes the fight (online stays in sync)',drift.length===0,{drift});
  // 7. las áreas de golpe que salen del cuerpo dibujado (puño, pie, cola) no cambian después de una pelea:
  //    el meneo de la cola es solo de dibujo (antes el coletazo del dino pegaba en otro lugar en la revancha)
  const dump=()=>{const o={};for(const id of CHAR_ORDER){const mv=buildMoveset(id);for(const k in mv)if(mv[k]&&mv[k].hits)mv[k].hits.forEach((h,i)=>{o[id+'.'+k+'.'+i]=h.x+','+h.y;});}return o;};
  const before=dump();{const B=new Battle({seed:5,stage:'temple',players:['dino','axo','chupa','torito'].map((c,i)=>({port:i,char:c,cpu:9})),rules:{mode:'stock',stocks:99,items:0,time:0}},{demo:true});for(let i=0;i<600;i++){B.update();if(i%5===0)B.draw();}}
  const after=dump(),moved=Object.keys(before).filter(k=>before[k]!==after[k]);
  ok('hit boxes measured from the drawn body are the same in the rematch (tail sway is drawing only)',moved.length===0,{moved});
  // 8. determinista con el movimiento nuevo y los golpes únicos: igual cuadro a cuadro, también al resimular
  const simF=resim=>{const B=new Battle({seed:9090,stage:'temple',players:[{port:0,char:'pablo',cpu:9},{port:1,char:'chupa',cpu:9},{port:2,char:'dino',cpu:9},{port:3,char:'michi',cpu:9}],rules:{mode:'stock',stocks:99,items:0,time:0}},{demo:true});B.resim=resim;
   const sums=[];for(let i=0;i<1500;i++){B.update();sums.push(B.checksum());}return {sums,pct:B.fighters.map(f=>Math.round(f.percent))};};
  const s1=simF(false),s2=simF(false),s3=simF(true);
  ok('identical fights stay in lockstep with the new motion and moves, also when resimulated',s1.sums.every((x,i)=>x===s2.sums[i]&&x===s3.sums[i])&&s1.pct.some(v=>v>0),{pct:s1.pct});
  return out;
 });for(const c of checks)console.log((c.pass?'PASS ':'FAIL ')+c.name+' '+JSON.stringify(c.details));console.log((errors.length?'FAIL ':'PASS ')+'no browser errors '+JSON.stringify(errors));console.log(JSON.stringify({passed:checks.filter(c=>c.pass).length+!errors.length,total:checks.length+1}));if(checks.some(c=>!c.pass)||errors.length)process.exitCode=1;
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
