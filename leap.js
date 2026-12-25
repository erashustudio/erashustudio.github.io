// Aether Leap · six short, self-contained jumps inspired by Son Geçit.
// World units: Y up, forward along Z. Rendered on demand, without textures or external assets.
const PI=Math.PI,TAU=PI*2,{sin,cos,abs,max,min}=Math;
const clamp=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const yaw=(a,v)=>[v[0]*cos(a)+v[2]*sin(a),v[1],v[2]*cos(a)-v[0]*sin(a)];
const R=.51;
const pads=[[0,0,0],[.64,.22,7.4],[-1.32,.6,16.1],[.87,.3,22.7],[2.38,.44,32.7],[-.72,1.13,40.5],[0,1.4,50.04]];
const total=pads.length-1;
const routes=pads.slice(1).map((end,i)=>{
 const start=pads[i],dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz);
 return {start,end,angle:Math.atan2(dx,dz),length,height:1.15+.13*(length-6),target:Math.round((length-4)*12+10),tolerance:16-i};
});
function point(i,t,range=1){
 const {start,end,height}=routes[i],b=blend(start,end,t*range);
 b[1]=mix(start[1],end[1],t)+R+4*height*t*(1-t);
 return b;
}
const vert=`#version 300 es
precision highp float;
layout(location=0)in vec3 position;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 color;
layout(location=3)in float mat;
uniform vec3 eye,forward,right,up,ball;
uniform vec2 lens;
uniform float roll,scale,cleared;
out vec3 p,n,c;
flat out int kind;
void main(){
 kind=int(mat); c=color;n=normal;p=position;
 if(kind==6){gl_Position=vec4(position.xy,.9999,1.);return;}
 if(kind==5){
  float a=sin(roll),b=cos(roll);
  n.yz=mat2(b,a,-a,b)*n.yz;
  p=ball+n*.51;
 }
 if(kind==3&&(color.x<cleared||color.x>cleared+1.)){gl_Position=vec4(0,0,-3,1);return;}
 vec3 d=p-eye;
 float z=dot(d,forward);
 gl_Position=vec4(vec2(dot(d,right),dot(d,up))*lens,1.002*z-.22,z);
 gl_PointSize=clamp(normal.x*scale/max(z,.1),1.,180.);
}`;
const frag=`#version 300 es
precision highp float;
in vec3 p,n,c;
flat in int kind;
uniform vec3 eye,forward,right,up,ball;
uniform float tm,pulse,cleared,locked;
uniform vec2 waveAngle;
uniform vec2 lens;
out vec4 pixel;
float rand(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
float cloud(vec2 p){
 mat2 turn=mat2(1.75,1.18,-1.18,1.75);
 float sum=0.,w=.54;
 for(int i=0;i<5;++i){sum+=w*noise(p);p=turn*p+3.;w*=.49;}
 return sum;
}
const vec3 sun=vec3(-.564,.166,.809);
vec3 sky(vec3 dir){
 float y=dir.y;
 float haze=exp(-abs(y)*5.);
 float light=max(0.,dot(dir,sun));
 vec3 base=mix(vec3(.062,.034,.161),vec3(.412,.193,.548),haze);
 base+=vec3(.71,.39,.19)*pow(light,16.)+vec3(.71,.49,.19)*pow(light,125.);
 vec2 field=dir.xy+vec2(.01*eye.x+.003*tm,-.0016*eye.z);
 float f=cloud(field*vec2(3.5,10.)+15.);
 float g=cloud(field*vec2(5.,15.)+f*1.25);
 vec3 mist=mix(vec3(.11,.094,.25),vec3(.89,.532,.96),smoothstep(.31,.82,g));
 mist+=pow(light,7.)*vec3(.73,.32,.27);
 base=mix(base,mist,smoothstep(.08,.82,.2+f-y*.96-g*.5));
 vec2 s=field*107.;float a=rand(floor(s));
 float glint=smoothstep(.957,1.,a)*(.72+.28*sin(tm+a*931.));
 base+=glint*(1.-smoothstep(.0,.13,length(fract(s)-.5)))*smoothstep(-.36,.2,y);
 return base;
}
// Spherical Voronoi overlay from the vertices of an icosahedron and its dual.
void order2(inout vec2 best,float x){
 x=abs(x);best=vec2(max(best.x,x),min(best.x,max(best.y,x)));
}
vec3 orb(vec3 N,vec3 V,vec3 uv){
 vec2 best=vec2(-2.);
 for(int i=0;i<3;i++){
   order2(best,dot(uv,vec3(0,.525731,.850651)));
   order2(best,dot(uv,vec3(0,.525731,-.850651)));
   order2(best,dot(uv,vec3(0,.934172,.356822)));
   order2(best,dot(uv,vec3(0,.934172,-.356822)));
   uv=uv.yzx;
 }
 order2(best,dot(uv,vec3(1,1,1))*.57735);
 order2(best,dot(uv,vec3(-1,1,1))*.57735);
 order2(best,dot(uv,vec3(1,-1,1))*.57735);
 order2(best,dot(uv,vec3(1,1,-1))*.57735);
 float d=best.x-best.y,aa=max(.0015,fwidth(d)*.48);
 vec3 ray=reflect(-V,N);
 float rim=pow(clamp(1.-dot(N,V),0.,1.),2.4);
 vec3 steel=mix(vec3(.035,.031,.078),vec3(.21,.228,.334),smoothstep(-.38,.74,ray.y));
 steel+=vec3(.39,.19,.35)*exp(-abs(ray.y)*10.);
 steel+=vec3(.055,.12,.18)*max(0.,ray.y);
 steel+=vec3(.17,.44,.67)*pow(max(0.,dot(ray,vec3(.818,.523,.24))),22.);
 steel+=vec3(1.,.75,.44)*pow(max(0.,dot(ray,sun)),13.);
 steel+=vec3(.71,.81,1.)*pow(max(0.,dot(ray,vec3(-.32,.784,-.532))),28.);
 steel+=vec3(.6,.45,.61)*rim;
 steel+=.034*(rand(gl_FragCoord.xy)-.5);
 float light=1.-smoothstep(.005-aa,.005+aa,d);
 // Recessed conductive seams and a narrow bevel picked up by the sunset.
 float edge=smoothstep(.006-aa,.011+aa,d)*(1.-smoothstep(.012-aa,.021+aa,d));
 steel*=.53+.47*smoothstep(.004-aa,.012+aa,d);
 steel+=edge*vec3(.23,.17,.22)*(.55+.45*ray.y);
 vec3 cell=mix(vec3(.26,.83,1.),vec3(1.,.75,.22),locked);
 steel+=cell*pulse*rim*.44;
 return steel+vec3(1.,.78,.32)*light+vec3(.33,.146,.03)*(1.+pulse)*exp(-d*43.);
}
void main(){
 if(kind==7){
   float d=length(gl_PointCoord-.5)*2.;
   float core=1.-smoothstep(.22,.48,d);
   float light=(1.-smoothstep(0.,1.,d));
   pixel=vec4(c*(core*n.y+light*light*n.z),1.);return;
 }
 vec3 rgb;
 if(kind==6){
   vec3 dir=normalize(forward+p.x*right/lens.x+p.y*up/lens.y);
   rgb=sky(dir);
   rgb*=1.-.24*dot(p.xy,p.xy);
 }else{
   vec3 V=normalize(eye-p),N=normalize(n);
   if(kind==0||kind==1){
     float lit=max(0.,dot(N,sun));
     rgb=c*(vec3(.55,.55,.82)+vec3(.97,.66,.42)*lit);
     rgb+=.071*pow(1.-abs(dot(N,V)),2.);
     if(kind==1&&N.y>.9){
       vec3 D=p-ball;
       float shine=pow(max(0.,dot(reflect(-V,N),vec3(-.64,.47,.608))),36.);
       float shadow=exp(-1.8*dot(D.xz,D.xz))*exp(-max(0.,-D.y-.51)*1.64);
       rgb+=vec3(.72,.41,.235)*shine+vec3(.16,.14,.27)*noise(p.xz*25.)*.24;
       rgb+=vec3(.3,.21,.1)*exp(-2.*abs(D.x)-1.8*abs(D.z+.6));
       rgb+=vec3(.06,.14,.168)*exp(-2.*abs(D.x-.69)+min(0.,D.z*1.32));
       rgb*=1.-shadow*.97;
       rgb+=.019*(rand(gl_FragCoord.xy)-.5);
     }
   }else if(kind==2){rgb=c;}
   else if(kind==3){
     float l=.28+.44*max(0.,dot(N,sun))+.21*abs(dot(N,V));
     rgb=mix(vec3(1.,.52,.044),vec3(1.,1.,.68),l)+pulse*.17;
     // The torus carries a continuous circular coordinate, including the seam.
     // Four ribbed collars catch the moving energy wave. They illuminate while locked.
     float axis=abs(c.y*c.z);
     float collar=1.-smoothstep(.076,.092,axis);
     float groove=1.-smoothstep(.004,.013,abs(axis-.050));
     vec2 rotor=vec2(c.y*c.y-c.z*c.z,2.*c.y*c.z);
     float wave=pow(clamp(.5+.5*dot(rotor,waveAngle),0.,1.),6.);
     vec3 alloy=vec3(.14,.085,.19)+vec3(.81,.54,.32)*l*l+groove*vec3(.49,.81,1.);
     rgb=mix(rgb,alloy,collar*.89);
     if(c.x>cleared)rgb=mix(rgb,vec3(.33,.215,.4),.50);
     else rgb+=vec3(.3,.34,.48)*wave+vec3(.54,.31,.075)*locked;
   }else if(kind==4){
     vec2 q=vec2(p.x+p.z,p.y);
     float vein=abs(fract(q.x*.51-q.y*.39)-.5);
     rgb=c*(.45+.39*max(0.,dot(sun,N)))+vec3(.27,.3,.34)*exp(-32.*vein);
   }else{rgb=orb(N,V,normalize(c));}
   float mist=smoothstep(6.,45.,length(eye-p));
   rgb=mix(rgb,vec3(.42,.235,.52),mist*.92);
 }
 pixel=vec4(rgb+(rand(gl_FragCoord.xy)-.5)*.009,1.);
}`;

// One immutable mesh shared by successive visits. Each WebGL context owns its GPU buffers.
// Route ranges are ordered front to back so earlier, off-camera sections can be skipped.
let level;
function world(){
 const out=[],indices=[],starts=[],lights=routes.map(()=>[]);
 const black=[.13,.117,.175],iron=[.244,.198,.243],teal=[.38,.99,1.],ice=[.2,.7,.95],neon=[1.,.542,1.];
 let seed=407;
 function random(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
 function vertex(v,n,c,k){const i=out.length/10;out.push(...v,...n,...c,k);return i}
 function quad(a,b,c,d,n,t,k){
   const i=vertex(a,n,t,k);vertex(b,n,t,k);vertex(c,n,t,k);vertex(d,n,t,k);
   indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 // Inlaid arrows and radial dial ticks need only their glowing upper faces.
 function stripe(o,w,d,color,a){
   const corner=(x,z)=>add(o,yaw(a,[w*x*.5,0,d*z*.5]));
   quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),[0,1,0],color,2);
 }
 function block(o,w,h,d,color,k=0,a=0){
   const f=(x,y,z)=>add(o,yaw(a,[w*x*.5,h*y*.5,d*z*.5]));
   const A=f(-1,-1,-1),B=f(1,-1,-1),C=f(1,-1,1),D=f(-1,-1,1),
         E=f(-1,1,-1),F=f(1,1,-1),G=f(1,1,1),H=f(-1,1,1);
   quad(E,F,G,H,[0,1,0],color,k);quad(A,B,C,D,[0,-1,0],color,k);
   quad(A,B,F,E,yaw(a,[0,0,-1]),color,k);quad(C,D,H,G,yaw(a,[0,0,1]),color,k);
   quad(B,C,G,F,yaw(a,[1,0,0]),color,k);quad(A,D,H,E,yaw(a,[-1,0,0]),color,k);
 }
 // Segmented tunnel armour, with separate illuminated strips on its inner face.
 function arc(o,r1,r2,depth,a,th,delta,col,k=0){
   const p=(r,t,z)=>add(o,yaw(a,[r*cos(t),r*sin(t),z]));
   const b=th+delta,f=depth/2,normal=yaw(a,[cos((th+b)/2),sin((th+b)/2),0]);
   // Front and inner LED strips are flush inlays, not five-sided solids.
   if(k!==2||depth<.05)quad(p(r1,th,-f),p(r1,b,-f),p(r2,b,-f),p(r2,th,-f),yaw(a,[0,0,-1]),col,k);
   if(k===2&&depth<.05)return;
   quad(p(r1,th,-f),p(r1,b,-f),p(r1,b,f),p(r1,th,f),normal.map(x=>-x),col,k);
   if(k===2)return;
   quad(p(r2,th,-f),p(r2,b,-f),p(r2,b,f),p(r2,th,f),normal,col,k);
   for(let t of [th,b])quad(p(r1,t,-f),p(r1,t,f),p(r2,t,f),p(r2,t,-f),yaw(a,[sin(t)*(t===th?1:-1),cos(t)*(t===th?-1:1),0]),col,k);
 }
 function surface(u,v,sample,k){
   const first=out.length/10;
   for(let i=0;i<u;i++){
    for(let j=0;j<=v;j++)vertex(...sample(i/u,j/v),k);
   }
   for(let i=0;i<u;i++)for(let j=0;j<v;j++){
    const a=first+i*(v+1)+j,b=first+((i+1)%u)*(v+1)+j;
    if(k!==5||j>0)indices.push(a,b,b+1);
    if(k!==5||j<v-1)indices.push(a,b+1,a+1);
   }
 }
 pads.forEach((o,i)=>{
  starts.push(indices.length);
  const a=routes[min(i,total-1)].angle;
  const at=(x,y,z)=>add(o,yaw(a,[x,y,z]));
  if(i===0){
   for(let row=-3;row<=1;row++)for(let col=-1;col<=1;col++)block(at(col*1.41,-.28,row*1.04),1.395,.56,1.022,iron,1,a);
   for(let s of [1,-1]){
    block(at(s*2.114,0,-1.04),.054,.035,5.16,neon,2,a);
    block(at(s*2.114,-.34,-1.04),.08,.042,5.15,teal,2,a);
   }
  }else{
   const seg=24;
   block(at(0,-2,0),1.96,3,1.96,black,0,a);
   for(let j=0;j<seg;j++){
     const th=j*TAU/seg,b=(j+1)*TAU/seg;
     const p=(r,t,y)=>at(r*cos(t),y,r*sin(t));
     const top=[0,1,0];
     indices.push(vertex(o,top,iron,1),vertex(p(2.04,th,0),top,iron,1),vertex(p(2.04,b,0),top,iron,1));
     quad(p(2.04,th,0),p(2.04,b,0),p(2.04,b,-.54),p(2.04,th,-.54),yaw(a,[cos(th),0,sin(th)]),j%2?iron:black,0);
     quad(p(1.946,th,.009),p(1.946,b-.038,.009),p(2.003,b-.038,.009),p(2.003,th,.009),[0,1,0],neon,2);
     stripe(p(1.42,th,.016),.09,j%3===0?.68:.22,teal,a-th-PI/2);
     if(j%4===0)block(p(2.036,th,-.36),.037,.064,.57,teal,2,a-th);
   }
  }
  if(i<total){
   for(let j=0;j<3;j++)for(let s of [1,-1])stripe(at(.35*s,.033,.282*j+.46),.8,.114,teal,a+s*.48);
   const ring=point(i,.5);
   surface(64,9,(u,v)=>{
    const t=u*TAU,b=v*TAU;
    const n=yaw(a,[cos(t)*cos(b),sin(t)*cos(b),sin(b)]);
    const p=add(ring,yaw(a,[cos(t)*1.05,sin(t)*1.05,0]));
    if(!v)lights[i].push(p);
    const tube=.071+.016*(1-ease(abs(sin(t)*cos(t))/.14));
    return [add(p,n.map(x=>x*tube)),n,[i,cos(t),sin(t)]]
   },3);
   for(let pass=0;pass<2;pass++){
    const o=point(i,pass?.78:.32);
    o[1]-=.52;
    let radius=pass?3.65:4.28;
    for(let j=0;j<28;j++){
     const d=TAU/28,th=j*d+pass*.11;
     arc(o,radius,radius+.31,.45,a,th,d-.017,j%2?iron:black);
     arc(add(o,yaw(a,[0,0,-.23])),radius+.12,radius+.19,.02,a,th+.02,d-.058,pass?neon:teal,2);
     arc(o,radius-.022,radius,.075,a,th+.025,d-.055,pass?teal:neon,2);
    }
   }
  }
 });
 for(let j=0;j<40;j++){
  const o=add(pads[total],[0,1.88,2.9]);
  arc(o,2.32,2.68,.35,0,j*TAU/40,.148,iron);
  arc(add(o,[0,0,-.19]),2.32,2.41,.02,0,j*TAU/40,.134,teal,2);
 }
 surface(52,36,(u,v)=>{
   const a=u*TAU,t=v*PI,n=[cos(a)*sin(t),cos(t),sin(a)*sin(t)];
   return [n,n,n];
 },5);
 for(let i=0;i<118;i++){
   const sign=i%2?-1:1,x=sign*(6+random()*24),y=random()*16-8,z=random()*94-4,
   w=1+random()*2.8,col=[.14+random()*.12,.11+random()*.11,.183+random()*.13];
   if((z<18&&abs(x)<16)||(x>0&&z<28&&abs(x)<23))continue;
   block([x,y-12,z],w,24,w,col);
   if(i%3===0){
    block([x,y-4,z-w/2],.055,6,.07,i%2?neon:teal,2);
    block([x,y,z],w,.063,w,i%2?neon:teal,2);
   }
   if(i%4===1&&abs(x)>10)block([x*.8,y+.25,z],w*.375,8,w*.375,ice,4,.23);
 }
 // Depth-test the expensive procedural sky last, shading only uncovered samples.
 for(const [x,y] of [[-1,-1],[3,-1],[-1,3]])indices.push(vertex([x,y,0],[0,1,0],black,6));
 if(out.length/10>65535)throw new Error('Aether Leap mesh exceeds the 16-bit index limit');
 return {verts:new Float32Array(out),indices:new Uint16Array(indices),starts,lights};
}

function renderer(gl){
 const program=gl.createProgram();
 for(let [src,kind] of [[vert,gl.VERTEX_SHADER],[frag,gl.FRAGMENT_SHADER]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc={};
 for(const name of 'eye forward right up ball lens roll tm scale cleared pulse locked waveAngle'.split(' '))loc[name]=gl.getUniformLocation(program,name);
 const mesh=level??=world();
 const buffers=[gl.createBuffer(),gl.createBuffer(),gl.createBuffer()];
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[2]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffers[0]);gl.bufferData(gl.ARRAY_BUFFER,mesh.verts,gl.STATIC_DRAW);
 const points=new Float32Array(640*10);
 let pos=0;
 function light(p,d,c,core=.8,halo=.5){
   if(pos>=points.length)return;
   points[pos++]=p[0];points[pos++]=p[1];points[pos++]=p[2];
   points[pos++]=d;points[pos++]=core;points[pos++]=halo;
   points[pos++]=c[0];points[pos++]=c[1];points[pos++]=c[2];points[pos++]=7;
 }
 for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
 function render(w,h,eye,theta,tilt,ball,roll,tm,cleared,pulse,locked){
   const f=1.98*min(1,.97*w/h);
   gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
   gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.ball,ball);
   gl.uniform3fv(loc.forward,yaw(theta,[0,-sin(tilt),cos(tilt)]));
   gl.uniform3fv(loc.right,yaw(theta,[1,0,0]));
   gl.uniform3fv(loc.up,yaw(theta,[0,cos(tilt),sin(tilt)]));
   gl.uniform2f(loc.lens,f*h/w,f);
   gl.uniform2f(loc.waveAngle,cos(2.6*tm),sin(2.6*tm));
   gl.uniform1f(loc.roll,roll);gl.uniform1f(loc.tm,tm);gl.uniform1f(loc.cleared,cleared);
   gl.uniform1f(loc.pulse,pulse);gl.uniform1f(loc.locked,locked);gl.uniform1f(loc.scale,h*f*.5);
   const halo=locked?[1.,.73,.13]:[1.,.47,.06];
   for(const p of mesh.lights[cleared]||[])light(p,locked?.98:.85,halo,0,locked?.17:.132);
   for(let k=0;k<2;k++){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[k]);
    for(let i=0;i<4;i++)gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
    if(k===0){
      const start=mesh.starts[max(0,cleared-1)];
      gl.drawElements(gl.TRIANGLES,mesh.indices.length-start,gl.UNSIGNED_SHORT,start*2);
    }
    else{
      gl.bufferData(gl.ARRAY_BUFFER,points.subarray(0,pos),gl.DYNAMIC_DRAW);
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      gl.drawArrays(gl.POINTS,0,pos/10);
      gl.disable(gl.BLEND);gl.depthMask(true);
    }
   }
   pos=0;
 }
 return {render,light,dispose(){
   gl.deleteProgram(program);buffers.forEach(b=>gl.deleteBuffer(b));
   gl.getExtension('WEBGL_lose_context')?.loseContext();
 }};
}


export function mountLeap(canvas,emit,reduce,lost,_onLimb,checkpoint){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
 if(!gl)throw new Error('WebGL2 unavailable');
 const view=renderer(gl);
 let rings,attempts,phase,power,elapsed,range,success,rollBase,source,burst,impact;
 let frame=0,last=-1,tm=0,active=true,disposed=false,paused=false;
 let pressedAt=null,replay=null;
 const duration=.94;
 const cfg=()=>routes[min(rings,total-1)];
 const good=()=>abs(power-cfg().target)<=cfg().tolerance;
 const chargeAt=seconds=>Math.round(100-abs(100-(seconds*67)%200));
 function report(){
  const {target,tolerance}=cfg();
  emit({phase,rings,total,attempts,power,target,tolerance,good:good()});
 }
 function queue(){if(!frame&&active&&!paused&&!document.hidden)frame=requestAnimationFrame(tick)}
 function start(completed,count){
  if(!active)return;
  rings=completed;attempts=count;power=elapsed=rollBase=0;range=1;success=false;
  // Reconstruct the ball's resting orientation without replaying a jump.
  for(let i=0;i<rings;i++)rollBase+=routes[i].length/R;
  last=-1;impact=pressedAt=burst=source=replay=null;phase=rings===total?'won':'ready';report();queue();
 }
 function reset(){start(0,0)}
 // A canceled tap or interrupted Space press must not erase a completed run.
 function arm(id,event){
  if(!active||paused||document.hidden)return;
  const stamp=event.timeStamp;
  if(phase==='won'){
   replay={id,stamp,x:event.clientX,y:event.clientY,slop:event.pointerType==='touch'?10:5};
   return
  }
  if(phase!=='ready')return;
  // DOM events and rAF share the document clock, except on older browsers
  // reporting epoch milliseconds. Ignore any idle time before the press.
  pressedAt=Number.isFinite(stamp)&&stamp>=0&&stamp<1e11?stamp:null;
  last=-1;
  source=id;phase='charging';power=elapsed=0;report();queue();
 }
 function checkTravel(e){
  if(replay&&replay.id===e.pointerId&&Math.hypot(e.clientX-replay.x,e.clientY-replay.y)>=replay.slop)replay=null
 }
 function release(id,e){
  if(phase!=='won'){fire(id,e.timeStamp);return}
  if(!replay||id!==replay.id)return;
  checkTravel(e);
  if(!replay)return;
  const held=e.timeStamp-replay.stamp;replay=null;
  if(active&&!paused&&!document.hidden&&(id==='key'||!(held>500)))reset()
 }
 function cancel(id=source){
  if(id===null||id===replay?.id)replay=null;
  if(!active||phase!=='charging'||id!==source)return;
  phase='ready';pressedAt=source=null;power=elapsed=0;report();queue()
 }
 function aim(){
  const error=power-cfg().target;
  return good()?1:1+Math.sign(error)*(.37+.22*clamp((abs(error)-cfg().tolerance)/50))
 }
 function fire(id,stamp){
  if(!active||paused||document.hidden||id!==source||phase!=='charging')return;
  if(pressedAt!==null&&Number.isFinite(stamp)&&stamp>=pressedAt){
   // Use the actual release instant, even when the GPU missed a frame.
   // Honour the last displayed gold marker for up to 80 ms at its edge.
   const held=(stamp-pressedAt)/1000;
   if(!good()||held-elapsed>.08)power=chargeAt(held);
  }
  pressedAt=null;last=-1;
  phase='flying';attempts++;source=null;elapsed=0;success=good();
  range=aim();
  report();queue();
 }
 function jump(){
  if(!active||paused||document.hidden)return;
  if(phase==='won'){reset();return}
  if(phase!=='ready')return;
  power=cfg().target;phase='charging';fire(source)
 }
 function next(dt,ms){
  elapsed+=dt;
  if(phase==='charging'){
   if(pressedAt!==null)elapsed=max(0,(ms-pressedAt)/1000);
   const p=chargeAt(elapsed);
   if(power!==p){power=p;report()}
  }
  if(phase==='flying'){
   if(!reduce.matches&&success&&elapsed>=duration*.5&&burst?.id!==rings)burst={id:rings,time:tm};
   if(elapsed>=duration){
    if(success){
      rollBase+=cfg().length/R;rings++;
      if(!reduce.matches)impact={pad:pads[rings],time:tm};
      phase=rings===total?'won':'ready';elapsed=0;power=0;report()
    }else{
      phase='miss';elapsed=0;report()
    }
   }
  }else if(phase==='miss'&&elapsed>.71){
    phase='ready';elapsed=power=0;report();
  }
  if(burst&&tm-burst.time>1.23)burst=null;
  if(impact&&(reduce.matches||tm-impact.time>.42))impact=null;
 }
 function draw(w,h){
  const flight=phase==='flying',failed=phase==='miss',won=phase==='won';
  const t=flight?clamp(elapsed/duration):failed?1:0;
  const starTime=reduce.matches?0:tm;
  const angle=won?0:cfg().angle;
  const nextAngle=routes[rings+1]?.angle||0;
  const dir=mix(angle,nextAngle,success?ease((t-.41)/.59):0);
  const center=add(pads[rings],[0,R,0]);
  const ball=t?point(rings,t,range):center.slice();
  const travel=success?t:failed?range*(1-ease((elapsed-.22)/.47)):t*range;
  const pivot=won?pads[total]:blend(cfg().start,cfg().end,travel);
  if(failed){
    const recover=ease((elapsed-.22)/.47);
    const fall=7*min(1,elapsed*2.8)**2;
    ball[1]-=fall;
    for(let a=0;a<3;a++)ball[a]=mix(ball[a],center[a],recover);
    ball[1]-=sin(recover*PI)*.69
  }
  const touch=impact?clamp((tm-impact.time)/.42):1;
  const settle=.04*sin(TAU*touch)*(1-touch)*(1-touch);
  const lift=(success?sin(PI*t)*.69:sin(PI*t)*.49)-settle;
  const head=won?.26*sin(.54*starTime):.079*sin(.34*starTime);
  const cam=add(pivot,yaw(dir,[1.74+head,1.95+lift,-3.54]));
  const eyeYaw=dir-.226-head*.18;
  const spin=rollBase+t*cfg().length*range/R*(failed?1-ease((elapsed-.22)/.47):1);
  const pulse=phase==='charging'?power*.01:0;
  const gold=[1,.72,.17],white=[.69,.95,1];
  if(phase==='charging'||phase==='ready'){
    const charging=phase==='charging';
    const color=charging&&good()?gold:white;
    const reach=charging?aim():1;
    for(let n=1;n<=22;n++){
      const x=(n+.66*(starTime*1.6%1))/23;
      const d=charging?.2:.116;
      if(x>.07)view.light(point(rings,x,reach),d,color,charging?1:.65,charging?.7:.35)
    }
    if(charging){
     // Project the same timing window as the HUD below the sphere. The front
     // arc follows the camera, with a brighter traveling tip and two gold stops.
     const bearing=dir-Math.atan2(1.74+head,3.54);
     const dial=(t,r=.88)=>add(ball,yaw(bearing+1.17-2.34*t,[0,-.464,-r]));
     const {target,tolerance}=cfg();
     for(let n=0;n<=40;n++){
       const filled=n/40<=pulse,gate=abs(n*2.5-target)<=tolerance;
       view.light(dial(n/40),gate?.106:.076,gate?gold:color,filled?.72:.16,filled?.40:.21);
     }
     for(const edge of [target-tolerance,target+tolerance]){
       view.light(dial(edge/100,.95),.122,gold,.94,.52);
     }
     view.light(dial(pulse),.22,color,1.18,1.03);
   }
  }
  if(flight){
    for(let j=1;j<=32;j++){
      const s=j/32;
      if(t>s*.14)view.light(point(rings,t-s*.14,range),.9-.74*s,gold,.038,.14)
    }
  }
  if(impact){
    // A fading pulse runs along the new pad. The sparks use the existing
    // light sprite batch and stay anchored if another jump starts at once.
    const radius=.22+1.64*touch*(2-touch),fade=(1-touch)**2;
    for(let j=0;j<48;j++){
      const a=TAU*j/48,skip=j%3===0;
      const h=skip?4*touch*(1-touch)*(.12+.034*(j%7)):0;
      view.light(add(impact.pad,[cos(a)*radius,.043+h,sin(a)*radius]),
        skip?.127:.20,skip?gold:white,fade*(skip?.91:.26),fade*.62);
    }
  }
  if(burst&&!reduce.matches){
    const o=point(burst.id,.5),age=tm-burst.time;
    for(let j=0;j<68;j++){
      const a=j*2.4,r=1.05+age*(.41+(j%13)*.181);
      const p=add(o,yaw(routes[burst.id].angle,[cos(a)*r,sin(a)*r-age*age*1.55,age*(j%9-4)*.46]));
      view.light(p,.27-.19*age,j%3?gold:white,1-age*.78,.62)
    }
  }
  for(let j=1;j<=105;j++){
    const p=[11*sin(j*461.37),2+4.88*cos(j*65.11+starTime*.13),((j*5.73-pivot[2]+99)%33)+pivot[2]-1];
    view.light(p,.125+.037*cos(j*.83+starTime),j%5?white:gold,.76,.34)
  }
  if(won)for(let j=1;j<=300;j++){
    const r=2.2*(.46+sin(j*22+starTime*.21)*.49);
    const a=2.4*j+starTime*.68;
    view.light(add(pivot,[r*sin(a),1.88+r*cos(a),2.92]),.14,j%3?white:gold,.54,.66)
  }
  const crossed=rings+Number(flight&&success&&t>=.5);
  view.render(w,h,cam,eyeYaw,.2,ball,spin,starTime,crossed,pulse,phase==='charging'&&good()?1:0);
 }
 function tick(ms){
  frame=0;
  if(!active||paused||document.hidden)return;
  const moving=phase==='charging'||phase==='flying'||phase==='miss';
  // Input and landings keep their full cadence. Only the resting vista slows down.
  const interval=moving?14:impact||burst||phase==='won'?32:46;
  if(last>=0&&ms-last<interval&&(moving||!reduce.matches)){queue();return}
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return;
  // Simulation runs on visible elapsed time. Only ambient drift is damped.
  const dt=last<0?0:max(0,(ms-last)/1000);
  last=ms;tm+=min(.15,dt);next(dt,ms);
  const ratio=min(window.devicePixelRatio||1,1.8,1160/width,900/height);
  const w=max(1,Math.round(width*ratio)),h=max(1,Math.round(height*ratio));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  draw(w,h);
  if(!reduce.matches||moving)queue()
 }
 function visibility(){
  last=-1;
  if(document.hidden){cancelAnimationFrame(frame);frame=0;cancel()}
  else queue()
 }
 const space=e=>e.code==='Space'||e.key===' ';
 const shortcut=e=>e.metaKey||e.ctrlKey||e.altKey;
 const on={
   pointerdown(e){
     if(replay){replay=null;return}
     if(e.pointerType==='touch'&&!e.isPrimary&&phase==='charging'&&source!=='key'){
       cancel();return
     }
     if(!active||paused||document.hidden||!e.isPrimary||e.button!==0||!['won','ready'].includes(phase))return;
     e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);arm(e.pointerId,e)
   },
   pointermove:checkTravel,pointerup:e=>release(e.pointerId,e),pointercancel:e=>cancel(e.pointerId),lostpointercapture:e=>cancel(e.pointerId),
   keydown(e){if(space(e)&&!shortcut(e)){e.preventDefault();e.stopPropagation();if(!e.repeat)arm('key',e)}},
   keyup(e){
     if(!space(e))return;
     if(shortcut(e)){cancel('key');return}
     e.preventDefault();e.stopPropagation();release('key',e)
   },
   blur:()=>cancel(),webglcontextlost(){if(active){active=false;cancelAnimationFrame(frame);lost()}}
 };
 for(const [k,fn] of Object.entries(on))canvas.addEventListener(k,fn);
 const resize=new ResizeObserver(queue);resize.observe(canvas);
 document.addEventListener('visibilitychange',visibility);
 reduce.addEventListener?.('change',queue);
 const completed=checkpoint?.rings,count=checkpoint?.attempts;
 if(Number.isSafeInteger(completed)&&completed>=0&&completed<=total&&
    Number.isSafeInteger(count)&&count>=completed&&count<Number.MAX_SAFE_INTEGER)start(completed,count);
 else reset();
 return {reset,jump,pause(stop){
  if(!active||paused===!!stop)return;
  paused=!!stop;last=-1;
  if(paused){cancelAnimationFrame(frame);frame=0;cancel()}
  else queue();
 },dispose(){
  if(disposed)return;
  disposed=true;active=false;cancelAnimationFrame(frame);resize.disconnect();
  document.removeEventListener('visibilitychange',visibility);
  reduce.removeEventListener?.('change',queue);
  for(const [k,fn] of Object.entries(on))canvas.removeEventListener(k,fn);
  view.dispose()
 }};
}

