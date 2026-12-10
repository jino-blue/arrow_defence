/* Adapted from the supplied slime-hit-effect.js/preview.html.
 * Collision-triggered only: no demo arrows, timers, input controls or auto hits.
 */
(function(root){
  'use strict';
  const POSES=[[48,32,56],[52,27,56],[40,43,52],[44,37,46],[46,34,44],[42,39,50],[54,25,56],[50,29,56]];
  class SlimeHitEffect{
    constructor(random=Math.random){this.random=random;this.age=Infinity;this.direction=[1,0];this.particles=[];this.impulses=[];this.hits=0;}
    static impact(frame,direction){const [w,h,bottom]=POSES[frame%8];return{x:-direction[0]*(w/2-2),y:bottom-56-h/2-direction[1]*(h/2-2)};}
    hit({direction,point,scale=1,kind='normal'}){
      const length=Math.hypot(...direction)||1;this.direction=direction.map(v=>v/length);this.age=0;this.hits++;
      this.impulses.push({age:0,direction:this.direction.slice()});
      const [dx,dy]=this.direction;
      const colors=kind==='boss'?['#9563bd','#e5bbfb']:kind==='miniboss'?['#bf4c42','#ffd39a']:['#76a936','#d7e76f'];
      for(let i=0;i<5;i++){
        const spread=(i-2)*16,kick=35+this.random()*30,lift=dy?12+this.random()*10:55+this.random()*35;
        this.particles.push({x:point.x,y:point.y,vx:(-dx*kick-dy*spread)*scale,vy:(-dy*kick-lift+dx*spread*.45)*scale,gravity:300*scale,size:(i%2?2:3)*scale,age:0,life:.27+this.random()*.08,colors});
      }
    }
    update(delta){
      if(!Number.isFinite(delta)||delta<=0)return;
      this.age+=delta;
      this.impulses=this.impulses.filter(p=>(p.age+=delta)<.15);
      this.particles=this.particles.filter(p=>{p.age+=delta;p.x+=p.vx*delta;p.y+=p.vy*delta+.5*p.gravity*delta*delta;p.vy+=p.gravity*delta;return p.age<p.life;});
    }
    get flash(){return this.age<.055?1:Math.max(0,(.08-this.age)/.025);}
    get pose(){
      let x=0,y=0,sx=0,sy=0;
      for(const pulse of this.impulses){const r=Math.sin(Math.PI*pulse.age/.15),[dx,dy]=pulse.direction;x+=dx*3*r;y+=dy*2*r;sx+=(dy?.08:-.1)*r;sy+=(dy?-.1:.07)*r;}
      const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
      return{x:clamp(x,6),y:clamp(y,4),scaleX:1+clamp(sx,.2),scaleY:1+clamp(sy,.2)};
    }
    get active(){return this.age<.15||this.particles.length>0;}
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=SlimeHitEffect;else root.SlimeHitEffect=SlimeHitEffect;
})(typeof window!=='undefined'?window:globalThis);
