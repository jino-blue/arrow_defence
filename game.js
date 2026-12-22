(()=>{
'use strict';
const F=window.ForestGame,$=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),shell=document.querySelector('main');
const imagePath=name=>'assets/toy/'+name+(name.startsWith('map')?'.jpg':'.png'),art={},arrowTextures=new WeakMap(),flightTexture=document.createElement('canvas');
let game=new F.Game(),hover=null,refillEffect=0,lastFrame=0,toastTime=0,soundEnabled=false,audio,unlocked=1,bow=0;
// The legacy save knows the next stage, but cannot distinguish a completed finale.
let cleared=0;
try{
 const legacy=Math.trunc(Number(localStorage.legendStage)||1)-1;
 cleared=Math.min(10,Math.max(0,Math.min(9,legacy),Math.trunc(Number(localStorage.toyCleared)||0)));
 unlocked=Math.min(10,cleared+1);
}catch{}
const itemNames=['빙결','폭탄','회복','새 화살'],itemInfo=['4초 동안 적을 얼려요','모든 적에게 피해 6을 줘요','하트 2개를 회복해요','보드를 새 퍼즐로 바꿔요'];
const bowNames=['사냥꾼의 활','맹독의 활','관통의 활','불꽃의 활'],bowInfo=['칸 수만큼 첫 적에게 피해','첫 타격 후 0.65초마다 피해 1씩 4회','한 발로 최대 3마리까지 공격','주변 적에게도 기본 피해의 75%'];
const icon=(name,alt='')=>'<img src="'+imagePath(name)+'" alt="'+alt+'">';
function resize(){const d=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0)}
new ResizeObserver(resize).observe(shell);home();
function sound(type){if(!soundEnabled)return;try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=({fire:960,kill:800,hit:240,clear:1200,blocked:140})[type]||480;o.frequency.exponentialRampToValueAtTime(type==='clear'?1650:120,t+.13);g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.17)}catch{}}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;toastTime=1.6}
function button(name,fn,cls=''){const el=document.createElement('button');el.textContent=name;el.className=cls;el.onclick=fn;return el}
function dialog(body,actions){$('content').innerHTML=body;$('buttons').replaceChildren(...actions.map(row=>button(...row)));$('modal').hidden=false}
function home(){$('world').hidden=true;$('primary').textContent=cleared===10?'다시 플레이 · 10':unlocked===1?'모험 시작':'이어서 하기 · '+unlocked;game.state='ready';$('home').hidden=false;$('hud').hidden=true;$('modal').hidden=true;$('toast').hidden=true}
function startStage(n){if(n>unlocked)return;$('world').hidden=true;game=new F.Game(n);game.start();bow=0;hover=null;refillEffect=.65;$('home').hidden=$('modal').hidden=$('toast').hidden=true;$('hud').hidden=false;updateHUD()}
function close(){ $('modal').hidden=true }
// Coordinates are percentages on the cropped 9:16 illustration.
const stops=[[49,82],[17,74],[54,68.6],[80,60],[21,54],[47,49],[62,40],[18,34],[79,31],[50,22]];
function choose(){
 game.state='ready';
 for(const id of ['home','modal','hud','toast'])$(id).hidden=true;
 $('world').hidden=false;
 $('progress').textContent='월드맵　'+cleared+' / 10';
 const route=document.querySelector('.zone');
 route.replaceChildren();
 stops.forEach(([x,y],i)=>{
  const n=i+1,done=n<=cleared,locked=n>unlocked;
  const el=button('',()=>startStage(n),done?'done':locked?'locked':'current');
  el.setAttribute('aria-label',n+'단계 '+F.REGIONS[i>>1]+(done?' 클리어':locked?' 잠김':' 도전'));
  el.style.left=x+'%';el.style.top=y+'%';el.disabled=locked;
  if(!locked&&!done)el.setAttribute('aria-current','step');
  el.innerHTML=icon(done?'n0':locked?'n2':'n1')+'<span>'+n+'</span>'+icon(done?'n3':locked?'n4':'n5');
  route.append(el);
 });
 $('travel').textContent=cleared===10?'왕국 정복 완료!  ·  10단계 재도전':unlocked+'단계　'+F.REGIONS[(unlocked-1)>>1]+'  ▶';
 $('travel').onclick=()=>startStage(unlocked);
}
$('back').onclick=home;
function guide(back=close){
 const entry=(im,name,desc)=>'<div class="entry">'+icon(im)+'<div><b>'+name+'</b>'+desc+'</div></div>';
 dialog('<h1>모험 도감</h1><p>앞이 열린 화살을 누르세요. 모든 화살을 쓰면 다시 채워져요. 깃발에서 출발한 적이 탑에 닿으면 하트가 하나 줄어요.</p>'+bowNames.map((n,i)=>entry('b'+i,n,bowInfo[i])).join('')+itemNames.map((n,i)=>entry('u'+(4+i),n+' · 스테이지당 1회',itemInfo[i])).join(''),[['확인',back,'green']])
}
function resume(){game.state='playing';close()}
function pause(){
 if(game.state!=='playing'&&game.state!=='paused')return;
 game.state='paused';
 dialog('<h1>잠깐 쉬어가기</h1><p>'+F.REGIONS[game.region]+' · '+game.stage+' / 10</p><div class="menu"></div>',[['계속하기',resume,'green'],['모험 도감',()=>guide(pause),'blue'],['월드맵',choose,'blue'],['처음 화면',home]]);
 for(const [name,im,fn] of [['소리 전환',soundEnabled?8:9,()=>{soundEnabled=!soundEnabled;sound('fire');pause()}],['다시 시작',10,()=>startStage(game.stage)]]){
  const el=button('',fn);el.innerHTML=icon('u'+im,name);el.id=im===10?'restart':'sound';document.querySelector('.menu').append(el)}
}
function updateHUD(){
 $('region').textContent=F.REGIONS[game.region];$('stage-label').textContent='STAGE '+String(game.stage).padStart(2,'0')+' / 10';
 $('hearts').innerHTML=Array.from({length:5},(_,i)=>icon(i<game.hearts?'u1':'u2')).join('');$('hearts').setAttribute('aria-label','남은 생명 '+game.hearts+'개');
 $('wave-text').textContent='몬스터 '+(game.kills+game.escaped)+' / '+game.config.count;
 $('board-note').textContent='화살 '+game.board.length+'   ·   처치 '+game.kills+'   ·   리필 '+game.refills;
 [...$('belt').children].forEach((b,i)=>{b.disabled=!game.items[i];b.lastChild.textContent=itemNames[i]+(b.disabled?' 0':' 1')})
}
function handleEvents(){
 for(const e of game.events){
  if(['fire','hit','kill','clear','blocked','item'].includes(e.type))sound(e.type);
  if(e.type==='fire')bow=game.shots.at(-1)?.type||0;
  if(e.type==='blocked')toast('화살 앞을 먼저 비워 주세요');
  if(e.type==='escape')toast('탑에 도달했어요 · 생명 −1');
  if(e.type==='refill'||e.type==='shuffle'){refillEffect=.65;hover=null}
  if(e.type==='boss')toast(e.kind==='boss'?'보스 등장 · 황혼의 용왕':'중간 보스 등장');
  if(e.type==='clear'||e.type==='over'){
   $('toast').hidden=true;
   const win=e.type==='clear',last=game.stage===10;
   if(win){cleared=Math.max(cleared,game.stage);unlocked=Math.min(10,cleared+1);try{localStorage.legendStage=unlocked;localStorage.toyCleared=cleared}catch{}}
   dialog('<img class="emblem" src="'+imagePath(win?'u14':'u15')+'"><h1 id="modal-title">'+(win?(last?'토이 킹덤 완주!':'지역 방어 성공'):'탑이 무너졌어요')+'</h1><p>'+(win&&last?'열 개의 길을 모두 지켰어요!<br>':F.REGIONS[game.region]+' · '+game.stage+' / 10<br>')+'처치 '+game.kills+' · 남은 생명 '+game.hearts+' · '+Math.floor(game.time)+'초</p>',[[win?(last?'처음부터 다시':'다음 스테이지'):'다시 도전',()=>startStage(win?(last?1:game.stage+1):game.stage),'green'],['월드맵',choose,'blue'],['처음 화면',home]])
  }
 }
 game.events=[];updateHUD()
}
$('primary').onclick=()=>startStage(unlocked);$('choose').onclick=choose;$('guide').onclick=()=>guide();$('pause').onclick=pause;
itemNames.forEach((n,i)=>{const b=button('',()=>{if(game.useItem(i)){toast(itemInfo[i]);handleEvents()}else toast(['적이 나타나면 사용할 수 있어요','적이 나타나면 사용할 수 있어요','이미 하트가 가득 찼어요','새 화살을 준비하고 있어요'][i])});b.innerHTML=icon('u'+(i+4))+'<span></span>';b.title=itemInfo[i];$('belt').append(b)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.state==='playing')pause()});
document.addEventListener('keydown',e=>{if(e.code==='Escape'||(e.code==='Space'&&e.target===document.body)){e.preventDefault();if(!$('world').hidden)home();else if(game.state==='playing')pause();else if(game.state==='paused')resume()}});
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
  function drawPart(ink,image,p,angle,pivotX,pivotY,scale=.25){ink.save();ink.translate(p.x,p.y);ink.rotate(angle);ink.drawImage(image,-pivotX*scale,-pivotY*scale,image.width*scale,image.height*scale);ink.restore();}
  function makeArrowTexture(points,ratio,type,canvas=document.createElement('canvas')){
    const sprites={head:art["a"+type*4],tail:art["a"+(type*4+1)],shaft:art["a"+(type*4+2)],elbow:art["a"+(type*4+3)]};
    const x=Math.floor(Math.min(...points.map(p=>p.x))-48),y=Math.floor(Math.min(...points.map(p=>p.y))-48);
    const width=Math.ceil(Math.max(...points.map(p=>p.x))-x+48),height=Math.ceil(Math.max(...points.map(p=>p.y))-y+48);
    const pixelWidth=Math.ceil(width*ratio),pixelHeight=Math.ceil(height*ratio);
    if(canvas.width<pixelWidth)canvas.width=pixelWidth;if(canvas.height<pixelHeight)canvas.height=pixelHeight;
    const ink=canvas.getContext('2d');ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,pixelWidth,pixelHeight);
    ink.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);
    // Assemble at full opacity, with no shadow/filter on any individual part.
    ink.globalAlpha=1;ink.filter='none';ink.shadowColor='transparent';ink.shadowBlur=0;ink.shadowOffsetX=0;ink.shadowOffsetY=0;ink.imageSmoothingEnabled=true;
    const tip=points.at(-1),headAngle=cardinalAngle(points.at(-2),tip),tailAngle=cardinalAngle(points[0],points[1]);
    const unit=F.ARROW_SCALE,line=F.polyline(points),body=compactPoints(F.sliceLine(line,Math.min(4*unit,line.length*.1),Math.max(4*unit,line.length-8*unit))),radius=18,scale=.25;
    for(let i=1;i<body.length;i++){
      const a=body[i-1],b=body[i],length=Math.hypot(b.x-a.x,b.y-a.y),start=i>1?radius:0,end=length-(i<body.length-1?radius:0);
      ink.save();ink.translate(a.x,a.y);ink.rotate(cardinalAngle(a,b));
      // Crop the last segment and overlap adjacent pieces by one pixel without stretching the texture.
      const shaft=sprites.shaft,span=shaft.width*scale;
      for(let x=start;x<end;x+=span-1){
        const width=Math.min(span,end-x);
        ink.drawImage(shaft,0,0,width/scale,shaft.height,x,-shaft.height*scale/2,width,shaft.height*scale);
        if(x+width>=end-.001)break;
      }
      ink.restore();
    }
    for(let i=1;i<body.length-1;i++){
      const p=body[i],a=body[i-1],b=body[i+1];
      const left=a.x<p.x-.001||b.x<p.x-.001,right=a.x>p.x+.001||b.x>p.x+.001,up=a.y<p.y-.001||b.y<p.y-.001;
      const turn=left&&up?0:right&&up?1:right?2:3;
      drawPart(ink,sprites.elbow,p,turn*Math.PI/2,114,114);
    }
    const tailJoin={x:points[0].x+Math.cos(tailAngle)*4*unit,y:points[0].y+Math.sin(tailAngle)*4*unit};
    drawPart(ink,sprites.tail,tailJoin,tailAngle,83,48);
    drawPart(ink,sprites.head,{x:tip.x+Math.cos(headAngle)*18*unit,y:tip.y+Math.sin(headAngle)*18*unit},headAngle,112,56);
    return {canvas,x,y,width,height,pixelWidth,pixelHeight,ratio};
  }
  function woodArrow(raw,{flash=false,highlight=false,flying=false,type=0,cacheKey=null}={}){
    const points=compactPoints(raw);if(points.length<2)return;
    const ratio=Math.max(1,canvas.width/720);let texture=cacheKey?arrowTextures.get(cacheKey):null;
    if(!texture||texture.ratio!==ratio){texture=makeArrowTexture(points,ratio,type,flying?flightTexture:undefined);if(cacheKey)arrowTextures.set(cacheKey,texture);}
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.shadowOffsetX=0;ctx.shadowOffsetY=highlight||flying?0:2;ctx.shadowBlur=highlight?10:flying?5:3;ctx.shadowColor=highlight||flying?'#fff1a0':'#152503df';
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
      woodArrow(pts,{flash:a.flash>0,highlight:hover===a.id,type:a.type||0,cacheKey:a});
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
      woodArrow(points,{type:shot.type||0,flying:true});ctx.restore();
    }
  }
function stamp(name,x,y,w,h=w){
 if(/^[mf]\d+$/.test(name)){const i=Number(name.slice(1));ctx.drawImage(art[name[0]+'-sheet'],i%8*152,Math.floor(i/8)*152,152,152,x-w/2,y-h/2,w,h)}
 else {
  const im=art[name],ratio=Math.min(w/im.width,h/im.height);
  const width=im.width*ratio,height=im.height*ratio;
  ctx.drawImage(im,x-width/2,y-height/2,width,height)
 }
}
function drawMonster(m,alpha=1){
 const p=F.sample(game.road,m.s),fx=m.hitEffect,pose=fx?.pose||{x:0,y:0,scaleX:1,scaleY:1},size=m.kind==='boss'?108:m.kind==='miniboss'?90:70;
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(p.x+pose.x,p.y-10+pose.y);ctx.scale((m.direction==='east'?-1:1)*pose.scaleX,pose.scaleY);
 const frame=(m.species||0)*4+Math.floor(m.animationTime*8)%4;
 if(game.freeze>0)ctx.filter='hue-rotate(140deg) brightness(1.35)';
 stamp('m'+frame,0,0,size);
 if(fx?.flash){ctx.globalAlpha=alpha*fx.flash;ctx.filter='brightness(0) invert(1)';stamp('m'+frame,0,0,size)}
 ctx.restore();
 if(m.poison>0)stamp('f5',p.x+23,p.y-35,26);
}
function drawEffects(){
 for(const e of game.effects){
  ctx.save();
  if(e.type==='slime-hit'){
   if(!e.monster.hp&&e.age<.15)drawMonster(e.monster,1-e.age/.15);
   for(const p of e.effect.particles){ctx.globalAlpha=Math.max(0,1-p.age/p.life);stamp('f0',p.x,p.y,11)}
  }else if(e.type==='damage'){
   const t=e.age/e.life,x=e.x,y=e.y-57-t*18;
   if(e.age<.32)stamp('f'+(e.element*4+Math.min(3,Math.floor(e.age/.08))),x,e.y-15,40+e.age*170);
   ctx.globalAlpha=Math.min(1,(1-t)*3);
   const barWidth=62,barHeight=barWidth*art.p11.height/art.p11.width;stamp('p11',x,y,barWidth,barHeight);
   if(e.hp>0){const bar=art.p10,r=e.hp/e.maxHp;ctx.drawImage(bar,0,0,bar.width*r,bar.height,x-barWidth/2,y-barWidth*bar.height/bar.width/2,barWidth*r,barWidth*bar.height/bar.width)}
   label('−'+e.amount,x,y-20,25)
  }
  ctx.restore()
 }
}
function label(text,x,y,size){ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='400 '+size+'px Jua,sans-serif';ctx.strokeStyle='#311907';ctx.lineWidth=5;ctx.strokeText(text,x,y);ctx.fillStyle='#fff5cc';ctx.fillText(text,x,y);ctx.restore()}
function render(){
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(art['map'+game.stage],0,0,720,1280);
 for(const [point,im,txt] of [[game.road.points[0],'u12','출발'],[game.road.points.at(-1),'u13','수호탑']]){
  stamp(im,point.x,point.y+1,51,56);label(txt,point.x,point.y+39,18)
 }
 drawBoard();for(const m of game.monsters)drawMonster(m);drawShots();drawEffects();
 stamp('b'+bow,360,206,64);if(game.freeze>0)label('빙결 '+Math.ceil(game.freeze),360,260,20)
}
function frame(now){
 const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;
 if(game.state!=='ready'){
  game.update(dt);if(game.state!=='paused')refillEffect=Math.max(0,refillEffect-dt);
  if(game.events.length)handleEvents();
  if((toastTime-=dt)<=0)$('toast').hidden=true;
  $('timer').textContent=String(Math.floor(game.time/60)).padStart(2,'0')+':'+String(Math.floor(game.time%60)).padStart(2,'0');
  render()
 }
 requestAnimationFrame(frame)
}
const keys=['m-sheet','f-sheet','p10','p11','u12','u13',...Array.from({length:10},(_,i)=>'map'+(i+1))];
for(const [prefix,n] of [['a',16],['b',4]])for(let i=0;i<n;i++)keys.push(prefix+i);
Promise.all(keys.map(k=>new Promise((resolve,reject)=>{const im=art[k]=new Image();im.onload=resolve;im.onerror=()=>reject(k);im.src=imagePath(k)}))).then(()=>{$('loading').hidden=true;resize();requestAnimationFrame(frame)}).catch(k=>$('loading').textContent='이미지를 불러오지 못했어요 · '+k)
})();

