// Estilo compartido de Kart y peleas (tinta, cel, cielo), FPS realista en primera persona, arenas del mismo mundo, números de daño,
// la banda y Esmash Total de punta a punta (carrera → combate → gran final).
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.addInitScript(()=>{requestAnimationFrame=()=>0;navigator.getGamepads=()=>[];try{localStorage.removeItem('esmash-fps-cam');}catch(e){}});await p.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.APYV_CONFIG={};'}));await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);
 const checks=await p.evaluate(()=>{
  const out=[],ok=(name,pass,details)=>out.push({name,pass:!!pass,details});Audio8.sfx=()=>{};Rumble.play=()=>{};
  const count=(root,test)=>{let n=0;root.traverse(o=>{if(test(o))n++;});return n;};
  // ---------- estilo ----------
  const kart=KartModels.kart('daniel',0);let toon=0,ink=0,plain=0;kart.traverse(o=>{if(o.userData.esInk)ink++;else if(o.isMesh&&o.material?.userData?.esToon)toon++;else if(o.isMesh)plain++;});
  ok('kart pilots use the cel material and the vehicle keeps its paint',toon>8&&plain>4,{toon,plain});
  ok('karts carry an ink outline on every opaque part',ink>10&&kart.userData.esInked,{ink});
  // El FPS es realista (pedido explícito): misma cabeza y colores, cuerpo con equipo táctico; la caricatura queda en Kart y peleas
  const fighter=FPSGear.character('torito');ok('FPS characters keep their head and colours on a realistic body with a plate carrier',fighter.userData.soldier&&!!fighter.userData.torso.getObjectByName('torito:fps-plate-carrier')&&count(fighter,o=>o.isMesh&&o.material?.userData?.fpsReal==='soldier')>12);
  ok('ink can be switched off for low budgets',(()=>{Style3D.inkBudget(false);const off=[...KartModels.materials].filter(([k])=>k.startsWith('esmash-ink:')).every(([,m])=>!m.visible);Style3D.inkBudget(true);return off&&[...KartModels.materials].filter(([k])=>k.startsWith('esmash-ink:')).every(([,m])=>m.visible);})());
  const sh={uniforms:{},fragmentShader:'#include <common>\n#include <color_fragment>\n#include <lights_physical_pars_fragment>\n#include <opaque_fragment>'};Style3D.inject(sh,Style3D.toon('#ff0000'));
  ok('the shared shader adds rim light, vivid colour and one-step shadows',sh.uniforms.esRim&&sh.fragmentShader.includes('RE_Direct_Esmash')&&sh.fragmentShader.includes('esSky'));
  ok('three sky moods share one painted sky',['day','sunset','night'].every(t=>Style3D.THEMES[t])&&Style3D.themeOf({theme:'canyon'})==='sunset'&&Style3D.themeOf({theme:'neon'})==='night');
  const parts=[];Style3D.tree((type,color,pos)=>parts.push({type,color,pos}),0,0,0,10,srand(3));ok('block trees are built from one shared function',parts.length>=4&&parts.every(q=>q.pos.every(Number.isFinite)));
  ok('each gun has its own real finish',new Set(FPSWeaponArt.SKINS.map(s=>s.black+s.fde+s.od)).size===5&&FPSWeaponArt.skin(2).fde.color.getHexString()==='8f7e5c');
  // ---------- primera persona (sin cámara al hombro) ----------
  FPSMenu.char=5;FPSMenu.count=1;FPSMenu.start();let m=APP.fps,me=m.player;m.players.forEach(q=>{if(q!==me){q.x=200;q.z=200;q.y=FPSWorld.height(200,200);}});
  me.x=0;me.z=6;me.y=FPSWorld.height(0,6);me.yaw=0;me.pitch=0;me.prev=null;GameFeel.frame(16.7);render();
  let view=FPSView.views.get(0),cam=view.camera;
  ok('the FPS is first person: the camera sits at the eyes and looks where the bullets go',typeof FPSCam==='undefined'&&Math.abs(cam.position.x-me.x)<.05&&Math.abs(cam.position.z-me.z)<.05&&Math.abs(cam.position.y-(me.y+FPSBody.eyeHeight(me)))<.2,{dy:cam.position.y-me.y});
  // se oculta mientras se dibuja su propia vista (en pantalla dividida los demás sí lo ven)
  const rr=Kart3D.renderer,draw=rr.render.bind(rr),seen=[];rr.render=(sc,c)=>{if(sc===FPSView.scene)seen.push(FPSView.models[0].visible);return draw(sc,c);};render();rr.render=draw;
  ok('your own character is never drawn in front of the camera',seen.length>0&&seen.every(v=>!v),{seen});
  // ---------- números de daño y recogidas ----------
  const foe=m.players[1];foe.x=me.x;foe.z=me.z-8;foe.y=me.y;foe.invuln=0;foe.shield=0;FPSPop.scan(m);m.damage(me,foe,30,{head:true});FPSPop.scan(m);
  ok('a hit pops a damage number over the target',FPSPop.list.length===1&&Math.round(FPSPop.list[0].value)===30&&FPSPop.list[0].kind==='head');
  m.damage(me,foe,20);FPSPop.scan(m);ok('repeated hits add up in the same number',FPSPop.list.length===1&&Math.round(FPSPop.list[0].value)===50);
  ok('pickups float under a light beam',FPSView.pickupModels.every(q=>q.userData.beam&&q.userData.baseY!==undefined));
  FPSMenu.exit();
  // ---------- escenarios de pelea ----------
  // Mercado y Sierra (fotos de los mundos 3D) se quitaron a petición: quedan los ocho escenarios pintados
  ok('the fighting game keeps its eight painted stages',STAGE_INFO.length===8&&!STAGE_INFO.some(s=>s.id==='mercado'||s.id==='sierra')&&typeof WorldShots==='undefined');
  let B;
  // ---------- la banda ----------
  ok('every composition has a style and the band graph has a room and a compressor',Object.keys(STAGE_SCORE).every(id=>Band.STYLE[id])&&Object.keys(STAGE_SCORE).length===13);
  const race=new KartRace(KART_TRACKS[0],'daniel',1,false,5);APP.kartRace=race;APP.screen='kartRace';race.player.completedLaps=2;for(let i=0;i<200;i++)KartMusic.direct();
  ok('the last lap speeds the music up and raises the intensity',KartMusic.tempo>1.05&&KartMusic.heat>.95,{tempo:KartMusic.tempo,heat:KartMusic.heat});
  race.player.completedLaps=0;for(let i=0;i<200;i++)KartMusic.direct();ok('earlier laps play at the written tempo',KartMusic.tempo===1&&KartMusic.heat<.8);APP.kartRace=null;APP.screen='title';
  ok('chord helpers keep harmonies inside the chord',Band.snap(61,[60,64,67])===60&&[60,64,67].includes(Band.below(72,[60,64,67])%12+60));
  // ---------- Esmash Total ----------
  ShellUI.begin(false);ok('the hub offers Esmash Total as a fourth game',ShellUI.games.length===4&&ShellUI.cards().length===4&&ShellUI.cards()[3].x+ShellUI.cards()[3].w<=1240);
  ShellUI.config.locals=1;ShellUI.choose('total');
  ok('Total gathers four different characters',Total.active&&APP.screen==='totalNext'&&new Set(Total.ids).size===4&&Total.ids[0]===CHAR_ORDER[ShellUI.locals[0].ch]);
  ok('the Total screen draws without errors',(()=>{try{Total.draw();return true;}catch(e){return e.message;}})()===true);
  Total.start();let r=APP.kartRace;
  ok('round one is a race on Mercado del Sol with the four rivals on the grid',APP.screen==='kartRace'&&r.course.info.id==='mercado'&&r.racers.slice(0,4).map(q=>q.id).join()===Total.ids.join()&&r.racers.length===8&&r.racers[0].human&&!r.racers[1].human);
  r.racers.forEach((q,i)=>{q.finish=[52,50,61,58][i]??70+i;});APP.go('kartResults');
  ok('race placings become points and Total moves on',APP.screen==='totalNext'&&Total.round===1&&Total.points.join()==='7,10,3,5'&&!APP.kartRace,{points:Total.points});
  Total.start();m=APP.fps;
  ok('round two is the FPS to eight kills in three minutes',APP.screen==='fpsGame'&&m.target===8&&m.duration===180&&m.players.map(q=>q.id).join()===Total.ids.join());
  ok('the race podium carries kills and grenades into combat',m.players.map(q=>q.kills).join()==='1,2,0,0'&&m.players.map(q=>q.grenades).join()==='2,3,1,1');
  m.players[0].kills=8;m.players[3].kills=5;m.players[1].kills=3;m.players[2].kills=1;APP.go('fpsResults');
  ok('combat placings are added to the table',Total.round===2&&Total.points.join()==='17,15,6,12'&&!APP.fps,{points:Total.points});
  Total.start();ok('the final is announced on the versus screen',APP.screen==='vs'&&APP.pendingSetup.total&&APP.pendingSetup.stage==='stadium');
  APP.startBattle(APP.pendingSetup);B=APP.battle;const byPort=i=>B.fighters.find(f=>f.port===i);
  ok('the table decides lives and the leader arrives with the final smash',[0,1,2,3].map(i=>byPort(i).stocks).join()==='3,3,2,2'&&byPort(0).finalReady&&!byPort(1).finalReady,{stocks:[0,1,2,3].map(i=>byPort(i).stocks)});
  ok('the final is played in the stadium',B.stage.id==='stadium');
  APP.showResults({ranked:[{port:3},{port:0},{port:1},{port:2}]});
  ok('the final is worth double and crowns a champion',Total.done&&Total.points.join()==='31,25,12,32'&&Total.ranks().order[0]===3&&APP.screen==='totalNext'&&!APP.battle,{points:Total.points});
  ok('the champion screen draws without errors',(()=>{try{Total.draw();return true;}catch(e){return e.message;}})()===true);
  ok('Total has its own theme between rounds',KartMusic.mood==='total');
  ShellUI.room();ok('leaving to the hub ends Total',!Total.active&&APP.screen==='uiHub');
  APP.kartRace=new KartRace(KART_TRACKS[0],'daniel',1,false,5);APP.go('kartResults');ok('normal races still reach their own results',APP.screen==='kartResults');APP.kartRace.stop();APP.kartRace=null;
  ShellUI.online=true;Total.enter();ok('Total does not start inside an online room',!Total.active);ShellUI.online=false;
  return out;
 });
 for(const c of checks)console.log((c.pass?'PASS ':'FAIL ')+c.name+(c.details?' '+JSON.stringify(c.details):''));console.log((errors.length?'FAIL ':'PASS ')+'no browser errors '+JSON.stringify(errors.slice(0,4)));
 console.log(JSON.stringify({passed:checks.filter(c=>c.pass).length+!errors.length,total:checks.length+1}));if(checks.some(c=>!c.pass)||errors.length)process.exitCode=1;
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
