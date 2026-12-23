(function(){
'use strict'
const F=Tartarus,{draw,ctx,fx,label,art,clock,path,render}=Paint
const $=id=>document.getElementById(id),nav=$('controls'),overlay=$('modal'),box=document.querySelector('article'),canvas=document.querySelector('canvas')
let screen='splash',g=null,v=null,region=0,selected=1,now=0,last=0,modal='',back=null,drag=null,travel=null,seq=0,audio
const key='tartarus.merge.v1'
let save={stars:Array(21).fill(0),sound:true,vibration:true,best:0,guide:false}
try{const s=JSON.parse(localStorage.getItem(key));if(s?.stars?.length===21)save={...save,...s}}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
function next(){const n=save.stars.indexOf(0);return n<0?21:n+1}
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

 const frame=[0,1,2,3,2,1][Math.floor(now*5)%6]
 draw('hero',353,792+4*Math.sin(now*2.6),705,705,1,0,frame)
 for(let i=0;i<27;i++){
  const t=(now*.16+i*.384)%1
  draw(i%6?'p11':'p12',(i*153)%720+Math.sin(i+now)*17,1160-t*630,7+i%9,16,.65*Math.sin(t*Math.PI))
 }
 draw('bar2',360,1175,600,131);label('터치하여 시작',360,1173,37,'#ffe295')
 for(const x of [143,577])draw('p14',x,1175,33+6*Math.sin(now*4))
}
const stops=[[176,843],[310,749],[540,683],[300,622],[142,494],[519,435],[414,348]]
function world(n=next(),from=0){
 g=v=null;reset('world');region=Math.floor((n-1)/7);selected=n
 travel=from&&from!==n&&Math.floor((from-1)/7)===region?{from:stops[(from-1)%7],at:now}:null
 hot('처음 화면',62,67,96,96,splash,'home')
 hot('설정',660,67,94,94,()=>settings(close),'settings')
 for(let j=0;j<7;j++){
  const num=region*7+j,[x,y]=stops[j]
  const b=hot((num+1)+'단계 '+(save.stars[num]?'클리어':num+1>next()?'잠김':'도전'),x,y,100,100,()=>{selected=num+1;travel=null;info()},'stage'+(num+1))
  b.disabled=num+1>next()
 }
 hot('이전 지역',72,977,90,80,()=>world(region*7),'prev').disabled=region===0
 hot('다음 지역',648,977,90,80,()=>world(Math.min(next(),region*7+8)),'next').disabled=region>=2||next()<=region*7+7
 hot('무기 도감',276,971,96,94,()=>book(false,close),'weapons')
 hot('몬스터 도감',444,971,96,94,()=>book(true,close),'monsters')
 hot('전투 준비',360,1139,630,176,info,'battle')
}
function drawWorld(){
 draw('world'+region,360,640,720,1280)
 draw('bar2',360,67,518,117);draw('i12',60,67,93);draw('m0',657,67,84)
 label(F.regions[region],320,65,32);label(save.stars.slice(region*7,region*7+7).filter(Boolean).length+' / 7',535,66,26,'#ffce65')
 for(let j=0;j<7;j++){
  const [x,y]=stops[j],n=region*7+j+1,stars=save.stars[n-1],locked=n>next()
  const active=n===selected
  if(active)fx(6,x,y,157,now*.8%1,.78)
  if(active&&travel){const dt=now-travel.at;if(dt<.62)draw('i13',x,y-45*dt,63,63,1-dt/.62);else fx(10,x,y,168,(dt-.62)/.25)}
  draw(locked?'i10':active?'i9':'i8',x,y,active?105:89)
  if(j===6)draw('i14',x,y-67,64)
  if(!locked)label(j+1,x,y-1,37,active?'#ffd374':'#fff')
  else {label(j+1,x,y-5,29,'#d0cad7')}
  if(stars){
   draw('i11',x+33,y+26,41)
   for(let i=0;i<stars;i++)draw('p14',x+(i-(stars-1)/2)*26,y+52,28)
  }
 }
 let [x,y]=stops[(selected-1)%7]
 if(travel){
  const t=Math.min(1,(now-travel.at)/.85)
  x=travel.from[0]*(1-t)+x*t;y=travel.from[1]*(1-t)+y*t-40*Math.sin(Math.PI*t)
  if(t===1){travel=null;chord([523,659,784])}
 }
 draw('i7',x+(x>360?78:-78),y-20+Math.sin(now*5)*3,89)
 draw('bar2',360,972,349,93)
 draw('m1',276,971,85);draw('m3',444,971,85)
 if(region)draw('i12',72,977,84)
 if(region<2&&next()>region*7+7)draw('i12',648,977,84,84,1,Math.PI)
 draw('bar2',360,1139,682,172)
 draw(selected%7?'i14':'m10',109,1139,87)
 label('STAGE '+(region+1)+' - '+((selected-1)%7+1),255,1139,25)
 draw('bar0',508,1139,288,97);label('전투 시작',508,1138,28)
}
function info(){
 const c=F.stages[selected-1],pool=[...new Set(c.pool)]
 if(c.boss>=0&&!pool.includes(c.boss))pool.push(c.boss)
 show('info',c.boss>=0?5:4,F.regions[region],'<p>STAGE '+(region+1)+' - '+((selected-1)%7+1)+'　·　몬스터 '+c.count+'</p><div>'+pool.map(i=>img('portrait'+i)).join('')+'</div><p>'+(c.boss>=0?c.bossName+' · 방어막 '+c.shield+'+<br>'+(c.loss===5?'수호탑 도달 시 패배':'수호탑 도달 시 하트 −'+c.loss):'수호탑을 지켜내세요')+'</p>',[['전투 시작',()=>save.guide?start(selected):tutorial(),'gold'],['돌아가기',close]])
}
function tutorial(){
 show('tutorial',3,'전투의 기본','<div>'+img('t0')+' ＋ '+img('t0')+' → '+img('t1')+'</div><p>상하좌우로 밀면 같은 무기가 합쳐지고 새 무기가 등장합니다.</p>'+img('m12','hero')+'<p>적이 나타나면 무기를 터치하세요.<br>한 번 쓴 무기는 사라집니다.</p><p>방패 숫자 이상으로 공격하면 5초간 모든 무기의 피해가 1.5배가 됩니다.</p>',[['시작하기',()=>{save.guide=true;persist();start(selected)},'gold']],info)
}
function book(mon,exit){
 const names=mon?F.foes:F.weapons
 let rows=names.map((name,i)=>[mon?'portrait'+i:'t'+i,(mon?'':(2**(i+1))+'　')+name,(mon?F.traits[i]:'공격력 '+F.damage[i]+' · '+F.skills[i])])
 if(!mon)rows.push(...F.items.map((n,i)=>['t'+(12+i),n,F.tips[i]]))
 show('book',3,mon?'몬스터 도감':'무기와 유물','<div class="list">'+rows.map(([ic,n,d])=>'<div class="entry">'+img(ic)+'<div><strong>'+n+'</strong>'+d+'</div></div>').join('')+'</div>',[[mon?'무기 도감':'몬스터 도감',()=>book(!mon,exit)],['닫기',exit,'gold']],exit)
}
function settings(exit){
 const option=(field,label)=>[label+(save[field]?' 켜짐':' 꺼짐'),()=>{save[field]=!save[field];persist();if(v)v.vibration=save.vibration;settings(exit)}]
 show('settings',2,'설정','<p>'+img(save.sound?'m4':'m5')+img(save.vibration?'m6':'m7')+'</p>',[option('sound','효과음'),option('vibration','화면 흔들림'),['확인',exit,'gold']],exit)
}
function pause(){
 if(!g||g.state!=='play')return
 show('pause',2,'일시정지','',[['계속하기',close,'gold'],['다시 시작',()=>start(g.cfg.n)],['월드맵',()=>world(g.cfg.n)]],close,[['설정',()=>settings(pause),'m0'],['도감',()=>book(false,pause),'m1']])
}
function start(n){
 reset('battle');g=new F.Game(n)
 v={now:0,shake:0,effects:[],birth:{},message:0,end:-1,boss:0,vibration:save.vibration,move:null}
 hot('일시정지',670,76,96,110,pause,'pause')
 F.items.forEach((s,i)=>{
 const b=hot(s,117+i*162,1123,153,163,()=>{
  if(g.bomb&&i!==1)g.bomb=false
  if(!g.use(i))notify(g.items[i]?['적이 나타나면 사용하세요','적이 나타나면 사용하세요','하트가 가득 찼습니다','섞을 무기가 필요합니다'][i]:'이미 사용한 아이템입니다')
  else {v.message=0;events()}
 },'item'+i)
 let hold
 b.oncontextmenu=e=>e.preventDefault()
 b.onpointerdown=()=>{hold=setTimeout(()=>{
   if(!modal&&g?.state==='play'&&b.isConnected)show('relic',2,s,img('t'+(12+i),'hero')+'<p>'+F.tips[i]+'</p><p>남은 횟수　'+g.items[i]+'</p>',[['확인',close,'gold']])
 },470)}
 b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(hold)
 })
 notify('같은 무기를 향해 밀어서 합성하세요',3);events()
}
function notify(text,t=1.45){v.message=t;v.text=text}
function result(){
 const n=g.cfg.n,win=g.state==='win',last=n===21,stars=g.stars
 const details=[['점수',g.score],['몬스터 처치',g.kills],['합성 횟수',g.merges],['최고 무기',g.high],['남은 하트',g.hearts],['플레이 시간',Math.floor(g.time)]]
 let body='<p>'+F.regions[g.cfg.region]+' · '+((n-1)%7+1)+'</p>'
 if(win)body+='<div>'+Array.from({length:stars},(_,j)=>'<img class="star" alt="★" style="animation-delay:'+j*.22+'s" src="'+path('p14')+'">').join('')+'</div>'
 body+='<div class="stats">'+details.map(([s],i)=>'<span>'+s+'</span><b>'+(i===3?img('t'+F.rank(g.high)):'')+' <span class="counter"></span></b>').join('')+'</div>'
 const toWorld=()=>world(win?Math.min(n+1,21):n,n)
 let buttons=[['다시 도전',()=>start(n),win?'':'gold'],['월드맵',toWorld]]
 if(win)buttons.unshift(last?['엔딩 보기',ending,'gold']:['다음 스테이지',()=>start(n+1),'gold'])
 show('result',win?0:1,win?(last?'타르타로스 정복':'스테이지 클리어'):'수호탑 함락',body,buttons,toWorld)
 const token=seq,t0=performance.now(),nodes=box.querySelectorAll('.counter')
 function count(t){
  if(seq!==token)return
  nodes.forEach((e,i)=>{const f=Math.max(0,Math.min(1,(t-t0-i*90)/620));const value=Math.round(details[i][1]*(1-(1-f)**3));e.textContent=i===5?clock(value):i===3?g.high:value})
  if(t-t0<1100)requestAnimationFrame(count)
 }
 requestAnimationFrame(count)
 if(win)chord([523,659,784].slice(0,stars),.22)
}
function ending(){
 chord([392,523,659,784,1046],.21)
 show('ending',0,'심연의 정복자',img('m11','hero')+'<p>하데스가 쓰러지고<br>영혼의 강에 빛이 돌아왔다.</p><p>전 지역 클리어　21 / 21<br>획득한 별　'+save.stars.reduce((a,b)=>a+b,0)+' / 63<br>최고 점수　'+save.best+'</p>',[['월드맵',()=>world(21),'gold'],['처음 화면',splash]],splash)
}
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
   case 'kill':add(e.e.boss?1.15:.43,{x:e.e.x,y:e.e.y});tone(345,.18,'triangle',70);break
   case 'item':add(.48,{x:117+162*e.i,y:1104});chord([494,659]);break
   case 'escape':notify('수호탑 피해 · 하트 −'+e.e.loss);add(.46,{x:g.cfg.route[1],y:295});rumble(6);tone(180,.45,'square',42);break
   case 'enter':add(.42,{x:e.e.x,y:e.e.y});break
   case 'boss':v.boss=1.4;chord([130,98,65],.24);break
   case 'end':
    v.boss=0;v.end=0;nav.replaceChildren();drag=null
    if(e.win){
     save.stars[g.cfg.n-1]=Math.max(g.stars,save.stars[g.cfg.n-1]);save.best=Math.max(save.best,g.score);persist()
     chord([392,523,659,784,1046],.18)
    }else {rumble(12);chord([330,247,196,130],.22)}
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
 if(!g||modal||g.state!=='play')return
 if(g.cool>0){
  v.queued=cmd
  return
 }
 if(cmd.dir)g.swipe(cmd.dir)
 else if(g.bomb){
  const [l,r,t,b]=g.cfg.route,p=cmd
  if(p.y<t-80||p.y>b+64||Math.min(Math.abs(p.x-l),Math.abs(p.x-r),Math.abs(p.y-b))>74){notify('돌길을 선택하세요');return}
  g.use(1,p)
 }else g.fire(F.tileAt(cmd.x,cmd.y))
 events()
}
canvas.addEventListener('pointerdown',e=>{
 if(!g||modal||drag||g.state!=='play'||e.button!==0)return
 const p=pos(e)
 if(!g.bomb&&F.tileAt(p.x,p.y)<0)return
 canvas.setPointerCapture(e.pointerId);drag={...p,id:e.pointerId}
})
canvas.addEventListener('pointercancel',()=>drag=null)
canvas.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 const p=pos(e),dx=p.x-drag.x,dy=p.y-drag.y,a=drag;drag=null
 if(Math.hypot(dx,dy)<24)send(a)
 else if(!g.bomb)send({dir:Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'})
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(modal)back?.();else if(g?.bomb){g.bomb=false}else pause()}
 if(e.key.startsWith('Arrow'))send({dir:e.key.slice(5).toLowerCase()})
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!modal)pause();last=0})
function battle(dt){
 v.now+=dt;v.shake=Math.max(0,v.shake-dt*34);v.message-=dt;v.boss-=dt
 if(v.move&&(v.move.age+=dt)>.325)v.move=null
 if(v.end<0){
  g.update(dt);events()
  if(g.cool<=0&&v.queued){const cmd=v.queued;v.queued=null;send(cmd)}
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
