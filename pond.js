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
uniform float t,aspect,angle;
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float grain(vec2 p){
 vec2 cell=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(hash(cell),hash(cell+vec2(1,0)),d.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),d.x),d.y);
}
void main(){
 vec2 p=(uv-.5)*vec2(aspect,1.);
 float side=p.x+p.y*.38+.03*sin(p.y*3.+t*.2);
 float r=grain(vec2(side*21.+.23*t,3.2))+grain(vec2(side*8.-.13*t,3.4));
 vec3 c=mix(vec3(.019,.067,.087),vec3(.05,.34,.35),smoothstep(-.6,.7,p.y));
 c+=vec3(.19,.34,.26)*max(0.,r-.63)*max(.0,p.y+.5)*exp(-1.7*abs(side-.22));
 float depth=(1.-smoothstep(-.42,.015,p.y));
 vec2 ground=vec2(p.x,p.y+.235)*vec2(1.,3.);
 float len=length(ground);
 float theta=atan(ground.y,ground.x);
 float ring=1.-smoothstep(.0009,.005,abs(len-.397));
 float arc=smoothstep(.75,.96,sin(theta*3.+angle*2.-t*.49));
 float ripple=sin(len*91.+t*.83+grain(ground*6.)*3.4);
 c+=vec3(.13,.4,.36)*(grain(ground*7.)*.3+.14+.055*ripple)*depth*exp(-len*1.8);
 c+=vec3(.4,.95,.79)*ring*(.17+.5*arc)*depth;
 c*=1.-.78*exp(-len*len*13.)*depth;
 for(int i=0;i<2;i++){
  float k=float(i);
  vec2 aq=(p+vec2(.035*sin(p.y*4.+t*.25+k)+angle*.023,-t*(.012+k*.023)))*(10.+k*6.);
  vec2 id=floor(aq); float h=hash(id+32.*k);
  float d=length(fract(aq)-.16-.68*vec2(h,hash(id+54.)));
  c+=vec3(.73,.83,.57)*smoothstep(.58,.96,h)*(1.-smoothstep(.0,.038+.048*h,d))*(.43+.36*sin(h*154.+t*.9));
 }
 c*=1.-.45*smoothstep(.33,.8,length(uv-.5));
 outColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.013,1.);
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
in vec3 N,C,P,M;out vec4 outColor;uniform float t,size;
void main(){
 vec3 n=normalize(N),key=normalize(vec3(.47,.9,.45)),V=vec3(0,0,1);
 float NL=dot(n,key);
 float diffuse=clamp(.46+.54*NL,0.,1.);
 float rim=pow(1.-max(0.,dot(n,V)),3.);
 float gleam=pow(max(dot(n,normalize(key+V)),0.),mix(135.,7.,M.y));
 float water=pow(.5+.5*sin(P.x*12.+P.z*7.+2.*sin(8.*P.y+P.x*5.+t*.76)+t*.42),5.);
 vec3 base=pow(C,vec3(2.2));
 vec3 lit=base*(vec3(.45,.32,.36)+diffuse*vec3(.8,.83,.84)+water*.084*diffuse);
 lit+=vec3(1.,.92,.8)*gleam*(1.-M.y)*.39;
 lit+=vec3(.42,.96,1.)*rim*.45*max(0.,n.y+.33);
 lit+=vec3(.06,.21,.17)*max(0.,-.7*n.y)*C;
 lit*=.85+.15*smoothstep(-.65,.21,P.y);
 lit+=M.z*C+vec3(1.,.6,.26)*max(1.-size,0.);
 outColor=vec4(pow(max(lit,vec3(0.)),vec3(1./2.2)),1.);
}`;
export function mountPond(canvas,choices,reduce,lost){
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
 const bg=program(bgVS,bgFS,['aspect','angle','t']);
 const face=program(faceVS,faceFS,['aspect','angle','t','tilt','size','part']);
 const groups=pondModel().map((a,i)=>{
  const vao=gl.createVertexArray(),b=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
  [0,12,36,48].forEach((offset,id)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,60,offset)});
  return {vao,b,count:a.length/15,s:i===0||choices.has(i)?1:0};
 });
 let rotation=-.71,elevation=.29,alive=true,moving=null,frame=0,last=-1,clock=0;
 function draw(ms){
  frame=0;
  if(!alive||document.hidden)return;
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  if(ms-last<30&&!reduce.matches){queue();return}
  const dt=last<0?.016:Math.min(.08,(ms-last)/1000);last=ms;
  if(!reduce.matches)clock+=dt;
  const dpr=Math.min(window.devicePixelRatio||1,1.8,1100/r.width);
  const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
  const angle=rotation+.095*Math.sin(clock*.61);
  for(const p of [bg,face]){
   gl.useProgram(p.pr);p.set('aspect',w/h);p.set('angle',angle);p.set('t',clock);
   if(p===bg){gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);continue}
   gl.enable(gl.DEPTH_TEST);p.set('tilt',elevation);
   groups.forEach((g,i)=>{
    const target=Number(i===0||choices.has(i));
    g.s=reduce.matches?target:Math.max(0,Math.min(1,g.s+(target?1:-1)*dt*3.8));
    if(g.s<=0)return;
    p.set('part',i);p.set('size',g.s*g.s*(3-2*g.s));
    gl.bindVertexArray(g.vao);gl.drawArrays(gl.TRIANGLES,0,g.count)
   });
  }
  if(!reduce.matches)queue()
 }
 function queue(){if(!frame&&alive)frame=requestAnimationFrame(draw)}
 const clamp=n=>Math.max(-.38,Math.min(1.25,n));
 const reset=()=>{rotation=-.71;elevation=.29;queue()};
 const handlers={
  pointerdown(e){if(!e.isPrimary||e.button!==0)return;canvas.setPointerCapture(e.pointerId);moving=[e.clientX,e.clientY,rotation,elevation]},
  pointermove(e){if(e.isPrimary&&moving){rotation=moving[2]-(e.clientX-moving[0])*.012;elevation=clamp(moving[3]+(e.clientY-moving[1])*.009);queue()}},
  lostpointercapture(){moving=null},
  keydown(e){
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Home')reset();
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotation+=e.key==='ArrowRight'?-.24:.24;
   else elevation=clamp(elevation+(e.key==='ArrowUp'?.16:-.16));queue()
  },webglcontextlost(){if(alive)lost()}
 };
 for(const [k,fn] of Object.entries(handlers))canvas.addEventListener(k,fn);
 const resize=new ResizeObserver(queue);resize.observe(canvas);
 document.addEventListener('visibilitychange',queue);reduce.addEventListener?.('change',queue);queue();
 return {queue,reset,dispose(){
   alive=false;cancelAnimationFrame(frame);resize.disconnect();
   document.removeEventListener('visibilitychange',queue);reduce.removeEventListener?.('change',queue);
   for(const [k,fn] of Object.entries(handlers))canvas.removeEventListener(k,fn);
   for(const g of groups){gl.deleteVertexArray(g.vao);gl.deleteBuffer(g.b)}
   gl.deleteProgram(face.pr);gl.deleteProgram(bg.pr);
   gl.getExtension('WEBGL_lose_context')?.loseContext()
 }};
}