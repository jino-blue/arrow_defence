(function(root){
'use strict'
const weapons=['녹슨 투척 단검','사냥꾼의 단궁','강철 석궁','플레게톤 화염궁','코키투스 서리궁','타르타로스 발리스타','지하세계 투석기','쌍열 인페르노 캐논','제우스의 신성 노포','티탄의 궤도 박격포','하데스의 심판']
const skills=['회전 단검으로 선두 공격','빠른 화살 한 발','관통 볼트 2연사','화염 폭발과 지속 피해','범위 내 4초간 50% 둔화','대형 화살로 일렬 관통','포물선 암석으로 범위 타격','포탄 2연속 폭발','연쇄 번개와 기절','모든 적에게 운석 폭격','일반 적 즉사 · 보스에게 치명타']
const regions=['타르타로스 하층','스틱스 영혼의 강','하데스의 심연']
const foes=['해골 병사','해골 방패병','고블린','불타는 해골','망령','얼음 예티','지옥 박쥐','소형 악마','미노타우로스','케르베로스','하데스']
const traits=['기본 보병','느리지만 단단한 방패','빠른 단거리 보행','공중에 떠서 전진','소리 없이 떠도는 영혼','체력이 높은 거인','빠르게 추월하는 비행종','민첩한 지옥의 보병','1지역 보스 · 육중한 도끼','2지역 보스 · 지옥의 파수꾼','최종 보스 · 심연의 지배자']
const items=['빙결','폭탄','회복','새 무기'],tips=['모든 적을 3초간 정지','돌길을 터치해 범위 폭발','하트 1개 회복','하위 무기를 빈칸과 섞어 재배치']
const speed=[1,.73,1.24,1.08,.94,.68,1.34,1.13,.66,.76,.62],life=[1,1.65,.73,.97,.95,1.85,.65,1,1,1,1]
// [sprite, shield, breach cost, HP, name] — five hearts means a mandatory kill.
const guards={
 3:[1,8,2,66,'정예 해골 기사'],5:[7,16,3,148,'지옥의 수문장'],
 7:[8,32,5,435,'미노타우로스'],9:[4,32,2,510,'망령 기사'],
 11:[5,64,3,1050,'서리 거인'],14:[9,128,5,3200,'케르베로스'],
 16:[7,128,2,3600,'심연의 악마'],18:[8,256,3,7000,'타락한 티탄'],
 20:[1,256,3,9100,'하데스의 집행자'],21:[10,512,5,21500,'하데스']
}
const damage=[2,6,16,40,100,250,600,1500,3600,8500,20000]
const counts=[15,18,20,23,25,28,31,35,37,41,43,46,49,52,57,61,65,69,73,79,92]
const duration=[20,25,29,34,36,40,46,49,51,54,56,59,63,68,70,74,78,81,86,90,101]
const hp=[5,7,9,13,17,21,25,34,43,52,80,100,130,160,220,280,340,520,650,800,1150]
const stages=counts.map((count,i)=>{
 const region=Math.floor(i/7),n=i+1
 const [boss=-1,shield=0,loss=1,bossHP,bossName]=guards[n]||[]
 const pool=[[0,0,1,2,3],[0,4,4,5,6,1],[2,3,4,5,6,7,7]][region].slice(0,Math.min(7,4+i))
 const base=n<=7?2:n<=10?4:n<=14?8:n<=17?16:n<=20?32:64
 const cut=n<=3?[65,95,100]:n>=15?[60,91,100]:[57,85,97,100]
 const waveSize=4+region
 const interval=.9-i*.014
 const gap=(duration[i]-1-interval*(count-1))/Math.floor((count-1)/waveSize)
 return {n,count,region,boss,shield,loss,bossName,bossHP,pool,hp:hp[i],interval,gap,waveSize,base,cut,
  speed:61+2.65*i,route:[[79,641,314,911],[82,638,314,910],[81,639,314,910]][region]}
})
const N=20,C=4,R=5,cell=112,px=136,py=267
function center(i){return {x:px+(i%C+.5)*cell,y:py+(Math.floor(i/C)+.5)*cell}}
function tileAt(x,y){let c=Math.floor((x-px)/cell),r=Math.floor((y-py)/cell);return c>=0&&c<C&&r>=0&&r<R?r*C+c:-1}
function slide(grid,dir){
 const vertical=dir==='up'||dir==='down',reverse=dir==='down'||dir==='right',len=vertical?R:C
 const board=Array(N).fill(0),moves=[],merges=[]
 for(let j=0;j<N/len;j++){
  const ids=Array.from({length:len},(_,i)=>vertical?i*C+j:j*C+i)
  if(reverse)ids.reverse()
  const src=ids.filter(i=>grid[i])
  for(let k=0,t=0;k<src.length;k++,t++){
   const i=src[k],value=grid[i],to=ids[t]
   moves.push({from:i,to,value});board[to]=value
   if(value<2048&&grid[src[k+1]]===value){
    moves.push({from:src[++k],to,value});board[to]*=2;merges.push(to)
   }
  }
 }
 return {board,moves,merges,changed:moves.some(m=>m.from!==m.to)}
}
const effects=[0,0,0,1,2,0,3,1,4,1,5]
const travel=[.32,.24,.22,.31,.32,.26,.69,.46,.28,.78,.82]
const windup=[.07,.12,.1,.14,.14,.2,.24,.18,.18,.22,.3]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const rank=v=>Math.log2(v)-1
class Game{
 constructor(n=1,rng=Math.random){
  this.cfg=stages[n-1];this.rng=rng
  this.grid=Array(N).fill(0);this.state='play';this.hearts=5;this.score=0;this.kills=0;this.escaped=0;this.spawned=0
  this.time=0;this.clock=0;this.next=1;this.bossAt=Infinity;this.warned=false;this.alarm=false;this.merges=0;this.high=2;this.chain=0;this.emergency=true;this.supply=0;this.cool=0;this.freeze=0;this.slow=0
  this.items=[1,1,1,1];this.enemies=[];this.shots=[];this.events=[];this.id=0;this.bomb=false
  const [l,r,t,b]=this.cfg.route;this.length=2*(b-t)+r-l-[62,59,65][this.cfg.region]*(4-Math.PI)
  this.fill(6+Math.floor(this.rng()*3))
 }
 pick(arr){return arr[Math.floor(this.rng()*arr.length)]}
 get size(){return this.grid.filter(Boolean).length}
 get stars(){return this.state==='win'?(this.hearts===5?3:this.hearts>=3?2:1):0}
 emit(type,data={}){this.events.push({type,...data})}
 fill(count,assist=false,bonus=0,exclude=-1){
  const {base,cut}=this.cfg
  for(let j=0;j<count;j++){
   let empty=this.grid.map((v,i)=>v||i===exclude?-1:i).filter(i=>i>=0)
   if(!empty.length)return
   const roll=this.rng()*100
   let value=base*2**cut.findIndex(c=>roll<c)
   const low=this.grid.filter(v=>v&&v<=base*2)
   if(assist&&low.length&&this.rng()<.23)value=this.pick(low)
   if(!j&&bonus)value=Math.max(value,bonus)
   const i=this.pick(empty);this.grid[i]=value;this.high=Math.max(this.high,value);this.emit('spawnTile',{i,value})
  }
 }
 feed(kind,merged=0,used=-1){
  const size=this.size
  if(!size){
   if(this.emergency){this.fill(3,false,0,used);this.supply=0;this.emergency=false}
   return
  }
  if(kind!=='move')return
  let count=1
  if(merged>=2||merged===1&&this.rng()<(this.chain>=2?.65:.3))count++
  if(merged>=3&&this.rng()<.6)count++
  const chain=this.chain
  const multiplier=chain>=7?16:chain>=5?8:chain>=4?4:chain>=3?2:1
  const bonus=multiplier>1?Math.min(512,this.cfg.base*multiplier):0
  this.fill(count,merged>0,bonus,used)
  if(bonus)this.emit('bonus',{bonus})
 }
 canHit(e,value){return !e.shield||e.open>0||value>=e.shield}
 rescue(){
  if(this.enemies.length!==1||!this.enemies[0].shield)return
  const guard=this.enemies.find(e=>e.shield&&e.open<=0)
  if(!guard||this.size!==N||this.grid.some(v=>v>=guard.shield))return
  if(['up','down','left','right'].some(d=>slide(this.grid,d).changed))return
  // Move one duplicate beside its partner. Preserve every weapon, including high ranks.
  for(const v of [...this.grid].sort((a,b)=>a-b)){
   const a=this.grid.indexOf(v),b=this.grid.lastIndexOf(v)
   if(a===b)continue
   const j=a%4===3?a-1:a+1
   ;[this.grid[b],this.grid[j]]=[this.grid[j],this.grid[b]]
   this.bomb=false;this.emit('rescue',{b,j});return
  }
 }
 swipe(dir){
  if(this.state!=='play'||this.cool>0||this.bomb)return false
  if(!this.size){this.fill(3);this.supply=0;this.cool=.135;return true}
  const result=slide(this.grid,dir)
  if(!result.changed)return false
  this.grid=result.board;this.cool=.135
  const m=result.merges.length;if(m)this.emergency=true;this.merges+=m;this.chain=m?this.chain+1:0
  for(const i of result.merges){this.high=Math.max(this.high,this.grid[i]);this.score+=this.grid[i]}
  this.emit('move',{...result,board:result.board.slice()});this.feed('move',m);return true
 }
 point(s){
  const [l,r,t,b]=this.cfg.route,h=b-t,w=r-l
  const rad=[62,59,65][this.cfg.region],arc=Math.PI*rad/2
  if(s<h-rad)return {x:l,y:t+s,dir:0}
  const p=s-(h-rad)
  if(p<arc)return {x:l+rad-rad*Math.cos(p/rad),y:b-rad+rad*Math.sin(p/rad),dir:p<arc/2?0:1}
  const q=p-arc-(w-2*rad)
  if(q<0)return {x:r-rad+q,y:b,dir:1}
  if(q<arc)return {x:r-rad+rad*Math.sin(q/rad),y:b-rad+rad*Math.cos(q/rad),dir:q<arc/2?1:2}
  s+=rad*(4-Math.PI)
  return {x:r,y:b-(s-h-w),dir:2}
 }
 spawn(){
  const c=this.cfg,boss=c.boss>=0&&this.spawned===c.count-1
  let kind=boss?c.boss:this.spawned===0?c.pool[0]:this.pick(c.pool)
  const max=boss?c.bossHP:Math.max(2,Math.round(c.hp*life[kind]))
  const e={shield:boss?c.shield:0,open:0,loss:boss?c.loss:1,id:++this.id,s:0,kind,hp:max,max,boss,step:0,speed:c.speed*(boss?.52:speed[kind]),burn:0,chill:0,stun:0,hit:0,bar:0,lag:max,...this.point(0)}
  this.enemies.push(e);this.spawned++
  this.emit(boss?'boss':'enter',{e});return e
 }
 target(k){
  const list=this.enemies.filter(e=>e.hp>0&&this.canHit(e,2**(k+1))).sort((a,b)=>b.s-a.s)
  const boss=list.find(e=>e.boss)
  if(boss)return boss
  if(this.enemies.length!==list.length)return list[0]
  if([5,6,7].includes(k)){
   let best=0,out
   for(const e of list){
    const count=list.filter(o=>k===5?o.dir===e.dir&&o.s<=e.s:distance(o,e)<160).length
    if(count>best){best=count;out=e}
   }
   return out
  }
  return list[0]
 }
 fire(i){
  if(this.state!=='play'||this.cool>0||!this.grid[i]||this.bomb)return false
  const value=this.grid[i],k=rank(value),target=this.target(k)
  if(!target){
   const guard=this.enemies.find(e=>e.shield)
   if(guard)this.emit('blocked',{i,shield:guard.shield})
   else this.emit('empty')
   return false
  }
  this.grid[i]=0;this.chain=0
  const pos=center(i);this.emit('cast',{...pos,k,i})
  if(k===10)this.slow=1.85
  const targets=k===9?this.enemies.slice():[target]
  for(const [j,e] of targets.entries())for(let a=0;a<([2,7].includes(k)?2:1);a++){
   const delay=windup[k]+a*.145+(k===9?j*.044:0)
   this.shots.push({from:pos,...pos,k,target:e,delay,life:travel[k],age:-delay,angle:0,fade:0,launched:false})
  }
  this.feed('fire',0,i);return true
 }
 hurt(e,amount,fx,source,value=0){
  if(e.hp<=0||this.state!=='play')return
  if(!this.canHit(e,value))return
  if(e.shield){
   if(e.open>0)amount=Math.round(amount*1.5)
   else {
    e.open=5;e.stun=Math.max(.55,e.stun);this.emit('break',{e,x:e.x,y:e.y})
   }
  }
  e.hp=Math.max(0,e.hp-amount);e.hit=.18;e.bar=1.05;e.fx=fx;e.angle=Math.atan2(e.y-source.y,e.x-source.x)
  this.emit('hit',{e,amount,fx,x:e.x,y:e.y})
  if(e.hp<=0){
   this.kills++;this.score+=e.boss?1000:e.max*10;this.emit('kill',{e})
   this.enemies.splice(this.enemies.indexOf(e),1)
  }
 }
 impact(s){
  const {target:t,k,from}=s,fx=effects[k],d=damage[k]/([2,7].includes(k)?2:1),value=2**(k+1)
  const all=this.enemies.filter(e=>this.canHit(e,value)).sort((a,b)=>b.s-a.s)
  this.emit('impact',{k,x:t.x,y:t.y,fx,angle:s.angle})
  if(k===8){
   let prev=from,e=t,rest=all
   for(let j=0;e&&j<8;j++){
    this.emit('bolt',{from:prev,to:e,j});e.stun=1.8
    this.hurt(e,Math.round(d*.88**j),fx,prev,value)
    rest=rest.filter(m=>m!==e);prev=e;e=rest.sort((a,b)=>distance(a,prev)-distance(b,prev))[0]
   }
   return
  }
  let pierced=0
  for(const e of [t,...all.filter(m=>m!==t)]){
   const r=distance(t,e)
   if(e!==t&&!(k===10||k===2&&e.dir===t.dir&&r<155&&pierced<2||k===3&&r<=99||k===4&&r<=130||k===5&&e.dir===t.dir||k===6&&r<=160||k===7&&r<=182))continue
   pierced++
   if(k===3){e.burn=3;e.tick=.7}
   if(k===4)e.chill=4
   this.hurt(e,k===10?(e.boss?Math.max(d,Math.round(e.max*.92)):Math.max(d,e.hp)):e!==t&&[3,4].includes(k)?Math.ceil(d*.55):d,fx,from,value)
  }
 }
 use(i,p){
  if(this.state!=='play'||!this.items[i]||this.cool>0)return false
  if(i===0){if(!this.enemies.length)return false;this.freeze=3}
  if(i===1){
   if(!this.enemies.length){this.bomb=false;return false}
   if(!p){this.bomb=!this.bomb;return true}
   if(!this.bomb)return false
   if(this.enemies.some(e=>distance(e,p)<185)&&!this.enemies.some(e=>distance(e,p)<185&&this.canHit(e,0))){
    this.bomb=false;this.emit('blocked',{shield:this.cfg.shield,i:-1});return false
   }
   this.bomb=false
   this.emit('impact',{...p,k:7,fx:1})
   for(const e of this.enemies.slice())if(distance(e,p)<185)this.hurt(e,Math.max(24,this.cfg.hp*3),1,p)
  }
  if(i===2){if(this.hearts===5)return false;this.hearts++}
  if(i===3){
   const ids=this.grid.map((v,j)=>v<=Math.max(8,this.cfg.base*2)?j:-1).filter(j=>j>=0)
   if(new Set(ids.map(j=>this.grid[j])).size<2)return false
   const before=this.grid.slice()
   for(let j=ids.length-1;j>0;j--){const a=ids[j],b=this.pick(ids.slice(0,j+1));[this.grid[a],this.grid[b]]=[this.grid[b],this.grid[a]]}
   if(before.every((v,j)=>v===this.grid[j])){const a=ids[0],b=ids.find(j=>before[j]!==before[a]);[this.grid[a],this.grid[b]]=[this.grid[b],this.grid[a]]}
   ids.forEach(j=>{if(this.grid[j])this.emit('spawnTile',{i:j})})
  }
  this.items[i]=0;this.emit('item',{i});this.check();return true
 }
 check(){
  if(this.state!=='play')return
  if(!this.hearts||this.spawned>=this.cfg.count&&!this.enemies.length){
   this.state=this.hearts?'win':'lose';this.emit('end',{win:!!this.hearts})
  }
 }
 advanceWave(){
  const c=this.cfg
  if(this.freeze>0||this.spawned>=c.count)return
  const waiting=c.shield&&this.spawned===c.count-1
  if(this.intermission&&!this.enemies.length){
   this.next=Math.min(this.next,this.time+.8);this.intermission=false
  }
  if(c.shield&&!this.warned){
   const left=c.count-1-this.spawned
   const eta=this.next-this.time+left*c.interval
   if(eta<=8){
    this.warned=true;this.bossAt=this.time+8
    this.emit('warning')
   }
  }
  if(this.warned&&!this.alarm&&this.time>=this.bossAt-3){this.alarm=true;this.emit('alarm')}
  if(this.time<this.next||waiting&&this.time<this.bossAt||this.enemies.some(e=>e.s<50))return
  this.spawn()
  this.intermission=this.spawned%c.waveSize===0
  this.next=this.time+c.interval+(this.intermission&&!this.warned?c.gap:0)
 }
 update(dt){
  if(this.state!=='play')return
  this.clock+=dt;this.cool=Math.max(0,this.cool-dt)
  this.slow=Math.max(0,this.slow-dt)
  const step=this.slow>0?dt*.16:dt
  this.time+=step;if(!this.enemies.length)this.bomb=false;this.freeze=Math.max(0,this.freeze-step)
  const c=this.cfg
  this.advanceWave()
  for(const e of this.enemies.slice()){
   if(e.open>0){
    e.open=Math.max(0,e.open-step)
    if(e.open<1e-8){e.open=0;this.emit('restore',{e})}
   }
   e.hit=Math.max(0,e.hit-dt);e.bar-=dt;e.chill-=step;e.stun-=step
   if(e.hit<=0)e.lag=Math.max(e.hp,e.lag-dt*e.max*1.7)
   if(e.burn>0){e.burn-=step;e.tick-=step;if(e.tick<=0){e.tick+=.7;this.hurt(e,2,1,{x:e.x,y:e.y+10});if(!e.hp)continue}}
   const ds=this.freeze||e.stun>0?0:e.speed*step*(e.chill>0?.5:1)
   e.s+=ds;e.step+=ds;Object.assign(e,this.point(e.s))
   if(e.s>=this.length){
    this.enemies.splice(this.enemies.indexOf(e),1);this.escaped++;this.hearts=Math.max(0,this.hearts-e.loss);this.emit('escape',{e})
    if(this.hearts===0){this.check();return}
   }
  }
  this.shots=this.shots.filter(s=>{
   s.age+=dt
   if(s.age<0)return true
   if(!s.launched){s.launched=true;this.emit('launch',{s})}
   if(!this.enemies.includes(s.target)||!this.canHit(s.target,2**(s.k+1))){
    const replacement=this.target(s.k)
    if(s.k===9||!replacement||s.fade){s.fade+=dt;s.x+=Math.cos(s.angle)*dt*360;s.y+=Math.sin(s.angle)*dt*360;return s.fade<.24}
    s.from={x:s.x,y:s.y};s.age=0;s.life=.22;s.target=replacement;s.redirected=true
   }
   const t=Math.min(1,s.age/s.life),k=s.k,e=s.target
   let x=s.from.x+(e.x-s.from.x)*t,y=s.from.y+(e.y-s.from.y)*t
   if(!s.redirected&&(k===6||k===7||k===9))y-=(k===6?172:k===9?540:65)*4*t*(1-t)
   s.angle=Math.atan2(y-s.y,x-s.x);s.x=x;s.y=y
   if(t>=1){this.impact(s);return false}
   return true
  })
  this.check();if(this.state!=='play')return
  if(!this.cool)this.rescue()
  if(this.size<=3){this.supply+=step;if(this.supply>=2.5){this.fill(1);this.supply=0}}
  else this.supply=0
 }
}
const api={damage,Game,slide,stages,rank,center,tileAt,cell,px,py,weapons,foes,skills,traits,items,tips,regions,effects,windup}
if(typeof module!=='undefined')module.exports=api;else root.Tartarus=api
})(globalThis)
