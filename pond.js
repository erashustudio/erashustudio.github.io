// Position, unit normal, separation vector, sRGB, metallic, roughness, emission.
const stride = 15, tau = Math.PI * 2
const axes = [[1,0,0],[0,1,0],[0,0,1]]
const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
const add = (a,b,k=1) => [a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k]
const unit = (a,fallback=axes[2]) => {
  const len = Math.sqrt(dot(a,a))
  return len>1e-14 ? mul(a,1/len) : fallback
}
const axisOf = a => typeof a==='string' ? axes['xyz'.indexOf(a)] : unit(a)
const perp = a => unit(cross(Math.abs(a[1])<.92 ? axes[1] : axes[2],a))
const circle = (u,v,t) => add(mul(u,Math.cos(t)),v,Math.sin(t))
const signs = [-1,1]
const clamp = n => Math.max(0,Math.min(1,n))
function rotation([x=0,y=0,z=0]){
  const cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z)
  return ([a,b,c]) => {
    const q=b*cx-c*sx,r=b*sx+c*cx,t=a*cy+r*sy
    return [t*cz-q*sz,t*sz+q*cz,r*cy-a*sy]
  }
}

function mesh(build) {
  let data = new Float32Array(8192*stride*3), write=0, shift=[0,0,0]
  const cache=new Map()
  function material(mat){
    if(cache.has(mat))return cache.get(mat)
    const {color,metal=.4,rough=.42,glow=0}=typeof mat==='string'?{color:mat}:mat
    let hex=color.replace(/^#/,'')
    if(hex.length===3)hex=hex.split('').map(v=>v+v).join('')
    const rgb=parseInt(hex,16)
    const value=[(rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,clamp(metal),clamp(rough),clamp(glow)]
    cache.set(mat,value)
    return value
  }
  function emit(p,n,m) {
    data[write++]=p[0];data[write++]=p[1];data[write++]=p[2]
    data[write++]=n[0];data[write++]=n[1];data[write++]=n[2]
    data[write++]=shift[0];data[write++]=shift[1];data[write++]=shift[2]
    data[write++]=m[0];data[write++]=m[1];data[write++]=m[2]
    data[write++]=m[3];data[write++]=m[4];data[write++]=m[5]
  }
  function tri(a,b,c,mat,na,nb,nc) {
    const area=cross(add(b,a,-1),add(c,a,-1))
    if(dot(area,area)<1e-28)return
    if(write+3*stride>data.length){
      const bigger=new Float32Array(data.length*2)
      bigger.set(data);data=bigger
    }
    const m=material(mat)
    if(!na&&!nb&&!nc){
      const n=unit(area)
      emit(a,n,m);emit(b,n,m);emit(c,n,m)
    } else {
      const fallback=na&&nb&&nc ? axes[2] : unit(area)
      const n0=na?unit(na,fallback):fallback,n1=nb?unit(nb,fallback):fallback,n2=nc?unit(nc,fallback):fallback
      emit(a,n0,m)
      if(dot(area,n0)+dot(area,n1)+dot(area,n2)<0){emit(c,n2,m);emit(b,n1,m)}
      else {emit(b,n1,m);emit(c,n2,m)}
    }
  }
  const face=(a,b,c,m)=>tri(a[0],b[0],c[0],m,a[1],b[1],c[1])
  function quad(a,b,c,d,m){face(a,b,c,m);face(a,c,d,m)}
  function join(a,b,m){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      quad(a[i],a[j],b[j],b[i],m)
    }
  }
  function cap(center,n,loop,m){
    for(let i=0;i<loop.length;i++) tri(center,loop[i][0],loop[(i+1)%loop.length][0],m,n,n,n)
  }
  // Flat faces, cylindrical quarter edges and spherical octants meet at the
  // same boundary normals and positions, including on very thin details.
  function box(center,dims,bevel,mat,angles) {
    const rotate=angles ? rotation(angles) : p=>p
    const r=Math.max(0,Math.min(bevel||0,...dims.map(v=>v*.5)))
    const half=dims.map(v=>Math.max(0,v/2-r))
    const divisions=r<.006?2:r<.025?3:4
    const vert=(p,n)=>[add(center,rotate(add(p,n,r))),rotate(n)]
    for(let k=0;k<3;k++){
      const j=(k+1)%3,l=(k+2)%3
      for(const s of signs){
        const normal=mul(axes[k],s)
        const pt=(a,b)=>{
          const p=[0,0,0]
          p[k]=s*half[k];p[j]=a*half[j];p[l]=b*half[l]
          return vert(p,normal)
        }
        quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),mat)
      }
      if(!r)continue
      for(const a of signs)for(const b of signs){
        const p=[0,0,0]
        p[j]=a*half[j];p[l]=b*half[l]
        let oldA,oldB
        for(let d=0;d<=divisions;d++){
          const n=unit(add(mul(axes[j],a*(divisions-d)),axes[l],b*d))
          p[k]=-half[k];const A=vert(p,n)
          p[k]=half[k];const B=vert(p,n)
          if(d)quad(oldA,oldB,B,A,mat)
          oldA=A;oldB=B
        }
      }
    }
    if(!r)return
    for(const x of signs)for(const y of signs)for(const z of signs){
      const p=[half[0]*x,half[1]*y,half[2]*z]
      const sample=(i,j)=>vert(p,unit([x*i,y*j,z*(divisions-i-j)]))
      for(let i=0;i<divisions;i++)for(let j=0;j<divisions-i;j++){
        const b=sample(i+1,j),c=sample(i,j+1)
        face(sample(i,j),b,c,mat)
        if(i+j<divisions-1)face(b,sample(i+1,j+1),c,mat)
      }
    }
  }
  function cyl(center,radius,depth,mat,axis='z',segments=48,bevel=0){
    const w=axisOf(axis),u=perp(w),v=cross(w,u)
    const h=depth/2, b=Math.max(0,Math.min(bevel,h,radius))
    const dirs=Array.from({length:segments},(_,i)=>circle(u,v,tau*i/segments))
    const sides=[]
    for(const s of signs){
      const end=add(center,w,h*s),normal=mul(w,s)
      const flat=dirs.map(n=>[add(end,n,radius-b),normal])
      if(radius>b)cap(end,normal,flat,mat)
      let prev=flat
      const steps=b?(b>.014?3:2):1
      for(let i=1;i<=steps;i++){
        const t=i*Math.PI/(2*steps)
        const next=dirs.map(dir=>{
          const n=circle(normal,dir,t)
          return [add(add(add(end,normal,-b),dir,radius-b),n,b),n]
        })
        if(b)join(prev,next,mat)
        prev=next
      }
      sides.push(prev)
    }
    if(b<h)join(...sides,mat)
  }
  const rim=(center,u,v,r,count)=>Array.from({length:count},(_,j)=>{
    const n=circle(u,v,tau*j/count)
    return [add(center,n,r),n]
  })
  function ring(center,radius,r,mat,axis='z',segments=48,sides=10){
    const w=axisOf(axis),u=perp(w),v=cross(w,u)
    let start,prev
    for(let i=0;i<segments;i++){
      const n=circle(u,v,tau*i/segments)
      const current=rim(add(center,n,radius),n,w,r,sides)
      if(i)join(prev,current,mat)
      else start=current
      prev=current
    }
    join(prev,start,mat)
  }
  function tube(path,radius,mat,sides=8){
    const p=path.filter((v,i)=>!i||v.some((x,j)=>Math.abs(x-path[i-1][j])>1e-9))
    const last=p.length-1
    if(last<1)return
    const closed=last>=3&&p[0].every((x,j)=>Math.abs(x-p[last][j])<1e-8)
    const tangents=p.map((v,i)=>{
      const a=i?p[i-1]:closed?p[last-1]:v
      const b=i<last?p[i+1]:closed?p[1]:v
      return unit(add(b,a,-1),unit(add(b,v,-1)))
    })
    // Transport the cross-section by minimum rotation along the tangent path.
    const basis=[perp(tangents[0])]
    for(let i=1;i<=last;i++){
      const a=tangents[i-1],b=tangents[i],ref=basis[i-1],d=1+dot(a,b)
      basis.push(d<1e-7?perp(b):unit(add(ref,add(a,b),-dot(ref,b)/d),perp(b)))
    }
    const twist=closed?Math.atan2(dot(tangents[0],cross(basis[last],basis[0])),dot(basis[last],basis[0])):0
    let prev
    for(let i=0;i<=last;i++){
      const dir=tangents[i],u=circle(basis[i],cross(dir,basis[i]),twist*i/last)
      const current=rim(p[i],u,cross(dir,u),radius,sides)
      if(i)join(prev,current,mat)
      else if(!closed)cap(p[i],mul(dir,-1),current,mat)
      prev=current
    }
    if(!closed)cap(p[last],tangents[last],prev,mat)
  }
  build({tri,box,cyl,ring,tube,move(v){shift=[...v]}})
  return data.slice(0,write)
}



// Hand-built pond companion. Six watertight assemblies share one resting pose.
// World axes: eyes look toward +Z, anatomical left is +X, soles at -.68.
function pondModel(){
  const pi=Math.PI, {cos,sin,sqrt}=Math, both=[-1,1]
  const finish=(color,rough=.63,glow=0)=>({color,metal:0,rough,glow})
  const cream=finish('#ffdcc0'),foot=finish('#ffbb9e'),spot=finish('#f59583')
  const shadow=finish('#50252d'),eye=finish('#241e26',.14),spark=finish('#fffdec',.09,.38)
  const pink=finish('#ff8372'),light=finish('#ffb297'),faint=finish('#fb9e8c')
  const red=finish('#e84d59',.48),blossom=finish('#fb6663',.52),peach=finish('#ff8b75',.56)
  const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
  const unit=a=>{const r=Math.hypot(...a)||1;return a.map(v=>v/r)}
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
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
    sweep(g,red,path,Z,12,14)
    for(const side of both){
      for(let i=0;i<6;i++){
        const t=.32+.112*i+(side===1?.021:0),p=curve(t)
        const v=unit(add(curve(t+.01),curve(t-.01),-1))
        const d=unit(cross(v,Z)),k=.65+.35*sin((t-.25)*pi)
        const end=add(add(add(p,d,side*.121*k),v,.062+.023*t),Z,.025)
        bud(g,add(p,v,-.028),end,.029*k,i>4?peach:side===s?blossom:pink,.034,8,6)
      }
    }
    bud(g,curve(.78),add(b,unit(add(b,curve(.99),-1)),.042),.039,peach,.039,10,6)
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
      egg(g,[x,y,z],[.076,.085,.069],eye,24,14)
      egg(g,[x-.019,y+.033,z+.06],[.021,.022,.013],spark,12,7)
      egg(g,[x+.029,y-.025,z+.06],[.009,.009,.007],spark,10,6)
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
      sweep(g,cream,path, Z,20,22)
      const x=front?.44:.429,h=z+(front?.22:.143)
      egg(g,[x*s,-.604,h],[.135,.076,.114],cream,18,10)
      const count=front?4:5
      for(let i=0;i<count;i++){
        const t=(i/(count-1)-.5)*2,k=t*.81+.21,d=.18-.047*t*t
        const p=[s*(x+.068*t),-.617,h+.029]
        const q=[s*(x+.086*t+d*sin(k)),-.637,h+d*cos(k)+.042]
        bud(g,p,q,.038,foot,.038,10,7)
        egg(g,q,[.035,.035,.038],foot,10,6)
      }
    })
  }
  const tail=mesh(g=>{
    const ribbon=t=>[.06*t+.136*sin(1.36*pi*t),-.332+.447*t*t-.016*sin(2*pi*t),-.338-1.27*t]
    sweep(g,peach,t=>[...add(ribbon(t),Y,.135*sin(pi*t)),.048,.278-.026*t],Y,24,42)
    sweep(g,cream,t=>[...ribbon(t),.305-.244*t,.306-.224*t],Y,26,44)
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
 const vertices=[];
 let seed=14876;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rnd(),{sin,cos,PI}=Math;
 const paint=(p,c,kind=0,weight=0,phase=0,anchor=0)=>[...p,...c,kind,weight,phase,anchor];
 const tri=(a,b,c)=>vertices.push(...a,...b,...c);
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
 return new Float32Array(vertices);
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
 float wiggle=.14*sin(t*2.3+pos.z*2.5);
 p.x+=wiggle*smoothstep(.28,1.65,-pos.z);
 float frills=smoothstep(.54,1.22,abs(pos.x))*smoothstep(-.1,.3,pos.y);
 p.y+=.024*sin(t*2.+pos.x*6.)*frills+.028*sin(t*1.55);
 p.y+=.015*cos(t*2.2)*smoothstep(-.22,.73,pos.y);
 p.z+=.14;
 vec3 view=orbit(p);
 float w=5.7-view.z;
 float mag=min(3.18*aspect,4.17-1.69*sin(tilt)*sin(tilt)+min(tilt,0.)*.32);
 gl_Position=vec4(view.xy*mag/vec2(aspect,1.)+vec2(0.,.06*w),.36-view.z*.86,w);
 N=orbit(norm);C=albedo;P=p;M=material;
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
 const gardenMesh=lagoonMesh();
 const plants=gl.createVertexArray(),bank=gl.createBuffer(),floraCount=gardenMesh.length/10;
 gl.bindVertexArray(plants);gl.bindBuffer(gl.ARRAY_BUFFER,bank);
 gl.bufferData(gl.ARRAY_BUFFER,gardenMesh,gl.STATIC_DRAW);
 [0,12,24].forEach((offset,id)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,id===2?4:3,gl.FLOAT,false,40,offset)});
 const face=program(faceVS,faceFS,['aspect','angle','t','tilt','size','part','picking']);
 const groups=pondModel().map((a,i)=>{
  const vao=gl.createVertexArray(),b=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
  [0,12,36,48].forEach((offset,id)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,60,offset)});
  return {vao,b,count:a.length/15,s:i===0||choices.has(i)?1:0};
 });
 let rotation=-.71,elevation=.29,alive=true,moving=null,frame=0,last=-1,clock=0;
 const interactive=typeof onLimb==='function';
 let picker=null,pose=null;
 function drawPart(g,i,s){
  if(s<=0)return;
  face.set('part',i);face.set('size',s*s*(3-2*s));
  gl.bindVertexArray(g.vao);gl.drawArrays(gl.TRIANGLES,0,g.count)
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
  if(!alive||paused||document.hidden)return;
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  if(ms-last<30&&!reduce.matches){queue();return}
  const dt=last<0?.016:Math.min(.08,(ms-last)/1000);last=ms;
  if(!reduce.matches)clock+=dt;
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
    gl.bindVertexArray(plants);gl.drawArrays(gl.TRIANGLES,0,floraCount);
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
 let paused=false;
 function visibility(){
  last=-1;moving=null;
  if(paused||document.hidden){cancelAnimationFrame(frame);frame=0}
  else queue()
 }
 function pause(stop){
  if(!alive||paused===!!stop)return;
  paused=!!stop;visibility()
 }
 function queue(){if(!frame&&alive&&!paused&&!document.hidden)frame=requestAnimationFrame(draw)}
 const clamp=n=>Math.max(-.38,Math.min(1.25,n));
 const reset=()=>{moving=null;rotation=-.71;elevation=.29;queue()};
 const handlers={
  pointerdown(e){
   if(!alive||paused||document.hidden)return;
   if(moving){moving=null;return}
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   moving={id:e.pointerId,x:e.clientX,y:e.clientY,rotation,elevation,start:e.timeStamp,slop:e.pointerType==='touch'?10:5};
   if(interactive&&pose){
    const r=canvas.getBoundingClientRect();
    if(r.width&&r.height)moving.tap={pose,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,sizes:groups.map(g=>g.s)}
   }
  },
  pointermove(e){
   if(!moving||e.pointerId!==moving.id)return;
   const dx=e.clientX-moving.x,dy=e.clientY-moving.y;
   if(moving.tap&&Math.hypot(dx,dy)<moving.slop)return;
   moving.tap=null;rotation=moving.rotation-dx*.012;elevation=clamp(moving.elevation+dy*.009);queue()
  },
  pointerup(e){
   if(!moving||e.pointerId!==moving.id)return;
   const prev=moving;moving=null;
   if(!alive||paused||document.hidden||!prev.tap||e.timeStamp-prev.start>500||Math.hypot(e.clientX-prev.x,e.clientY-prev.y)>=prev.slop)return;
   const i=hit(prev.tap);
   if(i>0&&i<groups.length&&choices.has(i))onLimb(i)
  },
  pointercancel(e){if(moving?.id===e.pointerId)moving=null},
  lostpointercapture(e){if(moving?.id===e.pointerId)moving=null},
  keydown(e){
   if(!alive||paused||document.hidden||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();moving=null;
   if(e.key==='Home')reset();
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotation+=e.key==='ArrowRight'?-.24:.24;
   else elevation=clamp(elevation+(e.key==='ArrowUp'?.16:-.16));queue()
  },webglcontextlost(){if(alive){alive=false;cancelAnimationFrame(frame);lost()}}
 };
 for(const [k,fn] of Object.entries(handlers))canvas.addEventListener(k,fn);
 const resize=new ResizeObserver(()=>{moving=null;queue()});resize.observe(canvas);
 document.addEventListener('visibilitychange',visibility);reduce.addEventListener?.('change',queue);queue();
 return {queue,reset,pause,dispose(){
   alive=false;cancelAnimationFrame(frame);resize.disconnect();
   document.removeEventListener('visibilitychange',visibility);reduce.removeEventListener?.('change',queue);
   for(const [k,fn] of Object.entries(handlers))canvas.removeEventListener(k,fn);
   for(const g of groups){gl.deleteVertexArray(g.vao);gl.deleteBuffer(g.b)}
   gl.deleteVertexArray(plants);gl.deleteBuffer(bank);gl.deleteProgram(garden.pr);
   gl.deleteProgram(face.pr);gl.deleteProgram(bg.pr);
   if(picker){gl.deleteFramebuffer(picker.fbo);gl.deleteRenderbuffer(picker.color);gl.deleteRenderbuffer(picker.depth)}
   gl.getExtension('WEBGL_lose_context')?.loseContext()
 }};
}
