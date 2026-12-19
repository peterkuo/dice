'use strict';

// Orthographic cutaway. The floor and the bodies share one projection at every tilt.
function makeRenderer(canvas) {
  const ctx=canvas.getContext('2d');
  const {radius:r,height:h,baseRadius,baseDepth}=Dice;
  const tau=2*Math.PI;
  const grain=document.createElement('canvas');
  grain.width=grain.height=192;
  const brush=grain.getContext('2d');
  const noise=brush.createImageData(192,192);
  for (let i=0;i<noise.data.length;i+=4) {
    const v=Math.random()<.5 ? 0 : 255;
    noise.data.set([v,v,v,Math.random()*21],i);
  }
  brush.putImageData(noise,0,0);
  const pattern=ctx.createPattern(grain,'repeat');

  function gradient(g,stops) {
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }
  const across = (...colors)=>gradient(ctx.createLinearGradient(-r,0,r,0),colors);
  function fill(color) {ctx.fillStyle=color;ctx.fill();}
  function line(color,width) {
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  function oval(y,rx,ry) {
    ctx.beginPath();
    ctx.ellipse(0,y,rx,ry,0,0,tau);
  }
  function texture(alpha) {
    ctx.save();
    ctx.clip();
    ctx.scale(.009,.009);
    ctx.globalAlpha*=alpha;
    ctx.fillStyle=pattern;
    ctx.fillRect(-400,-850,800,1300);
    ctx.restore();
  }
  // A hemispherical crown projects to a circular silhouette at every tilt.
  // Its equator and the straight skirt meet at the same height as in physics.js.
  function dome(y,rad,s) {
    ctx.beginPath();
    ctx.arc(0,y,rad,Math.PI,tau);
    ctx.ellipse(0,0,rad,rad*s,0,0,Math.PI);
    ctx.closePath();
  }

  function bowl(s,c,wall) {
    const y=-wall;
    const brass=across('#51341f','#c99350','#ffedb6','#af793c','#75451c','#eec382','#fff2bf','#9c632c','#422b1b');
    const trim=across('#37291c','#b3824b','#78532b','#f7dc9d','#69471e','#432916','#d79e58','#664526');
    // Back of the clear shell, including reflected green light from the felt.
    ctx.save();
    dome(y,r+.055,s);
    ctx.clip();
    fill(across('#84b4aa75','#24483e55','#a0dfc524','#468e7918','#103b3233','#052a2377','#37736477','#add9cc77'));
    fill(gradient(ctx.createLinearGradient(0,y-r,0,r*s),
      ['#b2d5cd42','#9dd0c60d','#0c3a3219','#194b3fa3','#051e1b']));
    ctx.restore();

    // The turned metal plinth has a stepped profile and a recessed felt bed.
    function tier(rad,offset,depth,metal) {
      const top=offset*c, bottom=(offset+depth)*c;
      ctx.beginPath();
      ctx.ellipse(0,top,rad,rad*s,0,Math.PI,tau);
      ctx.ellipse(0,bottom,rad,rad*s,0,0,Math.PI);
      ctx.closePath();
      fill(metal);
      line('#23170c',.026);
      oval(top,rad,rad*s);
      fill(brass);
      line('#fff0c5b5',.017);
      ctx.beginPath();
      ctx.ellipse(0,bottom-.022*c,rad,rad*s,0,0,Math.PI);
      line('#edc2839e',.022);
    }
    tier(baseRadius,.37,baseDepth-.37,trim);
    tier(r+.32,.29,.09,brass);
    tier(r+.255,.1,.2,trim);
    tier(r+.285,.022,.092,brass);
    oval(0,r+.13,(r+.13)*s);
    fill('#352719');
    line('#edca82',.015);
    oval(0,r+.07,(r+.07)*s);
    fill(brass);
    ctx.save();
    ctx.scale(1,s);
    oval(0,r,r);
    fill(gradient(ctx.createRadialGradient(-.35,-.38,0,0,0,r),['#347965','#2f705e','#296452','#1f5245','#0d3129']));
    texture(1);
    line('#031611',.045);
    oval(0,r-.1,r-.1);
    ctx.setLineDash([.063,.045]);
    line('#bfad7f99',.013);
    ctx.restore();
  }

  function glass(s,c,wall) {
    ctx.save();
    ctx.globalAlpha=Dice.clamp(c*1.6,0,1);
    const y=-wall;
    dome(y,r+.055,s);
    line('#d8efe6a6',.029);
    ctx.clip();
    dome(y,r-.026,s);
    line('#eefdf461',.023);
    dome(y,r-.082,s);
    line('#14312b9e',.058);

    // Softbox highlights run continuously down the curved glass and sides.
    function sheen(inset,start,end,width,color,tail) {
      const rad=r-inset;
      ctx.beginPath();
      ctx.arc(0,y,rad,start*Math.PI,end*Math.PI);
      if (tail) {ctx.moveTo(-rad,y);ctx.lineTo(-rad,-.1*c);}
      const g=ctx.createLinearGradient(0,y-r,0,.1);
      line(gradient(g,color),width);
    }
    ctx.lineCap='round';
    sheen(.04,1,1.98,.034,['#ffffffac','#cffbee71','#edfdf43a'],true);
    sheen(.18,1.07,1.61,.045,['#eefffacf','#f8fff966','#fff0'],false);
    sheen(.24,1.12,1.38,.12,['#fbfffa8c','#c4e3df32','#fff0'],false);
    sheen(.12,1.72,1.96,.065,['#cfdfd710','#d1f1e7aa','#fff0'],false);
    ctx.fillStyle=gradient(ctx.createLinearGradient(0,y-r,0,.1),
      ['#d2ece700','#effcf8a3','#dcf6ea66','#dbf5ed22','#ffffff00']);
    ctx.beginPath();
    ctx.moveTo(-r+.47,y-1.13);
    ctx.quadraticCurveTo(-r+.15,y-.48,-r+.15,y);
    ctx.lineTo(-r+.15,-.14);
    ctx.lineTo(-r+.29,-.1);
    ctx.quadraticCurveTo(-r+.2,y,-r+.47,y-1.13);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r-.28,y-.79);
    ctx.quadraticCurveTo(r-.15,y,r-.18,-.08);
    ctx.lineTo(r-.46,-.08);
    ctx.quadraticCurveTo(r-.37,y,r-.64,y-1.04);
    ctx.closePath();
    fill(gradient(ctx.createLinearGradient(0,y-1,0,0),['#f7fffe00','#e8fff622','#d8eae21a','#d8eae200']));
    ctx.beginPath();
    ctx.ellipse(0,0,r+.034,(r+.034)*s,0,0,Math.PI);
    line('#d7f9e78c',.032);
    ctx.restore();
  }

  const pips=[
    [[0,0]], [[-1,-1],[1,1]], [[-1,-1],[0,0],[1,1]],
    [[-1,-1],[1,-1],[-1,1],[1,1]],
    [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
    [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]
  ];
  const basis=[[1,2],[2,0],[1,0],[1,0],[2,0],[1,2]];
  function die(body,s,c) {
    ctx.save();
    const {x,y,z}=body.position;
    ctx.translate(x,z*s-y*c);
    const axes=Dice.normals.map(n=>{
      const v=body.quaternion.vmult(n);
      return {x:v.x,y:v.z*s-v.y*c,d:v.y*s+v.z*c};
    });
    const faces=axes.map((n,i)=>({n,i})).filter(({n})=>n.d>.001).sort((a,b)=>a.n.d-b.n.d);
    // The silhouette is the convex hull of eight projected corner spheres.
    const corners=[];
    for (let mask=0;mask<8;mask++) {
      let x=0,y=0;
      for (let j=0;j<3;j++) {
        const k=mask&(1<<j) ? .391 : -.391;
        x+=axes[j].x*k;y+=axes[j].y*k;
      }
      corners.push({x,y});
    }
    corners.sort((a,b)=>a.x-b.x || a.y-b.y);
    function hull(points) {
      const chain=[];
      for (const p of points) {
        while (chain.length>1) {
          const a=chain.at(-2), b=chain.at(-1);
          if ((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x)) break;
          chain.pop();
        }
        chain.push(p);
      }
      return chain.slice(0,-1);
    }
    const polygon=hull(corners).concat(hull(corners.reverse()));
    ctx.beginPath();
    for (const p of polygon) ctx.lineTo(p.x,p.y);
    ctx.closePath();
    ctx.lineJoin='round';
    const ivory=gradient(ctx.createLinearGradient(-.25,-.6,.25,.66),
      ['#fffef1','#f5eed9','#d6c9ac','#918165']);
    line('#3b3025',.227);
    line(ivory,.217);
    fill(ivory);
    for (const {n,i} of faces) {
      const [u,v]=basis[i].map(j=>axes[j]);
      const light=Dice.clamp(.54-.48*n.x-.52*n.y+.27*n.d,0,1);
      const color=offset=>'rgb('+[255,250,234].map((v,j)=>Math.round(v-(1-light)*(112+6*j)+offset)).join(',')+')';
      ctx.save();
      ctx.transform(u.x,u.y,v.x,v.y,n.x*.49,n.y*.49);
      ctx.beginPath();
      ctx.roundRect(-.445,-.445,.89,.89,.084);
      fill(gradient(ctx.createLinearGradient(-u.y*.55,-v.y*.55,u.y*.55,v.y*.55),[color(-10),color(10)]));
      line('#fffef36b',.016);
      const red=i===0 || i===3;
      for (const [a,b] of pips[i]) {
        const x=a*.255, y=b*.255, radius=i===0 ? .164 : .093;
        ctx.beginPath();
        ctx.arc(x,y,radius,0,tau);
        const g=ctx.createRadialGradient(x+radius*.26,y+radius*.36,0,x,y,radius);
        fill(gradient(g,red?['#e24c36','#c43223','#82170e']:['#34312a','#211f1b','#060705']));
        line('#fff7dc9e',.009);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(cup,tilt,progress=1) {
    const scale=Math.min(devicePixelRatio || 1,2.5);
    const w=Math.round(canvas.clientWidth*scale),v=Math.round(canvas.clientHeight*scale);
    if (!w || !v) return;
    if (canvas.width!==w || canvas.height!==v) {canvas.width=w;canvas.height=v;}
    ctx.resetTransform();
    ctx.clearRect(0,0,w,v);
    const angle=.265+tilt*(Math.PI/2-.265);
    const s=Math.sin(angle),c=Math.cos(angle);
    const wall=(h-r)*c;
    const top=wall+r+.07, bottom=baseRadius*s+baseDepth*c;
    const size=Math.min(w/6.26,v/(top+bottom+.35));
    ctx.setTransform(size,0,0,size,w/2,(v+size*(top-bottom))/2);
    bowl(s,c,wall);
    const bodies=progress<1 && cup.spread ? cup.bodies.map((b,i)=>{
      const position=b.position.clone(),quaternion=b.quaternion.clone();
      const eased=1-(1-progress)**3;
      cup.spread[i].position.lerp(b.position,eased,position);
      cup.spread[i].quaternion.slerp(b.quaternion,eased,quaternion);
      return {position,quaternion};
    }) : cup.bodies;
    const order=[...bodies].sort((a,b)=>(a.position.z-b.position.z)*c+(a.position.y-b.position.y)*s);
    for (const {position:{x,y,z}} of order) {
      ctx.save();
      ctx.scale(1,s);
      oval(0,r,r);
      ctx.clip();
      ctx.translate(x+.11*y,z+.12*y);
      ctx.scale(1.11,.9);
      const shadow=ctx.createRadialGradient(0,0,.16,0,0,.98);
      ctx.globalAlpha=1/(.55+y);
      oval(0,1,1);
      fill(gradient(shadow,['#000807ec','#000b08a9','#00110e00']));
      ctx.restore();
    }
    for (const b of order) die(b,s,c);
    glass(s,c,wall);
  }
  return draw;
}
