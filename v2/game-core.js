(function(root){
'use strict'
const weapons=['녹슨 투척 단검','사냥꾼의 단궁','강철 석궁','플레게톤 화염궁','코키투스 서리궁','타르타로스 발리스타','지하세계 투석기','쌍열 인페르노 캐논','제우스의 신성 노포','티탄의 궤도 박격포','하데스의 심판']
const skills=['회전 단검으로 선두 공격','빠른 화살 한 발','관통 볼트 2연사','화염 폭발과 지속 피해','범위 내 4초간 50% 둔화','대형 화살로 일렬 관통','포물선 암석으로 범위 타격','포탄 2연속 폭발','연쇄 번개와 기절','모든 적에게 운석 폭격','일반 적 즉사 · 보스에게 치명타']
const regions=['타르타로스 하층','스틱스 영혼의 강','하데스의 심연']
const foes=['해골 병사','해골 방패병','고블린','불타는 해골','망령','얼음 예티','지옥 박쥐','소형 악마','미노타우로스','케르베로스','하데스']
const traits=['기본 보병','느리지만 단단한 방패','빠른 단거리 보행','공중에 떠서 전진','소리 없이 떠도는 영혼','체력이 높은 거인','빠르게 추월하는 비행종','민첩한 지옥의 보병','1지역 보스 · 육중한 도끼','2지역 보스 · 지옥의 파수꾼','최종 보스 · 심연의 지배자']
const speed=[1,.73,1.24,1.08,.94,.68,1.34,1.13,.66,.76,.62],life=[1,1.65,.73,.97,.95,1.85,.65,1,1,1,1]
const damage=[2,6,16,40,100,250,600,1500,3600,8500,20000]
const perks=['화염','서리','번개','관통','복제','강화','회수','폭발','축복','치명타','회복','위력','충전','금화','숙련']
function description(id,l=1){
 return ['타격 후 3회, 피해의 '+(l*5)+'%씩 화상','명중 시 '+(1+l*.5)+'초간 이동 속도 절반','다른 적에게 피해의 '+(10*l)+'% 전이','단검과 단궁이 '+l+'마리 추가 관통','합성 시 '+(5+l*5)+'% 확률로 같은 무기 복제','새 무기의 '+(l*8)+'%가 한 등급 상승','발사한 무기를 '+(l*4)+'% 확률로 보존','처치 시 주변에 최대 체력의 '+(l*9)+'% 피해',(26-3*l)+'회 합성할 때마다 하트 1개 회복',l*6+'% 확률로 두 배 피해','하트 2개 회복','모든 무기 공격력 +10%','궁극기 게이지 +50%','이번 도전 금화 +100','점수 +5,000'][id]
}
const fusions=[[0,7,'지옥불','폭발 범위와 피해 2배'],[1,2,'뇌빙','얼어붙은 적에 번개 2배'],[3,9,'신의 화살','관통 시마다 피해 50% 증가'],[4,5,'전설의 대장장이','복제 무기가 한 등급 상승'],[6,8,'영혼 회수','무기 회수 시 궁극기 +10%']]
function wave(n){
 const region=Math.floor((n-1)/10)%3,cycle=Math.floor((n-1)/30),tier=Math.min(5,Math.floor((n-1)/5))
 const major=n%10===0,elite=n%5===0
 const boss=major?8+region:elite?[1,5,7][region]:-1
 const shield=elite?Math.min(1024,16*2**(n/5-1)):0
 const relief=n>10&&(n-1)%10<2
 const base=2**(tier+1),cut=n<6?[61,93,100]:[55,84,97,100]
 const hp=Math.round([5,16,41,112,280,710][tier]*(1+.135*((n-1)%5))*(relief?.46:1)*(1+.9*cycle)*(1+Math.max(0,n-22)*.085))
 const count=12+Math.min(12,Math.floor(n/3))+(relief?4:0)
 return {n,region,cycle,major,boss,shield,base,cut,hp,count,relief,loss:major?5:3,
  bossName:major?foes[boss]:['해골 기사','서리 거인','심연의 악마'][region],
  bossHP:Math.round([165,610,1320,3850,8800,23100][tier]*(1+cycle*1.25)*(1+Math.max(0,n-25)*.075)),
  speed:Math.min(177,58+n*2.3),interval:Math.max(.48,1.24-n*.02),
  pool:[[0,0,2,1,3],[4,5,6,0,4],[7,4,2,6,5]][region],
  route:[[79,641,314,911],[82,638,314,910],[81,639,314,910]][region]}
}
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
  this.cfg=wave(n);this.rng=rng
  this.grid=Array(N).fill(0);this.state='play';this.hearts=5;this.score=0;this.kills=0;this.escaped=0;this.spawned=0
  this.time=0;this.clock=0;this.next=1;this.bossAt=Infinity;this.warned=false;this.alarm=false;this.merges=0;this.high=2;this.chain=0;this.emergency=true;this.supply=0;this.cool=0;this.freeze=0;this.slow=0
  this.build=[];this.xp=0;this.level=1;this.energy=0;this.power=1;this.totalDamage=0;this.gold=0;this.bosses=0;this.maxChain=0;this.choice=null;this.chest=false;this.bless=0
  this.enemies=[];this.shots=[];this.events=[];this.id=0
  const [l,r,t,b]=this.cfg.route;this.length=2*(b-t)+r-l-[62,59,65][this.cfg.region]*(4-Math.PI)
  this.fill(6+Math.floor(this.rng()*3))
 }
 pick(arr){return arr[Math.floor(this.rng()*arr.length)]}
 get size(){return this.grid.filter(Boolean).length}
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
   if(this.levelOf(5)&&this.rng()<.08*this.levelOf(5))value=Math.min(2048,value*2)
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
   this.emit('rescue',{b,j});return
  }
 }
 swipe(dir){
  if(this.state!=='play'||this.cool>0||this.choice)return false
  if(!this.size){this.fill(3);this.supply=0;this.cool=.135;return true}
  const result=slide(this.grid,dir)
  if(!result.changed)return false
  this.grid=result.board;this.cool=.135
  const m=result.merges.length;if(m)this.emergency=true;this.merges+=m;this.chain=m?this.chain+1:0
  for(const i of result.merges){this.high=Math.max(this.high,this.grid[i]);this.score+=this.grid[i]}
  this.emit('move',{...result,board:result.board.slice()})
  this.maxChain=Math.max(this.maxChain,this.chain)
  this.energy=Math.min(100,this.energy+result.merges.reduce((sum,i)=>sum+3+Math.ceil(rank(this.grid[i])*.6),0)+Math.max(0,m-1)*3)
  for(const i of result.merges){
   const blessing=this.levelOf(8),copy=this.levelOf(4)
   if(blessing&&++this.bless>=26-3*blessing){this.bless=0;this.hearts=Math.min(5,this.hearts+1)}
   if(copy&&this.size<19&&this.rng()<.05+.05*copy)this.fill(1,false,Math.min(2048,this.grid[i]*(this.evolved(4,5)?2:1)))
  }
  this.feed('move',m);return true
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
  if(this.state!=='play'||this.cool>0||!this.grid[i]||this.choice)return false
  const value=this.grid[i],k=rank(value),target=this.target(k)
  if(!target){
   const guard=this.enemies.find(e=>e.shield)
   if(guard)this.emit('blocked',{i,shield:guard.shield})
   else this.emit('empty')
   return false
  }
  if(this.levelOf(6)&&this.rng()<this.levelOf(6)*.04){
   this.emit('kept');if(this.evolved(6,8))this.energy=Math.min(100,this.energy+10)
  }else this.grid[i]=0
  this.chain=0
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
  this.totalDamage+=Math.min(amount,e.hp)
  e.hp=Math.max(0,e.hp-amount);e.hit=.18;e.bar=1.05;e.fx=fx;e.angle=Math.atan2(e.y-source.y,e.x-source.x)
  this.emit('hit',{e,amount,fx,x:e.x,y:e.y})
  if(e.hp<=0){
   this.kills++;this.xp+=e.boss?40:10;this.gold+=e.boss?15:1
   if(e.boss){this.bosses++;this.chest=true}
   this.score+=e.boss?1000:e.max*10;this.emit('kill',{e})
   this.enemies.splice(this.enemies.indexOf(e),1)
   const blast=this.levelOf(7),inferno=this.evolved(0,7)
   if(blast){
    this.emit('impact',{k:3,x:e.x,y:e.y,fx:1})
    for(const m of this.enemies.slice())if(distance(e,m)<(inferno?190:95))this.hurt(m,Math.ceil(e.max*.09*blast*(inferno?2:1)),1,e)
   }
  }
 }
 impact(s){
  const {target:t,k,from}=s,fx=effects[k],d=Math.round(damage[k]*this.power*(this.levelOf(9)&&this.rng()<.06*this.levelOf(9)?2:1))/([2,7].includes(k)?2:1),value=2**(k+1)
  const all=this.enemies.filter(e=>this.canHit(e,value)).sort((a,b)=>b.s-a.s)
  this.emit('impact',{k,x:t.x,y:t.y,fx,angle:s.angle})
  if(this.levelOf(0)){t.burn=2.2;t.tick=.7;t.dot=Math.ceil(.05*this.levelOf(0)*d)}
  if(this.levelOf(1))t.chill=1+.5*this.levelOf(1)
  const other=all.find(e=>e!==t)
  if(other&&this.levelOf(2)){
   this.emit('bolt',{from:t,to:other,j:0})
   this.hurt(other,Math.ceil(.1*d*this.levelOf(2)*(this.evolved(1,2)&&t.chill>0?2:1)),4,t,value)
  }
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
   if(e!==t&&!(k<2&&pierced<=this.levelOf(3)||k===10||k===2&&e.dir===t.dir&&r<155&&pierced<2||k===3&&r<=99||k===4&&r<=130||k===5&&e.dir===t.dir||k===6&&r<=160||k===7&&r<=182))continue
   pierced++
   if(k===3){e.burn=3;e.tick=.7}
   if(k===4)e.chill=4
   this.hurt(e,k<2&&this.evolved(3,9)?Math.round(d*(1+.5*(pierced-1))):k===10?(e.boss?d:Math.max(d,e.hp)):e!==t&&[3,4].includes(k)?Math.ceil(d*.55):d,fx,from,value)
  }
 }
 levelOf(id){return this.build.find(b=>b.id===id)?.level||0}
 evolved(a,b){return this.levelOf(a)>=3&&this.levelOf(b)>=3}
 get need(){return Math.min(400,110+20*(this.level-1))}
 get options(){return this.choice?.list}
 reward(type){
  const list=perks.map((_,i)=>i).filter(i=>i<10&&this.levelOf(i)<5&&(this.build.length<4||this.levelOf(i)))
  const choices=[]
  const take=arr=>{let i=this.pick(arr);arr.splice(arr.indexOf(i),1);choices.push(i)}
  if(type==='chest')choices.push(this.hearts<5?10:11)
  while(choices.length<3&&list.length)take(list)
  const other=[10,11,12,13,14].filter(i=>!choices.includes(i)&&(i!==10||this.hearts<5)&&(i!==12||this.energy<100))
  while(choices.length<3)take(other)
  this.choice={type,list:choices}
  this.emit('choice')
 }
 choose(id){
  if(!this.options?.includes(id))return false
  const chest=this.choice.type==='chest'
  this.choice=null
  if(id<10){
   let entry=this.build.find(b=>b.id===id)
   if(entry)entry.level++
   else this.build.push({id,level:1})
   for(const [a,b,name] of fusions)if((id===a||id===b)&&this.levelOf(id)===3&&this.evolved(a,b))this.emit('fusion',{name})
  }else if(id===10)this.hearts=Math.min(5,this.hearts+2)
  else if(id===11)this.power+=.1
  else if(id===12)this.energy=Math.min(100,this.energy+50)
  else if(id===13)this.gold+=100
  else this.score+=5000
  if(chest){
   this.chest=false
   this.gold+=this.cfg.major?80:35
   const gift=Math.min(2048,this.cfg.shield*(this.cfg.major?2:1))
   if(this.size<N)this.fill(1,false,gift)
   else{const i=this.grid.indexOf(Math.min(...this.grid));this.grid[i]=Math.max(gift,this.grid[i]);this.high=Math.max(this.high,this.grid[i]);this.emit('spawnTile',{i})}
  }
  this.check()
  return true
 }
 ultimate(){
  if(this.state!=='play'||this.choice||this.energy<100||!this.enemies.some(e=>this.canHit(e,0)))return false
  this.energy=0;this.slow=.75;this.emit('ultimate')
  for(const e of this.enemies.slice())if(this.canHit(e,0)){
   this.emit('impact',{k:7,fx:5,x:e.x,y:e.y})
   this.hurt(e,e.boss?Math.min(5200,Math.ceil(e.max*.18)):Math.min(e.hp,Math.ceil(this.cfg.hp*1.4/(1+this.cfg.cycle))),5,{x:360,y:547})
  }
  this.check();return true
 }
 check(){
  if(this.state!=='play'||this.choice)return
  if(this.hearts<=0){this.state='lose';this.emit('end',{win:false});return}
  if(this.xp>=this.need){this.xp-=this.need;this.level++;this.reward('level');return}
  if(this.spawned<this.cfg.count||this.enemies.length)return
  if(this.chest){this.reward('chest');return}
  this.shots=[];this.slow=0;this.cfg=wave(this.cfg.n+1)
  const [l,r,t,b]=this.cfg.route
  this.length=2*(b-t)+r-l-[62,59,65][this.cfg.region]*(4-Math.PI)
  this.spawned=0;this.next=this.time+1.4;this.warned=this.alarm=false;this.bossAt=Infinity
  this.emit('wave',{n:this.cfg.n})
 }
 snapshot(){
  const {events,rng,cfg,...rest}=this
  return JSON.stringify({...rest,wave:cfg.n,shots:this.shots.map(s=>({...s,targetId:s.target.id}))})
 }
 static restore(raw){
  const data=JSON.parse(raw)
  if(!Number.isInteger(data.wave)||data.wave<1||data.grid?.length!==20||data.state!=='play')throw Error('save')
  const g=Object.assign(new Game(data.wave),data)
  g.events=[];g.bossAt??=Infinity
  for(const s of g.shots)s.target=g.enemies.find(e=>e.id===s.targetId)||s.target
  return g
 }
 advanceWave(){
  const c=this.cfg
  if(this.freeze>0||this.spawned>=c.count)return
  const waiting=c.shield&&this.spawned===c.count-1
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
  this.next=this.time+c.interval
 }
 update(dt){
  if(this.state!=='play'||this.choice)return
  this.clock+=dt;this.cool=Math.max(0,this.cool-dt)
  this.slow=Math.max(0,this.slow-dt)
  const step=this.slow>0?dt*.16:dt
  this.time+=step;this.freeze=Math.max(0,this.freeze-step)
  const c=this.cfg
  this.advanceWave()
  for(const e of this.enemies.slice()){
   if(!e.hp)continue
   if(e.open>0){
    e.open=Math.max(0,e.open-step)
    if(e.open<1e-8){e.open=0;this.emit('restore',{e})}
   }
   e.hit=Math.max(0,e.hit-dt);e.bar-=dt;e.chill-=step;e.stun-=step
   if(e.hit<=0)e.lag=Math.max(e.hp,e.lag-dt*e.max*1.7)
   if(e.burn>0){e.burn-=step;e.tick-=step;if(e.tick<=0){e.tick+=.7;this.hurt(e,e.dot||2,1,{x:e.x,y:e.y+10});if(!e.hp)continue}}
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
  this.check();if(this.state!=='play'||this.choice)return
  if(!this.cool)this.rescue()
  if(this.size<=3){this.supply+=step;if(this.supply>=2.5){this.fill(1);this.supply=0}}
  else this.supply=0
 }
}
const api={damage,Game,slide,wave,perks,description,fusions,rank,center,tileAt,cell,px,py,weapons,foes,skills,traits,regions,effects,windup}
if(typeof module!=='undefined')module.exports=api;else root.Tartarus=api
})(globalThis)
