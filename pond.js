const tau = Math.PI * 2
const axes = [[1,0,0],[0,1,0],[0,0,1]]
const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
const add = (a,b,k=1) => [a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k]
const unit = (a,fallback=axes[2]) => {
  const len = Math.sqrt(dot(a,a))
  return len>1e-14 ? mul(a,1/len) : fallback
}
const perp = a => unit(cross(Math.abs(a[1])<.92 ? axes[1] : axes[2],a))
const circle = (u,v,t) => add(mul(u,Math.cos(t)),v,Math.sin(t))

// Per-surface indices retain separate normals at creases. Adjacent triangles
// share positions, normals and the material, including in the picking pass.
function mesh(build) {
  const vertices=[],indices=[]
  function material(mat){
    if(mat.rgb)return mat.rgb
    const v=parseInt(mat.color.slice(1),16)
    return mat.rgb=[(v>>16&255)/255,(v>>8&255)/255,(v&255)/255]
  }
  function vertex(p,n,m){
    if(p.id!==undefined)return p.id
    p.id=vertices.length/12
    vertices.push(...p,...unit(n),...material(m),m.kind,m.rough,m.glow)
    return p.id
  }
  function tri(a,b,c,mat,na,nb,nc){
    const area=cross(add(b,a,-1),add(c,a,-1))
    if(dot(area,area)<1e-28)return
    const x=vertex(a,na,mat),y=vertex(b,nb,mat),z=vertex(c,nc,mat)
    if(dot(area,na)+dot(area,nb)+dot(area,nc)<0)indices.push(x,z,y)
    else indices.push(x,y,z)
  }
  const face=(a,b,c,m)=>tri(a[0],b[0],c[0],m,a[1],b[1],c[1])
  function join(a,b,mat){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      face(a[i],a[j],b[j],mat);face(a[i],b[j],b[i],mat)
    }
  }
  // Rounded smile; the end caps are separate spheres.
  function tube(path,radius,mat,sides){
    let prev
    for(let j=0;j<path.length;j++){
      const p=path[j],dir=unit(add(path[j+1]||p,path[j-1]||p,-1))
      const u=perp(dir),v=cross(dir,u)
      const row=Array.from({length:sides},(_,i)=>{
        const n=circle(u,v,tau*i/sides)
        return [add(p,n,radius),n]
      })
      if(prev)join(prev,row,mat)
      prev=row
    }
  }
  build({tri,tube})
  return indexed(vertices,indices,12)
}
function indexed(vertices,indices,width){
  // WebGL2 reserves 65535 for primitive restart.
  if(vertices.length/width>65535)throw RangeError('Pond mesh exceeds Uint16 range')
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)}
}
// Hand-built pond companion. Six independent assemblies share one resting pose.
// World axes: eyes look toward +Z, anatomical left is +X, soles at -.68.
function pondModel(){
  const pi=Math.PI, {cos,sin,sqrt}=Math, both=[-1,1]
  const finish=(color,rough=.63,glow=0,kind=0)=>({color,rough,glow,kind})
  const cream=finish('#ffdcc0'),foot=finish('#ffbb9e'),spot=finish('#f59583')
  const shadow=finish('#50252d'),eye=finish('#201e2c',.14),spark=finish('#fffdec',.09,.38),iris=finish('#925645',.32),pupil=finish('#141323',.18)
  const pink=finish('#ff8372'),light=finish('#ffb297'),faint=finish('#fb9e8c')
  const red=finish('#e84d59',.48,0,1),blossom=finish('#fb6663',.52,0,1)
  const peach=finish('#ff8b75',.56),coral=finish('#ff8b75',.56,0,1),rose=finish('#ff8372',.63,0,1)
  const [X,Y,Z]=axes
  function surface(g,n,m,fn,mat){
    let prev
    for(let j=0;j<=m;j++){
      const ring=Array.from({length:n},(_,i)=>fn(i*2*pi/n,j/m))
      if(prev)for(let i=0;i<n;i++){
        const h=(i+1)%n,a=prev[i],b=prev[h],c=ring[h],d=ring[i]
        g.tri(a[0],b[0],c[0],mat,a[1],b[1],c[1])
        g.tri(a[0],c[0],d[0],mat,a[1],c[1],d[1])
      }
      prev=ring
    }
  }
  function egg(g,p,[a,b,c],mat,n=14,m=9,u=X,v=Y,w=Z){
    surface(g,n,m,(t,f)=>{
      const r=f*pi, x=sin(r)*cos(t), y=cos(r), z=sin(r)*sin(t)
      return [add(add(add(p,u,x*a),v,y*b),w,z*c),add(add(u.map(s=>x*s/a),v,y/b),w,z/c)]
    },mat)
  }
  function bud(g,a,b,width,mat,depth=width,n=12,m=7){
    const axis=add(b,a,-1),v=unit(axis),u=unit(cross(v,Math.abs(v[2])<.92?Z:Y))
    egg(g,add(a,axis,.5),[width,Math.hypot(...axis)/2,depth],mat,n,m,u,v,cross(u,v))
  }
  // Smooth bent spindles with continuously varying cross sections.
  function sweep(g,mat,path,ref,n=16,m=15){
    function sample(t,f){
      const [x,y,z,a,b]=path(f)
      const v=unit(add(path(f+.0002),path(f-.0002),-1)),u=unit(cross(v,ref)),w=cross(u,v)
      const s=sin(f*pi)
      return add(add([x,y,z],u,s*a*cos(t)),w,s*b*sin(t))
    }
    surface(g,n,m,(t,f)=>{
      const k=Math.min(.9999,Math.max(.0001,f))
      const a=add(sample(t+.001,k),sample(t-.001,k),-1)
      const b=add(sample(t,k+.0001),sample(t,k-.0001),-1)
      return [sample(t,f),unit(cross(b,a))]
    },mat)
  }
  const faceZ=(x,y)=>.6+.542*sqrt(Math.max(0,1-(x/.706)**2-((y-.15)/.465)**2))
  function patch(g,x,y,a,b,mat,n=14){
    const point=(dx,dy)=>[[dx,dy,faceZ(dx,dy)+.003],[dx/.706**2,(dy-.15)/.465**2,(faceZ(dx,dy)-.6)/.542**2]]
    const o=point(x,y)
    for(let i=0;i<n;i++){
      const r=i*2*pi/n,s=(i+1)*2*pi/n
      const p=point(x+a*cos(r),y+b*sin(r)),q=point(x+a*cos(s),y+b*sin(s))
      g.tri(o[0],p[0],q[0],mat,o[1],p[1],q[1])
    }
  }
  function plume(g,s,base,tip,bend){
    const a=[s*base[0],base[1],base[2]],b=[s*tip[0],tip[1],tip[2]]
    const curve=t=>add(add(a,add(b,a,-1),t),[s*bend[0],bend[1],-.034],4*t*(1-t))
    const path=t=>[...curve(t),.071-.014*t,.078-.015*t]
    sweep(g,red,path,Z,10,12)
    for(const side of both){
      for(let i=0;i<6;i++){
        const t=.32+.112*i+(side===1?.021:0),p=curve(t)
        const v=unit(add(curve(t+.01),curve(t-.01),-1))
        const d=unit(cross(v,Z)),k=.65+.35*sin((t-.25)*pi)
        const end=add(add(add(p,d,side*.121*k),v,.062+.023*t),Z,.025)
        bud(g,add(p,v,-.028),end,.029*k,i>4?coral:side===s?blossom:rose,.034,7,5)
      }
    }
    bud(g,curve(.78),add(b,unit(add(b,curve(.99),-1)),.042),.039,coral,.039,10,6)
  }
  const main=mesh(g=>{
    egg(g,[0,-.294,-.075],[.383,.375,.668],cream,34,20)
    egg(g,[0,-.088,.27],[.337,.404,.37],cream,26,18)
    egg(g,[0,.15,.6],[.706,.465,.542],cream,60,38)
    for(const s of both){
      plume(g,s,[.40,.32,.456],[.687,.827,.307],[.07,-.024])
      plume(g,s,[.48,.19,.462],[1.038,.455,.352],[.024,-.05])
      plume(g,s,[.469,.06,.478],[.988,-.012,.352],[.025,-.048])
      const x=s*.303,y=.183,z=faceZ(x,y)
      egg(g,[x,y,z],[.078,.087,.068],eye,22,13)
      // A warm lower iris follows the convex eye instead of a painted decal.
      egg(g,[x,y-.004,z+.025],[.067,.074,.052],iris,20,12)
      egg(g,[x,y+.006,z+.042],[.058,.063,.043],pupil,20,11)
      egg(g,[x-.019,y+.033,z+.082],[.021,.022,.013],spark,12,7)
      egg(g,[x+.029,y-.025,z+.076],[.009,.009,.007],spark,10,6)
      patch(g,.412*s,.057,.091,.069,faint,26)
      patch(g,.409*s,.055,.076,.052,pink,24)
      patch(g,.4*s,.084,.024,.009,cream)
      patch(g,.071*s,.179,.011,.007,spot)
      patch(g,.391*s,.353,.021,.017,light)
      patch(g,.335*s,.412,.031,.023,light)
      patch(g,.28*s,.382,.014,.012,light)
      for(const [angle,z,r] of [[.43,-.52,.046],[.76,-.35,.062],[.54,-.176,.034],[1.10,-.192,.029],[.82,-.57,.019]]){
        const f=sqrt(1-((z+.075)/.668)**2)
        const p=[s*.383*sin(angle)*f,-.294+.375*cos(angle)*f,z]
        const norm=unit([p[0]/.383**2,(p[1]+.294)/.375**2,(p[2]+.075)/.668**2])
        const a=unit(cross(norm,Z)),b=cross(a,norm)
        egg(g,p,[r,.009,r*.85],spot,12,6,a,norm,b)
      }
    }
    const lip=Array.from({length:19},(_,i)=>{
      const t=(i-9)/9,x=.117*t,y=.074+.046*t*t
      return [x,y,faceZ(x,y)+.005]
    })
    g.tube(lip,.013,shadow,10)
    for(const p of [lip[0],lip[18]])egg(g,p,[.013,.013,.013],shadow,10,6)
  })
  function leg(s,front){
    return mesh(g=>{
      const z=front?.248:-.38
      const path=t=>[s*((front?.173:.148)+.274*t+.092*sin(pi*t)), -.24-.419*t,
        z+(front?.24:.153)*t-.066*sin(pi*t),front?.113:.153,front?.129:.174]
      sweep(g,cream,path, Z,16,18)
      const x=front?.44:.429,h=z+(front?.22:.143)
      egg(g,[x*s,-.604,h],[.135,.076,.114],cream,18,10)
      const count=front?4:5
      for(let i=0;i<count;i++){
        const t=(i/(count-1)-.5)*2,k=t*.81+.21,d=.18-.047*t*t
        const p=[s*(x+.068*t),-.617,h+.029]
        const q=[s*(x+.086*t+d*sin(k)),-.637,h+d*cos(k)+.042]
        bud(g,p,q,.038,foot,.038,9,6)
        egg(g,q,[.035,.035,.038],foot,9,5)
      }
    })
  }
  const tail=mesh(g=>{
    const ribbon=t=>[.06*t+.136*sin(1.36*pi*t),-.332+.447*t*t-.016*sin(2*pi*t),-.338-1.27*t]
    sweep(g,peach,t=>[...add(ribbon(t),Y,.135*sin(pi*t)),.048,.278-.026*t],Y,16,32)
    sweep(g,cream,t=>[...ribbon(t),.305-.244*t,.306-.224*t],Y,20,36)
    // Continue the dorsal markings along both sides of the curved tail.
    for(const s of both)for(let j=0;j<5;j++){
      const t=.40+.095*j, r=.036-.004*j, a=.68+.26*(j%2)
      const dir=unit(add(ribbon(t+.001),ribbon(t-.001),-1))
      const side=unit(cross(dir,Y)),up=cross(side,dir)
      const u=s*sin(a)*(.305-.244*t),v=cos(a)*(.306-.224*t)
      const q=add(add(ribbon(t),side,u*sin(pi*t)),up,v*sin(pi*t))
      const norm=add(up.map(v=>v*cos(a)),side,s*sin(a))
      egg(g,q,[r,.007,r*1.25],spot,9,5,unit(cross(norm,dir)),norm,dir)
    }
  })
  return [main,leg(1,true),leg(-1,true),leg(1,false),leg(-1,false),tail]
}

// Compact, on-demand portrait renderer for the studio's original mascot.
// The mesh lives in object space. Orbit and small swim motions run in the vertex shader.
const bgVS=`#version 300 es
out vec2 uv;
void main(){
  vec2 corner=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=corner; gl_Position=vec4(corner*2.-1.,.99,1.);
}`;
const bgFS=`#version 300 es
precision highp float;
in vec2 uv;out vec4 outColor;
uniform float t,aspect,angle,tilt;
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float grain(vec2 p){
 vec2 cell=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(hash(cell),hash(cell+vec2(1,0)),d.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),d.x),d.y);
}
float caustic(vec2 p){
 vec2 q=p+sin(p.yx+t*.6)*.58+sin(p.yx*1.92+vec2(.46,-.37)*t)*.23;
 vec2 d=sin(q+p.yx*.16+vec2(.31,-.25)*t);
 float v=min(abs(d.x),abs(d.y));
 return exp(-6.8*v)*(.61+.39*cos(q.x+q.y+t*.23));
}
void main(){
 vec2 p=(uv-.5)*vec2(aspect,1.);
 float drift=sin(angle+.71)*.025;
 float side=p.x-p.y*.42+drift+.028*sin(p.y*3.+t*.21);
 float r=grain(vec2(side*18.+.16*t,1.9))+grain(vec2(side*6.-.1*t,2.5));
 vec3 light=vec3(.8,1.,.66);
 float sun=exp(-2.8*abs(side+.08));
 vec3 c=mix(vec3(.02,.12,.18),vec3(.09,.49,.47),smoothstep(-.4,.56,p.y));
 c+=light*(.25+.18*sun)*max(0.,r-.69)*max(.0,p.y+.49)*sun;
 c+=vec3(.25,.48,.35)*sun*smoothstep(.0,.57,p.y);
 if(p.y>.34){
  float ripple=caustic(vec2(p.x*15.,1./(.65-p.y)*2.5));
  c+=light*smoothstep(.34,.52,p.y)*(.28+.72*sun)*ripple*.43;
 }
 if(p.y<.25){
  float k=1./(.60-p.y);
  vec2 floorUV=vec2(p.x,1.6)*k+drift;
  float shore=grain(floorUV*4.)*.37+.23*grain(floorUV*14.);
  float pools=caustic(floorUV*6.);
  vec3 sand=mix(vec3(.01,.094,.105),vec3(.21,.47,.376),.22+shore);
  sand+=light*(shore+.1)*(.34*pools+.08*grain(floorUV*31.));
  float zoom=min(3.18*aspect,4.17-1.69*sin(tilt)*sin(tilt)+min(tilt,0.)*.32)/4.;
  vec2 spot=vec2(p.x/zoom,(p.y+.242*zoom+.006*sin(t*1.55))*3.25);
  float shade=exp(-7.*dot(spot,spot));
  float banks=smoothstep(.24,.66,abs(floorUV.x))*(1.-smoothstep(-.14,.19,p.y));
  sand*=1.-.54*banks;
  sand*=1.-.88*shade;
  c=mix(c,sand,1.-smoothstep(-.32,.22,p.y));
 }
 c*=1.-.77*smoothstep(.3,.69,length(uv-.5));
 c*=1.-.69*(1.-smoothstep(-.53,-.32,p.y));
 outColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.018,1.);
}`;

// Each bank has its own depth profile. Static colors and weights are baked once
// into a single buffer; the current, shoal and suspended particles animate on GPU.
function lagoonMesh(){
 const vertices=[],indices=[];
 let seed=14876;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rnd(),{sin,cos,PI}=Math;
 const paint=(p,c,kind=0,weight=0,phase=0,anchor=0)=>[...p,...c,kind,weight,phase,anchor];
 const emit=p=>{
  if(p.id===undefined){p.id=vertices.length/10;vertices.push(...p)}
  return p.id
 };
 const tri=(a,b,c)=>indices.push(emit(a),emit(b),emit(c));
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 // Angular, water-smoothed rock profile and algae along the upper rim.
 function stone([x,y,z],r,color){
  const sides=r>.115?9:6,h=r*range(.39,.91),tilt=range(-.22,.22);
  const shift=range(0,6.28), cap=[x-r*.12,y+h,z+.04*r];
  const ring=(k,s)=>Array.from({length:sides},(_,i)=>{
   const a=i*tau/sides+shift+.17*k,d=r*range(.86,1.09)*s;
   return [x+d*cos(a),y+h*(k+tilt*cos(a)+range(-.09,.09)),z+.84*d*sin(a)]
  });
  const base=ring(-.26,.93),mid=ring(.38,1.),top=ring(.81,.6);
  // Far gravel is only a few pixels across. Keep its visible crown.
  if(r<.065){
   for(let j=0;j<sides;j++){
    const b=(j+1)%sides;
    tri(paint(base[j],mul(color,.35)),paint(base[b],mul(color,.40)),paint(cap,mul(color,1.+.3*cos(j*tau/sides+shift))));
   }
   return;
  }
  for(let j=0;j<sides;j++){
   let b=(j+1)%sides;
   for(const [i,f] of [[0,base],[1,mid],[2,top]]){
    const d=i===0?mid:top,p=i===2?cap:d[b],q=i===2?cap:d[j];
    const n=unit(cross(add(p,f[j],-1),add(f[b],f[j],-1)));
    const light=.44+.8*Math.max(0,dot(n,[.55,.76,.24]));
    const shade=mul(i===2?add(color,[.04,.055,.0]):color,light);
    const rock=v=>paint(v,mul(shade,.52+.43*Math.max(0,(v[1]-y)/h)));
    if(i===2)tri(rock(f[j]),rock(f[b]),rock(p));
    else quad(rock(f[j]),rock(f[b]),rock(p),rock(q));
   }
  }
 }
 function leaf([x,y,z],h,width,dx,depth,green,reed=false){
   const phase=range(-1,1),steps=z<-4.5?5:reed?10:8,twist=range(.3,1.1);
   let prev;
   for(let j=0;j<=steps;j++){
     const u=j/steps,u2=u*u,s=sin(PI*u),curl=sin(PI*u*2.3+phase);
     const w=width*(reed?(.46+.54*s)*(1-u2):Math.sqrt(Math.max(0,s))*(.5+.85*u));
     const a=phase+twist*u;
     const mid=[x+dx*u2+.1*h*curl*u,y+h*(u+.08*s),z+depth*u];
     const row=[-1,0,1].map(k=>{
       const p=add(mid,[cos(a),0,sin(a)],k*w);if(!k)p[2]+=w*.52;
       const c=mul(green,(.34+.71*u)*(k<0?.63:k>0?1.:1.28));
       return paint(p,c,1,u*h*.061,phase);
     });
     if(prev)for(let i=0;i<2;i++)quad(prev[i],prev[i+1],row[i+1],row[i]);
     prev=row;
   }
 }
 function cluster(x,z,scale,count,green,reed,spread){
   for(let j=0;j<count;j++){
     const w=range(-1,1);
     const h=scale*range(.51,1.09)*(1-.34*Math.abs(w));
     leaf([x+w*spread,-.87,z+range(-.14,.14)],h,h*(reed?range(.012,.038):range(.066,.154)),w*scale*(reed?.24:.59),range(-.15,.19),mul(green,range(.55,1.19)),reed);
   }
 }
 for(const side of [-1,1]){
  for(let j=0;j<10;j++){
   const x=side*range(.82,6.6),z=range(-11,-5.);
   cluster(x,z,range(.64,2.4),6,[.025,.144,.145],true,.35)
  }
  for(let j=0;j<6;j++){
   const x=side*range(1.5,3.8),z=range(-4.1,-1.7);
   cluster(x,z,range(.6,2.35),6,[.084,.285,.196],true,.27)
  }
  cluster(side*1.85,-1.33,side<0?1.45:1.05,8,[.167,.505,.313],false,.19);
  cluster(side*2.26,-1.4,side<0?2.16:2.24,8,[.075,.355,.29],true,.28);
  cluster(side*1.44,-.79,.58,9,[.445,.655,.24],false,.06);
  cluster(side*1.03,-.88,.3,8,[.24,.524,.25],true,.12);
  cluster(side*.82,-1.56,.37,7,[.17,.42,.21],false,.11);
  for(let j=0;j<18;j++){
   const z=range(-2.41,.25);
   const x=side*range(1.21,2.9);
   stone([x,-.834,z],range(.14,.51),[.147,.32,.305]);
  }
  for(let j=0;j<105;j++){
   const z=range(-2.95,1.26),x=side*range(.3,2.43);
   stone([x,-.843,z],range(.009,.056),rnd()<.58?[.32,.483,.38]:[.119,.261,.262]);
  }
  cluster(side*1.545,.48,.75,6,[.075,.24,.155],false,.26);
  cluster(side*1.3,1.25,.69,6,[.027,.171,.14],false,.15);
  const save=seed;
  cluster(side*1.26,1.58,side<0?.495:.738,7,[.056,.28,.214],false,.21);
  cluster(side*2.98,-.78,1.56,12,[.074,.307,.233],false,.24);
  for(let j=0;j<13;j++){
   stone([side*range(1.37,2.74),-.84,range(.61,1.41)],range(.16,.493),[.051,.105,.125])
  }
  seed=save;
 }
 // The little dace follow a leader. Only the tails have a fast beat.
 for(const [x,y,z,len] of [[-1.48,.68,-3.69,.24],[-1.91,.53,-3.82,.226],[-2.32,.85,-4.06,.274],[-2.22,.15,-3.09,.214],[-2.62,.61,-3.8,.18],[1.63,.52,-3.41,.29],[2.12,.38,-3.7,.215],[2.38,.22,-3.28,.156]]){
  const dir=-Math.sign(x);
  const fish=(a,b,v=1)=>paint([x+dir*a*len,y+b*len-.049,z],mul([.063,.227,.229],v),2,a<-.61?1:0,x,dir);
  const eye=fish(.5,.02),top=fish(.07,.151),tail=fish(-.47,.0),base=fish(.06,-.132,1.49);
  quad(eye,top,tail,base);
  tri(fish(-.36,0),fish(-.68,.139),fish(-.64,-.119));
  tri(top,fish(-.25,.2),fish(-.15,.045));
 }
 for(let i=0;i<230;i++){
  const x=range(-1.3,1.3),y=range(0,1),s=range(.0011,.007),a=rnd();
  const point=(u,v)=>paint([x,y,a],[.83,.94,.57],3,u,v,s);
  quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1));
 }
 return indexed(vertices,indices,10);
}
const lagoonVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;layout(location=1) in vec3 color;layout(location=2) in vec4 detail;
uniform float t,aspect,angle;
out vec4 light;out vec2 spark;
void main(){
 vec3 p=pos;float k=detail.x;
 spark=vec2(0.);
 float drift=sin(angle+.71);
 if(k>2.5){
  spark=detail.yz;
  vec2 q=vec2(p.x+.124*drift*p.z+.044*sin(t*.4+p.x*8.+p.y*6.),fract(p.y+t*(.012+p.z*.008))-.5);
  gl_Position=vec4(2.*(q+spark*detail.w)/vec2(aspect,1.),-.41,1.);
  light=vec4(color,.43+.34*sin(t*1.2+p.z*25.));return;
 }
 if(k>.5&&k<1.5)p.x+=detail.y*(.72*sin(1.2*t+3.*detail.z+p.y)+.41*cos(2.*p.y-t*.73));
 if(k>1.5){
  p.xy+=vec2(.19*sin(.32*t+p.z*.61)*detail.w,.041*sin(1.43*t+detail.z*3.));
  p.z+=detail.y*.087*sin(11.*t+detail.z);
 }
 p.x+=drift*(.10+.065*p.z);
 float d=5.7-.286*p.y-.958*p.z;
 vec2 q=vec2(p.x,.958*p.y-.286*p.z)*1.97/d;
 q.x*=mix(.79,1.,smoothstep(.9,1.54,aspect))+max(0.,aspect-1.47)*.36;
 q.y+=.03;
 gl_Position=vec4(q*2./vec2(aspect,1.),-.06-p.z*.064,1.);
 float depth=smoothstep(0.,10.,-p.z);
 float near=1.-smoothstep(.02,1.36,p.z);
 float q1=p.z*5.+2.*sin(p.y*3.4+p.x*6.+t*.7);
 float m=.90+.16*sin(q1)+.16*pow(.5+.5*cos(p.x*8.+q1+t*.82),3.);
 float fog=(1.-.91*depth)*(.83+.16*near);
 if(k>.5&&k<1.5){
  float fade=smoothstep(1.8,5.6,-p.z);
  fog*=mix(1.,smoothstep(-.87,.58,p.y)*.59,fade);
 }
 if(k<.5)fog*=smoothstep(-.94,-.79,p.y);
 vec3 c=color*m*(.54+.46*near);
 c+=vec3(.06,.23,.225)*depth;
 c+=vec3(.096,.145,.132)*smoothstep(.9,3.35,-p.z);
 if(k>.5&&k<1.5)c+=vec3(.102,.075,.0)*smoothstep(.16,.64,p.y)*near;
 if(k==0.)c+=vec3(.081,.123,.045)*smoothstep(-.8,-.55,p.y)*m;
 c*=1.-.55*smoothstep(.31,.65,length(q/vec2(aspect,1.)));
 if(k>1.5)c*=.63;
 light=vec4(c,k>1.5?.76:fog);
}`;
const lagoonFS=`#version 300 es
precision highp float;
in vec4 light;in vec2 spark;out vec4 outColor;
void main(){
 float s=dot(spark,spark);
 outColor=vec4(light.rgb,light.a*(1.-smoothstep(.0,1.,s)));
}`;


const faceVS=`#version 300 es
precision highp float;
layout(location=0)in vec3 pos;layout(location=1)in vec3 norm;
layout(location=2)in vec3 albedo;layout(location=3)in vec3 material;
out vec3 N,C,P,M;uniform float t,aspect,angle,tilt,size,part;
vec3 orbit(vec3 p){
 float s=sin(angle),c=cos(angle),a=sin(tilt),b=cos(tilt);
 p.xz=mat2(c,s,-s,c)*p.xz;
 p.yz=mat2(b,a,-a,b)*p.yz;
 return p;
}
void main(){
 vec3 p=pos;
 if(part>0.){
  vec3 origin=part>4.5?vec3(0.,-.22,-.53):vec3(sign(pos.x)*.32,-.22,part<2.5?.32:-.29);
  p=origin+size*(p-origin);
 }
 vec3 n=norm;
 if(part>4.5){
  // Propagate the stroke from the tail root, bending the lighting normal too.
  float u=clamp((-pos.z-.47)/1.14,0.,1.);
  float phase=t*2.3+pos.z*2.5;
  float beat=.17*sin(phase),weight=u*u*(3.-2.*u);
  float slope=weight*.425*cos(phase)-beat*6.*u*(1.-u)/1.14;
  p.x+=beat*weight*size;
  n.z-=slope*n.x;
 }else if(part>0.){
  float stretch=smoothstep(.31,.68,-pos.y);
  // Opposite feet paddle together. Lift on the return stroke.
  float stroke=2.3*t+sign(pos.x)*1.57+(part>2.5?3.14:0.)-.38*stretch;
  p.yz+=vec2(.026*cos(stroke),.052*sin(stroke))*stretch*size;
 }else if(material.x>.5){
  // Three pairs of feathery gills bend more at their exposed tips.
  vec2 offset=vec2(abs(pos.x)-.46,(pos.y-.2)*.82);
  float weight=smoothstep(.10,.68,length(offset));
  float pulse=sin(2.3*t+pos.y*3.5+.46*sign(pos.x));
  p.yz+=weight*vec2(.032*pulse,.051*cos(t*1.66+pos.y*4.));
  p.x+=weight*.016*pulse*sign(pos.x);
 }
 // Counterbalance the tail with a subtle roll shared by all attachments.
 float roll=.029*sin(t*2.3-.64);
 mat2 body=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
 p.xy=body*p.xy;n.xy=body*n.xy;
 p.y+=.028*sin(t*1.55)+.015*cos(t*2.2)*smoothstep(-.22,.73,pos.y);
 p.z+=.14;
 vec3 view=orbit(p);
 float w=5.7-view.z;
 float mag=min(3.18*aspect,4.17-1.69*sin(tilt)*sin(tilt)+min(tilt,0.)*.32);
 gl_Position=vec4(view.xy*mag/vec2(aspect,1.)+vec2(0.,.06*w),.36-view.z*.86,w);
 N=orbit(n);C=albedo;P=p;M=material;
}`;
const faceFS=`#version 300 es
precision highp float;
in vec3 N,C,P,M;out vec4 outColor;uniform float t,size,part,picking;
void main(){
 if(picking>.5){outColor=vec4(part*.125,0.,0.,1.);return;}
 vec3 n=normalize(N),key=normalize(vec3(.47,.9,.45)),V=vec3(0,0,1);
 float NL=dot(n,key);
 float diffuse=clamp(.46+.54*NL,0.,1.);
 float rim=pow(1.-max(0.,dot(n,V)),3.);
 float gleam=pow(max(dot(n,normalize(key+V)),0.),mix(135.,7.,M.y));
 float water=pow(.5+.5*sin(P.x*12.+P.z*7.+2.*sin(8.*P.y+P.x*5.+t*.76)+t*.42),5.);
 vec3 base=pow(C,vec3(2.2));
 vec3 lit=base*(vec3(.28,.173,.235)+diffuse*vec3(.98,.91,.83)+water*.118*diffuse);
 lit+=vec3(1.,.92,.8)*gleam*(1.-M.y)*.39;
 lit+=vec3(.42,.96,1.)*rim*.45*max(0.,n.y+.33);
 lit+=vec3(.06,.21,.17)*max(0.,-.7*n.y)*C;
 lit*=.78+.22*smoothstep(-.65,.21,P.y);
 float under=(1.-smoothstep(-.165,.24,P.y))*(1.-smoothstep(.26,.63,abs(P.x)));
 float joint=smoothstep(-.72,-.25,P.z)*(1.-smoothstep(.39,.94,P.z));
 lit*=1.-under*joint*.39;
 lit+=vec3(.075,.23,.22)*max(-n.y,0.)*rim;
 lit+=vec3(1.,.49,.27)*.58*pow(max(0.,dot(n,normalize(vec3(-.5,.8,-.44)))),3.);
 lit+=vec3(.54,.96,1.)*pow(max(0.,dot(n,normalize(vec3(.8,.3,-.28)))),3.)*.29;
 lit+=M.z*C+vec3(1.,.6,.26)*max(1.-size,0.);
 outColor=vec4(pow(max(lit,vec3(0.)),vec3(1./2.2)),1.);
}`;
let bankGeometry,bodyGeometry;
export function mountPond(canvas,choices,reduce,lost,onLimb){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL unavailable');
 const program=(vs,fs,names)=>{
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(pr,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  const u=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(pr,n)]));
  return {pr,set:(name,val)=>gl.uniform1f(u[name],val)};
 };
 const bg=program(bgVS,bgFS,['aspect','angle','t','tilt']);
 const garden=program(lagoonVS,lagoonFS,['aspect','angle','t']);
 const gardenMesh=bankGeometry??=lagoonMesh();
 // Geometry can be reused on re-entry. GL handles are context-local.
 function upload({vertices,indices},stride,offsets){
  const vao=gl.createVertexArray(),b=gl.createBuffer(),elements=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  offsets.forEach((offset,id)=>{
   gl.enableVertexAttribArray(id);
   gl.vertexAttribPointer(id,stride===40&&id===2?4:3,gl.FLOAT,false,stride,offset)
  });
  return {vao,b,elements,count:indices.length}
 }
 const plants=upload(gardenMesh,40,[0,12,24]);
 const face=program(faceVS,faceFS,['aspect','angle','t','tilt','size','part','picking']);
 const groups=(bodyGeometry??=pondModel()).map((a,i)=>({
  ...upload(a,48,[0,12,24,36]),s:i===0||choices.has(i)?1:0
 }));
 function render(g){
  gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0)
 }
 const home=-.71,level=.29;
 let rotation=home,elevation=level,yaw=home,tilt=level;
 let alive=true,moving=null,frame=0,last=-1,clock=0;
 const interactive=typeof onLimb==='function';
 let picker=null,pose=null,bounds=null,next=0;
 function drawPart(g,i,s){
  if(s<=0)return;
  face.set('part',i);face.set('size',s*s*(3-2*s));
  render(g)
 }
 // Reproject only the tapped pixel of the last displayed frame. The body
 // writes ID 0 with normal depth testing, so it hides far-side limbs.
 function hit({x,y,pose,sizes}){
  const {w,h,angle,tilt,t}=pose;
  const px=Math.floor(x*w),py=h-1-Math.floor(y*h);
  if(px<0||py<0||px>=w||py>=h||!alive)return 0;
  const fb=gl.FRAMEBUFFER,rb=gl.RENDERBUFFER;
  try{
   if(!picker){
    picker={fbo:gl.createFramebuffer(),color:gl.createRenderbuffer(),depth:gl.createRenderbuffer(),pixel:new Uint8Array(4)};
    if(!picker.fbo||!picker.color||!picker.depth)return 0;
    gl.bindFramebuffer(fb,picker.fbo);
    for(const [buffer,format,attachment] of [[picker.color,gl.RGBA8,gl.COLOR_ATTACHMENT0],[picker.depth,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
     gl.bindRenderbuffer(rb,buffer);gl.renderbufferStorage(rb,format,1,1);
     gl.framebufferRenderbuffer(fb,attachment,rb,buffer)
    }
    picker.ready=gl.checkFramebufferStatus(fb)===gl.FRAMEBUFFER_COMPLETE;
   }
   if(!picker.ready)return 0;
   gl.bindFramebuffer(fb,picker.fbo);gl.viewport(-px,-py,w,h);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(face.pr);
   face.set('t',t);face.set('aspect',w/h);face.set('angle',angle);face.set('tilt',tilt);face.set('picking',1);
   groups.forEach((g,i)=>drawPart(g,i,sizes[i]));
   picker.pixel.fill(0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,picker.pixel);
   return Math.round(picker.pixel[0]/32)
  }finally{
   gl.useProgram(face.pr);face.set('picking',0);
   gl.bindRenderbuffer(rb,null);gl.bindFramebuffer(fb,null);
   gl.viewport(0,0,canvas.width,canvas.height)
  }
 }
 function draw(ms){
  frame=0;
  if(!alive||paused||offscreen||document.hidden)return;
  // Let the pond idle at 24 fps. During a gesture or a limb transition
  // render at display cadence (up to 60 Hz), without polling layout every frame.
  const active=moving?.moved||Math.abs(rotation-yaw)+Math.abs(elevation-tilt)>.004
   ||groups.some((g,i)=>g.s!==Number(i===0||choices.has(i)));
  const step=1000/(active?60:24);
  if(!reduce.matches&&last>=0&&ms+1<Math.min(next,last+step)){queue();return}
  next=active||!next||ms-next>step?ms+step:next+step;
  const r=bounds??=canvas.getBoundingClientRect();
  if(!r.width||!r.height){bounds=null;return}
  const dt=last<0?.016:Math.min(.08,(ms-last)/1000);last=ms;
  if(!reduce.matches)clock+=dt;
  const damp=reduce.matches?1:1-Math.exp(-dt*(moving?.moved?46:12));
  rotation+=(yaw-rotation)*damp;elevation+=(tilt-elevation)*damp;
  // Keep one scale for drawing and picking, even on tall expanded stages.
  const dpr=Math.min(window.devicePixelRatio||1,1.8,1100/r.width,1360/r.height,Math.sqrt(860000/(r.width*r.height)));
  const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(w!==canvas.width||h!==canvas.height){
   if(moving)moving.tap=null;
   canvas.width=w;canvas.height=h
  }
  gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
  const angle=rotation+.095*Math.sin(clock*.61);
  for(const p of [bg,garden,face]){
   gl.useProgram(p.pr);p.set('aspect',w/h);p.set('angle',angle);p.set('t',clock);
   if(p===bg){p.set('tilt',elevation);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);continue}
   gl.enable(gl.DEPTH_TEST);
   if(p===garden){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    render(plants);
    gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);continue
   }
   p.set('tilt',elevation);
   groups.forEach((g,i)=>{
    const target=Number(i===0||choices.has(i));
    g.s=reduce.matches?target:Math.max(0,Math.min(1,g.s+(target?1:-1)*dt*3.8));
    drawPart(g,i,g.s)
   });
  }
  if(interactive)pose={w,h,angle,tilt:elevation,t:clock};
  if(!reduce.matches)queue()
 }
 let paused=false,offscreen=false;
 function visibility(){
  next=0;last=-1;bounds=null;moving=null;
  if(paused||offscreen||document.hidden){cancelAnimationFrame(frame);frame=0}
  else queue()
 }
 function pause(stop){
  if(!alive||paused===!!stop)return;
  paused=!!stop;visibility()
 }
 function queue(){if(!frame&&alive&&!paused&&!offscreen&&!document.hidden)frame=requestAnimationFrame(draw)}
 const clamp=n=>Math.max(-.38,Math.min(1.25,n));
 function reset(){
  // Choose the nearest equivalent angle after any number of turns.
  const d=home-rotation;
  yaw=rotation+Math.atan2(Math.sin(d),Math.cos(d));
  moving=null;tilt=level;next=0;queue()
 }
 const handlers={
  pointerdown(e){
   if(!alive||paused||document.hidden)return;
   if(moving){moving=null;return}
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   yaw=rotation;tilt=elevation;
   const gain=1/Math.max(.68,Math.min(1.4,canvas.clientWidth/600));
   moving={id:e.pointerId,x:e.clientX,y:e.clientY,gain,moved:false,start:e.timeStamp,time:e.timeStamp,speed:0,slop:e.pointerType==='touch'?10:5};
   if(interactive&&pose){
    const r=canvas.getBoundingClientRect();
    if(r.width&&r.height)moving.tap={pose,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,sizes:groups.map(g=>g.s)}
   }
  },
  pointermove(e){
   if(!moving||e.pointerId!==moving.id)return;
   const dx=e.clientX-moving.x,dy=e.clientY-moving.y;
   let gain=moving.gain;
   if(!moving.moved){
    const distance=Math.hypot(dx,dy);
    if(distance<moving.slop)return;
    gain*=1-moving.slop/distance;moving.tap=null;moving.moved=true
   }
   const turn=-dx*.012*gain,dt=Math.max(.01,(e.timeStamp-moving.time)/1000);
   moving.speed=Math.max(-3.5,Math.min(3.5,.45*moving.speed+.55*turn/dt));
   moving.x=e.clientX;moving.y=e.clientY;moving.time=e.timeStamp;
   yaw+=turn;tilt=clamp(tilt+dy*.009*gain);queue()
  },
  pointerup(e){
   if(!moving||e.pointerId!==moving.id)return;
   const prev=moving;moving=null;
   if(!alive||paused||document.hidden)return;
   if(prev.moved){
    if(!reduce.matches&&e.timeStamp-prev.time<75)yaw+=prev.speed*.10;
    queue();return
   }
   if(!prev.tap||e.timeStamp-prev.start>500||Math.hypot(e.clientX-prev.x,e.clientY-prev.y)>=prev.slop)return;
   const i=hit(prev.tap);
   if(i>0&&i<groups.length&&choices.has(i))onLimb(i)
  },
  pointercancel(e){if(moving?.id===e.pointerId)moving=null},
  lostpointercapture(e){if(moving?.id===e.pointerId)moving=null},
  keydown(e){
   if(!alive||paused||document.hidden||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();moving=null;next=0;
   if(e.key==='Home')reset();
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=(e.key==='ArrowRight'?-1:1)*(e.shiftKey?.06:.24);
   else tilt=clamp(tilt+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?.04:.16));
   queue()
  },webglcontextlost(){if(alive){alive=false;cancelAnimationFrame(frame);lost()}}
 };
 for(const [k,fn] of Object.entries(handlers))canvas.addEventListener(k,fn);
 const resize=new ResizeObserver(()=>{moving=null;bounds=null;pose=null;next=0;queue()});resize.observe(canvas);
 const viewport=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  const hidden=!entries[entries.length-1].isIntersecting;
  if(alive&&hidden!==offscreen){offscreen=hidden;visibility()}
 }):null;
 viewport?.observe(canvas);
 document.addEventListener('visibilitychange',visibility);reduce.addEventListener?.('change',queue);queue();
 return {queue,reset,pause,dispose(){
   alive=false;cancelAnimationFrame(frame);resize.disconnect();viewport?.disconnect();
   document.removeEventListener('visibilitychange',visibility);reduce.removeEventListener?.('change',queue);
   for(const [k,fn] of Object.entries(handlers))canvas.removeEventListener(k,fn);
   for(const g of [plants,...groups]){gl.deleteVertexArray(g.vao);gl.deleteBuffer(g.b);gl.deleteBuffer(g.elements)}
   gl.deleteProgram(garden.pr);
   gl.deleteProgram(face.pr);gl.deleteProgram(bg.pr);
   if(picker){gl.deleteFramebuffer(picker.fbo);gl.deleteRenderbuffer(picker.color);gl.deleteRenderbuffer(picker.depth)}
   gl.getExtension('WEBGL_lose_context')?.loseContext()
 }};
}
