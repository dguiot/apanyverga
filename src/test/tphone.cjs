// Celular fluido y fácil: perfil de calidad de teléfono, pausa que no tapa el HUD, disparo automático en el FPS,
// asistencia del Kart por omisión y música que no se corta cuando los cuadros van lentos.
const {chromium,devices}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const out=[],ok=(name,pass,details)=>{out.push(!!pass);console.log((pass?'PASS ':'FAIL ')+name+(details!==undefined?' '+JSON.stringify(details):''));},errors=[];
 const page=async(dev,w,h)=>{const ctx=await b.newContext(dev?{...devices[dev],viewport:{width:w,height:h},isMobile:true,hasTouch:true}:{viewport:{width:w,height:h}});const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(dev+': '+e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;});await p.route('**/config.js',r=>r.fulfill({body:'window.APYV_CONFIG={};'}));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);await p.waitForTimeout(300);return {p,ctx};};
 try{
  // ---------- computadora: nada cambia ----------
  {const {p,ctx}=await page(null,1280,720);const r=await p.evaluate(()=>({is:Phone.is,hi:ART.hi}));ok('a desktop keeps full quality',!r.is&&r.hi,r);await ctx.close();}
  // ---------- iPhone SE (16:9, sin franjas) ----------
  {const {p,ctx}=await page('iPhone SE',667,375);
   const q=await p.evaluate(()=>{TouchPad.activate();TouchPad.measure();return {is:Phone.is,hi:ART.hi};});
   ok('a phone starts with the light quality profile (no heavy post-processing)',q.is&&!q.hi,q);
   const k=await p.evaluate(()=>{ShellUI.begin(false);ShellUI.choose('kart');ShellUI.config.locals=1;ShellUI.launch();for(let i=0;i<20;i++)step();render();return {w:Kart3D.renderer.domElement.width,assist:APP.kartRace.assist};});
   ok('the race renders at 1× on a phone (it was ~1.4×)',k.w<=1280,k);
   ok('kart steering assistance is on by default with touch',k.assist,k);
   const hud=await p.evaluate(()=>{const P=TouchPad.L.pause,r=canvas.getBoundingClientRect(),gx=(P.x-r.left)/r.width*W,gy=(P.y-r.top)/r.height*H;return {gx,gy,inside:P.inside};});
   ok('on a screen without side bars the pause button leaves the minimap and HUD corners free',hud.inside&&hud.gx>450&&hud.gx<830&&hud.gy>95&&hud.gy<160,hud);
   await p.evaluate(()=>ShellUI.room());
   const f=await p.evaluate(()=>{ShellUI.choose('fps');ShellUI.config.locals=1;ShellUI.launch();for(let i=0;i<5;i++)step();render();return {w:Kart3D.renderer.domElement.width,shadow:FPSView.sun.shadow.mapSize.x,post:!!FPSPost.composer};});
   ok('the FPS renders at 0.85× with 2048 px shadows and no GTAO/bloom on a phone',f.w<=1088&&f.shadow===2048&&!f.post,f);
   // disparo automático
   const fire=await p.evaluate(()=>{const m=APP.fps,me=m.player;m.players.forEach((q,i)=>{if(i){q.x=180+i*5;q.z=180;q.y=FPSWorld.height(q.x,q.z);q.bot=true;}});
    me.x=0;me.z=6;me.y=FPSWorld.height(0,6);me.yaw=0;me.pitch=0;me.gun=2;me.ads=0;me.reloading=0;me.invuln=9;
    const e=m.players[1];const none=FPSTouch.read().fire;
    e.x=0;e.z=-12;e.y=FPSWorld.height(0,-12);e.invuln=0;e.dead=0;const aimed=FPSTouch.read();
    me.yaw=.6;const away=FPSTouch.read().fire;me.yaw=0;
    e.invuln=2;const protectedTarget=FPSTouch.read().fire;e.invuln=0;
    TouchPad.tapped.add('autofire');const off=FPSTouch.read().fire;const stateOff=FPSAutoFire.on;TouchPad.tapped.add('autofire');FPSTouch.read();
    // con la mira encima, el disparo sale de verdad
    const shot0=me.shot;for(let i=0;i<40;i++)m.update(m.players.map(q=>q===me?FPSControls.read(0):{}));
    return {none,aimed:aimed.fire&&aimed.autoFired,away,protectedTarget,off,stateOff,on:FPSAutoFire.on,shots:me.shot-shot0};});
   ok('auto-fire stays quiet with nobody under the crosshair',!fire.none,fire);
   ok('auto-fire shoots a visible rival under the crosshair',fire.aimed&&fire.shots>0,fire);
   ok('auto-fire does not shoot a rival off to the side or a protected one',!fire.away&&!fire.protectedTarget,fire);
   ok('the AUTO button turns auto-fire off and on',!fire.off&&fire.stateOff===false&&fire.on===true,fire);
   // un rival detrás de una pared no dispara el automático
   const wall=await p.evaluate(()=>{const m=APP.fps,me=m.player,e=m.players[1];const w={x:0,z:-6,w:6,d:.5,h:5,y:me.y-1,type:'stone'};FPSWorld.solids.push(w);const r=FPSAutoFire.target(m,me);FPSWorld.solids.pop();return !!r;});
   ok('a rival behind a wall does not trigger auto-fire',!wall);
   const lay=await p.evaluate(()=>{const B=TouchPad.L.btns,over=[];for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(Math.hypot(B[i].x-B[j].x,B[i].y-B[j].y)<B[i].rr+B[j].rr)over.push(B[i].a+'/'+B[j].a);const P=TouchPad.L.pause,hitP=B.filter(b=>Math.hypot(b.x-P.x,b.y-P.y)<b.rr+P.r);return {over,hitP:hitP.map(b=>b.a),min:Math.min(...B.map(b=>b.rr*2))};});
   ok('FPS buttons do not overlap each other or the pause button on an iPhone SE',!lay.over.length&&!lay.hitP.length&&lay.min>=44,lay);
   await ctx.close();}
  // ---------- iPhone 13 (franjas a los lados): la pausa sigue en la franja ----------
  {const {p,ctx}=await page('iPhone 13',844,390);const r=await p.evaluate(()=>{TouchPad.activate();TouchPad.measure();const P=TouchPad.L.pause,c=canvas.getBoundingClientRect();return {inBar:P.x>c.right,inside:!!P.inside};});
   ok('on a wide phone the pause button stays in the side bar',r.inBar&&!r.inside,r);
   // música: con cuadros lentos agenda más adelante y no se queda callada
   const m=await p.evaluate(async()=>{Audio8.unlock();await Audio8.ctx.resume();KartMusic.play('mercado');KartMusic.tick();const c=Audio8.ctx;const gaps=[];
    for(let i=0;i<6;i++){const t0=c.currentTime;await new Promise(r=>setTimeout(r,450));KartMusic.tick();gaps.push(+(KartMusic.next-c.currentTime).toFixed(2));}
    return {ahead:+KartMusic.ahead.toFixed(2),gaps};});
   ok('with slow frames the music is scheduled further ahead and never falls behind',m.ahead>=.8&&m.gaps.slice(1).every(g=>g>.3),m);
   await ctx.close();}
  // ---------- preferencias guardadas: la asistencia del Kart se respeta ----------
  {const ctx=await b.newContext({...devices['iPhone 13'],viewport:{width:844,height:390},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('esmash-kart-garage-v1',JSON.stringify({char:0,vehicle:0,track:0,cc:1,assist:false,cup:false}));}catch(e){}window.requestAnimationFrame=()=>0;});
   const p=await ctx.newPage();await p.route('**/config.js',r=>r.fulfill({body:'window.APYV_CONFIG={};'}));await p.goto(pathToFileURL(path.resolve(__dirname,'../../index.html')).href);await p.waitForTimeout(300);
   const a=await p.evaluate(()=>{KartMenu.load();TouchPad.activate();return KartMenu.assist;});ok('a saved kart preference (assistance off) is respected',a===false);await ctx.close();}
 }catch(e){errors.push(e.stack);}
 console.log((errors.length?'FAIL ':'PASS ')+'no browser errors '+JSON.stringify(errors.slice(0,3)));out.push(!errors.length);
 console.log(JSON.stringify({passed:out.filter(Boolean).length,total:out.length}));if(out.some(x=>!x))process.exitCode=1;await b.close();})();
