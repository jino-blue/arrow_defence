(function(){
'use strict'
const F=Tartarus,{draw,ctx,fx,label,art,clock,path,render}=Paint
const $=id=>document.getElementById(id),nav=$('controls'),overlay=$('modal'),box=document.querySelector('article'),canvas=document.querySelector('canvas')
let screen='splash',g=null,v=null,now=0,last=0,modal='',back=null,drag=null,seq=0,audio
const key='tartarus.endless.v2'
let storageError=false,save={best:0,wave:0,time:0,gold:0,combo:0,bosses:0,weapon:0,run:null,sound:true,vibration:true,guide:false}
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{storageError=true}
function persist(){try{localStorage.setItem(key,JSON.stringify(save));storageError=false}catch{storageError=true}}
function tone(hz,d=.1,type='triangle',end=hz,delay=0,level=.05){
 if(!save.sound||!audio)return
 const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(Math.max(24,end),t+d)
 gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(gain);gain.connect(audio.destination);o.start(t);o.stop(t+d+.01)
}
function chord(notes,d=.11){notes.forEach((n,i)=>tone(n,.38,'triangle',n,i*d,.11))}
function rumble(d){if(save.vibration&&v)v.shake=Math.min(12,Math.max(v.shake,d))}
document.addEventListener('pointerdown',()=>{try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}},{capture:true})
function reset(name){
 if(name==='world'||screen==='world')canvas.animate([{opacity:.24},{opacity:1}],{duration:340,easing:'ease-out'})
 screen=name;drag=null;nav.replaceChildren();close()
}
function hot(name,x,y,w,h,fn,id){
 const b=document.createElement('button')
 b.setAttribute('aria-label',name);b.title=name
 if(id)b.id=id
 Object.assign(b.style,{left:(x-w/2)/7.2+'%',top:(y-h/2)/12.8+'%',width:w/7.2+'%',height:h/12.8+'%'})
 b.onclick=()=>{if(!modal){tone(470,.065);fn()}};nav.append(b);return b
}
function img(k,cls=''){return '<img alt="" class="'+cls+'" src="'+path(k)+'">'}
function action(name,fn,cls='',icon){
 const b=document.createElement('button');b.className=cls;b.setAttribute('aria-label',name)
 if(icon)b.innerHTML=img(icon);else b.textContent=name
 b.onclick=()=>{tone(440,.06);fn()};return b
}
function close(){seq++;modal='';back=null;overlay.hidden=true;nav.inert=false;box.replaceChildren();drag=null}
function show(id,panel,title,content,buttons=[],exit=close,icons=[]){
 close();modal=id;nav.inert=true;back=exit;overlay.hidden=false
 box.className=id;box.style.backgroundImage='url('+path('panel'+panel)+')'
 const im=art['panel'+panel],ratio=im.height/im.width
 box.style.height=Math.min(168,95*ratio)+'cqw'
 box.innerHTML='<div class="inner"><h1 id="heading">'+title+'</h1>'+content+'</div>'
 const inner=box.firstChild
 if(icons.length){const r=document.createElement('div');r.className='row';r.append(...icons.map(([n,fn,i])=>action(n,fn,'',i)));inner.append(r)}
 inner.append(...buttons.map(a=>action(...a)))
}
function splash(){
 g=v=null;reset('splash')
 hot('터치하여 시작',360,640,720,1280,()=>{chord([262,392,523]);world()},'start')
}
function drawSplash(){
 draw('sky',360,640,720,1280)

 draw('bar2',360,430,346,78);label('Ⅱ  ·  무한 심연',360,430,30,'#ffc864')
 const frame=[0,1,2,3,2,1][Math.floor(now*5)%6]
 draw('hero',353,792+4*Math.sin(now*2.6),705,705,1,0,frame)
 for(let i=0;i<27;i++){
  const t=(now*.16+i*.384)%1
  draw(i%6?'p11':'p12',(i*153)%720+Math.sin(i+now)*17,1160-t*630,7+i%9,16,.65*Math.sin(t*Math.PI))
 }
 draw('bar2',360,1175,600,131);label('터치하여 시작',360,1173,37,'#ffe295')
 for(const x of [143,577])draw('p14',x,1175,33+6*Math.sin(now*4))
}
function world(){
 g=v=null;reset('world')
 hot('설정',651,66,94,94,()=>settings(close),'settings')
 hot('무기 도감',182,955,132,132,()=>book(false,close),'weapons')
 hot('능력 도감',360,955,132,132,()=>codex(close),'skills')
 hot('최고 기록',538,955,132,132,records,'records')
 hot(save.run?'이어하기':'심연 입장',360,1110,551,112,()=>save.run?start(true):fresh(),'enter')
 if(save.run)hot('새 도전',360,1220,352,75,()=>confirmNew(close),'fresh')
}
function drawWorld(){
 draw('lobby',360,640,720,1280)
 draw('m0',653,64,76)
 draw('bar2',360,110,478,106)
 label('무한 심연',360,107,42,'#ffdc85')
 for(let j=0;j<20;j++)draw('p11',(37*j+7)%720,865-(now*72+j*107)%482,8,9,.45)
 draw('w0',360,838,533,64)
 label('최고 웨이브  '+save.wave+'     ·     금화  '+save.gold,360,837,24)
 for(const [i,name] of ['무기','능력','기록'].entries()){
  const x=182+i*178
  draw(['m1','perk15','perk14'][i],x,930,90)
  draw('bar2',x,997,145,43);label(name,x,997,22)
 }
 draw('bar0',360,1110,552,119)
 label(save.run?'이어하기  ·  WAVE '+save.resume:'심연 입장',360,1109,35)
 if(save.run){draw('bar1',360,1220,328,73);label('새 도전',360,1220,25)}
 else label('타르타로스 Ⅱ',360,1214,23)
 if(storageError)label('저장 공간을 확인하세요',360,784,24,'#ff9479')
}
function fresh(){
 if(save.guide)return start()
 show('tutorial',3,'무한 심연','<div>'+img('t0')+' ＋ '+img('t0')+' → '+img('t1')+'</div><p>같은 무기를 밀어 합치고<br>적이 나타나면 터치해 발사하세요.</p><p>합성으로 궁극기를 충전하고<br>레벨이 오르면 능력을 선택하세요.</p><p>5웨이브마다 보스가 등장합니다.<br>방패 숫자 이상의 무기로 깨면<br>5초간 피해가 1.5배가 됩니다.</p>',[['전투 시작',()=>{save.guide=true;start()},'gold'],['돌아가기',close]],close)
}
function confirmNew(exit){
 show('confirm',2,'새 도전','<p>현재 도전의 무기와 능력이 사라집니다.<br>처음부터 시작할까요?</p>',[['새로 시작',()=>start(),'gold'],['취소',exit]],exit)
}
function codex(exit){
 const rows=F.perks.slice(0,10).map((name,i)=>[i,name,F.description(i)])
 for(const [a,b,n,d] of F.fusions)rows.push([a,n,F.perks[a]+' + '+F.perks[b]+' 각 Lv.3 · '+d])
 show('book',3,'능력과 진화','<div class="list">'+rows.map(([i,n,d])=>'<div class="entry">'+img('perk'+i)+'<div><strong>'+n+'</strong>'+d+'</div></div>').join('')+'</div>',[['닫기',exit,'gold']],exit)
}
function table(rows){return '<div class="stats">'+rows.map(([n,v])=>'<span>'+n+'</span><b>'+v+'</b>').join('')+'</div>'}
function records(){
 show('book',3,'명예의 전당',img('m8','hero')+table([['최고 웨이브',save.wave],['최고 점수',save.best],['최장 생존',clock(save.time)],['최대 콤보',save.combo],['최고 무기',save.weapon],['누적 보스 처치',save.bosses],['누적 금화',save.gold]]),[['닫기',close,'gold']])
}
function book(mon,exit){
 const names=mon?F.foes:F.weapons
 let rows=names.map((name,i)=>[mon?'portrait'+i:'t'+i,(mon?'':(2**(i+1))+'　')+name,(mon?F.traits[i]:'공격력 '+F.damage[i]+' · '+F.skills[i])])
 show('book',3,mon?'몬스터 도감':'무기 도감','<div class="list">'+rows.map(([ic,n,d])=>'<div class="entry">'+img(ic)+'<div><strong>'+n+'</strong>'+d+'</div></div>').join('')+'</div>',[[mon?'무기 도감':'몬스터 도감',()=>book(!mon,exit)],['닫기',exit,'gold']],exit)
}
function settings(exit){
 const option=(field,label)=>[label+(save[field]?' 켜짐':' 꺼짐'),()=>{save[field]=!save[field];persist();if(v)v.vibration=save.vibration;settings(exit)}]
 show('settings',2,'설정','<p>'+img(save.sound?'m4':'m5')+img(save.vibration?'m6':'m7')+'</p>',[option('sound','효과음'),option('vibration','화면 흔들림'),['확인',exit,'gold']],exit)
}
function checkpoint(){
 if(!g||g.state!=='play')return
 save.run=g.snapshot();save.resume=g.cfg.n;persist()
}
function pause(){
 if(!g||g.state!=='play'||g.choice)return
 checkpoint()
 show('pause',2,'WAVE '+g.cfg.n,'',[['계속하기',close,'gold'],['저장 후 로비',()=>{checkpoint();world()}],['새 도전',()=>confirmNew(pause)]],close,[['설정',()=>settings(pause),'m0'],['도감',()=>book(false,pause),'m1'],['능력',()=>codex(pause),'m3']])
}
function start(resume=false){
 try{g=resume?F.Game.restore(save.run):new F.Game()}
 catch{show('error',2,'이어하기 실패','저장된 도전 정보를 읽지 못했습니다.',[['확인',close]]);return}
 reset('battle')
 v={now:0,shake:0,effects:[],birth:{},message:0,end:-1,boss:0,flash:0,vibration:save.vibration,move:null,autosave:0}
 hot('일시정지',670,76,96,110,pause,'pause')
 hot('심연의 파동',360,1070,508,102,()=>{
  if(!g.ultimate())notify(g.energy<100?'무기를 합쳐 충전하세요':'공격할 적이 없거나 방어막이 활성화됐어요')
  events()
 },'ultimate')
 for(let i=0;i<4;i++)hot('능력 '+(i+1),135+150*i,1172,125,102,()=>{
  const e=g.build[i]
  if(!e){notify('레벨업하면 능력을 선택할 수 있어요');return}
  const active=F.fusions.filter(([a,b])=>(a===e.id||b===e.id)&&g.evolved(a,b))
  show('skill',2,F.perks[e.id]+' Lv.'+e.level,img('perk'+e.id,'hero')+'<p>'+F.description(e.id,e.level)+'</p>'+active.map(([a,b,n,d])=>'<p>'+n+' · '+d+'</p>').join(''),[['확인',close,'gold']])
 },'slot'+i)
 notify(resume?'도전 재개 · WAVE '+g.cfg.n:'밀어서 합치고 터치해서 공격!',2)
 events();render(g,v);checkpoint()
 if(g.choice)rewardScreen()
}
function rewardScreen(){
 checkpoint()
 const chest=g.choice.type==='chest'
 const choices=g.options.slice()
 const copy=chest?'보너스 무기 '+Math.min(2048,g.cfg.shield*(g.cfg.major?2:1))+' · 금화 '+(g.cfg.major?80:35):'능력 하나를 선택하세요'
 show('book rewards',0,chest?'보스의 보물상자':'LEVEL UP  ·  '+g.level,(chest?img('m15','hero'):'')+'<p>'+copy+'</p>',[],()=>{})
 const inner=box.firstChild
 for(const id of choices){
  const l=g.levelOf(id)+1
  const b=action(F.perks[id],()=>{
   if(!g.choose(id))return
   close();chord([392,523,784]);events();checkpoint()
  },'option')
  b.innerHTML=img('perk'+(id<10?id:[8,5,12,13,14][id-10]))+'<span><strong>'+F.perks[id]+(id<10?'  Lv.'+l:'')+'</strong><small>'+F.description(id,l)+'</small></span>'
  inner.append(b)
 }
 const tags=document.createElement('div');tags.className='small'
 tags.textContent=g.build.length?g.build.map(e=>F.perks[e.id]+' '+e.level).join(' · '):'능력 4종까지 보유 가능'
 inner.append(tags)
}
function finish(){
 v.record=g.cfg.n>save.wave||g.score>save.best
 save.wave=Math.max(save.wave,g.cfg.n);save.best=Math.max(save.best,g.score)
 save.gold+=g.gold;save.combo=Math.max(save.combo,g.maxChain);save.time=Math.max(save.time,g.clock)
 save.weapon=Math.max(save.weapon,g.high);save.bosses+=g.bosses;save.run=null;persist()
}
function result(){
 const details=[['도달 웨이브',g.cfg.n],['점수',g.score],['생존 시간',clock(g.clock)],['처치 / 보스',g.kills+' / '+g.bosses],['누적 피해',g.totalDamage],['최대 콤보',g.maxChain],['최고 무기',g.high],['획득 금화','+'+g.gold]]
 const build=g.build.map(e=>img('perk'+e.id)+' '+e.level).join(' ')
 show('result',1,v.record?'최고 기록 갱신!':'심연의 끝',table(details)+'<div>'+build+'</div>',[['다시 도전',()=>start(),'gold'],['로비',world]],world)
 if(v.record)chord([330,440,554,660])
}
function notify(text,t=1.6){v.message=t;v.text=text}
function events(){
 for(const e of g.events){
  const add=(life,fields={},delay=0)=>v.effects.push({...e,age:-delay,life,...fields})
  switch(e.type){
   case 'spawnTile':v.birth[e.i]=v.now+(v.move?.age===0?.135:0);break
   case 'move':
    v.birth={};v.move={...e,age:0};tone(240,.1,'triangle',125)
    for(const i of e.merges){add(.32,{type:'merge',...F.center(i)},.135);tone(340+F.rank(g.grid[i])*75,.23,'triangle',920,.13)}
    break
   case 'bonus':notify('합성 보너스  +'+e.bonus);chord([392,494,659]);break
   case 'warning':chord([220,330,440]);break
   case 'alarm':chord([440,330,440],.24);break
   case 'blocked':v.blocked=e.i;v.until=v.now+.24;notify(e.shield+' 이상의 무기가 필요합니다!');tone(124,.14,'square',48);break
   case 'break':add(.63);rumble(8);chord([294,587,880],.07);v.boss=0;v.message=0;break
   case 'restore':notify('방어막 복구 · '+e.e.shield+' 이상 필요');tone(165,.2);break
   case 'rescue':v.birth[e.b]=v.birth[e.j]=v.now;notify('긴급 재배치 · 합성할 수 있습니다');chord([330,494]);break
   case 'empty':notify('적이 나타나면 발사하세요');break
   case 'cast':
    delete v.birth[e.i];add(F.windup[e.k]+.18,{face:g.target(e.k)?.x<e.x?-1:1});tone(130,.12,'sawtooth',330,0,.017)
    if(e.k===10)chord([147,220,294,440,588])
    break
   case 'launch':{
    const k=e.s.k
    tone([780,610,540,405,930,225,117,95,880,85,73][k],k>4?.36:.17,k===8?'square':'sawtooth',k===4?1800:42,0,.03)
    if(k>=6)rumble(4)
    break}
   case 'impact':
    add(.26+e.k*.038);if(e.k>4)rumble(e.k-2)
    tone(e.k>=6?86:238,.23,e.k>=6?'sawtooth':'triangle',35,0,.08);break
   case 'hit':
    add(.24);add(.64,{type:'number',offset:((v.number=(v.number||0)+1)%3-1)*13})
    break
   case 'bolt':add(.29,{},e.j*.023);break
   case 'kill':add(.56,{type:'soul',x:e.e.x,y:e.e.y});add(e.e.boss?1.15:.43,{x:e.e.x,y:e.e.y});tone(345,.18,'triangle',70);break
   case 'ultimate':v.flash=1.15;rumble(10);chord([110,220,440,880]);break
   case 'kept':notify('무기 회수!');break
   case 'wave':v.waveTime=1.25;notify('WAVE '+g.cfg.n+' · '+F.regions[g.cfg.region]+(g.cfg.relief?' · 소탕전':''),2.5);chord([392,523]);checkpoint();break
   case 'choice':v.queued=drag=null;checkpoint();v.delay=g.choice.type==='chest'?.95:.48;nav.inert=true;chord([523,659,784]);break
   case 'fusion':notify(e.name+' 진화!',3);break
   case 'escape':notify('수호탑 피해 · 하트 −'+e.e.loss);add(.46,{x:g.cfg.route[1],y:295});rumble(6);tone(180,.45,'square',42);break
   case 'enter':add(.42,{x:e.e.x,y:e.e.y});break
   case 'boss':v.boss=1.4;chord([130,98,65],.24);break
   case 'end':
    v.boss=0;v.end=0;nav.replaceChildren();drag=null
    finish();rumble(12);chord([330,247,196,130],.22)
    break
  }
 }
 g.events=[]
}
function pos(e){
 const r=canvas.getBoundingClientRect()
 return {x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*1280/r.height}
}
function send(cmd){
 if(!g||g.choice||modal||g.state!=='play')return
 if(g.cool>0){
  v.queued=cmd
  return
 }
 if(cmd.dir)g.swipe(cmd.dir)
 else g.fire(F.tileAt(cmd.x,cmd.y))
 events()
}
canvas.addEventListener('pointerdown',e=>{
 if(!g||g.choice||modal||drag||g.state!=='play'||e.button!==0)return
 const p=pos(e)
 if(F.tileAt(p.x,p.y)<0)return
 canvas.setPointerCapture(e.pointerId);drag={...p,id:e.pointerId}
})
canvas.addEventListener('pointercancel',()=>drag=null)
canvas.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 const p=pos(e),dx=p.x-drag.x,dy=p.y-drag.y,a=drag;drag=null
 if(Math.hypot(dx,dy)<24)send(a)
 else send({dir:Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'})
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(modal)back?.();else pause()}
 if(e.key.startsWith('Arrow'))send({dir:e.key.slice(5).toLowerCase()})
})
window.addEventListener('pagehide',checkpoint)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal)pause();last=0})
function battle(dt){
 if(v.waveTime>0)v.waveTime-=dt;v.flash-=dt;v.autosave+=dt
 if(v.autosave>=1){checkpoint();v.autosave=0}
 v.now+=dt;v.shake=Math.max(0,v.shake-dt*34);v.message-=dt;v.boss-=dt
 if(v.move&&(v.move.age+=dt)>.325)v.move=null
 if(v.end<0){
  if(g.choice){
   v.delay-=dt
   if(v.delay<=0)rewardScreen()
  }else{g.update(dt);events()}
  if(!modal&&g.cool<=0&&v.queued){const cmd=v.queued;v.queued=null;send(cmd)}
 }else{
  v.end+=dt
  for(const s of g.shots){s.fade+=dt*.6;s.x+=Math.cos(s.angle)*dt*350;s.y+=Math.sin(s.angle)*dt*350}
  if(v.end>2.3)result()
 }
 v.effects=v.effects.filter(e=>(e.age+=dt*(v.end>=0&&v.end<.3?.32:1))<e.life)
 render(g,v)
}
function frame(ms){
 const dt=last?Math.min(.05,(ms-last)/1000):0;last=ms;now+=dt
 if(!modal){
  if(screen==='splash')drawSplash()
  if(screen==='world')drawWorld()
  if(screen==='battle')battle(dt)
 }
 requestAnimationFrame(frame)
}
Paint.ready.then(()=>{$('loading').hidden=true;splash();requestAnimationFrame(frame)}).catch(e=>{$('loading').textContent='불러오기 실패 · '+e})
})()
