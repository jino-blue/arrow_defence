(function(root){
  'use strict';
  const SlimeHitEffect=typeof module!=='undefined'&&module.exports?require('./slime-hit-effect.js'):root.SlimeHitEffect;
  const COLS=8,ROWS=10,BOARD={x:144,y:300,width:432,height:576};
  const CELL_X=BOARD.width/COLS,CELL_Y=BOARD.height/ROWS,CELL=Math.min(CELL_X,CELL_Y),ARROW_SCALE=CELL/72;
  const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
  const MONSTER_SCALES={normal:1,miniboss:1.15,boss:1.30};
  const MONSTER_SIZE=2,ARROW_SPEEDS={exit:1800,road:2250};
  const ARROW_ACTION={pullDistance:12,pullDuration:.10,accelerationDuration:.055};
  const STAGES=[
    {count:14,hp:[2,2,3],interval:1,speed:40,grace:1.5,minibosses:[7],miniHp:12},
    {count:17,hp:[2,3,3],interval:.92,speed:46.4,grace:1.5,minibosses:[9],miniHp:15},
    {count:20,hp:[2,3,3,4],interval:.84,speed:52.8,grace:1.5,minibosses:[7,15],miniHp:18},
    {count:23,hp:[3,3,4],interval:.76,speed:59.2,grace:1.5,minibosses:[8,17],miniHp:21},
    {count:26,hp:[3,3,4,4],interval:.68,speed:65.6,grace:1.5,minibosses:[8,17],miniHp:24,bossHp:72}
  ];
  for(let i=0;i<5;i++)STAGES.push({count:27+i*2,hp:[3,4,4+(i>=3?1:0),5],interval:.66-.025*i,speed:67+3*i,grace:1.5,minibosses:[8,18,25],miniHp:24+i,...(i===4?{bossHp:96}:{})});
  const REGIONS=['물빛 폭포','단풍 정원','서리 협곡','태엽 성채','황혼의 탑'];
  // Lane centerlines sampled on the ten generated maps after the 9:16 crop.
  // [left entrance, right entrance, upper lane, west, east, lower lane]
  const LANES=[
    [284,436,228,96,616,966], [285,435,229,98,618,970],
    [283,434,230,96,619,969], [282,435,228,97,617,972],
    [284,437,231,97,620,976], [285,437,230,96,618,973],
    [285,436,230,97,619,975], [286,436,231,95,622,973],
    [283,435,229,96,619,973], [285,437,231,97,619,979]
  ];
  function stageRoad(stage){
    const [entry,goal,top,left,right,base]=LANES[stage-1];
    const pts=[[entry,164],[entry,top],[left,top],[left,base],[right,base],[right,top],[goal,top],[goal,164]];
    if(stage%2===0)pts.reverse();
    return polyline(pts.map(([x,y])=>({x,y})));
  }
  function equip(board,stage,seed){
    const rng=random(seed+stage*9749),bag=shuffle(board.slice(),rng);
    for(const a of board)a.type=0;
    for(let i=0;i<Math.min(board.length,3+Math.floor(stage/2));i++)bag[i].type=1+i%3;
    return board;
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const key=p=>p[0]+','+p[1];
  const inside=p=>p[0]>=0&&p[0]<COLS&&p[1]>=0&&p[1]<ROWS;
  const world=p=>({x:BOARD.x+(p[0]+.5)*CELL_X,y:BOARD.y+(p[1]+.5)*CELL_Y});
  function random(seed){let state=seed>>>0||1;return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};}
  function shuffle(items,rng){for(let i=items.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
  function direction(a){const p=a.cells,n=p.length;return [p[n-1][0]-p[n-2][0],p[n-1][1]-p[n-2][1]];}
  function canRemove(arrow,arrows){
    const [dx,dy]=direction(arrow),head=arrow.cells.at(-1);
    const occupied=new Set(arrows.flatMap(a=>a.cells.filter(p=>a!==arrow||key(p)!==key(head)).map(key)));
    for(let p=[head[0]+dx,head[1]+dy];inside(p);p=[p[0]+dx,p[1]+dy])if(occupied.has(key(p)))return false;
    return true;
  }
  function solve(arrows){const left=arrows.slice(),order=[];while(left.length){const i=left.findIndex(a=>canRemove(a,left));if(i<0)return null;order.push(left[i].id);left.splice(i,1);}return order;}
  function generateBoard(stage=1,seed=1,retry=0){
    // Peel paths from a full board. Each head faces only already peeled space,
    // so this construction order is also a valid removal order.
    const rng=random(seed+stage*7919),free=new Set(Array.from({length:COLS*ROWS},(_,i)=>i)),arrows=[];
    const index=p=>p[1]*COLS+p[0];let budget=2500;
    function viable(){
      const unseen=new Set(free);
      while(unseen.size){const first=unseen.values().next().value,stack=[first];unseen.delete(first);let size=0;while(stack.length){const n=stack.pop();size++;const p=[n%COLS,Math.floor(n/COLS)];for(const d of DIRS){const q=[p[0]+d[0],p[1]+d[1]],k=index(q);if(inside(q)&&unseen.delete(k))stack.push(k);}}if(size===1)return false;}
      return true;
    }
    function tile(){
      if(!free.size)return true;if(--budget<=0)return false;
      const candidates=[];
      for(const n of free){const h=[n%COLS,Math.floor(n/COLS)];for(const d of DIRS){let blocked=false;for(let p=[h[0]+d[0],h[1]+d[1]];inside(p);p=[p[0]+d[0],p[1]+d[1]])if(free.has(index(p))){blocked=true;break;}const neck=[h[0]-d[0],h[1]-d[1]];if(!blocked&&inside(neck)&&free.has(index(neck)))candidates.push([h,neck]);}}
      for(const [head,neck] of shuffle(candidates,rng)){
        for(const length of shuffle([2,3,4,5],rng)){
          if(length>free.size)continue;
          const reverse=[head,neck],used=new Set(reverse.map(index));
          function extend(){
            if(reverse.length===length){const cells=reverse.slice().reverse();cells.forEach(p=>free.delete(index(p)));if(viable()){arrows.push({id:arrows.length,cells,flash:0});if(tile())return true;arrows.pop();}cells.forEach(p=>free.add(index(p)));return false;}
            const tail=reverse.at(-1);
            for(const d of shuffle(DIRS.slice(),rng)){const p=[tail[0]+d[0],tail[1]+d[1]],k=index(p);if(!inside(p)||!free.has(k)||used.has(k))continue;used.add(k);reverse.push(p);if(extend())return true;reverse.pop();used.delete(k);if(budget<=0)return false;}return false;
          }
          if(extend())return true;if(budget<=0)return false;
        }
      }
      return false;
    }
    if(!tile()||!solve(arrows)){
      if(retry<8)return generateBoard(stage,seed+104729,retry+1);
      const pairs=COLS/2;
      return Array.from({length:COLS*ROWS/2},(_,id)=>({id,cells:[[id%pairs*2,Math.floor(id/pairs)],[id%pairs*2+1,Math.floor(id/pairs)]],flash:0}));
    }
    return arrows;
  }
  function polyline(points){const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+distance(points[i-1],points[i]));return {points,lengths,length:lengths.at(-1)};}
  const ROAD=stageRoad(1);
  function roadDirection(s,road=ROAD){
    for(let i=1;i<road.points.length;i++)if(s<road.lengths[i]-.000001||i===road.points.length-1){const a=road.points[i-1],b=road.points[i];return b.x>a.x?'east':b.x<a.x?'west':b.y>a.y?'south':'north';}
    return 'north';
  }
  function monsterFrame(time){return Math.floor((time+1e-9)*10)%8;}
  function roadVector(s,dir=1,road=ROAD){const name=roadDirection(Math.max(0,Math.min(road.length,s+(dir<0?-.00001:.00001))),road);const v={east:[1,0],west:[-1,0],south:[0,1],north:[0,-1]}[name];return v.map(n=>n?n*dir:0);}
  function launchDistance(age,maxSpeed){
    const a=ARROW_ACTION,u=Math.max(0,Math.min(1,age/a.pullDuration));
    let distance=-a.pullDistance*(3*u*u-2*u*u*u);
    const t=Math.max(0,age-a.pullDuration),r=Math.min(1,t/a.accelerationDuration);
    // Release immediately after the draw; reach full speed with a short ease-out.
    distance+=maxSpeed*a.accelerationDuration*(1.5*r*r-r*r*r+.25*r*r*r*r)+maxSpeed*Math.max(0,t-a.accelerationDuration);
    return distance;
  }
  function sample(line,s){s=Math.max(0,Math.min(line.length,s));for(let i=1;i<line.points.length;i++)if(s<=line.lengths[i])return lerp(line.points[i-1],line.points[i],(s-line.lengths[i-1])/(line.lengths[i]-line.lengths[i-1]||1));return {...line.points.at(-1)};}
  function sliceLine(line,start,end,extendTail=false){
    start=Math.max(extendTail?-Infinity:0,Math.min(line.length,start));end=Math.max(start,Math.min(line.length,end));
    // During the draw, feed the tail backward along its own first segment.
    // Corners remain fixed while the head retraces the existing bent path.
    const first=line.points[0],next=line.points[1];
    const at=s=>s<0&&extendTail&&next?lerp(first,next,s/(line.lengths[1]||1)):sample(line,s);
    const points=[at(start)];
    if(start<0&&end>0)points.push({...first});
    for(let i=1;i<line.points.length-1;i++)if(line.lengths[i]>start+.0001&&line.lengths[i]<end-.0001)points.push({...line.points[i]});
    const last=at(end);if(distance(points.at(-1),last)>.0001)points.push(last);
    return points;
  }
  function flightLine(route,dir){
    const points=route.line.points.slice(),road=route.road||ROAD;
    if(dir>0){for(let i=0;i<road.points.length;i++)if(road.lengths[i]>route.join+.001)points.push(road.points[i]);}
    else{for(let i=road.points.length-1;i>=0;i--)if(road.lengths[i]<route.join-.001)points.push(road.points[i]);}
    return polyline(points);
  }
  function project(point,line=ROAD){let best={distance:Infinity};for(let i=1;i<line.points.length;i++){const a=line.points[i-1],b=line.points[i],dx=b.x-a.x,dy=b.y-a.y;const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy)));const p=lerp(a,b,t),dist=distance(point,p);if(dist<best.distance)best={point:p,s:line.lengths[i-1]+distance(a,p),distance:dist};}return best;}
  function exitRoute(arrow,road=ROAD){
    const points=arrow.cells.map(world),bodyLength=polyline(points).length,head=points.at(-1),[dx,dy]=direction(arrow);
    const exit=dx?{x:dx<0?132:588,y:head.y}:{x:head.x,y:dy<0?288:900};
    const join=project(exit,road);points.push(exit);
    if(distance(exit,join.point)>.01){
      // Turn outside the puzzle: horizontal first at top/bottom exits,
      // vertical first at side exits. Never cut diagonally across the board.
      if(exit.x!==join.point.x&&exit.y!==join.point.y)points.push(dx?{x:exit.x,y:join.point.y}:{x:join.point.x,y:exit.y});
      points.push(join.point);
    }
    return {line:polyline(points),join:join.s,road,bodyLength};
  }
  class Game{
    constructor(stage=1,seed=Date.now()){this.stage=stage;this.road=stageRoad(stage);this.region=Math.floor((stage-1)/2);this.items=[1,1,1,1];this.freeze=0;this.seed=seed;this.config=STAGES[stage-1];this.state='ready';this.time=0;this.hearts=5;this.spawned=0;this.kills=0;this.escaped=0;this.fired=0;this.refills=0;this.board=equip(generateBoard(stage,seed),stage,seed);this.monsters=[];this.shots=[];this.effects=[];this.events=[];this.nextSpawn=this.config.grace;this.refillAt=null;this.lastTarget=0;this.lastDirection=1;this.uid=0;}
    event(type,data={}){this.events.push({type,...data});}
    start(){if(this.state==='ready')this.state='playing';}
    freshBoard(){
      const seed=this.seed+(this.refills+(1-this.items[3])*101)*104729;
      return equip(generateBoard(this.stage,seed),this.stage,seed);
    }
    useItem(i){
      if(this.state!=='playing'||!this.items[i]||(i<2&&!this.monsters.length)||(i===2&&this.hearts>=5)||(i===3&&this.refillAt!==null))return false;
      this.items[i]--;
      if(i===0)this.freeze=4;
      if(i===1)for(const m of [...this.monsters])this.damage(m,6,3);
      if(i===2)this.hearts=Math.min(5,this.hearts+2);
      if(i===3){this.board=this.freshBoard();this.event('shuffle');}
      this.event('item',{index:i});return true;
    }
    damage(m,amount,element=0){
      if(!this.monsters.includes(m)||this.state!=='playing')return;
      m.hp=Math.max(0,m.hp-amount);m.hurt=.8;
      const p=sample(this.road,m.s);
      this.effects.push({type:'damage',...p,amount,element,hp:m.hp,maxHp:m.maxHp,scale:MONSTER_SIZE*(MONSTER_SCALES[m.kind]??1),age:0,life:.85});
      this.lastTarget=m.s;
      if(!m.hp){this.kills++;this.monsters=this.monsters.filter(x=>x!==m);this.event('kill',{kind:m.kind});}
      if(!this.monsters.length)this.shots.filter(s=>!s.dead).forEach(s=>this.beginFade(s));
      this.checkEnd();
    }
    fire(id){
      if(this.state!=='playing'||this.refillAt!==null)return false;
      const arrow=this.board.find(a=>a.id===id);if(!arrow)return false;
      if(!canRemove(arrow,this.board)){arrow.flash=.38;this.event('blocked');return false;}
      const route=exitRoute(arrow,this.road);
      const shot={type:arrow.type||0,seen:new Set(),id:++this.uid,damage:arrow.cells.length,route,travel:route.bodyLength,roadTravel:0,s:route.join,dir:0,phase:'exit',age:0,fade:null,launch:true};
      this.shots.push(shot);this.board=this.board.filter(a=>a!==arrow);this.fired++;this.event('fire');
      if(!this.board.length)this.refillAt=this.time+.42;
      return true;
    }
    targetDirection(s){
      if(!this.monsters.length)return this.lastTarget>=s?1:-1;
      let target=this.monsters[0];for(const m of this.monsters)if(Math.abs(m.s-s)<Math.abs(target.s-s))target=m;
      return target.s>=s?1:-1;
    }
    nextMonsterKind(){
      const ordinal=this.spawned+1;
      return this.config.bossHp&&ordinal===this.config.count?'boss':this.config.minibosses.includes(ordinal)?'miniboss':'normal';
    }
    hasSpawnSpace(){
      const kind=this.nextMonsterKind(),speedScale=kind==='boss'?.7:kind==='miniboss'?.85:1;
      // The normal sprite spans up to 68 world units; leave 16 units of air.
      // Different-speed enemies may pass through each other, including bosses.
      const gap=84*(MONSTER_SCALES[kind]??1);
      return !this.monsters.some(m=>(m.speedScale??1)===speedScale&&m.s<gap);
    }
    spawn(){
      const kind=this.nextMonsterKind();
      const hp=kind==='boss'?this.config.bossHp:kind==='miniboss'?this.config.miniHp:this.config.hp[this.spawned%this.config.hp.length];
      const pool=[[0,1],[1,3],[2,4],[3,5,6],[4,6,2]][this.region];
      const species=kind==='boss'?7:kind==='miniboss'?[3,5,6,5,7][this.region]:pool[this.spawned%pool.length];
      this.monsters.push({species,id:++this.uid,s:0,hp,maxHp:hp,hurt:0,kind,speedScale:kind==='boss'?.7:kind==='miniboss'?.85:1,animationTime:0,direction:'south'});
      this.spawned++;this.event('spawn');if(kind!=='normal')this.event('boss',{kind});
    }
    beginFade(shot){if(shot.fade===null)shot.fade=0;if(!shot.dir)shot.dir=this.targetDirection(shot.s);}
    finish(state){if(this.state!=='playing')return;this.state=state;this.refillAt=null;if(state==='clear')this.shots.forEach(s=>this.beginFade(s));this.event(state);}
    checkEnd(){if(this.hearts<=0){this.finish('over');return;}if(this.spawned===this.config.count&&!this.monsters.length)this.finish('clear');}
    update(dt){
      dt=Math.max(0,Math.min(dt,.05));
      if(this.state==='paused'||this.state==='ready')return;
      this.effects=this.effects.filter(e=>{if(e.type==='slime-hit')e.effect.update(dt);return(e.age+=dt)<e.life;});
      if(this.state==='over')return;
      if(this.state==='playing'){
        this.time+=dt;
        for(const arrow of this.board)arrow.flash=Math.max(0,arrow.flash-dt);
        if(this.spawned<this.config.count&&this.time>=this.nextSpawn&&this.hasSpawnSpace()){
          this.spawn();this.nextSpawn=this.time+this.config.interval;
        }
        const frozen=this.freeze>0;this.freeze=Math.max(0,this.freeze-dt);
        for(const monster of [...this.monsters]){
          if(monster.poison>0&&(monster.tick-=dt)<=0){monster.tick+=.65;monster.poison--;this.damage(monster,1,1);if(!monster.hp)continue;}
          if(!frozen){monster.s+=this.config.speed*(monster.speedScale??1)*dt;monster.animationTime=(monster.animationTime??0)+dt;}
          monster.hurt=Math.max(0,monster.hurt-dt);monster.direction=roadDirection(monster.s,this.road);this.lastTarget=monster.s;
        }
        const escaped=this.monsters.filter(m=>m.s>=this.road.length);
        for(const monster of escaped){this.monsters=this.monsters.filter(m=>m!==monster);this.hearts=Math.max(0,this.hearts-1);this.escaped++;this.event('escape');this.effects.push({type:'escape',x:this.road.points.at(-1).x,y:83,age:0,life:.7});}
        this.checkEnd();
      }
      if(this.state==='over')return;
      for(const shot of this.shots){
        const oldAge=shot.age;shot.age+=dt;
        if(shot.fade!==null)shot.fade+=dt;
        const maxSpeed=ARROW_SPEEDS[shot.phase];
        const step=shot.launch&&shot.fade===null?launchDistance(shot.age,maxSpeed)-launchDistance(oldAge,maxSpeed):maxSpeed*dt;
        let old=shot.s;
        if(shot.phase==='exit'){
          shot.travel+=step;
          if(shot.travel>=shot.route.line.length){
            shot.phase='road';shot.roadTravel=shot.travel-shot.route.line.length;shot.travel=shot.route.line.length;shot.dir=shot.dir||this.targetDirection(shot.route.join);old=shot.route.join;shot.s=shot.route.join+shot.dir*shot.roadTravel;
            if(!this.monsters.length)this.beginFade(shot);
          }
        }else{
          shot.roadTravel+=step;shot.s=shot.route.join+shot.dir*shot.roadTravel;
        }
        if(shot.phase==='road'){
          if(this.state==='playing'&&shot.fade===null){
            const targets=this.monsters.filter(m=>{if(shot.seen?.has(m.id))return false;const radius=19*MONSTER_SIZE*(MONSTER_SCALES[m.kind]??1);return m.s>=Math.min(old,shot.s)-radius&&m.s<=Math.max(old,shot.s)+radius;}).sort((a,b)=>shot.dir*(a.s-b.s));
            for(const hit of targets){
              if(shot.dead||this.state!=='playing')break;
              shot.seen??=new Set();shot.seen.add(hit.id);
              shot.dead=shot.type!==2||shot.seen.size>=3;
              if(shot.type===1){if(!hit.poison)hit.tick=.65;hit.poison=(hit.poison||0)+4;}
              const radius=19*MONSTER_SIZE*(MONSTER_SCALES[hit.kind]??1);
              const entry=shot.dir>0?Math.max(old,hit.s-radius):Math.min(old,hit.s+radius);
              const contactS=Math.max(Math.min(old,shot.s),Math.min(Math.max(old,shot.s),entry));
              const contact=sample(this.road,contactS),incoming=roadVector(contactS,shot.dir,this.road);
              hit.hitEffect=hit.hitEffect||new SlimeHitEffect(random(this.seed^hit.id));
              hit.hitEffect.hit({direction:incoming,point:contact,scale:(34/54)*MONSTER_SIZE*(MONSTER_SCALES[hit.kind]??1),kind:hit.kind});
              let visual=this.effects.find(e=>e.type==='slime-hit'&&e.monster===hit);
              if(visual){visual.age=0;visual.contact=contact;}else{visual={type:'slime-hit',effect:hit.hitEffect,monster:hit,contact,age:0,life:.36};this.effects.push(visual);}
              this.event('hit',{damage:shot.damage,monsterId:hit.id,direction:incoming,point:contact});
              this.damage(hit,shot.damage,shot.type);
              if(shot.type===3)for(const m of [...this.monsters])if(m!==hit&&Math.abs(m.s-hit.s)<=145)this.damage(m,Math.ceil(shot.damage*.75),3);
            }
          }
          if(shot.s<0||shot.s>this.road.length)this.beginFade(shot);
        }
      }
      this.shots=this.shots.filter(s=>!s.dead&&(s.fade===null||s.fade<.7));
      if(this.state==='playing'&&this.refillAt!==null&&this.time>=this.refillAt){
        this.checkEnd();
        if(this.state==='playing'&&(this.monsters.length||this.spawned<this.config.count)){this.refills++;this.board=this.freshBoard();this.refillAt=null;this.event('refill');}
      }
    }
  }
  const api={stageRoad,REGIONS,COLS,ROWS,BOARD,CELL,CELL_X,CELL_Y,ARROW_SCALE,DIRS,STAGES,ROAD,MONSTER_SCALES,MONSTER_SIZE,ARROW_SPEEDS,ARROW_ACTION,roadDirection,roadVector,monsterFrame,launchDistance,world,key,direction,canRemove,solve,generateBoard,polyline,sample,sliceLine,flightLine,project,exitRoute,Game};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ForestGame=api;
})(typeof window!=='undefined'?window:globalThis);
