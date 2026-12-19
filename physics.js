'use strict';

// Lengths in die widths. Screen right, up and toward the viewer are +X, +Y and +Z.
const Dice = (() => {
  const { Vec3, World, Body, Box, Plane, Quaternion } =
    typeof require === 'function' ? require('./cannon.js') : CANNON;
  const radius = 2.62, dt = 1/120;
  // Overall side elevation, including the metal plinth and glass thickness.
  const baseRadius=radius+.36, baseDepth=.5;
  const height=2*baseRadius*(255/190)-baseDepth-.055;
  const axis = (x,y,z) => new Vec3(x,y,z);
  const up = axis(0,1,0);
  const normals = [up, axis(1,0,0), axis(0,0,1), axis(0,0,-1), axis(-1,0,0), axis(0,-1,0)];
  const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
  function top(q) {
    const dots = normals.map(n => q.vmult(n).y);
    const value = dots.indexOf(Math.max(...dots))+1;
    return {value, alignment:dots[value-1]};
  }
  function flat(q) {
    const face = q.vmult(normals[top(q).value-1]);
    return new Quaternion().setFromVectors(face,up).mult(q);
  }

  function layout(n) {
    if (n===1) return [[0,0]];
    if (n===2) return [[-.82,.14],[.82,-.14]];
    if (n===3) return [[-1.34,-.32],[.03,.55],[1.34,-.42]];
    if (n===4) return [[-.86,-.87],[.83,-.79],[-.81,.76],[.87,.9]];
    const points = Array.from({length:5},(_,i) => {
      const a = (i*.4+.1)*Math.PI;
      return [1.68*Math.sin(a),1.68*Math.cos(a)];
    });
    if (n===6) points.push([0,0]);
    return points;
  }

  // Shortest separating translation of the two horizontal square footprints.
  // Keep flat dice where they landed and slide only enough to free a wedged die.
  function separate(bodies) {
    const tiles=bodies.map(b=>({
      p:b.position,
      axes:normals.slice(0,3).map(v=>b.quaternion.vmult(v)).filter(v=>Math.abs(v.y)<.5)
    }));
    function extent(tile,n) {
      return tile.axes.reduce((sum,a)=>sum+Math.abs(a.dot(n))*.501,0);
    }
    for (let pass=0;pass<48;pass++) {
      let worst=0;
      for (const [i,a] of tiles.entries()) {
        for (const b of tiles.slice(i+1)) {
          const delta=b.p.vsub(a.p);
          let overlap=Infinity, normal;
          for (const n of a.axes.concat(b.axes)) {
            const distance=delta.dot(n);
            const depth=extent(a,n)+extent(b,n)-Math.abs(distance);
            if (depth<overlap) {
              overlap=depth;
              normal=distance<0 ? n.negate() : n;
            }
          }
          if (overlap<=0) continue;
          worst=Math.max(overlap,worst);
          a.p.addScaledVector(-overlap/2,normal,a.p);
          b.p.addScaledVector(overlap/2,normal,b.p);
        }
        for (const u of [-.5,.5]) for (const v of [-.5,.5]) {
          const corner=a.p.addScaledVector(u,a.axes[0]).addScaledVector(v,a.axes[1]);
          corner.y=0;
          const depth=corner.length()-radius+.012;
          if (depth>0) {
            worst=Math.max(worst,depth);
            a.p.addScaledVector(-depth/corner.length(),corner,a.p);
          }
        }
      }
      if (worst<.001) return;
    }
    // Extremely tight configurations may not converge.
    const spots=layout(tiles.length);
    tiles.forEach(({p},i)=>{[p.x,p.z]=spots[i];});
  }

  class Cup {
    constructor(n,onImpact) {
      const world = this.world = new World({gravity:axis(0,-48,0)});
      world.defaultContactMaterial.friction = .27;
      world.defaultContactMaterial.restitution = .29;
      world.solver.iterations = 14;
      function wall(position,normal) {
        const plane = new Body({mass:0,shape:new Plane(),position});
        plane.quaternion.setFromVectors(normals[2],normal);
        world.addBody(plane);
        return plane;
      }
      const floor=wall(axis(0,0,0),up);
      // Tangent planes approximate the round glass dome. Group them into
      // one static body to avoid testing the stationary planes against each other.
      const hood=new Body({mass:0,position:axis(0,height-radius,0)});
      const plane=new Plane();
      for (const [elevation,count] of [[0,24],[18,20],[36,16],[54,12],[72,8],[90,1]]) {
        const t=elevation*Math.PI/180;
        for (let i=0;i<count;i++) {
          const a=i*2*Math.PI/count;
          const v=axis(Math.cos(t)*Math.cos(a),Math.sin(t),Math.cos(t)*Math.sin(a));
          hood.addShape(plane,v.scale(radius),new Quaternion().setFromVectors(normals[2],v.negate()));
        }
      }
      world.addBody(hood);
      this.bodies = layout(n).map(([x,z],i) => {
        const b = new Body({mass:1,shape:new Box(axis(.5,.5,.5)),position:axis(x,.5,z),
          linearDamping:.21,angularDamping:.29});
        const yaw = new Quaternion().setFromAxisAngle(up,[-.38,.24,-.5,.23,-.19,.45][i]);
        const turn = new Quaternion().setFromVectors(normals[[3,0,4,2,1,5][i]],up);
        yaw.mult(turn,b.quaternion);
        world.addBody(b);
        return b;
      });
      // Sample the closing speed before the solver changes it. A single
      // collision may involve several corners, or two faces of the dome.
      this.onImpact=onImpact;
      if (onImpact) {
        this.hits=new Map();
        this.lastHit=new Map();
        for (const b of this.bodies) b.addEventListener('collide',({body,contact})=>{
          if (body.mass && b.index>body.index) return;
          const speed=contact.getImpactVelocityAlongNormal();
          if (speed<1) return;
          const key=b.index*world.bodies.length+body.index;
          if (world.stepnumber-this.lastHit.get(key)<4 || this.hits.get(key)?.speed>=speed) return;
          const kind=body===floor ? 'felt' : body===hood ? 'glass' : 'dice';
          const x=body.mass ? (b.position.x+body.position.x)/2 : b.position.x;
          this.hits.set(key,{kind,speed,x});
        });
      }
      this.quiet=0;
      this.age=0;
    }

    // Only a tap roll supplies a synthetic throw. Motion mode uses measured forces.
    toss() {
      for (const b of this.bodies) {
        const jitter = n => n*(Math.random()*2-1);
        b.velocity.set(jitter(9),23+jitter(5),jitter(9));
        b.angularVelocity.set(jitter(24),jitter(24),jitter(24));
      }
    }

    step(drive) {
      const g=this.world.gravity;
      if (drive) {
        this.age = 0;
        g.set(...drive.gravity);
        const [x,y,z]=drive.spin;
        for (const b of this.bodies) {
          b.angularVelocity.x+=x*dt;
          b.angularVelocity.y+=y*dt;
          b.angularVelocity.z+=z*dt;
        }
      } else {
        this.age+=dt;
        g.set(0,-48,0);
      }
      this.world.step(dt);
      if (this.hits?.size) {
        for (const [key,{kind,speed,x}] of this.hits) {
          this.lastHit.set(key,this.world.stepnumber-1);
          this.onImpact(kind,speed,x);
        }
        this.hits.clear();
      }
      let slow = !drive;
      for (const b of this.bodies) {
        const speed=b.velocity.length(), spin=b.angularVelocity.length();
        if (speed>30) b.velocity.scale(30/speed,b.velocity);
        if (spin>38) b.angularVelocity.scale(38/spin,b.angularVelocity);
        if (speed>.18 || spin>.28) slow=false;
      }
      this.quiet=slow ? this.quiet+dt : 0;
      if (drive || (this.quiet<.16 && this.age<2.8)) return false;
      this.spread=this.bodies.map(b=>({position:b.position.clone(),quaternion:b.quaternion.clone()}));
      for (const b of this.bodies) {
        b.quaternion.copy(flat(b.quaternion));
        b.position.y=.5;
        b.velocity.setZero();
        b.angularVelocity.setZero();
      }
      separate(this.bodies);
      this.quiet=this.age=0;
      return true;
    }
    scores() {
      return [...this.bodies].sort((a,b)=>a.position.x-b.position.x).map(b=>top(b.quaternion).value);
    }
  }

  // DeviceMotion is fixed to the natural hardware axes. Only the page needs
  // to counter the browser's changing screen angle, including on native tablets.
  function orientation(angle,type) {
    const a=(angle+360)%360;
    const landscapeNative=type && (type.startsWith('landscape') === (a%180===0));
    let portrait=0;
    if (landscapeNative) {
      portrait=type==='portrait-primary' ? a : type==='portrait-secondary' ? (a+180)%360 : 90;
    }
    return {portrait,turn:(a-portrait+360)%360};
  }

  class Sensor {
    constructor() { this.sign=0; this.reset(); }
    reset() {
      this.g=null;
      this.last=0;
      this.canReveal=false;
      this.burst=0;
      this.tilt=0;
    }
    sample(event,portrait,time) {
      const valid = v => v && [v.x,v.y,v.z].every(Number.isFinite);
      if (!valid(event.accelerationIncludingGravity)) return;
      const c = Math.cos(portrait*Math.PI/180), s = Math.sin(portrait*Math.PI/180);
      const rotate = ({x,y,z}) => [x*c-y*s,y*c+x*s,z];
      const raw = rotate(event.accelerationIncludingGravity);
      if (Math.hypot(...raw)<.1) return;
      if (time-this.last>450) this.reset();
      const elapsed = clamp(time-this.last,5,80);
      this.last=time;
      // Some browsers report the opposite accelerometer polarity. Calibrate at rest.
      const linear = valid(event.acceleration) ? rotate(event.acceleration) : null;
      const rest=raw.map((v,i)=>v-(linear?.[i]||0));
      if (!this.sign && Math.max(Math.abs(rest[1]),Math.abs(rest[2]))>5) {
        this.sign=Math.sign(Math.abs(rest[1])>Math.abs(rest[2]) ? rest[1] : rest[2]);
      }
      const sign=this.sign || 1;
      const gravity=rest.map(v=>v*sign);
      if (!this.g) this.g=gravity;
      const k=1-Math.exp(-elapsed/120);
      this.g=this.g.map((v,i)=>v+(gravity[i]-v)*k);
      const [x,y,z]=raw.map((v,i)=>clamp(linear ? linear[i]*sign : v*sign-this.g[i],-26,26));
      const strength=Math.hypot(x,y,z);
      const [gx,gy,gz]=this.g;
      const upright=gy>6 && Math.abs(gz)<4.3 && Math.abs(gx)<5;
      // A sideways or inverted approach must pass upright again before reveal.
      const sideways=Math.abs(gx)>5.6 || gy < -2;
      if (sideways || gz < -4) this.canReveal=false;
      else if (upright && strength<2.4) this.canReveal=true;
      const pitch=Math.atan2(Math.max(0,gz),Math.hypot(gx,gy));
      this.tilt=this.canReveal ? clamp((pitch-.19)/1.22,0,1) : 0;
      // Reject single bumps and slow changes in orientation.
      this.burst=clamp(this.burst+(strength>4.3 ? elapsed : -elapsed*.7),0,140);
      const rate=event.rotationRate;
      const [rx,ry,rz]=rotate({x:rate?.beta||0,y:rate?.gamma||0,z:rate?.alpha||0});
      const spin=(a,r)=>clamp(a-r*.19,-145,145);
      return {upright, sideways, shaking:this.burst>=58 && strength>3, strength,
        gravity:[-gx*4.9-x*9,-gy*4.9-y*9,-gz*4.9-z*9],
        spin:[spin(-z*7+y*2,rx),spin(x*2,ry),spin(x*7-y*3,rz)]};
    }
  }
  return {Cup,Sensor,orientation,radius,height,baseRadius,baseDepth,dt,normals,top,clamp};
})();
if (typeof module!=='undefined') module.exports=Dice;
