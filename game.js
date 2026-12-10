/* Rendering and browser controls. Rules and stage data live in game-core.js. */
(()=>{
  'use strict';
  const F=window.ForestGame,$=id=>document.getElementById(id);
  const canvas=$('game'),ctx=canvas.getContext('2d'),background=new Image();
  const sprites=Object.fromEntries(['head','tail','shaft','elbow'].map(name=>[name,new Image()]));
  const slimeData=window.SlimeMoveData,slimes=Object.fromEntries(['normal','miniboss','boss'].map(kind=>[kind,new Image()]));
  const whiteSlime=document.createElement('canvas');
  const arrowTextures=new WeakMap(),flightTexture=document.createElement('canvas');
  let game=new F.Game(1),lastFrame=0,wallTime=0,refillEffect=0,toastUntil=0,hover=null,modalAction=null,soundEnabled=false,audio=null;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shell=document.querySelector('.game-shell');
  function resize(){const dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);}
  new ResizeObserver(resize).observe(shell);
  function sound(type){
    if(!soundEnabled)return;
    try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);const t=audio.currentTime;osc.type=type==='blocked'?'triangle':'sine';osc.frequency.setValueAtTime(({fire:650,hit:360,kill:850,escape:170,refill:520,blocked:130,clear:1040,over:100})[type]||400,t);osc.frequency.exponentialRampToValueAtTime(type==='clear'?1560:240,t+.12);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.start();osc.stop(t+.17);}catch{}
  }
  function toast(message){$('toast').textContent=message;$('toast').classList.add('show');toastUntil=wallTime+2;}
  function setModal({icon='➶',eyebrow='FOREST ARROWS',title,copy,button,action,secondary=false,intro=false,stats='',footnote=''}){
    $('modal-icon').textContent=icon;$('modal-eyebrow').textContent=eyebrow;$('modal-title').textContent=title;$('modal-copy').innerHTML=copy;$('primary').innerHTML=button+' <span>→</span>';$('intro-rules').hidden=!intro;$('modal-stats').textContent=stats;$('secondary').hidden=!secondary;$('secondary').textContent=game.state==='paused'?'계속하기':'다시 도전';$('modal-footnote').textContent=footnote;modalAction=action;$('modal').classList.remove('hidden');
  }
  function hideModal(){$('modal').classList.add('hidden');}
  function startStage(stage){game=new F.Game(stage);refillEffect=.65;hover=null;hideModal();game.start();updateHUD();$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','일시정지');}
  function updateHUD(){
    $('stage-label').innerHTML='STAGE '+String(game.stage).padStart(2,'0')+'<span> / 05</span>';
    $('stage-dots').innerHTML=F.STAGES.map((_,i)=>'<i class="'+(i<game.stage?'on':'')+'"></i>').join('');
    $('hearts').innerHTML=Array.from({length:5},(_,i)=>'<span class="'+(i<game.hearts?'':'empty')+'">♥</span>').join('');$('hearts').setAttribute('aria-label','남은 생명 '+game.hearts+'개');
    const resolved=game.kills+game.escaped;
    $('wave-text').textContent='몬스터 '+resolved+' / '+game.config.count;
    $('wave-fill').style.width=100*resolved/game.config.count+'%';
    $('board-note').textContent=game.state==='ready'?'화살표를 눌러 숲을 지켜주세요':game.state==='clear'?'숲을 지켜냈어요!':game.state==='over'?'다시 한번 숲을 지켜주세요':game.refillAt!==null?'새 화살표가 자라고 있어요…':'화살 '+game.board.length+'개 · 리필 '+game.refills+'회 · 처치 '+game.kills;
  }
  function pause(){
    if(game.state==='playing'){game.state='paused';$('pause').textContent='▶';$('pause').setAttribute('aria-label','계속하기');setModal({icon:'Ⅱ',eyebrow:'TAKE A BREATH',title:'잠깐 쉬어가기',copy:'작은 숲도 잠시 숨을 고르고 있어요.',button:'계속하기',action:resume,secondary:true,footnote:'쉬는 동안에는 시간이 흐르지 않아요'});}
    else if(game.state==='paused')resume();
  }
  function resume(){game.state='playing';hideModal();$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','일시정지');}
  function handleEvents(){
    for(const e of game.events){
      sound(e.type);
      if(e.type==='blocked')toast('앞이 막혀 있어요. 다른 화살표를 먼저!');
      if(e.type==='refill'){refillEffect=.65;toast('새 화살표가 도착했어요');}
      if(e.type==='escape')toast('몬스터가 골인했어요 · 생명 −1');
      if(e.type==='boss')toast(e.kind==='boss'?'최종보스 · 황혼 슬라임 등장!':'중간보스 · 붉은 슬라임 등장!');
      if(e.type==='kill'&&e.kind==='boss')toast('최종보스를 쓰러뜨렸어요!');
      if(e.type==='clear'){
        const all=game.stage===5;
        setModal({icon:'✦',eyebrow:all?'ALL STAGES COMPLETE':'STAGE '+String(game.stage).padStart(2,'0')+' COMPLETE',title:all?'숲의 수호자!':'숲을 지켜냈어요',copy:all?'다섯 번의 모험을 모두 마쳤어요.<br>작은 숲에 평화가 돌아왔습니다.':'모든 몬스터의 행진이 끝났어요.<br>다음 숲에서도 함께해요.',button:all?'처음부터 다시':'다음 스테이지',action:()=>startStage(all?1:game.stage+1),secondary:!all,stats:'처치 '+game.kills+'마리 · 남은 생명 '+game.hearts+' · '+Math.floor(game.time)+'초',footnote:all?'THANK YOU FOR PROTECTING THE FOREST':'STAGE '+String(game.stage+1).padStart(2,'0')+' / 05'});
      }
      if(e.type==='over')setModal({icon:'♡',eyebrow:'TRY AGAIN',title:'조금만 더 빠르게',copy:'몬스터가 숲을 지나갔어요.<br>열린 화살표부터 차근차근 풀어보세요.',button:'다시 도전',action:()=>startStage(game.stage),stats:'처치 '+game.kills+'마리 · 골인 '+game.escaped+'마리',footnote:'STAGE '+String(game.stage).padStart(2,'0')+' / 05'});
    }
    game.events=[];updateHUD();
  }
  $('primary').addEventListener('click',()=>modalAction?.());
  $('pause').addEventListener('click',pause);
  $('restart').addEventListener('click',()=>{if(game.state==='ready')return;game.state='paused';setModal({icon:'↻',eyebrow:'A FRESH START',title:'다시 시작할까요?',copy:'현재 스테이지를 처음부터 시작해요.',button:'다시 시작',action:()=>startStage(game.stage),footnote:'하트와 몬스터가 초기화됩니다'});$('secondary').hidden=false;$('secondary').textContent='계속하기';});
  $('secondary').addEventListener('click',()=>{if(game.state==='paused')resume();else startStage(game.stage);});
  $('sound').addEventListener('click',()=>{soundEnabled=!soundEnabled;$('sound').classList.toggle('active',soundEnabled);$('sound').setAttribute('aria-pressed',String(soundEnabled));$('sound').setAttribute('aria-label',soundEnabled?'소리 끄기':'소리 켜기');if(soundEnabled)sound('fire');});
  document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();if(game.state==='ready')modalAction?.();else pause();}if(e.key.toLowerCase()==='r'&&game.state!=='ready')$('restart').click();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.state==='playing')pause();});
  function mousePosition(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*1280/r.height};}
  function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
  function hitArrow(p){let best=null,min=28*F.ARROW_SCALE;for(const a of game.board){const pts=a.cells.map(F.world);for(let i=1;i<pts.length;i++){const d=segmentDistance(p,pts[i-1],pts[i]);if(d<min){min=d;best=a;}}}return best;}
  canvas.addEventListener('pointerdown',e=>{if(game.state!=='playing')return;e.preventDefault();const arrow=hitArrow(mousePosition(e));if(arrow){game.fire(arrow.id);handleEvents();}});
  canvas.addEventListener('pointermove',e=>{hover=game.state==='playing'?hitArrow(mousePosition(e))?.id:null;canvas.style.cursor=hover!==null&&hover!==undefined?'pointer':'default';});
  canvas.addEventListener('pointerleave',()=>hover=null);
  function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
  function compactPoints(points){
    const result=[];
    for(const p of points){if(result.length&&Math.hypot(p.x-result.at(-1).x,p.y-result.at(-1).y)<.001)continue;
      if(result.length>1){const a=result.at(-2),b=result.at(-1);if((Math.abs(a.x-b.x)<.001&&Math.abs(b.x-p.x)<.001&&(b.y-a.y)*(p.y-b.y)>0)||(Math.abs(a.y-b.y)<.001&&Math.abs(b.y-p.y)<.001&&(b.x-a.x)*(p.x-b.x)>0))result.pop();}
      result.push(p);
    }
    return result;
  }
  // Quantized angles keep heads and feathers cardinal even exactly at a corner.
  function cardinalAngle(a,b){return Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?(b.x>=a.x?0:Math.PI):(b.y>=a.y?Math.PI/2:-Math.PI/2);}
  function drawPart(ink,image,p,angle,pivotX,pivotY,scale=.45*F.ARROW_SCALE){ink.save();ink.translate(p.x,p.y);ink.rotate(angle);ink.drawImage(image,-pivotX*scale,-pivotY*scale,image.width*scale,image.height*scale);ink.restore();}
  function makeArrowTexture(points,ratio,canvas=document.createElement('canvas')){
    const x=Math.floor(Math.min(...points.map(p=>p.x))-48),y=Math.floor(Math.min(...points.map(p=>p.y))-48);
    const width=Math.ceil(Math.max(...points.map(p=>p.x))-x+48),height=Math.ceil(Math.max(...points.map(p=>p.y))-y+48);
    const pixelWidth=Math.ceil(width*ratio),pixelHeight=Math.ceil(height*ratio);
    if(canvas.width<pixelWidth)canvas.width=pixelWidth;if(canvas.height<pixelHeight)canvas.height=pixelHeight;
    const ink=canvas.getContext('2d');ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,pixelWidth,pixelHeight);
    ink.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);
    // Assemble at full opacity, with no shadow/filter on any individual part.
    ink.globalAlpha=1;ink.filter='none';ink.shadowColor='transparent';ink.shadowBlur=0;ink.shadowOffsetX=0;ink.shadowOffsetY=0;ink.imageSmoothingEnabled=false;
    const tip=points.at(-1),headAngle=cardinalAngle(points.at(-2),tip),tailAngle=cardinalAngle(points[0],points[1]);
    const unit=F.ARROW_SCALE,line=F.polyline(points),body=compactPoints(F.sliceLine(line,Math.min(4*unit,line.length*.1),Math.max(4*unit,line.length-8*unit))),radius=18*unit,scale=.45*unit;
    for(let i=1;i<body.length;i++){
      const a=body[i-1],b=body[i],length=Math.hypot(b.x-a.x,b.y-a.y),start=i>1?radius:0,end=length-(i<body.length-1?radius:0);
      ink.save();ink.translate(a.x,a.y);ink.rotate(cardinalAngle(a,b));
      for(let x=start;x<end;x+=sprites.shaft.width*scale){const width=Math.min(sprites.shaft.width*scale,end-x);if(width>0)ink.drawImage(sprites.shaft,0,0,width/scale,sprites.shaft.height,x,-18*scale,width+.25,sprites.shaft.height*scale);}
      ink.restore();
    }
    for(let i=1;i<body.length-1;i++){
      const p=body[i],a=body[i-1],b=body[i+1];
      const left=a.x<p.x-.001||b.x<p.x-.001,right=a.x>p.x+.001||b.x>p.x+.001,up=a.y<p.y-.001||b.y<p.y-.001;
      const turn=left&&up?0:right&&up?1:right?2:3;
      drawPart(ink,sprites.elbow,p,turn*Math.PI/2,40,40);
    }
    const tailJoin={x:points[0].x+Math.cos(tailAngle)*4*unit,y:points[0].y+Math.sin(tailAngle)*4*unit};
    drawPart(ink,sprites.tail,tailJoin,tailAngle,94,40);
    drawPart(ink,sprites.head,{x:tip.x+Math.cos(headAngle)*15*unit,y:tip.y+Math.sin(headAngle)*15*unit},headAngle,55,40);
    return {canvas,x,y,width,height,pixelWidth,pixelHeight,ratio};
  }
  function woodArrow(raw,{flash=false,highlight=false,flying=false,cacheKey=null}={}){
    const points=compactPoints(raw);if(points.length<2)return;
    const ratio=Math.max(1,canvas.width/720);let texture=cacheKey?arrowTextures.get(cacheKey):null;
    if(!texture||texture.ratio!==ratio){texture=makeArrowTexture(points,ratio,flying?flightTexture:undefined);if(cacheKey)arrowTextures.set(cacheKey,texture);}
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;ctx.shadowBlur=highlight?10:flying?5:0;ctx.shadowColor='#fff1a0';
    ctx.filter=flash?'sepia(.6) saturate(2.2)':highlight?'brightness(1.2)':'none';
    // Apply hover, flight glow and the caller's fade only to the finished arrow.
    ctx.drawImage(texture.canvas,0,0,texture.pixelWidth,texture.pixelHeight,texture.x,texture.y,texture.width,texture.height);
    ctx.restore();
  }
  function drawBoard(){
    for(const a of game.board){
      ctx.save();let scale=1;
      if(refillEffect>0){const progress=1-refillEffect/.65;scale=Math.min(1,Math.max(0,progress*1.6-a.id/(F.COLS*F.ROWS/2-1)*.6));ctx.globalAlpha=scale;}
      const pts=a.cells.map(F.world),center=pts[Math.floor(pts.length/2)];ctx.translate(center.x,center.y);ctx.scale(scale,scale);ctx.translate(-center.x,-center.y);
      if(a.flash>0)ctx.translate(Math.sin(a.flash*85)*5,0);
      ctx.shadowColor='#26462480';ctx.shadowBlur=2;ctx.shadowOffsetY=4;
      woodArrow(pts,{flash:a.flash>0,highlight:hover===a.id,cacheKey:a});
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.restore();
    }
  }
  function drawShots(){
    for(const shot of game.shots){
      ctx.save();ctx.globalAlpha=shot.fade===null?1:Math.max(0,1-shot.fade/.7);
      const head=shot.phase==='exit'?shot.travel:shot.route.line.length+shot.roadTravel;
      const path=shot.phase==='exit'?shot.route.line:(shot.flight||(shot.flight=F.flightLine(shot.route,shot.dir)));
      const points=F.sliceLine(path,head-shot.route.bodyLength,head,true);
      woodArrow(points,{flying:true});ctx.restore();
    }
  }
  function drawMonster(m,alpha=1){
    const kind=m.kind||'normal',p=F.sample(F.ROAD,m.s),direction=m.direction||F.roadDirection(m.s);
    const frameId=slimeData.animations[direction][F.monsterFrame(m.animationTime||0)],f=slimeData.frames[frameId].frame;
    const scale=slimeData.baseScale*F.MONSTER_SIZE*F.MONSTER_SCALES[kind],w=f.w*scale,h=f.h*scale;
    const fx=m.hitEffect,pose=fx?fx.pose:{x:0,y:0,scaleX:1,scaleY:1};
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=alpha;
    ctx.translate(Math.round(p.x+pose.x*scale),Math.round(p.y+pose.y*scale));ctx.scale(pose.scaleX,pose.scaleY);
    ctx.drawImage(slimes[kind],f.x,f.y,f.w,f.h,-slimeData.anchor.x*w,-slimeData.anchor.y*h,w,h);
    if(fx&&fx.flash>0){ctx.globalAlpha=alpha*fx.flash;ctx.drawImage(whiteSlime,f.x,f.y,f.w,f.h,-slimeData.anchor.x*w,-slimeData.anchor.y*h,w,h);}
    ctx.restore();
  }
  function drawEffects(){
    for(const e of game.effects){const t=e.age/e.life;ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*2);
      if(e.type==='damage'){
        const lift=reduceMotion?0:t*42,size=e.scale??1;
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 30px "Segoe UI",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#375030';ctx.strokeText('−'+e.amount,e.x,e.y-56*size-lift);ctx.fillStyle='#fff3af';ctx.fillText('−'+e.amount,e.x,e.y-56*size-lift);
        roundRect(e.x-24*size,e.y-40*size-lift,48*size,7,3,'#2d3f2cd9');if(e.hp>0)roundRect(e.x-22*size,e.y-40*size+2-lift,44*size*e.hp/e.maxHp,3,2,'#cae582');
      }else if(e.type==='slime-hit'){
        // A defeated slime's short afterimage is visual only, never a collision target.
        if(e.monster.hp<=0&&e.age<.15)drawMonster(e.monster,1-e.age/.15);
        for(const p of e.effect.particles){ctx.globalAlpha=Math.max(0,Math.min(1,(p.life-p.age)/.12));ctx.fillStyle=p.colors[0];const x=Math.round(p.x),y=Math.round(p.y),size=Math.max(1,Math.round(p.size));ctx.fillRect(x,y,size,size);ctx.fillStyle=p.colors[1];ctx.fillRect(x,y,Math.max(1,Math.round(size/3)),Math.max(1,Math.round(size/3)));}
      }else if(e.type==='escape'){ctx.fillStyle='#f28072';ctx.font='800 26px sans-serif';ctx.textAlign='center';ctx.fillText('−1 ♥',e.x,e.y-t*40);}
      ctx.restore();
    }
  }
  function drawLabels(){
    for(const [x,label,color] of [[F.ROAD.points[0].x,'출발','#547140'],[F.ROAD.points.at(-1).x,'골인','#9a6740']]){
      ctx.save();ctx.font='800 15px "Malgun Gothic",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';roundRect(x-28,173,56,26,11,'#fff4cde8');ctx.fillStyle=color;ctx.fillText(label,x,186);ctx.beginPath();ctx.moveTo(x-5,204);ctx.lineTo(x+5,204);ctx.lineTo(x,211);ctx.fill();ctx.restore();
    }
  }
  function render(){
    ctx.clearRect(0,0,720,1280);if(background.complete&&background.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(background,0,0,720,1280);ctx.restore();}else{ctx.fillStyle='#7d9b47';ctx.fillRect(0,0,720,1280);}
    if(!reduceMotion){ctx.save();for(let i=0;i<10;i++){const x=(i*173+Math.sin(wallTime*.25+i)*20)%720,y=(i*127-wallTime*7%1280+1280)%1280;if(x>130&&x<590&&y>290&&y<910)continue;ctx.globalAlpha=.2+.15*Math.sin(wallTime+i);ctx.fillStyle='#fffacb';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}ctx.restore();}
    drawLabels();drawBoard();for(const m of game.monsters)drawMonster(m);drawShots();drawEffects();
  }
  function frame(now){const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;wallTime+=dt;game.update(dt);if(game.state!=='paused')refillEffect=Math.max(0,refillEffect-dt);if(game.events.length)handleEvents();if(wallTime>toastUntil)$('toast').classList.remove('show');$('timer').textContent=String(Math.floor(game.time/60)).padStart(2,'0')+':'+String(Math.floor(game.time%60)).padStart(2,'0');render();requestAnimationFrame(frame);}
  function loadImage(image,url){return new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error(url));image.src=url;});}
  Promise.all([loadImage(background,'assets/forest-board.png'),...Object.entries(sprites).map(([name,image])=>loadImage(image,'assets/arrow-'+name+'.png')),...Object.entries(slimes).map(([kind,image])=>loadImage(image,'assets/monsters/slime/runtime/'+slimeData.images[kind]))])
    .then(()=>{whiteSlime.width=slimes.normal.width;whiteSlime.height=slimes.normal.height;const mask=whiteSlime.getContext('2d');mask.imageSmoothingEnabled=false;mask.drawImage(slimes.normal,0,0);mask.globalCompositeOperation='source-in';mask.fillStyle='#fff';mask.fillRect(0,0,whiteSlime.width,whiteSlime.height);$('loading').hidden=true;resize();requestAnimationFrame(frame);})
    .catch(error=>{$('loading').textContent='이미지를 불러오지 못했어요: '+error.message;});
  updateHUD();setModal({title:'숲속의 화살',copy:'얽힌 화살표를 풀고,<br>작은 숲을 지켜주세요.',button:'숲 지키기',action:()=>startStage(1),intro:true,footnote:'STAGE 01–05 · 기본 화살표'});
})();
