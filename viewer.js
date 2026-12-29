"use strict";
self.ErashuScene=(()=>{
const {mesh}=(()=>{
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

return {mesh};
})();
// Erashu-Kucuk.svg, the studio's small-format mark, compiled by SiteBuild/brand-models.cjs.
// Coordinates in thousandths, centered on (16,16). No external textures or font dependencies.
const eraStrips = [
  [-8000,-6000,-13000,-5000,-13000,-5000],
  [-6000,-5000,-13000,-10000,-13000,-10000],
  [-5000,-4000,-13000,-5500,-13000,-5500],
  [-4000,-3000,-13000,-10000,-13000,-10000],
  [-3000,-1000,-13000,-5000,-13000,-5000],
  [-8000,-7886,-4000,1700,-4000,2540],
  [-8000,-7886,6500,10250,6440,10295],
  [-7886,-7565,-4000,2540,-4000,3197],
  [-7886,-7565,6440,10295,6272,10421],
  [-7565,-7071,-4000,3197,-4000,3669],
  [-7565,-7071,6272,10421,6014,10615],
  [-7071,-6438,-4000,3669,-4000,3954],
  [-7071,-6438,6014,10615,5683,10863],
  [-6438,-6000,-4000,3954,-4000,4011],
  [-6438,-6000,5683,10863,5454,11036],
  [-6000,-5700,-4000,-1000,-4000,-1000],
  [-6000,-5700,1000,4011,1000,4050],
  [-6000,-5700,5454,11036,5297,11154],
  [-5700,-5680,-4000,-1000,-4000,-1000],
  [-5700,-5680,1000,4050,1000,4048],
  [-5700,-5680,5297,11154,5286,11161],
  [-5680,-5053,-4000,-1000,-4000,-1000],
  [-5680,-5053,1000,4048,1000,3974],
  [-5680,-5053,5286,8150,4958,7731],
  [-5680,-5053,8150,11161,8368,11408],
  [-5053,-4750,-4000,-1000,-4000,-1000],
  [-5053,-4750,1000,3974,1000,3856],
  [-5053,-4750,4958,7731,4800,7528],
  [-5053,-4750,8368,11408,8473,11527],
  [-4750,-4498,-4000,3856,-4000,3757],
  [-4750,-4498,4800,7528,4668,7359],
  [-4750,-4498,8473,11527,8560,11626],
  [-4498,-4040,-4000,3757,-4000,3413],
  [-4498,-4040,4668,7359,4429,7053],
  [-4498,-4040,8560,11626,8719,11806],
  [-4040,-3750,-4000,3413,-4000,3035],
  [-4040,-3750,4429,7053,4277,6859],
  [-4040,-3750,8719,11806,8820,11920],
  [-3750,-3689,-4000,3035,-4000,2956],
  [-3750,-3689,4277,6859,4245,6818],
  [-3750,-3689,7900,11920,7867,11944],
  [-3689,-3450,-4000,2956,-4000,2400],
  [-3689,-3450,4245,6818,4120,6659],
  [-3689,-3450,7867,11944,7738,12038],
  [-3450,-3170,-4000,2400,-4000,2630],
  [-3450,-3170,4120,6659,3973,6471],
  [-3450,-3170,7738,12038,7588,12148],
  [-3170,-2170,-4000,-1000,-4000,-1000],
  [-3170,-2170,-1000,2630,-263,3450],
  [-3170,-2170,3973,6471,3450,5802],
  [-3170,-2170,7588,12148,7049,12540],
  [-2170,-2000,-4000,-1000,-4000,-1000],
  [-2170,-2000,-263,5802,-137,5689],
  [-2170,-2000,7049,12540,6957,12607],
  [-2000,-1000,-4000,-1000,-4000,-1000],
  [-2000,-1000,-137,5689,600,5020],
  [-2000,-1000,6957,8000,6419,8000],
  [-2000,-1000,9250,12607,9650,13000],
  [-1000,0,6419,8000,5880,8000],
  [0,4150,5000,8000,5000,8000],
  [0,4150,10000,13000,10000,13000],
  [4150,4500,5000,8000,5000,8045],
  [4150,4500,10000,13000,9955,13000],
  [4500,4631,5000,8045,5019,8063],
  [4500,4631,9955,13000,9938,12981],
  [4631,4975,5019,8063,5068,8250],
  [4631,4975,9938,12981,9750,12932],
  [4975,5181,5068,8250,5097,8563],
  [4975,5181,9750,12932,9438,12903],
  [5181,5250,5097,8563,5107,9000],
  [5181,5250,9438,12903,9000,12893],
  [5250,6031,5107,12893,5219,12781],
  [6031,7125,5219,12781,5875,12125],
  [7125,7781,5875,12125,6969,11031],
  [7781,8000,6969,11031,8500,9500],
  [0,100,-10450,-2100,-11291,-2258],
  [100,395,-11291,-2258,-11996,-2723],
  [395,553,-11996,-2723,-12173,-2972],
  [553,875,-12173,-2972,-12534,-3412],
  [875,1113,-12534,-3412,-12659,-3737],
  [1113,1530,-12659,-3737,-12879,-4224],
  [1530,1678,-12879,-4224,-12901,-4397],
  [1678,2250,-12901,-4397,-12985,-4950],
  [2250,2286,-12985,-9020,-12991,-9309],
  [2286,2350,-12991,-9309,-13000,-9430],
  [2350,2395,-13000,-9430,-12994,-9515],
  [2395,2576,-12994,-9515,-12968,-9639],
  [2576,2830,-12968,-9639,-12932,-9680],
  [2830,3079,-12932,-9680,-12896,-9639],
  [3079,3122,-12896,-9639,-12890,-9609],
  [3122,3258,-12890,-9609,-12822,-9515],
  [3258,3364,-12822,-9515,-12768,-9309],
  [3364,3400,-12768,-9309,-12750,-9020],
  [3400,3500,-12750,-6400,-12700,-5528],
  [3500,3747,-12700,-5528,-12576,-4960],
  [3747,3792,-12576,-4960,-12528,-4855],
  [3792,4211,-12528,-4855,-12082,-4432],
  [4211,4264,-12082,-4432,-11963,-4378],
  [4264,4500,-11963,-4378,-11432,-4273],
  [4500,4600,-11432,-4273,-10650,-4229],
  [4600,4636,-7800,-4229,-7516,-4213],
  [4636,4745,-7516,-4213,-7312,-4165],
  [4745,4904,-7312,-4165,-7206,-4094],
  [4904,4926,-7206,-4094,-7191,-4091],
  [4926,5180,-7191,-4091,-7150,-4061],
  [5180,5429,-7150,-4061,-7191,-4032],
  [5429,5608,-7191,-4032,-7312,-4011],
  [5608,5700,-7312,-4011,-7488,-4000],
  [5700,5714,-7488,-4000,-7516,-4002],
  [5714,5750,-7516,-4002,-7800,-4008],
  [5750,6477,-13000,-4008,-13000,-4117],
  [6477,7114,-13000,-4117,-13000,-4454],
  [7114,7594,-13000,-4454,-13000,-4994],
  [7594,7895,-13000,-4994,-13000,-5715],
  [7895,8000,-13000,-5715,-13000,-6600],
  [0,356,0,0,-862,0],
  [0,356,1300,4000,1300,4000],
  [356,775,-862,0,-1650,0],
  [356,775,1300,4000,1300,4000],
  [775,1256,-1650,0,-2362,0],
  [775,1256,1300,4000,1300,4000],
  [1256,1800,-2362,0,-3000,0],
  [1256,1800,1300,4000,1300,4000],
  [1800,2950,-3000,0,-3000,0],
  [1800,2950,1300,4000,1300,4000],
  [2950,5150,-3000,4000,-3000,4000],
  [5150,8000,-3000,0,-3000,0],
  [5150,8000,1300,4000,1300,4000]
]
const eraRed = {color:'#ff251c',metal:.17,rough:.43,glow:.48}
const eraWhite = {color:'#fff5e4',metal:.12,rough:.39,glow:.28}
const eraSilver = {color:'#cfc5b9',metal:.54,rough:.37,glow:.09}
function eraMark(g,width,point,ink=eraRed,curved=false) {
  const f=width/26000
  for (const [top,bottom,x0,x1,x2,x3] of eraStrips) {
    const rows=curved?Math.ceil((bottom-top)/1700):1
    const cols=curved?Math.max(1,Math.ceil(Math.max(x1-x0,x3-x2)/1700)):1
    const vertex=(i,j)=>{
      const t=j/rows,l=x0+(x2-x0)*t,r=x1+(x3-x1)*t
      return point((l+(r-l)*i/cols)*f,(top+(bottom-top)*t)*f)
    }
    for(let j=0;j<rows;j++) {
      let a=vertex(0,j), b=vertex(0,j+1)
      for(let i=1;i<=cols;i++) {
        const c=vertex(i,j+1), d=vertex(i,j)
        g.tri(a,b,c,ink)
        g.tri(a,c,d,ink)
        a=d; b=c
      }
    }
  }
}

const {gamepad}=(()=>{
// Erashu Studio / game controller. All distances are in model units.
// Sculpted shell halves, removable panels, circuit inlays and machined controls.
function gamepad(g) {
  const {sin,cos,hypot,PI} = Math, TAU = 2 * PI
  const mat = (color,metal=.5,rough=.4,glow=0) => ({color,metal,rough,glow})
  const m = {
    polymer:mat('#303138',.33,.37), soft:mat('#16161a',.21,.44),
    crown:mat('#656570',.78,.31), panel:mat('#454650',.64,.34),
    carbon:mat('#2e2f37',.53,.31), shine:mat('#7a7983',.85,.24),
    gap:mat('#09090b',.16,.58), gasket:mat('#111014',.22,.42),
    edge:mat('#1d1c21',.5,.32), core:mat('#371214',.46,.3),
    rubber:mat('#222225',.1,.66), tread:mat('#494a50',.17,.57),
    key:mat('#252630',.39,.225), ivory:mat('#fff0d8',.15,.34,.25),
    bolt:mat('#716b6b',.87,.25), graphite:mat('#37363b',.56,.38),
    led:mat('#ff301f',.17,.22,.99), red:mat('#fa1d10',.49,.24,.5),
    scarlet:mat('#c3120b',.71,.19,.15), ox:mat('#5a0c0e',.65,.23,.09),
    ruby:mat('#930909',.63,.18,.13), vin:mat('#260d10',.58,.21,.04),
    amber:mat('#ff5931',.52,.27,.7), foil:mat('#c93a20',.84,.22,.25),
    ghost:mat('#a1998e',.7,.46), copper:mat('#df9460',.82,.26,.08),
    enamel:mat('#32161a',.43,.31), silicon:mat('#22232a',.56,.27),
    nickel:mat('#b3a9a4',.93,.23), brass:mat('#ffbe74',.75,.31,.12),
  }
  // Signed translations are authored in device space. The dock animates them
  // only after the whole controller has cleared its magnetic contacts.
  const back=[.045,-.07,-.78], face=[-.094,-.158,.485], board=[.087,.442,-.133]
  const rail=s=>[s*.635,-.39,.574]
  const line = (arr,z,r,ma,k=5) => g.tube(arr.map(([x,y])=>[x,y,z]),r,ma,k)
  const cylinder=(x,y,z,r,d,ma,n=40,b=.0) => g.cyl([x,y,z],r,d,ma,'z',n,b)
  const halo=(x,y,z,r,t,ma,n=38,k=5) => g.ring([x,y,z],r,t,ma,'z',n,k)
  const cut=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  function norm(x,y,z=0) {const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]}
  const mirror=(pts,s)=>pts.map(([u,v])=>[s*u,v])
  function bez(arr,n=6){
    const pts=[arr[0]]
    for(let i=1;i<arr.length;i++) {
      let c=arr[i]
      if(c.length===2){pts.push(c);continue}
      const [a,b]=pts.at(-1)
      for(let k=1;k<=n;k++){
        const t=k/n, v=1-t
        pts.push([a*v*v*v + 3*c[0]*v*v*t + 3*c[2]*v*t*t + c[4]*t*t*t,
                  b*v*v*v + 3*c[1]*v*v*t + 3*c[3]*v*t*t + c[5]*t*t*t])
      }
    }
    if(hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<1e-5)pts.pop()
    return pts
  }
  // Triangulate nonconvex molded boundaries, preserving the continuous curved outline.
  function cap(pts,z,material,side) {
    const normal=[0,0,side], ids=pts.map((_,i)=>i)
    let cursor=0,skip=0
    while(ids.length>2 && skip <= ids.length){
      const size=ids.length,j=cursor%size
      const a=ids[(j+size-1)%size],b=ids[j],c=ids[(j+1)%size]
      const one=pts[a],two=pts[b],three=pts[c],cross=cut(one,two,three)
      if(Math.abs(cross)<1e-10){ids.splice(j,1);cursor=j;skip=0;continue}
      if(cross>0 && !ids.some(k=>k!==a&&k!==b&&k!==c&&
          cut(one,two,pts[k])>-1e-9&&cut(two,three,pts[k])>-1e-9&&cut(three,one,pts[k])>-1e-9)){
        g.tri([...one,z],[...(side>0?two:three),z],[...(side>0?three:two),z],material,normal,normal,normal)
        ids.splice(j,1);cursor=j;skip=0
      } else {cursor++;skip++}
    }
  }
  // Each section specifies inward offset, elevation, slope of the surface normal
  // and the finish of the strip above the section.
  function loft(src,sections,face,back=face,smooth=true) {
    let poly = src.slice()
    if(poly.reduce((s,[x,y],i)=>{const [a,b]=poly[(i+1)%poly.length];return s+x*b-y*a},0)<0) poly.reverse()
    const n=poly.length
    const edges=poly.map(([x,y],i)=>{const [a,b]=poly[(i+1)%n];return norm(b-y,x-a)})
    const bisect=edges.map(([x,y],i)=>{
      const [a,b]=edges[(i+n-1)%n],k=Math.max(.42,1+a*x+b*y)
      return [(x+a)/k,(y+b)/k]
    })
    const rings = sections.map(([inset])=>poly.map(([x,y],i)=>
      [x-bisect[i][0]*inset,y-bisect[i][1]*inset]))
    cap(rings[0],sections[0][1],back,-1)
    cap(rings.at(-1),sections.at(-1)[1],face,1)
    for(let k=0;k<sections.length-1;k++){
      const [,z,d,material]=sections[k], [,w,e]=sections[k+1]
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        const a=[...rings[k][i],z],b=[...rings[k][j],z],c=[...rings[k+1][j],w],q=[...rings[k+1][i],w]
        const nv=(p,ang)=>{
          const [vx,vy]=smooth?bisect[p]:edges[i],l=cos(ang)/(hypot(vx,vy)||1)
          return [vx*l,vy*l,sin(ang)]
        }
        const na=nv(i,d),nb=nv(j,d),nc=nv(j,e),nq=nv(i,e)
        g.tri(a,b,c,material,na,nb,nc);g.tri(a,c,q,material,na,nc,nq)
      }
    }
  }
  function plate(p,z1,z2,b,face,edge=face,smooth=false){
    const sign=z2>z1?1:-1,h=Math.min(b,.7*Math.abs(z2-z1))
    const layers=[[0,z1,0,edge],[0,z2-sign*h,0,edge],[b*.26,z2-sign*h*.36,sign*.72,edge],[b,z2,sign*PI/2,edge]]
    if(sign<0)layers.reverse()
    loft(p,layers,face,edge,smooth)
  }
  function screw(x,y,z,dir=1,r=.043){
    cylinder(x,y,z,r*1.25,.009,m.gap,10)
    cylinder(x,y,z+.005*dir,r,.013,m.bolt,10,.003)
    cylinder(x,y,z+.013*dir,r*.59,.004,m.gasket,6)
  }
  const half=bez([[0,1.214],[.537,1.214,.938,1.395,1.286,1.395],
    [1.654,1.395,1.923,1.149,2.092,.796],
    [2.249,.468,2.371,-.026,2.449,-.495],
    [2.493,-.758,2.498,-1.024,2.454,-1.205],
    [2.407,-1.4,2.26,-1.555,2.045,-1.555],
    [1.821,-1.555,1.681,-1.456,1.487,-1.173],
    [1.309,-.914,1.241,-.738,1.066,-.574],
    [.853,-.375,.465,-.356,0,-.356]],8)
  const base=half.concat(mirror(half.slice(1,-1).reverse(),-1))
  g.move(back)
  loft(base,[[.066,-.051,-.58,m.gasket],[.034,-.039,0,m.gap],[.034,.035,.05,m.gasket],[.071,.056,.6,m.gasket]],m.gap)
  for(let s of [-1,1]){
    const h = mirror(half,s)
    g.tube(h.map(([x,y])=>[x*.988,y*.976,-.004]),.009,s===-1?m.red:m.scarlet,4)
  }
  // The rear seal and port trim stay attached to the rear housing.
  loft(base,[[.188,-.378,-1.55,m.polymer],[.116,-.357,-1.09,m.edge],[.047,-.291,-.64,m.edge],
    [.011,-.192,-.20,m.soft],[.003,-.097,-.008,m.polymer],[.006,-.059,.27,m.edge],
    [.024,-.029,1.24,m.edge]],m.edge,m.polymer)
  // The rear shell holds the stamped battery shield, two haptic motors,
  // injection-molded locating bosses and the wiring looms.
  function rimPath(path,z,r,material,k=5){
    line([...path,path[0]],z,r,material,k)
  }
  const innerCase=base.map(([x,y])=>[.947*x,.872*y+.03])
  rimPath(innerCase.filter((_,i)=>!(i%2)),.068,.021,m.graphite,4)
  g.box([0,.407,.083],[1.583,1.065,.068],.03,m.gasket)
  g.box([0,.407,.128],[1.461,.995,.065],.03,m.carbon)
  g.box([0,.427,.167],[1.275,.757,.018],.009,m.soft)
  eraMark(g,.68,(u,v)=>[u,.427-v,.179],eraSilver)
  for(let i=-4;i<=4;i++)
    g.box([.115*i,.012,.162],[.069,.047,.018],0,m.copper)
  for(const s of [-1,1]){
    g.box([.743*s,.395,.149],[.04,.754,.061],.008,m.shine)
    g.box([.741*s,.395,.18],[.017,.542,.01],0,m.scarlet)
    for (const [x,y] of [[.868,.805],[.871,-.149],[1.736,.467],[1.836,-1.203],[2.278,-.936]]){
      cylinder(s*x,y,.114,.068,.115,m.graphite,10)
      cylinder(s*x,y,.174,.058,.01,m.bolt,10)
      cylinder(s*x,y,.182,.034,.009,m.gap,6)
    }
    const cradle=[[1.212,-.271],[1.592,.119],[1.828,.119],[2.11,-.155],
      [2.269,-.664],[2.212,-1.102],[2.063,-1.256],[1.867,-1.054],[1.551,-.864]]
    plate(mirror(cradle,s),.055,.084,.013,m.soft,m.panel)
    rimPath(mirror(cradle,s),.082,.015,m.graphite)
    for(let i=0;i<5;i++){
      const x=1.333+.065*i,y=-.301-.106*i
      line(mirror([[x,y],[x+.195,y+.195]],s),.102,.019,m.graphite,5)
    }
    // Cylindrical motor cans with a drive shaft and asymmetric brass weights.
    g.move([-s*.327,-.365,-.196])
    const axis=[s*.345,-.939,0]
    const pos=t=>[s*1.852+axis[0]*t,-.477+axis[1]*t,.128]
    const can=(t,d,r,ma,seg=14)=>g.cyl(pos(t),r,d,ma,axis,seg)
    can(0,.547,.131,m.bolt)
    can(0,.35,.134,m.shine)
    can(-.076,.017,.135,m.soft)
    can(.076,.017,.135,m.soft)
    can(-.217,.028,.134,m.ox)
    can(-.247,.017,.134,m.red)
    can(.211,.027,.134,m.soft)
    can(.279,.031,.084,m.graphite)
    can(.379,.204,.03,m.nickel,12)
    const weight=pos(.442)
    weight[0]+=.055*s
    g.cyl(weight,.109,.111,m.brass,axis,12)
    for(let j=0;j<3;j++){
      const ribbon=[[1.746+j*.037,-.218],[1.633+j*.037,-.093],[1.431+j*.037,-.093],
        [1.223+j*.037,.106+j*.04],[.773,.106+j*.04]]
      line(mirror(ribbon,s),.145,.014,[m.scarlet,m.gap,m.foil][j],5)
    }
    g.move(back)
  }
  // Tooling lines split the front shell along both replaceable hand grips.
  // Both molds follow the same parting curve, so they meet when reassembled.
  const seam = bez([[2.092,.796],[1.981,.757],[1.176,.078],
                    [1.091,.002,1.112,-.251,1.066,-.574]],5)
  const top = [...half.slice(0,16),...seam,...half.slice(57)]
  const lower = [...seam,...half.slice(17,56).reverse()]
  const shell=poly=>loft(poly,[[.023,.019,-1.02,m.gasket],[.002,.045,-.24,m.edge],[.001,.098,.022,m.polymer],
    [.016,.153,.42,m.panel],[.055,.216,.935,m.panel],[.092,.246,1.53,m.panel]],m.polymer,m.soft)
  g.move(face)
  shell(top.concat(mirror(top.slice(1,-1).reverse(),-1)))
  for (const s of [-1,1]){
    g.move(rail(s))
    shell(mirror(lower,s))
  }
  // A continuous copper-edged board follows the sticks, rocker and key contacts.
  // The package heights all stay below the closed front case.
  g.move(board)
  const pcbHalf=[[0,1.1],[.69,1.1],[.805,1.216],[1.506,1.216],[1.837,.885],
    [1.837,.407],[1.68,.25],[1.68,.018],[1.401,-.26],[1.19,-.26],[1.107,-.343],
    [.856,-.343],[.784,-.271],[0,-.271]]
  const pcb=pcbHalf.concat(mirror(pcbHalf.slice(1,-1).reverse(),-1))
  plate(pcb,.058,.113,.015,m.enamel,m.ruby)
  plate(pcb.map(([x,y])=>[x*.983,.42+.953*(y-.42)]),.112,.119,.004,m.vin,m.copper)
  // A small pin grid and a graphite heat spreader on each IC.
  function chip(x,y,size,pins,main=false){
    g.box([x,y,.15],[size,size,.06],0,m.gasket)
    g.box([x,y,.18],[size*.88,size*.88,.017],0,m.silicon)
    if(main) {
      eraMark(g,.255,(u,v)=>[x+u,y-v,.191])
      cylinder(x-.151,y-.151,.191,.017,.006,m.brass,10)
    }else cylinder(x-size*.24,y-size*.24,.191,.012,.005,m.foil,8)
    for(let i=0;i<pins;i++){
      const u=size*.82*((i+.5)/pins-.5)
      for(const s of [-1,1]){
        const offset=s*(size*.5+.026)
        g.box([x+u,y+offset,.134],[.023,.073,.023],0,m.copper)
        g.box([x+offset,y+u,.134],[.073,.023,.023],0,m.copper)
      }
    }
  }
  chip(0,.126,.425,10,true)
  chip(-.558,.678,.225,5)
  chip(.55,.705,.243,5)
  chip(-1.291,.12,.218,5)
  chip(1.273,.098,.208,5)
  // Differential buses, test vias and gold contacts. All traces end on the board.
  for(const s of [-1,1]){
    const traces=[
      [[.064,.402],[.064,.566],[.284,.786],[.284,1.03]],
      [[.121,.402],[.121,.56],[.385,.824],[.385,1.022]],
      [[.181,.402],[.181,.54],[.326,.685],[.443,.685]],
      [[.278,.235],[.445,.402],[.559,.402],[.708,.551]],
      [[.272,.152],[.387,.267],[.625,.267],[.794,.436],[.874,.436]],
      [[.272,.069],[.471,.069],[.705,.303],[.867,.303],[1.098,.534]],
      [[.27,-.03],[.411,-.03],[.569,.128],[.946,.128],[1.192,.374],[1.457,.374]],
      [[.284,-.101],[.401,-.101],[.517,.015],[.968,.015],[1.153,.2]],
      [[.006,-.128],[.006,-.187],[.071,-.252],[.748,-.252],[.819,-.32],[1.047,-.32],[1.13,-.237],[1.376,-.237],[1.647,.034],[1.647,.31],[1.792,.455],[1.792,.868]],
      [[.151,-.148],[.209,-.206],[.906,-.206],[1.12,.008],[1.17,.008]],
      [[.866,-.13],[.998,-.13],[1.174,.046],[1.174,.17]],
      [[.951,.84],[.707,1.084],[.465,1.084]],
      [[.76,.881],[.916,1.037],[1.372,1.037],[1.646,.763]],
      [[1.045,.126],[1.045,.242],[1.322,.519],[1.471,.519],[1.621,.669]],
      [[1.17,.267],[1.286,.383],[1.502,.383],[1.669,.55]],
      [[1.704,.656],[1.466,.894],[1.202,.894],[1.06,.752],[.8,.752]],
      [[1.468,.015],[1.557,.104],[1.557,.318]],
      [[1.154,-.161],[1.34,-.161],[1.482,-.019]]
    ]
    traces.forEach((path,i)=>{
      const p=mirror(path,s), [x,y]=p.at(-1)
      line(p,.123,i===8?.012:.008,[m.red,m.foil,m.copper,m.led,m.scarlet][i%5],4)
      cylinder(x,y,.129,.018,.008,i%4===0?m.amber:m.copper,6)
    })
    for(let i=0;i<6;i++){
      const x=s*(.074+.087*i)
      g.box([x,1.002,.134],[.057,.123,.026],0,m.brass)
      g.box([x,1.026,.15],[.057,.021,.008],0,m.nickel)
    }
    for(const [x,y] of [[.369,.485],[.778,.794],[1.011,-.225],[1.071,.931],[1.534,.262]]){
      cylinder(x*s,y,.161,.052,.071,m.silicon,9)
      cylinder(x*s,y,.198,.047,.012,m.nickel,9)
      g.box([x*s,y,.205],[.056,.008,.004],0,m.soft)
    }
    for(const [x,y] of [[.401,.98],[.92,-.26],[1.488,.11],[1.618,.944]]){
      cylinder(x*s,y,.135,.047,.021,m.brass,10)
      cylinder(x*s,y,.146,.025,.005,m.gap,6)
    }
    for(let i=0;i<6;i++){
      const x=(.43+.082*i)*s
      g.box([x,-.145,.144],[.047,.076,.026],0,m.nickel)
      g.box([x,-.145,.153],[.051,.043,.029],0,i%3===0?m.led:m.gasket)
    }
    // Rear side of the board. Plated holes carry a second set of traces.
    for(const [x,y] of [[.401,.98],[.92,-.26],[1.488,.11],[1.618,.944]]){
      cylinder(x*s,y,.044,.047,.012,m.brass,10)
      cylinder(x*s,y,.036,.025,.008,m.gap,6)
    }
    for(let i=0;i<7;i++){
      const pins=[[.81,.718],[1.138,.552],[1.561,.56]]
      for(const [u,v] of pins){
        const x=s*(u+(i%3)*.042),y=v-.049*Math.floor(i/3)
        cylinder(x,y,.039,.014,.022,m.nickel,6)
      }
      const path=traces[3+i].map(([x,y])=>[x*s,y+.045])
      line(path,.042,.007,[m.foil,m.ox,m.scarlet][i%3],4)
    }
    for(let i=0;i<4;i++){
      const y=.969-.059*i
      const path=[[.147,.759-.059*i],[.35,y],[1.303-.052*i,y],
        [1.59-.052*i,.682-.059*i],[1.59-.052*i,.401-.059*i]]
      line(mirror(path,s),.043,.009,i===0?m.red:m.foil,5)
    }
    g.box([.564*s,.655,.032],[.317,.3,.052],0,m.polymer)
    for(let i=0;i<8;i++){
      g.box([(.445+.034*i)*s,.473,.035],[.019,.075,.017],0,m.copper)
    }
  }
  g.box([0,.415,.023],[.385,.385,.051],.009,m.gasket)
  eraMark(g,.258,(u,v)=>[-u,.415-v,-.005],eraSilver)
  // Two independent gimbal housings with collars and keyed drive shafts.
  for (const [x,y] of [[-1.287,.724],[.646,.075]]){
    cylinder(x,y,.026,.163,.055,m.gasket,16)
    cylinder(x,y,-.009,.118,.021,m.shine,16)
    cylinder(x,y,-.021,.066,.012,m.gap,12)
    g.box([x,y,.146],[.432,.432,.064],0,m.carbon)
    cylinder(x,y,.185,.177,.038,m.bolt,20)
    cylinder(x,y,.198,.147,.024,m.gap,16)
    halo(x,y,.201,.144,.011,m.red,18,4)
    cylinder(x,y,.215,.077,.046,m.nickel,12)
    g.box([x,y,.24],[.08,.038,.007],0,m.gasket)
  }
  for(let i=0;i<4;i++){
    const a=TAU*i/4
    for (const [x,y,d] of [[-.654,.072,.193],[1.315,.744,.344]]){
      const u=x+d*cos(a), v=y+d*sin(a)
      cylinder(u,v,.143,.098,.038,m.ox,12)
      cylinder(u,v,.164,.077,.022,m.copper,10)
      cylinder(u,v,.174,.048,.021,m.gasket,8)
    }
  }
  // Bridge / central machined crest.
  g.move(face)
  const centerPlate = bez([[-.817,1.178],[-.431,1.115,.431,1.115,.817,1.178],
    [.524,.604],[.24,.331],[-.24,.331],[-.524,.604]],8)
  plate(centerPlate,.246,.281,.012,m.gap,m.gap)
  plate(centerPlate.map(([x,y])=>[x*.963, .83+(y-.83)*.952]),.278,.32,.022,m.carbon,m.crown)
  line([[-.324,1.07],[.324,1.07]],.32,.011,m.gap)
  line([[-.119,1.07],[.119,1.07]],.326,.007,m.led)
  eraMark(g,.548,(u,v)=>[u,.863-v,.324])
  for(const s of [-1,1]){
    screw(s*.441,.665,.321,1,.025)
    const shellWing=bez([[.291,.407],[.55,.619],[.817,1.19],
      [1.022,1.242,1.213,1.287,1.359,1.264],[1.68,1.23,1.84,.982,1.949,.766],[1.169,.068],[1.105,-.23],[.924,-.26]],6)
    plate(mirror(shellWing,s),.244,.273,.014,m.panel,m.shine)
    line(mirror([[.821,1.169],[.559,.614],[.299,.38]],s),.277,.009,m.gap)
    line(mirror([[.247,.333],[.05,.15],[.019,.084]],s),.254,.011,m.edge)
    g.box([s*.115,-.19,.268],[.174,.094,.045],.004,m.gap)
    g.box([s*.115,-.19,.289],[.137,.067,.039],.005,m.graphite)
    g.box([s*.115,-.19,.309],[.046,.008,.003],0,m.ghost)
    if(s===1)g.box([s*.115,-.19,.309],[.008,.037,.003],0,m.ghost)
    screw(s*1.781,.851,.276,1,.035)
    screw(s*.994,-.325,.247,1,.035)
  }
  cylinder(0,.174,.273,.114,.068,m.gap,30,.011)
  cylinder(0,.174,.304,.094,.041,m.carbon,30,.012)
  // The undercut of each shoulder panel catches a narrow edge highlight.
  for(const s of [-1,1]){
    const run=bez([[.824,1.196],[1.048,1.258,1.297,1.312,1.43,1.264],
      [1.677,1.219,1.87,.99,1.959,.786]],10)
    line(mirror(run,s),.249,.014,m.gap)
    line(mirror(run,s),.255,.009,m.shine)
    line(mirror(run.slice(3,10),s),.256,.01,m.red)
    line(mirror([[.303,.464],[.478,.633],[.678,1.045]],s),.323,.012,m.shine)
    for(let i=0;i<6;i++){
      const a=.074+i*.064
      line(mirror([[a-.015,.615],[a+.011,.66]],s),.322,.013,m.gap)
    }
    line(mirror([[.048,.446],[.159,.446]],s),.322,.009,m.graphite)
  }
  const arc=[]
  for(let k=0;k<=17;k++)arc.push([.053*sin(.57+k*(TAU-1.14)/17),.174+.053*cos(.57+k*(TAU-1.14)/17)])
  line(arc,.327,.008,m.red)
  line([[0,.236],[0,.178]],.327,.008,m.red)
  const grip = bez([[1.171,.034],[1.945,.723],
    [2.111,.396,2.304,-.259,2.357,-.821],
    [2.389,-1.164,2.294,-1.44,2.038,-1.44],
    [1.891,-1.44,1.765,-1.374,1.64,-1.201],
    [1.448,-.93,1.297,-.647,1.126,-.479],
    [1.097,-.313,1.123,-.054,1.171,.034]],7)
  const inset=(p,x,y,r)=>p.map(([a,b])=>[x+(a-x)*r,y+(b-y)*r])
  const left=mirror(grip,-1), right=grip
  for(const s of [-1,1]){
    const p=s<0?left:right
    g.move(rail(s))
    plate(p,.225,.284,.02,m.gap,s<0?m.ox:m.edge,true)
    plate(inset(p,s*1.789,-.405,.97),.28,.319,.024,s<0?m.ruby:m.soft,s<0?m.scarlet:m.graphite,true)
    // Faceted rails running around the outer edge of the hand grips.
    const outer=bez([[2.051,.634],[2.213,.226,2.351,-.251,2.395,-.823],
      [2.422,-1.156,2.337,-1.382,2.193,-1.46],
      [2.421,-1.435,2.501,-1.166,2.48,-.796],
      [2.463,-.349,2.263,.463,2.091,.752]],7)
    plate(mirror(outer,s),-.21,.126,.013,s<0?m.ruby:m.edge,s<0?m.ruby:m.polymer,true)
    // Back rubber tread.
    g.move(back)
    const underside=inset(p,s*1.78,-.495,.88)
    plate(underside,-.376,-.424,.025,m.soft,m.edge,true)
    plate(inset(underside,s*1.78,-.495,.939),-.421,-.45,.018,m.rubber,m.polymer,true)
    for(let j=0;j<9;j++){
      const y=.268-j*.118
      const pA=[1.786+Math.max(0,j-3)*.034,y-.389]
      const pB=[1.964+.028*j,y-.219]
      line(mirror([pA,pB],s),-.45,.009,m.tread,6)
    }
    // Shoulders over the top edge; each trigger extends slightly farther out at the back.
    g.move([s*.5,.453,.22])
    const shoulder=bez([[.825,1.185],[.89,1.414,1.165,1.515,1.39,1.482],
      [1.629,1.45,1.835,1.238,1.84,1.091],[1.643,1.021],[.858,1.016]],7)
    plate(mirror(shoulder,s),-.121,.172,.064,m.graphite,m.crown,true)
    plate(mirror(inset(shoulder,1.31,1.26,.935),s),-.083,.185,.027,m.gasket,m.edge,true)
    g.move([s*.18,.478,-.413])
    const trigger=bez([[1.018,1.125],[1.081,1.371,1.147,1.594,1.371,1.59],
      [1.567,1.586,1.689,1.392,1.68,1.08],[1.526,.99],[1.134,1.043]],8)
    plate(mirror(trigger,s),-.096,-.417,.058,m.edge,m.soft,true)
    plate(mirror(inset(trigger,1.362,1.24,.861),s),-.404,-.449,.029,m.rubber,m.graphite,true)
    g.move([s*.5,.453,.22])
    const actuatorLine=bez([[.96,1.324],[1.185,1.525,1.59,1.475,1.771,1.207]],12)
    line(mirror(actuatorLine,s),.186,.016,m.shine)
    line(mirror(actuatorLine.map(([x,y])=>[x,y-.029]),s),.187,.009,m.red)
    // Keyed pivot of the shoulder paddle and its return spring housing.
    cylinder(s*1.287,1.176,.191,.081,.018,m.bolt,14)
    cylinder(s*1.287,1.176,.204,.05,.012,m.gap,6)
    g.move([s*.18,.478,-.413])
    cylinder(s*1.365,1.245,-.089,.137,.022,m.graphite,20)
    cylinder(s*1.365,1.245,-.07,.076,.019,m.nickel,12)
    cylinder(s*1.365,1.245,-.055,.041,.013,m.gap,6)
    line(mirror([[1.284,1.441],[1.432,1.441]],s),-.095,.011,m.red)
    for(let i=0;i<4;i++)line(mirror([[1.195,1.192+i*.057],[1.522,1.162+i*.057]],s),-.451,.008,m.tread)
  }
  // A smoked transparent-looking left fascia, complete with discrete traces and dies.
  g.move(rail(-1))
  const substrate=bez([[1.265,.012],[1.881,.56],[2.016,.175],[2.247,-.625],[2.192,-.967],
    [2.136,-1.26],[1.911,-1.222],[1.647,-.895],[1.51,-.593],[1.267,-.425]],4)
  plate(mirror(substrate,-1),.317,.329,.009,m.ox,m.red)
  const inner=[[1.311,-.053],[1.846,.45],[2.085,-.344],[1.95,-.484],[1.965,-.566],[1.808,-.688],[1.594,-.505],[1.327,-.391]]
  plate(mirror(inner,-1),.327,.338,.003,m.vin,m.foil)
  const facet=(a,b,c,ma,z=.322)=>g.tri([-a[0],a[1],z],[-b[0],b[1],z],[-c[0],c[1],z],ma)
  facet([1.621,-1.03],[1.624,-.863],[1.89,-1.28],m.scarlet)
  facet([1.7,-1.202],[1.63,-1.04],[1.978,-1.318],m.ox)
  facet([1.96,.423],[2.015,.456],[2.263,-.594],m.red)
  facet([2.245,-.615],[2.304,-.735],[2.205,-1.213],m.scarlet)
  facet([2.331,-.84],[2.241,-.91],[2.249,-1.198],m.ox)
  facet([1.303,.054],[1.45,.166],[1.296,-.237],m.ox)
  const traces=[
    [[1.307,-.164],[1.417,-.06],[1.417,.043],[1.636,.25]],
    [[1.368,-.359],[1.54,-.197],[1.54,.012],[1.785,.254]],
    [[1.389,-.408],[1.578,-.24],[1.578,-.036],[1.72,.091],[1.8,.074]],
    [[1.471,-.419],[1.632,-.266],[1.819,-.266],[1.944,-.15],[1.883,.095]],
    [[1.576,-.501],[1.576,-.443],[1.706,-.324],[1.873,-.324],[2.003,-.218]],
    [[1.651,-.598],[1.782,-.475],[1.913,-.475],[2.057,-.351]],
    [[1.729,-.823],[1.729,-.623],[1.784,-.567],[1.881,-.567]],
    [[1.85,-1.054],[1.954,-.96],[1.954,-.695],[2.124,-.553]],
    [[1.883,-1.103],[2.01,-.99],[2.01,-.766],[2.165,-.632]],
    [[1.948,-1.191],[2.066,-1.093],[2.102,-.894]],
    [[1.273,-.325],[1.492,-.539],[1.652,-.806],[1.756,-.925]]
  ]
  traces.forEach((t,i)=>{
    line(mirror(t,-1),.341,i===8||i===3?.012:.006,[m.red,m.foil,m.scarlet,m.led,m.red][i%5],6)
    const [x,y]=t.at(-1)
    cylinder(-x,y,.344,.017,.007,i%3===0?m.led:m.foil,10)
  })
  function die(x,y,s){
    g.box([-x,y,.348],[s,s,.028],0,m.core)
    g.box([-x,y,.363],[s*.82,s*.82,.016],0,m.vin)
    for(let k=0;k<5;k++){
      let q=s*(k/5-.4)
      g.box([-x+q,y+s*.513,.35],[s*.09,s*.17,.012],0,m.foil)
      g.box([-x+q,y-s*.513,.35],[s*.09,s*.17,.012],0,m.foil)
    }
    g.box([-x+s*.15,y+s*.15,.375],[s*.12,s*.12,.008],0,m.red)
  }
  die(1.755,-.11,.204);die(1.453,-.262,.131);die(1.841,-.76,.118)
  ;[[[1.245,-.383],[1.24,.009],[1.899,.595],[2.055,.137],[2.276,-.619]],
     [[1.505,-.735],[1.677,-1.021],[1.9,-1.301],[2.12,-1.323],[2.231,-1.22]],
     [[2.166,-1.112],[2.212,-.914],[2.232,-.697]],
     [[1.382,-.436],[1.499,-.551],[1.659,-.884]]].forEach((a,i)=>line(mirror(a,-1),.333,i===0?.012:.009,i===0||i===2?m.red:m.led))
  // Milled diagonal fluting with alternating polished and soft materials.
  g.move(rail(1))
  for(let k=0;k<12;k++){
    let q=k/11
    const path=bez([[1.974+.33*q,.502-1.044*q],
      [1.929+.33*q,.337-1.044*q,1.621+.44*q,.012-1.03*q,1.268+.594*q,-.242-.926*q]],7)
    line(path,.318,.018,m.gap,6)
    line(path.map(([x,y])=>[x+.006,y-.035]),.318,.011,m.tread,6)
  }
  // Raised rubber chequering on the right grip. Alternating diagonal cuts
  // crest above the grip surface, creating highlights as the controller rolls.
  for(let j=0;j<10;j++){
    const t=j/10
    for(let i=0;i<15;i++){
      const v=(i+.5*(j%2))/15
      const x=1.454+.511*v+.505*t-.146*t*v
      const y=-.248+.502*v-.905*t-.04*t*v
      const a=[x-.022,y-.017,.321],b=[x+.009,y-.012,.321],
            c=[x+.022,y+.017,.321],d=[x-.009,y+.012,.321]
      const tip=[x,y,.334]
      g.tri(a,b,tip,m.rubber);g.tri(b,c,tip,m.graphite)
      g.tri(c,d,tip,m.tread);g.tri(d,a,tip,m.rubber)
    }
  }
  const edgeRail=bez([[1.253,.007],[1.891,.575],[2.047,.176,2.19,-.274,2.265,-.754],
    [2.292,-.928,2.25,-1.222,2.122,-1.305],[1.959,-1.319],[1.812,-1.223]],8)
  line(edgeRail,.321,.024,m.graphite)
  line(edgeRail,.336,.009,m.shine)
  line(edgeRail.slice(8,15),.337,.012,m.red)
  line(edgeRail.slice(16,19),.337,.012,m.led)
  // Rear inspection hatch, conductive contacts and vents.
  g.move([.015,.025,-1])
  const hatch=bez([[-.708,.873],[-.638,.978],[.638,.978],[.708,.873],[.631,.056],[.512,-.064],[-.512,-.064],[-.631,.056]],4)
  plate(hatch,-.376,-.392,.012,m.gap)
  plate(inset(hatch,0,.42,.966),-.388,-.423,.029,m.soft,m.graphite)
  eraMark(g,.635,(u,v)=>[-u,.623-v,-.426],eraSilver)
  for(let j=-3;j<=3;j++)g.box([j*.124,.153,-.428],[.074,.04,.011],0,m.bolt)
  g.box([0,.332,-.423],[.359,.023,.012],.003,m.scarlet)
  g.move(back)
  for(let s of [-1,1]){
    for(let i=0;i<6;i++){
      const a=.887+.098*i
      g.box([s*a,.411,-.383],[.047,.41,.016],0,m.gap,[0,0,-s*.295])
    }
    screw(s*1.677,.866,-.382,-1)
    screw(s*.71,-.187,-.381,-1,.038)
    cylinder(s*1.21,.89,-.383,.143,.018,m.gap,18,.004)
    cylinder(s*1.21,.89,-.409,.117,.043,m.carbon,18,.006)
    halo(s*1.21,.89,-.432,.062,.005,m.bolt,18,4)
  }
  g.move(back)
  g.box([0,1.217,-.061],[.419,.049,.189],.021,m.gap)
  g.box([0,1.231,-.061],[.326,.03,.128],.012,m.bolt)
  g.box([0,1.245,-.061],[.297,.028,.094],.013,m.gap)
  g.box([0,1.26,-.061],[.2,.007,.019],.002,m.scarlet)
  g.cyl([0,-.36,-.059],.102,.026,m.gap,'y',30,.009)
  g.ring([0,-.373,-.059],.07,.01,m.bolt,'y',28,6)
  // Stamped charging contacts underneath the body, facing the spring pins.
  g.move(face)
  for(const x of [-.253,0,.253]){
    const y=x===0?-.356:-.368
    g.cyl([x,y,.095],.069,.051,m.edge,'y',12)
    g.cyl([x,y-.03,.095],.049,.012,m.brass,'y',12)
  }
  // Revolve a hand-cut radial section around the z axis. Each point is
  // [radius, height, normal tilt in radians, finish of its outgoing strip].
  function turn(x,y,sections,n=38){
    const rows=sections.map(([r,z,a])=>Array.from({length:n},(_,i)=>{
      const t=i*TAU/n
      return {p:[x+r*cos(t),y+r*sin(t),z],v:[cos(t)*cos(a),sin(t)*cos(a),sin(a)]}
    }))
    for(let k=0;k<rows.length-1;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n, a=rows[k][i],b=rows[k][j],c=rows[k+1][j],d=rows[k+1][i],ma=sections[k][3]
      g.tri(a.p,b.p,c.p,ma,a.v,b.v,c.v)
      g.tri(a.p,c.p,d.p,ma,a.v,c.v,d.v)
    }
  }
  function stick(x,y,r) {
    const s=x<0?-1:1, v=r/.46
    g.move(face)
    turn(x,y,[
      [r,.26,0,m.edge],[r,.294,.293,m.carbon],[r*.943,.347,1.074,m.shine],
      [r*.91,.352,1.42,m.gap],[r*.845,.352,1.54,m.polymer],
      [r*.826,.351,1.78,m.polymer],[r*.78,.322,2.056,m.edge],[r*.597,.24,2.51,m.soft]
    ])
    cylinder(x,y,.318,r*.826,.034,m.gap,38)
    // Pivot socket is revealed as the rubber cap lifts off.
    cylinder(x,y,.339,r*.475,.024,m.polymer,20)
    cylinder(x,y,.352,r*.325,.022,m.graphite,20)
    cylinder(x,y,.365,r*.273,.01,m.gap,20)
    halo(x,y,.364,r*.269,.009,m.copper,18,4)
    g.box([x,y,.373],[.136,.072,.028],.009,m.bolt)
    g.box([x,y,.387],[.077,.03,.005],0,m.gap)
    halo(x,y,.353,r*.926,.004,m.shine)
    halo(x,y,.346,r*.794,.023,m.scarlet)
    halo(x,y,.356,r*.767,.017,m.led)
    halo(x,y,.347,r*.713,.008,m.red,36,4)
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      const p=t=>[x+cos(a)*r*t,y+sin(a)*r*t]
      line([p(.501),p(i%3?.578:.633)],.339,.005,i%3?m.graphite:m.bolt,4)
    }
    g.move(s<0?[-.458,.478,1.35]:[.097,-.479,1.35])
    cylinder(x,y,.328,.299*v,.012,m.gap,36)
    cylinder(x,y,.288,.119*v,.072,m.shine,24)
    cylinder(x,y,.251,.078*v,.012,m.gap,24)
    turn(x,y,[
      [.303*v,.329,0,m.soft],[.297*v,.37,.235,m.gasket],[.26*v,.412,.818,m.soft],
      [.16*v,.452,1.17,m.graphite],[.135*v,.482,.452,m.graphite],[.129*v,.55,.1,m.soft],
      [.239*v,.572,-1.4,m.gasket],[.294*v,.589,-.764,m.rubber],[.31*v,.608,-.364,m.rubber],
      [.31*v,.675,.196,m.rubber],[.29*v,.694,1.088,m.tread],[.249*v,.702,1.6,m.rubber],
      [.216*v,.69,2.12,m.rubber],[.16*v,.68,1.749,m.rubber],[.084*v,.672,1.72,m.rubber]
    ],42)
    cylinder(x,y,.667,.085*v,.01,m.rubber,20)
    halo(x,y,.695,.279*v,.006,m.graphite,38,4)
    halo(x,y,.499,.133*v,.011,m.shine,28,4)
    for(let i=0;i<48;i++){
      const a=TAU*i/48,b=a+.049
      g.tube([[x+.31*v*cos(a),y+.31*v*sin(a),.612],[x+.31*v*cos(b),y+.31*v*sin(b),.675]],.006,m.tread,5)
    }
    // Concentric bands of rubber micro studs give the cup tactile highlights.
    for(let j=1;j<=6;j++){
      const q=j*.035
      for(let k=0;k<j*6;k++){
        const a=k/(j*6)*TAU + j*.028
        const u=x+q*v*cos(a),w=y+q*v*sin(a),z=.672+.018*Math.max(0,(q-.077)/.14)
        const vertices=[[u+.008,w,z],[u,w+.008,z],[u-.008,w,z],[u,w-.008,z]]
        for(let h=0;h<4;h++)g.tri(vertices[h],vertices[(h+1)%4],[u,w,z+.006],m.tread)
      }
    }
  }
  stick(-1.287,.724,.485)
  stick(.646,.075,.438)
  // Beveled rocker.
  g.move(face)
  const [dx,dy]=[-.654,.072]
  cylinder(dx,dy,.313,.425,.101,m.gap,38,.018)
  halo(dx,dy,.329,.403,.016,m.carbon,36)
  for(let i=0;i<4;i++){
    const a=TAU*i/4
    cylinder(dx+.231*cos(a),dy+.231*sin(a),.365,.076,.019,m.graphite,14)
    cylinder(dx+.231*cos(a),dy+.231*sin(a),.378,.053,.011,m.copper,10)
  }
  cylinder(dx,dy,.37,.085,.026,m.polymer,20)
  halo(dx,dy,.365,.354,.006,m.shine,32,4)
  g.move([-.074,-.478,1.257])
  const rocker=[]
  for(let k=0;k<4;k++) {
    const t=k*PI/2
    for(const [u,v] of [[.347,-.094],[.347,.094],[.327,.113],[.145,.113],[.113,.145],[.113,.327]])
      rocker.push([dx+u*cos(t)-v*sin(t),dy+u*sin(t)+v*cos(t)])
    const arrow=(a,b)=>[dx+a*cos(t)-b*sin(t),dy+a*sin(t)+b*cos(t)]
    line([arrow(.238,-.044),arrow(.292,0),arrow(.238,.044)],.511,.009,m.ghost,5)
  }
  plate(rocker,.35,.491,.023,m.shine,m.edge)
  plate(inset(rocker,dx,dy,.97),.489,.509,.012,m.graphite,m.crown)
  // Abstract face glyphs, positioned in a diamond on a central black surround.
  const [cx,cy]=[1.315,.744]
  for(let k=0;k<4;k++){
    const t=k*PI/2, x=cx+.344*cos(t), y=cy+.344*sin(t)
    g.move(face)
    cylinder(x,y,.299,.205,.079,m.gap,26,.009)
    halo(x,y,.329,.192,.011,m.carbon,22,4)
    cylinder(x,y,.341,.108,.014,m.carbon,18)
    cylinder(x,y,.353,.062,.012,m.bolt,16)
    g.move([.464+.178*cos(t),.288+.187*sin(t),1.289+.05*sin(t)])
    cylinder(x,y,.401,.177,.184,m.key,32,.03)
    cylinder(x,y,.484,.147,.024,m.carbon,26,.009)
    halo(x,y,.466,.169,.007,m.shine,26,4)
    cylinder(x,y,.311,.106,.042,m.copper,14)
    const glyph=p=>line(p.map(([a,b])=>[a+x,b+y]),.498,.011,m.ivory,6)
    if(k===0)halo(x,y,.498,.083,.011,m.ivory,24,5)
    if(k===1)glyph([[0,.092],[-.085,-.066],[.085,-.066],[0,.092]])
    if(k===2)glyph([[0,.096],[.09,0],[0,-.096],[-.09,0],[0,.096]])
    if(k===3){
      glyph([[-.067,-.067],[.067,.067]])
      glyph([[-.067,.067],[.067,-.067]])
    }
  }
  g.move([0,0,0])
}


return {gamepad};
})();
const {mouse}=(()=>{
// Erashu gaming mouse, resting on the XZ plane. Wheel towards -Z.
function mouse(g) {
  const coat={color:'#32343e',metal:.35,rough:.34}
  const key={color:'#3a3c45',metal:.32,rough:.31}
  const frame={color:'#16161a',metal:.54,rough:.23}
  const satin={color:'#646673',metal:.76,rough:.27}
  const grip={color:'#0f1013',metal:.08,rough:.75}
  const rib={color:'#323238',metal:.12,rough:.51}
  const glossy={color:'#0b0a0d',metal:.62,rough:.17}
  const cut={color:'#060507',metal:.05,rough:.92}
  const led={color:'#ff2216',metal:.14,rough:.28,glow:.96}
  const red={color:'#ce0f0b',metal:.3,rough:.26,glow:.54}
  const gold={color:'#efad5c',metal:.81,rough:.25}
  const clamp=t=>Math.max(0,Math.min(1,t))
  const mix=(a,b,t)=>a+(b-a)*t
  const sub=(p,q)=>p.map((x,i)=>x-q[i])
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
  const unit=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)}
  const line=(n,a,b)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
  const surf=(xs,zs,fn,m,flip=false)=>{
    let prev
    for (let j=0;j<zs.length;j++) {
      const z=zs[j]
      const row=xs.map(x=>{
        const h=.00011,p=fn(x,z)
        const dx=sub(fn(x+h,z),fn(x-h,z)),dz=sub(fn(x,z+h),fn(x,z-h))
        return [p,unit(flip?cross(dx,dz):cross(dz,dx))]
      })
      if(j)for (let k=1;k<row.length;k++){
        const a=prev[k-1],b=row[k-1],c=row[k],d=prev[k]
        const mat=typeof m==='function'?m((xs[k]+xs[k-1])/2,(zs[j]+zs[j-1])/2):m
        g.tri(a[0],b[0],c[0],mat,a[1],b[1],c[1])
        g.tri(a[0],c[0],d[0],mat,a[1],c[1],d[1])
      }
      prev=row
    }
  }
  // Each station defines half breadth, spine height and shoulder height.
  const stations=[
    [-.775,0,.218,.218],[-.77,.16,.235,.219],[-.75,.323,.253,.203],
    [-.716,.39,.268,.199],[-.65,.423,.289,.208],[-.49,.422,.356,.25],
    [-.29,.408,.447,.306],[-.08,.407,.532,.361],[.155,.449,.599,.397],
    [.262,.466,.61,.399],[.417,.465,.586,.369],[.553,.424,.512,.316],
    [.657,.347,.414,.256],[.716,.261,.343,.215],[.759,.144,.268,.183],
    [.775,0,.173,.173]
  ]
  function section(z) {
    let i=1
    while (i<stations.length-1 && stations[i][0]<z)i++
    const a=stations[i-1],b=stations[i],l=stations[Math.max(0,i-2)],r=stations[Math.min(stations.length-1,i+1)]
    const d=b[0]-a[0],t=clamp((z-a[0])/d)
    return [1,2,3].map(k=>mix(a[k],b[k],t*t*(3-2*t))+d*t*(1-t)*((1-t)*(b[k]-l[k])/(b[0]-l[0])-t*(r[k]-a[k])/(r[0]-a[0])))
  }
  const levels=[]
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1][0],b=stations[i][0]
    levels.push(...line(Math.max(2,Math.ceil((b-a)/.064)),a,b).slice(0,-1))
  }
  levels.push(.775)
  const top=(u,z,y=0)=>{
    const [r,h,e]=section(z),w=u*u
    const split=clamp((.025-z)*10)*clamp((z+.775)*80), channel=Math.exp(-w*75)
    return [r*u,h-(h-e)*(.62*w+.38*w*w*w)-.022*channel*split+y,z]
  }
  const flank=(s,v,z,lift=0)=>{
    const [r,h,e]=section(z)
    const shoulder=.047*Math.sin(Math.PI*v)-.057*v
    const thumb=s<0?.078*Math.exp(-((z+.06)**2)/.068)*Math.sin(Math.PI*v):0
    return [s*(r*(1+shoulder-thumb)+lift),mix(e,.016,v),z]
  }
  const nickel={color:'#aaaab0',metal:.88,rough:.26}
  const copper={color:'#cb6932',metal:.85,rough:.23}
  const board={color:'#154549',metal:.46,rough:.43}
  const pcbEdge={color:'#3d7571',metal:.65,rough:.31}
  const lens={color:'#92090a',metal:.46,rough:.13,glow:.36}
  const glass={color:'#321922',metal:.75,rough:.16}
  const teflon={color:'#c7c7d1',metal:.07,rough:.36}
  const signs=[-1,1],tau=2*Math.PI
  const soft=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
  const plate=(x,y,z,w,h,d,m,rot)=>g.box([x,y,z],[w,h,d],0,m,rot)
  const contour=(path,r,m)=>g.tube(path,r,m,5)
  function facets(pts,y,h,lid,wall){
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length]
      const p=[a[0],y,a[1]],q=[b[0],y,b[1]],r=[a[0],y+h,a[1]],t=[b[0],y+h,b[1]]
      g.tri(p,q,t,wall);g.tri(t,r,p,wall)
      g.tri([0,y,0],p,q,lid);g.tri([0,y+h,0],t,r,lid)
    }
  }

  // Lower carriage. The tapered light pipe is split at the USB port.
  g.move([0,-.27,.015])
  for(const s of signs){
    surf([.764,.797,.817,.856,.891,.955,1],levels,(v,z)=>flank(s,v,z),
       v=>v<.797?red:v<.817?glossy:v<.856?satin:v<.891?frame:grip,s<0)
    contour(levels.slice(3).map(z=>flank(s,.779,z,.002)),.0083,led)
    surf([0,.87,.935,1],levels,(u,z)=>{
      const [x,y]=flank(s,.764,z)
      return [x*u,.055+(y-.055)*clamp((u-.87)/.065),z]
    },u=>u>.92?frame:cut)
  }
  surf([-1,1],levels,(u,z)=>[u*section(z)[0]*.943,.016,z],frame,true)
  for(const z of [-.58,.57]){
    g.box([0,.011,z],[.583,.013,.171],.0045,grip)
    g.box([0,.004,z],[.535,.008,.123],.004,teflon)
  }
  for(const s of signs){
    g.cyl([.082*s,.014,.361],.032,.012,gold,'y',12)
    for(const z of [-.5,.43]){
      g.cyl([s*.279,.068,z],.035,.047,satin,'y',12)
      g.cyl([s*.279,.090,z],.018,.009,cut,'y',8)
      g.cyl([s*.279,.015,z],.027,.008,grip,'y',10)
      g.cyl([s*.279,.011,z],.014,.007,glossy,'y',6)
    }
  }
  for(const [r,y,m] of [[.123,.013,cut],[.096,.011,satin],[.081,.009,glass],[.042,.007,lens],[.016,.006,red]]){
    g.cyl([0,y,.081],r,.005,m,'y',24)
  }
  // Overlapping spiral charging windings on a ferrite backer.
  g.cyl([0,.058,.077],.246,.009,frame,'y',32)
  contour(line(136,0,tau*4.75).map(a=>{
    const r=.115+a*.004
    return [r*Math.cos(a),.066,.077+r*Math.sin(a)]
  }),.0075,copper)
  for(const s of signs){
    g.tube([[s*.082,.062,.361],[s*.082,.062,.329],[s*.05,.062,.297],[s*.05,.062,.282]],.006,gold,4)
    plate(.003+s*.176,.014,.076,.009,.009,.068,satin)
  }
  g.box([0,.015,-.272],[.093,.013,.196],.006,cut)
  g.box([0,.009,-.246],[.068,.011,.094],.005,satin)
  for(let i=0;i<4;i++)plate(0,.003,-.273+i*.018,.042,.004,.007,frame)
  plate(0,.007,-.326,.042,.003,.013,red)
  for(let i=0;i<18;i++)plate(-.208+i*.008,.015,.268,.003+(i%3)*.001,.005,.044,satin)
  for(let i=0;i<4;i++)plate(.131,.015,.231+i*.017,.084+i*.009,.005,.007,satin)
  // Removable sensor lens and shroud between the plate and the board.
  g.move([0,-.117,.063])
  g.cyl([0,.066,.081],.108,.028,glossy,'y',20)
  g.cyl([0,.071,.081],.076,.039,glass,'y',20)
  g.cyl([0,.071,.081],.047,.045,lens,'y',18)
  g.ring([0,.092,.081],.06,.004,nickel,'y',16,4)

  // Rigid circuit assembly. Its bevelled ground edge, paired traces, vias,
  // sockets, optical module and encoder are visible through the stack.
  g.move([0,.077,-.043])
  facets([[-.225,-.677],[.225,-.677],[.33,-.573],[.33,.42],[.2,.549],[-.2,.549],[-.33,.42],[-.33,-.573]],.092,.022,board,pcbEdge)
  for(const s of signs){
    for(const z of [-.5,.426]){
      g.cyl([s*.279,.116,z],.032,.007,gold,'y',12)
      g.cyl([s*.279,.12,z],.019,.007,glossy,'y',8)
    }
    for(let i=0;i<4;i++){
      const x=.153+.026*i
      const path=[[.077,.013+.023*i],[x-.044,.013+.023*i],[x,-.031+.023*i],[x,-.211-.017*i],[.191+.026*i,-.249-.017*i],[.191+.026*i,-.381]]
      g.tube(path.map(([x,z])=>[s*x,.114,z]),.0043,i%2?copper:gold,4)
      g.tube([[s*.077,.114,.103+.018*i],[s*(x-.037),.114,.103+.018*i],[s*x,.114,.14+.018*i],[s*x,.114,.351+i*.024]],.004,i%2?gold:pcbEdge,4)
      g.cyl([s*x,.115,.351+i*.024],.011,.006,gold,'y',8)
    }
    for(let i=0;i<8;i++){
      plate(s*.094,.123,.009+i*.019,.034,.012,.009,nickel)
      plate(s*.306,.116,-.229+i*.029,.022,.008,.015,gold)
    }
    for(const z of [-.278,-.213,-.148,.113,.168]){
      plate(s*.272,.126,z,.035,.023,.045,nickel)
      plate(s*.272,.127,z,.036,.026,.026,frame)
    }
    // Switch plungers rise toward the underside of each primary key.
    g.move([s*.074,.245,-.129])
    plate(s*.201,.154,-.458,.121,.078,.231,grip)
    plate(s*.201,.193,-.458,.126,.019,.236,satin)
    plate(s*.201,.209,-.458,.12,.018,.23,frame)
    plate(s*.201,.231,-.501,.067,.051,.057,red)
    for(const z of [-.54,-.452,-.379])plate(s*.201,.109,z,.028,.037,.014,gold)
    g.move([0,.077,-.043])
    plate(s*.077,.256,-.404,.017,.284,.086,grip)
    plate(s*.081,.225,-.404,.027,.189,.089,frame)
    plate(s*.095,.225,-.404,.003,.152,.012,copper)
    g.cyl([s*.076,.394,-.404],.041,.019,frame,'x',16)
    g.cyl([s*.076,.394,-.404],.027,.020,copper,'x',14)
    g.cyl([s*.076,.394,-.404],.019,.021,cut,'x',12)
  }
  for(let i=0;i<7;i++){
    plate(-.0675+i*.0225,.123,-.198,.012,.015,.033,nickel)
    plate(-.0675+i*.0225,.123,-.088,.012,.015,.033,nickel)
  }
  plate(0,.134,-.143,.18,.035,.096,frame)
  plate(.057,.153,-.143,.018,.005,.058,pcbEdge)
  for(let i=0;i<3;i++){
    plate(0,.132,-.581+i*.027,.107,.034,.017,nickel)
    plate(0,.132,-.581+i*.027,.077,.036,.019,frame)
  }
  plate(0,.141,.08,.166,.058,.196,frame)
  plate(0,.17,.08,.119,.008,.134,glass)
  eraMark(g,.088,(u,v)=>[u,.176,.08+v],eraSilver)
  // USB-C shell and tongue, with the front-facing aperture left dark.
  g.box([0,.138,-.711],[.155,.079,.123],.017,satin)
  g.box([0,.138,-.776],[.128,.055,.016],.008,cut)
  plate(0,.138,-.784,.096,.01,.004,copper)

  // Foil-wrapped pouch cell, two retention tabs and insulated power leads.
  g.move([0,.36,.173])
  g.box([0,.203,.363],[.438,.139,.327],.018,nickel)
  g.box([0,.203,.351],[.454,.148,.24],.012,frame)
  for(const x of [-.156,.156]){
    plate(x,.278,.353,.027,.004,.236,grip)
    plate(x,.28,.365,.01,.003,.102,satin)
  }
  plate(0,.205,.206,.402,.123,.031,copper)
  for(let i=0;i<5;i++)plate(-.059,.279,.304+i*.022,.106-i*.014,.004,.007,teflon)
  eraMark(g,.105,(u,v)=>[.071+u,.282,.35+v])
  for(const s of signs){
    contour([[.14+s*.014,.209,.206],[.14+s*.014,.205,.162],[.183+s*.014,.18,.136],[.245+s*.014,.142,.136],[.254+s*.014,.128,.091]],.009,s<0?grip:red)
  }
  // The flank shells unclip laterally. Return flanges give each edge
  // thickness even when the viewer is inverted in inspection mode.
  for(const s of signs){
    g.move([s*.346,.208,.048])
    surf([0,.029,.052,.084,.16,.29,.48,.625,.713,.764],levels,
      (v,z)=>flank(s,v,z),(v,z)=>v<.029?satin:v<.052?cut:v<.084?frame:v>.713?glossy:z<-.55||z>.57?glossy:grip,s<0)
    surf([0,.12,.88,1],levels,(v,z)=>{
      const [x,y]=flank(s,clamp((v-.12)/.76)*.764,z)
      return [x*(v>.01&&v<.99?.933:1),y,z]
    },frame)
    contour(levels.slice(1,-1).map(z=>flank(s,.045,z,.001)),.0046,cut)
    for(let j=0;j<17;j++){
      const z=-.464+j*.056
      contour(line(3,0,1).map(t=>flank(s,.685-(s<0?.24:.49)*t,z+.097*t,.001)),.0075,rib)
    }
    contour(line(13,.514,.775).map(z=>flank(s,.225,z,.001)),.005,red)
    // Rear accent wraps around the tail without covering the charging contact.
    contour(line(12,.549,.775).map(z=>flank(s,.291,z,.002)),.009,satin)
    for(const z of [-.302,.313]) {
      const [x,y]=flank(s,.416,z)
      plate(x*.92,y,z,.04,.07,.035,satin)
    }
  }
  for(const z of [-.254,-.023]){
    g.move([-.44,.355,z<-.15?-.087:.036])
    const [x,y]=flank(-1,.258,z), pitch=z<-.15?-.21:-.155
    g.box([x-.017,y,z],[.052,.067,.207],.011,frame,[pitch,z<-.15?.136:-.036,0])
    g.box([x-.046,y+.002,z],[.011,.037,.156],.004,satin,[pitch,z<-.15?.136:-.036,0])
    if(z<-.15)plate(x-.052,y+.003,z,.003,.014,.069,red,[pitch,0,0])
  }

  // Twin click plates and the curved palm rest are independent molded
  // shells. A shared analytic seam stops them separating when undisturbed.
  function cover(xs,zs,skin,finish){
    const inside=(u,v)=>{const [x,y,z]=skin(u,v);return [x*.994,y-.019,z*.994]}
    surf(xs,zs,skin,finish)
    surf(xs,zs,inside,frame,true)
    for(const u of [xs[0],xs.at(-1)]) {
      surf([0,1],zs,(d,v)=>d>.5?inside(u,v):skin(u,v),satin)
    }
    for(const v of [zs[0],zs.at(-1)]) {
      surf(xs,[0,1],(u,d)=>d>.5?inside(u,v):skin(u,v),frame)
    }
  }
  const gap=z=>.021 + .181*soft(-.623,-.552,z)*soft(-.174,-.246,z)+.121*soft(-.215,-.171,z)*soft(-.022,-.057,z)
  const seam=u=>.024-.119*u*u
  const click=(s,t,v)=>{
    const u=gap(v)+(1-gap(v))*t,z=v-.119*u*u*soft(-.164,.024,v)
    const trough=.018*Math.sin(Math.PI*t)**2*soft(-.773,-.665,z)*soft(-.081,-.421,z)
    return top(s*u,z,-trough-.007*(1-soft(.0,.043,t))-.005*soft(.968,1,t))
  }
  const frontZ=[-.775,-.770,-.753,-.718,-.667,-.623,-.602,-.58,-.552,-.491,-.418,-.359,-.301,-.246,-.227,-.208,-.189,-.171,-.144,-.11,-.073,-.048,-.02,.003,.024]
  for(const s of signs){
    g.move([s*.27,.791,-.186])
    cover([0,.026,.058,.123,.238,.411,.568,.719,.814,.889,.953,.982,1],frontZ,
      (t,v)=>click(s,t,v),t=>t<.026?frame:t>.982?satin:t>.9?coat:key)
    contour(frontZ.slice(3,-2).map(z=>click(s,.893,z)),.0052,cut)
    contour(frontZ.slice(5,-3).map(z=>click(s,.913,z)),.0036,satin)
    contour(frontZ.slice(6,16).map(z=>click(s,.033,z)),.0033,red)
    const [x,y,z]=click(s,.35,-.501)
    plate(x,y-.03,z,.055,.03,.05,frame)
  }
  g.move([0,.865,.34])
  const palm=(u,v)=>{
    const z=v+(seam(u)-.024)*(1-soft(.024,.36,v))
    return top(u,z,-.006*soft(.968,1,Math.abs(u)))
  }
  const palmZ=[.024,.041,.084,.137,.191,.257,.326,.399,.465,.521,.561,.611,.657,.686,.716,.745,.759,.769,.775]
  const half=[.144,.308,.474,.617,.722,.798,.833,.859,.918,.959,.982,1]
  cover([...half.map(x=>-x).reverse(),0,...half],palmZ,palm,u=>Math.abs(u)>.982?satin:Math.abs(u)>.859?frame:coat)
  eraMark(g,.38,(u,v)=>{const z=.406+v;return top(u/section(z)[0],z,.0036)},eraRed,true)
  for(const s of signs){
    contour(line(16,0,1).map(t=>palm(s*t,.024)),.0063,cut)
    const shoulder=(v,k)=>palm(s*(.845+k-.195*soft(.405,.763,v)),v)
    contour(palmZ.slice(0,-1).map(v=>shoulder(v,0)),.0082,glossy)
    contour(palmZ.slice(1,-1).map(v=>shoulder(v,.024)),.0056,satin)
    contour(palmZ.slice(9,-1).map(v=>shoulder(v,.004)),.005,led)
    for(let i=0;i<6;i++){
      const z=.44+i*.031
      contour(line(4,0,1).map(t=>palm(s*(.87+.089*t),z+.033*t)),.008,cut)
    }
  }
  g.move([0,.46,-.083])
  surf([-1,1],frontZ.slice(0,8),(u,z)=>top(u*(gap(z)+.024),z,-.014),cut)
  surf([-1,1],frontZ.slice(14),(u,z)=>top(u*(gap(z)+.024),z,-.017),cut)
  for(const s of signs){
    plate(.074*s,.306,-.394,.018,.046,.417,frame)
    plate(.074*s,.331,-.394,.011,.006,.382,satin)
    plate(.074*s,.293,-.339,.011,.023,.064,copper)
    plate(.074*s,.298,-.486,.011,.029,.027,nickel)
    contour(frontZ.slice(6,16).map(z=>top(s*gap(z),z,-.017)),.011,glossy)
    // Sculpted bezel shields the axle bearings below the wheel rim.
    const zRim=line(16,-.545,-.238)
    const bezel=(u,z)=>{
      const k=Math.max(0,1-((z+.404)/.156)**2)
      const x=.06+.044*u
      const h=top(s*x/section(z)[0],z,-.021)[1]
      return [s*x,h+(.074-.015*u)*k*k,z]
    }
    surf([0,.09,.23,.63,.88,1],zRim,bezel,u=>u<.09?red:u<.23?satin:u<.88?frame:cut)
    for(const u of [0,1])surf([0,1],zRim,(v,z)=>{
      const [x,y]=bezel(u,z)
      return [x,mix(y,.297,v),z]
    },grip)
    for(const z of [-.545,-.238])surf([0,1],[0,1],(u,v)=>{
      const [x,y]=bezel(u,z)
      return [x,mix(y,.297,v),z]
    },grip)
    plate(s*.053,.394,-.126,.018,.161,.074,frame,[-.135,0,0])
  }
  g.box([0,.501,-.116],[.107,.032,.1],.008,frame,[-.38,0,0])
  g.box([0,.515,-.123],[.051,.006,.011],.002,led,[-.38,0,0])
  // WHEEL_START
  g.move([0,.695,-.25])
  // A machined, hollow scroll barrel with an illuminated inner race.
  const wheel=[0,.394,-.404]
  const spin=(x,r,a)=>[x,wheel[1]+r*Math.cos(a),wheel[2]+r*Math.sin(a)]
  const steps=line(32,0,tau)
  for(const s of signs){
    const lathe=[
      [0,.138,grip],[.036,.138,grip],[.041,.135,rib],[.044,.129,grip],
      [.044,.125,frame],[.05,.125,satin],[.052,.12,led],[.052,.112,led],
      [.049,.109,copper],[.049,.102,frame],[.045,.097,satin],[0,.097,glossy]
    ]
    for(let j=1;j<lathe.length;j++){
      const [x,y]=lathe[j-1],[u,v,m]=lathe[j]
      surf([0,1],steps,(k,a)=>spin(s*mix(x,u,k),mix(y,v,k),a),m)
    }
    for(let i=0;i<5;i++){
      const a=tau*i/5
      const [x,y,z]=spin(.032*s,.066,a)
      plate(x,y,z,.023,.081,.016,satin,[a,0,0])
    }
    g.cyl(spin(.046*s,0,0),.038,.02,copper,'x',16)
    g.cyl(spin(.058*s,0,0),.027,.006,frame,'x',12)
  }
  for(let i=0;i<27;i++){
    const a=tau*i/27
    for(const s of signs){
      const [x,y,z]=spin(.018*s,.138,a)
      plate(x,y,z,.041,.007,.012,i===0?red:rib,[a,0,0])
    }
  }
  g.cyl(wheel,.032,.096,frame,'x',16)
  g.cyl(wheel,.016,.17,nickel,'x',8)
  // WHEEL_END
  g.move([0,0,0])
}

return {mouse};
})();
const {headset}=(()=>{
// Wireless over-ear headset. Y up, ear cups face ±X. At X=Z=0 the
// inner headband rests on the dock at Y=2.51. The local offsets are
// independent of the lift off the dock and follow the assembly axes.
function headset(g) {
 const {tri,cyl,tube}=g,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
 const mat=(color,metal,rough,glow=0)=>({color,metal,rough,glow});
 const carbon=mat('23242c',.52,.32),graphite=mat('31313a',.69,.26),
   velvet=mat('29282c',.08,.81),leather=mat('333139',.07,.52),
   rubber=mat('131319',.18,.59),voids=mat('09080d',.1,.76),
   steel=mat('787481',.91,.23),alloy=mat('464652',.87,.24),
   inset=mat('731716',.64,.32),crimson=mat('c82119',.42,.25,.32),
   red=mat('ff2515',.31,.19,.92),gold=mat('ebac66',.92,.22),
   enamel=mat('101116',.57,.21),thread=mat('bc6455',.06,.71),
   copper=mat('dc7038',.91,.26),bronze=mat('8b3720',.69,.35),
   ceramic=mat('acabb2',.82,.26),weave=mat('3a3941',.2,.54);
 function quad(a,b,c,d,m) {
   tri(a[0],b[0],c[0],m,a[1],b[1],c[1]);
   tri(a[0],c[0],d[0],m,a[1],c[1],d[1]);
 }
 function bridge(a,b,m) {
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],b[i],b[j],a[j],m)}
 }
 const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 // Rounded rectangular section transported along the elliptical metal arch.
 const point=(a,r,z)=>[(.91+r)*sin(a),1.274+(1.414+r)*cos(a),z];
 function ribbon(a0,a1,inner,outer,half,b,m,n,trim) {
   let prev;
   for(let i=0;i<=n;i++){
     const a=a0+(a1-a0)*i/n;
     const edge=[0,1,2,3].flatMap(k=>list(3,j=>{
       const t=(k+.5*j)*pi/2,nr=cos(t),nz=sin(t);
       const r=k===0||k===3?outer-b:inner+b;
       const z=k<2?half-b:b-half;
       return [point(a,r+nr*b,z+nz*b),[sin(a)*nr,cos(a)*nr,nz]];
     }));
     if(prev)bridge(prev,edge,m);
     if(!i||i===n){
       const c=point(a,(inner+outer)/2,0),s=i?1:-1,N=[s*cos(a),-s*sin(a),0];
       for(let j=0;j<edge.length;j++)tri(c,edge[j][0],edge[(j+1)%edge.length][0],m,N,N,N);
     }
     prev=edge;
   }
   if(trim)for(const d of [-1,1])tube(list(n+1,i=>point(a0+(a1-a0)*i/n,(inner+outer)/2,d*half)),.009,trim,5);
 }
 // A tension spring nests in the stitched spine. Each group lifts
 // separately, keeping the padded suspension below the metal spring.
 g.move([0,.193,0]);
 ribbon(-1.47,1.47,-.039,.037,.141,.015,alloy,42,steel);
 g.move([0,.407,-.02]);
 ribbon(-1.13,1.13,-.068,.092,.196,.038,carbon,36,crimson);
 eraMark(g,.314,(u,v)=>point(u,.095,v),eraSilver,true);
 for(const d of [-1,1]){
   tube(list(29,i=>point(-.98+i*1.96/28,.092,d*.131)),.006,rubber,4);
   for(let i=0;i<28;i++){
     const a=(i-14)*.068;
     tube([point(a,.095,d*.131),point(a+.044,.095,d*.131)],.0065,thread,3)
   }
 }
 g.move([0,0,0]);
 ribbon(-.98,.98,-.178,-.045,.175,.045,leather,28);
 for(const z of [-.174,.174])tube(list(27,i=>point(-.961+i*1.922/26,-.115,z)),.006,velvet,4)
 for(const z of [-.076,0,.076])cyl([0,2.516,z],.024,.014,gold,'y',12);
 for(const s of [-1,1]){
   // Telescoping assembly, locking ferrule and graduation notches.
   g.move([s*.122,.292,-.013]);
   ribbon(s*1.03,s*1.18,-.082,.098,.202,.021,graphite,4);
   ribbon(s*1.107,s*1.13,-.084,.102,.205,.012,crimson,2);
   for(const d of [-1,1]){
     const [x,y,z]=point(s*1.067,.006,d*.204);
     cyl([x,y,z],.036,.01,steel,'z',12);
     cyl([x,y,z+d*.006],.019,.004,voids,'z',6)
   }
   g.move([0,.11,0]);
   ribbon(s*1.39,s*1.527,-.062,.071,.181,.018,carbon,4);
   g.move([0,.193,0]);
   for(let j=0;j<4;j++){
     const a=s*(1.235+j*.039);
     tube([point(a,.037,j%2?.025:-.053),point(a,.037,.104)],.006,j===0?red:rubber,4);
   }
   // Cushions, acoustic baffle, brushed chamfer and recessed light pipe
   // are separate profiles. Each ring is elliptical and tilted forward.
   const cy=.674,lean=.096,u=cos(lean),v=sin(lean),b=.874;
   function map(x,y,z){return [s*x,cy+u*y-v*z,v*y+u*z]}
   function radial(x,y,z){return [s*x,u*y-v*z,v*y+u*z]}
   const move=(x,y=0,z=0)=>g.move([s*x,y,z]);
   function surface(profile,n=40,soft=false) {
     let prev;
     for(const [x,r,angle,m] of profile) {
       const ring=list(n,j=>{
         const a=tau*j/n,t=angle*pi/180;
         // Compressed folds on the leather stop at the molded backing.
         const crease=soft?Math.max(0,(.537-x)*4.7)*(.75*sin(21*a+15*x)+sin(17*a-6*x)+.4*sin(11*a+2*x)):0;
         const R=r+crease*.0043,T=t+crease*.109;
         return [map(x+.005*crease,R*cos(a),R*b*sin(a)),radial(cos(T),sin(T)*cos(a),sin(T)*sin(a)/b)];
       });
       if(prev)bridge(prev,ring,m);prev=ring;
     }
   }
   const polar=(x,r,a)=>map(x,r*cos(a),r*b*sin(a));
   function trace(x,r,a0,a1,width,m,n){
     tube(list(n+1,i=>polar(x,r,a0+(a1-a0)*i/n)),width,m,5)
   }
   // Keep the bearing shell on its pivots. The axial stack clears a
   // 0.43-radius bore instead of sliding through a closed ear cup.
   move(0);
   surface([[.542,0,180],[.542,.364,180,voids],[.531,.4,180,rubber],[.554,.571,180,rubber],
     [.563,.616,137,carbon],[.583,.649,114,graphite],[.609,.662,90,alloy],
     [.628,.662,90,alloy],[.638,.652,43,steel],[.641,.652,90,rubber],[.659,.652,90,voids],
     [.666,.664,144,carbon],[.681,.674,90,alloy],[.759,.674,90,carbon],[.783,.67,74,carbon],
     [.797,.664,70,inset],[.818,.65,56,graphite],[.913,.572,47,graphite],
     [.938,.542,43,alloy],[.95,.522,30,carbon],[.955,.498,0,carbon],[.955,.477,0,steel],
     [.948,.467,-47,voids],[.94,.451,-49,voids],[.936,.43,-64,alloy],
     [.61,.43,-90,rubber],[.584,.412,-22,alloy],[.584,.39,0,steel],
     [.573,.376,0,carbon],[.573,0,0,enamel]]);
   trace(.884,.597,-1.54,1.54,.0075,steel,18);
   for(let j=0;j<15;j++){
     const a=2.71+j*.061;
     tube([polar(.822,.654,a),polar(.884,.602,a)],.009,voids,4)
   }
   for(let i=0;i<6;i++){
     const a=tau*(i+.5)/6;
     cyl(polar(.956,.493,a),.021,.007,voids,'x',10);
     cyl(polar(.96,.493,a),.012,.004,alloy,'x',6);
   }
   // The acoustic cloth behind each cushion carries a discreet L/R.
   for(let j=-7;j<=7;j++){
     const f=j*.042,l=Math.sqrt(.105-f*f)*b;
     tube([map(.54,f,-l),map(.54,f,l)],.004,carbon,3)
   }
   const mark=s<0?[[-.07,.09],[-.07,-.09],[.062,-.09]]:[[-.068,-.09],[-.068,.09],[.026,.09],[.065,.068],[.065,.025],[.026,.001],[-.068,.001],[.006,.001],[.069,-.09]];
   tube(mark.map(([z,y])=>map(.53,y,s*z)),.012,weave,5);
   move(-.211,.037,.005);
   surface([[.548,.394,-113],[.492,.369,-90,voids],[.398,.377,-126,rubber],
     [.348,.418,-145,velvet],[.329,.471,180,leather],[.326,.534,178,leather],
     [.341,.589,150,leather],[.38,.627,124,leather],[.43,.639,99,leather],
     [.467,.642,90,velvet],[.483,.64,90,rubber],[.493,.637,77,leather],
     [.529,.617,46,velvet],[.571,.56,0,rubber],
     [.571,.416,0,rubber],[.548,.394,-113,voids]],56,true);
   trace(.459,.642,0,tau,.005,graphite,42);
   for(let i=0;i<40;i++){
     const a=tau*i/40;
     tube([polar(.472,.642,a),polar(.474,.642,a+.09)],.0047,weave,3)
   }
   // Tensioned diaphragm, anodized surround and wound copper voice coil.
   move(.324,-.029,-s*.045);
   surface([[.601,0,180],[.601,.387,180,carbon],[.611,.408,124,alloy],[.652,.408,90,bronze],
     [.662,.393,40,copper],[.662,.353,0,alloy],[.647,.339,8,rubber],[.662,.297,37,steel],
     [.637,.273,-35,alloy],[.628,.247,-30,carbon],[.67,.153,22,ceramic],
     [.67,.133,0,bronze],[.71,.099,42,steel],[.72,0,0,alloy]],32);
   for(let i=0;i<24;i++){
     const a=i*tau/24;
     tri(polar(.673,.154,a),polar(.631,.246,a+.049),polar(.631,.246,a+.092),alloy);
   }
   for(let i=0;i<4;i++){
     surface([[.669+i*.021,.145,180],[.67+i*.021,.164,105,bronze],
       [.686+i*.021,.164,80,copper],[.688+i*.021,.143,0,bronze]],24)
   }
   // Magnet, return yoke, radial vents and gold terminals.
   move(.665,-.061,-s*.105);
   surface([[.766,0,180],[.766,.273,180,graphite],[.784,.29,119,steel],
     [.791,.398,180,alloy],[.835,.398,90,carbon],[.847,.384,40,steel],
     [.847,.319,0,bronze],[.835,.302,0,enamel],[.835,.223,0,carbon],
     [.886,.22,90,alloy],[.895,.209,33,steel],[.895,.177,0,graphite],
     [.889,.155,-32,enamel],[.889,0,0,rubber]],32);
   surface([[.769,.24,180],[.761,.23,214,alloy],[.761,.204,180,steel],[.768,.192,131,bronze]],24);
   cyl(map(.763,0,0),.117,.009,enamel,'x',24);
   cyl(map(.758,0,0),.052,.004,copper,'x',16);
   for(let i=0;i<16;i++){
     const a=i*tau/16;
     tube([polar(.84,.252,a),polar(.84,.298,a+.05)],.013,alloy,3);
     tube([polar(.849,.337,a),polar(.849,.374,a+.07)],.012,voids,3)
   }
   for(const d of [-1,1])cyl(map(.894,.065,d*.062),.026,.021,gold,'x',10)
   // Removable lamp bezel, fluted alloy edge, grille and enamel badge.
   move(1.025,-.092,-s*.17);
   surface([[.929,0,180],[.929,.406,180,carbon],[.94,.431,45,crimson],[.959,.421,48,red],
     [.973,.411,40,red],[.981,.398,30,inset],[.995,.38,38,graphite],[1.026,.33,24,alloy],
     [1.032,.316,0,steel],[1.028,.303,-41,rubber],[1.028,.222,0,voids],
     [1.039,.212,39,alloy],[1.04,.202,0,enamel],[1.04,0,0,carbon]]);
   eraMark(g,.313,(u,v)=>map(1.044,-v,-s*u));
   surface([[.93,.37,180],[.919,.352,229,alloy],[.919,.334,180,steel],[.93,.305,129,carbon]],32);
   for(let i=0;i<12;i++){
     const a=tau*i/12;
     tube([polar(.928,.194,a),polar(.928,.295,a+.152)],.014,alloy,3)
   }
   cyl(map(.926,0,0),.133,.012,enamel,'x',20);
   for(const d of [-1,1])cyl(map(.92,d*.052,0),.022,.005,gold,'x',10);
   for(let j=0;j<48;j++){
     const a=tau*j/48;
     tube([polar(1.028,.229,a),polar(1.028,.299,a+.087)],.006,weave,3);
     tube([polar(1,.377,a),polar(1.025,.338,a+.036)],.004,carbon,3)
   }
   for(let j=0;j<3;j++){
     const a=tau*j/3+.025;
     trace(.963,.449,a,a+1.97,.01,crimson,14);
     trace(.962,.449,a+.035,a+.25,.011,red,3);
   }
   // Two floating yokes, fixed by anodized journals on ±Z.
   for(const d of [-1,1]){
     move(.055,.117,d*.099);
     const path=list(11,i=>{
       const a=1.416*i/10;
       return [s*(.923-.177*sin(a)**2),.669+.745*cos(a),d*.593*sin(a)];
     });
     tube(path,.052,graphite,7);
     tube(path.map(([x,y,z])=>[x+s*.049,y,z]),.008,steel,4);
     cyl([s*.746,.778,d*.595],.099,.069,rubber,'z',16);
     move(.055,.117,d*.24);
     cyl([s*.746,.778,d*.633],.07,.012,alloy,'z',14);
     cyl([s*.746,.778,d*.641],.051,.006,steel,'z',12);
     cyl([s*.746,.778,d*.645],.029,.005,voids,'z',6);
   }
   move(0);
   if(s<0){
     cyl([-.731,.364,.52],.068,.046,alloy,[0,-.48,.88],16);
     tube([[-.689,.409,.546],[-.762,.409,.546]],.009,red,5);
     for(const dx of [-.045,.045])cyl([-.719+dx,.005,.003],.026,.01,gold,'y',10);
   }else{
     cyl([.743,.436,.538],.089,.077,rubber,[0,-.31,.95],18);
     cyl([.743,.427,.573],.07,.018,steel,[0,-.31,.95],16);
     // A detachable gooseneck projects into the empty space between
     // the cups. Its end sits above the keyboard on the dock.
     move(-.012,-.134,.284);
     cyl([.743,.424,.591],.055,.056,graphite,[0,-.31,.95],16);
     const arc=list(16,i=>{
       const t=i/15;
       return [.743-.447*t*t,.421-.231*t+.314*t*t,.589+.95*t-.336*t*t]
     });
     tube(arc,.027,rubber,8);
     tube(arc.map(([x,y,z])=>[x,y+.026,z]),.0043,alloy,4);
     const axis=[-.901,.385,.21],tip=k=>arc.at(-1).map((x,j)=>x+k*axis[j]);
     cyl(tip(-.017),.037,.087,enamel,axis,12);
     cyl(tip(.058),.059,.111,graphite,axis,18,.008);
     cyl(tip(.102),.06,.022,red,axis,18);
     cyl(tip(.166),.068,.115,velvet,axis,18,.025);
     for(let j=0;j<4;j++)cyl(tip(.131+.017*j),.0685,.007,rubber,axis,16)
   }
   move(0);
 }
}

return {headset};
})();
const {station}=(()=>{





const material=(color,metal=.51,rough=.37,glow=0)=>({color,metal,rough,glow});
const ink=material('#121217',.25,.42), black=material('#1a1a20',.35,.39),coal=material('#27262c',.47,.41),brushed=material('#46464f',.75,.35),alloy=material('#716c70',.83,.31),rubber=material('#201d20',.12,.62),dark=material('#08070a',.21,.55),cherry=material('#a21918',.52,.28,.17),red=material('#fa190b',.3,.26,.94),gold=material('#e8ab53',.87,.29),hot=material('#ff3c21',.29,.22,1),white=material('#fff2e6',.28,.38,.68),legend=material('#ddd7d2',.27,.48,.12);
const xz=(x,z,w,d,r)=>[[x-w/2+r,z-d/2],[x+w/2-r,z-d/2],[x+w/2,z-d/2+r],[x+w/2,z+d/2-r],[x+w/2-r,z+d/2],[x-w/2+r,z+d/2],[x-w/2,z+d/2-r],[x-w/2,z-d/2+r]];
function shell(g,x,z,layers){
  let last;
  for(const [y,w,d,r,m] of layers){
    const pts=xz(x,z,w,d,r).map(([u,v])=>[u,y,v]);
    for(let i=0;i<8;i++){
      let j=(i+1)%8;
      if(!last)g.tri([x,y,z],pts[i],pts[j],m);
      else {g.tri(last[i],pts[i],pts[j],m);g.tri(last[i],pts[j],last[j],m)}
    }
    last=pts;
  }
  for(let i=0;i<8;i++)g.tri([x,last[i][1],z],last[(i+1)%8],last[i],layers.at(-1)[4]);
}
function line(g,x,y,z,w,d,r,m,h){
 const pts=xz(x,z,w,d,r).map(([u,v])=>[u,y,v]);g.tube([...pts,pts[0]],h,m,6)
}
function deck(g){
 const box=g.box;
 for(const x of [-2.74,2.74])for(const z of [-1.46,1.47])box([x,-1.48,z],[.68,.12,.48],.047,rubber);
 shell(g,0,0,[[-1.465,6.43,3.73,.24,dark],[-1.413,6.65,3.97,.31,black],[-1.381,6.68,4,.32,brushed],[-1.349,6.7,4.02,.32,dark],[-1.309,6.82,4.14,.36,ink],[-1.183,6.82,4.14,.36,coal],[-.981,6.54,3.90,.29,brushed],[-.971,6.51,3.87,.29,alloy],[-.95,6.48,3.84,.28,coal]]);
 // A narrow illuminated gasket, stepped satin lip and graphite shadow line.
 line(g,0,-1.36,0,6.7,4.03,.325,red,.013);
 line(g,0,-1.298,0,6.818,4.14,.36,black,.009);
 line(g,0,-1.184,0,6.81,4.13,.36,alloy,.012);
 line(g,0,-.972,0,6.51,3.87,.29,ink,.011);
 for(const side of [-1,1]){
   const slant=[-.54,0,side*-.38];
   for(let i=0;i<12;i++){
     const x=side*(1.965+i*.078);
     box([x,-1.093,2.026],[.042,.164,.015],0,dark,slant);
     box([x,-1.093,2.034],[.011,.145,.009],0,i===0?cherry:brushed,slant)
   }
   for(const x of [1.854,2.939]){
     const pin=[side*x,-1.102,2.03];
     g.cyl(pin,.051,.013,ink,[0,.51,.86],18);
     g.cyl([pin[0],pin[1]+.006,pin[2]+.009],.038,.011,alloy,[0,.51,.86],14);
     g.cyl([pin[0],pin[1]+.011,pin[2]+.014],.023,.007,dark,[0,.51,.86],6)
   }
   for(const z of [-1.44,1.44]){
     const x=side*3.12;
     g.cyl([x,-.946,z],.057,.01,dark,'y',18);
     g.cyl([x,-.94,z],.042,.008,brushed,'y',16);
     g.cyl([x,-.935,z],.025,.002,ink,'y',6)
   }
 }
 // Copper meanders exposed on the service side, with vent banks and access cover.
 shell(g,0,0,[[-1.491,3.6,2.53,.15,ink],[-1.478,3.64,2.57,.17,alloy],[-1.462,3.68,2.61,.18,dark]]);
 eraMark(g,1.04,(u,v)=>[u,-1.495,-v],eraSilver);
 for(const side of [-1,1]){
   for(let i=0;i<18;i++)box([side*2.34,-1.466,(i-8.5)*.108],[.71,.009,.061],0,dark,[0,side*.12,0]);
 }

 line(g,0,-.947,0,6.32,3.7,.247,ink,.012);
 // A machined, sloped front panel, with light pipes recessed behind the bezel.
 const panel=(x,y,w,h,m,f=.0)=>box([x,y,2.075-(y+1.18)*.60+f],[w,h,.018],.005,m,[-.54,0,0]);
 panel(0,-1.118,3.6,.235,alloy);
 panel(0,-1.118,3.565,.211,ink,.006);
 for(const x of [-1.2,-.58,.58,1.2]){
   panel(x,-1.127,.371,.085,dark,.013);
   for(let k=-3;k<=3;k++){
     panel(x+.046*k,-1.125,.035,.05,red,.027);
     panel(x+.046*k,-1.12,.027,.016,white,.038)
   }
 }
 for(const [x,y,w,h] of [[-.031,.04,.067,.10],[.033,-.038,.066,.1]])box([x,-1.124+y,2.122-(y+.056)*.60],[w,h,.023],.005,white,[-.54,0,-.44]);
 panel(0,-1.122,.139,.032,white,.043);
 // Rear power connection, cooling slots and fasteners.
 box([0,-1.25,-2.073],[.52,.152,.023],.011,dark);
 box([0,-1.25,-2.087],[.25,.046,.01],.005,alloy);
 for(const s of [-1,1])for(let i=0;i<21;i++)box([s*(.55+.099*i),-1.245,-2.072],[.043,.099,.008],0,dark);
 for(const s of [-1,1])for(let i=0;i<10;i++)box([s*3.411,-1.245,-.35+.091*i],[.007,.103,.044],0,dark);
 for(const x of [-2.97,2.97])for(const z of [-1.42,1.42]){
   g.cyl([x,-1.463,z],.067,.03,brushed,'y',12);g.cyl([x,-1.484,z],.037,.015,dark,'y',6)
 }
 // Controller cradle with charging contacts.
 const a=-1.34,b=-1.045;
 shell(g,a,b,[[-.947,3.13,1.40,.16,dark],[-.897,3.1,1.37,.155,black],[-.875,3.1,1.37,.155,cherry],[-.627,2.91,1.18,.124,coal],[-.606,2.88,1.15,.121,brushed],[-.582,2.86,1.13,.118,ink]]);
 for(const s of [-1,1]){
   for(let i=0;i<5;i++)box([a+s*(.79+.081*i),-.516,b+.44],[.036,.08,.026],0,brushed,[-.15,0,0]);
   box([a+s*.334,-.277,b+.338],[.054,.498,.041],.013,ink,[0,0,s*.29]);
   g.tube([[a+s*.54,-.557,b+.35],[a+s*.378,-.08,b+.295],[a+s*.264,.002,b+.289]],.011,red,6)
 }
 box([a,-.735,b+.675],[.61,.048,.045],.017,hot);
 for(const s of [-1,1])box([a+s*.905,-.523,b+.045],[.56,.15,.76],.07,rubber);
 shell(g,a,b,[[-.606,1.45,.71,.07,dark],[.055,.95,.55,.06,brushed],[.087,.91,.51,.06,ink]]);
 for(const dx of [-.14,0,.14])g.cyl([a+dx,.125,b],.039,.087,gold,'y',12,.012);
 // Headset stand, padded crown and guide rails.
 const u=1.665,v=-1.047;
 shell(g,u,v,[[-.945,2.43,1.34,.14,ink],[-.89,2.38,1.29,.13,black],[-.714,2.19,1.16,.12,coal],[-.696,2.145,1.11,.11,brushed],[-.685,2.124,1.09,.11,rubber]]);
 box([u,-.834,v+.689],[.53,.052,.045],.017,hot);
 // The five nested sleeves each telescope by .356 scene units. The cap
 // slides down the gap between the two ear cushions before any lateral lift.
 for(let i=0;i<4;i++)box([u,-.666+i*.036,v],[.432-i*.032,.039,.408-i*.03],.012,i===2?cherry:i===0?ink:brushed)
 for(let i=0;i<=5;i++){
   g.move([0,-.356*i,0]);
   const w=.305-.022*i,d=.275-.021*i,h=i===5?.432:.409;
   const base=-.618+.356*i,top=base+h,z=v+.5*d;
   box([u,base+h*.5,v],[w,h,d],.032,i%2?coal:brushed);
   box([u,top-.021,v],[w+.014,.042,d+.016],.012,ink);
   box([u,top-.006,v],[w+.012,.009,d+.014],.003,alloy);
   for(const s of [-1,1])box([u+s*(w*.5-.042),base+.18,z],[.013,.335,.005],0,alloy);
   box([u,base+.18,z],[.086,.355,.008],.003,ink);
   box([u,base+.184,z+.006],[.029,.334,.006],0,red);
 }
 // Cradle runs along the same azimuth as the headset. The rubber pad
 // follows its inner ellipse, with three flush contacts on the centreline.
 const az=-.51,c=Math.cos(az),s=Math.sin(az);
 const saddle=(x,y,z)=>[u+x*c+z*s,y,v-x*s+z*c];
 box([u,1.647,v],[.341,.119,.259],.035,black,[0,az,0]);
 box([u,1.71,v],[.381,.092,.284],.025,brushed,[0,az,0]);
 const profile=[[-.208,-.069,brushed],[-.22,-.055,ink],[-.22,-.04,alloy],[-.207,-.035,ink],
                [-.205,-.008,rubber],[-.186,0,rubber],[.186,0,rubber],[.205,-.008,rubber],
                [.207,-.035,rubber],[.22,-.04,ink],[.22,-.055,alloy],[.208,-.069,brushed]];
 const rib=(x,dy,z)=>saddle(x,.602+1.236*Math.sqrt(1-(x/.732)**2)+dy,z*.73);
 let last;
 for(let j=0;j<=20;j++){
   const x=(j-10)*.022;
   const loop=profile.map(([z,dy])=>rib(x,dy,z));
   for(let k=0;k<loop.length;k++){
     const n=(k+1)%loop.length,m=profile[n][2];
     if(j){g.tri(last[k],last[n],loop[n],m);g.tri(last[k],loop[n],loop[k],m)}
     if(j===0||j===20)g.tri(rib(x,-.035,0),loop[k],loop[n],ink)
   }
   last=loop
 }
 for(const z of [-.076,0,.076]){
   g.cyl(saddle(0,1.838,z),.025,.003,ink,'y',14);
   g.cyl(saddle(0,1.84,z),.018,.0078,gold,'y',14,.002)
 }
 g.move([0,0,0]);
 // Induction coils and two recessed charging areas.
 for(const [x,z,w,d] of [[-.867,.77,4.36,1.872],[2.23,.77,1.60,1.872]]){
   shell(g,x,z,[[-.953,w,d,.143,dark],[-.934,w,d,.143,black],[-.926,w-.033,d-.033,.137,rubber]]);
   line(g,x,-.926,z,w-.066,d-.066,.125,red,.009);
   g.cyl([x,-.923,z],.451,.01,black,'y',48);
   for(let i=0;i<6;i++)g.ring([x,-.912,z],.34-i*.033,.011,i===0?red:i===5?alloy:cherry,'y',40,5);
   for(let j=0;j<48;j++){
     const a=j*Math.PI/24;
     g.box([x+Math.sin(a)*.39,-.915,z+Math.cos(a)*.39],[.013,.009,j%6===0?.078:.042],0,j%6===0?red:alloy,[0,a,0]);
   }
   for(const dx of [-.056,0,.056])g.cyl([x+dx,-.916,z],.018,.022,gold,'y',12,.004)
 }
}
const alpha={
 A:'63158|35',B:'6015476|34',C:'2068',D:'601576',E:'2068|34',F:'206|34',G:'206854',H:'06|28|35',I:'02|17|68',J:'0286',K:'06|238',L:'068',M:'60428',N:'6082',O:'02860',P:'60253',Q:'02860|48',R:'60253|48',S:'203586',T:'02|17',U:'0682',V:'072',W:'06482',X:'08|26',Y:'042|47',Z:'0268',
 0:'02860',1:'317|68',2:'025368',3:'0286|45',4:'035|28',5:'203586',6:'206853',7:'026',8:'02860|35',9:'85302', '-':'35','+':'35|17','<':'238','>':'056','^':'618','?':'02547','/':'26','.':'67',',':'47','=':'02|35','[':'1067',']':'1287','!':'14|47','~':'342'
};
function keyboard(g){
 shell(g,0,0,[[0,4.08,1.54,.09,dark],[.029,4.127,1.57,.09,black],[.046,4.132,1.57,.09,brushed],[.135,4.13,1.57,.09,coal],[.15,4.1,1.54,.082,brushed],[.153,4.03,1.474,.07,dark]]);
 // Mechanical sandwich: aluminium tub, insulating foam, circuit board, switch plate.
 line(g,0,.157,0,3.995,1.444,.052,cherry,.008);
 g.move([0,.128,0]);
 const pcb=material('#153331',.37,.42),electric=material('#99643d',.82,.31), ceramic=material('#ada295',.35,.37);
 shell(g,0,0,[[.137,3.991,1.44,.064,black],[.15,3.99,1.44,.064,pcb],[.154,3.988,1.443,.062,pcb]]);
 for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
   const z=j*.278+.024*k;
   g.tube([[-1.91,.156,z],[-1.46,.156,z],[-1.37,.156,z+.084],[.24,.156,z+.084],[.35,.156,z],[1.9,.156,z]],.0032,electric,3)
 }
 for(let i=0;i<9;i++){
   const x=-1.86+i*.46;
   g.box([x,.158,.646],[.116,.012,.061],0,ink);
   for(let j=0;j<4;j++)g.box([x+(j-1.5)*.029,.16,.606],[.012,.009,.021],0,gold)
 }
 g.move([0,.257,0]);
 shell(g,0,0,[[.149,4.005,1.444,.052,ink],[.159,4.009,1.444,.052,alloy],[.166,3.972,1.418,.047,brushed]]);
 for(const x of [-1.954,1.954])for(const z of [-.68,.68])g.cyl([x,.167,z],.022,.006,dark,'y',6);
 g.move([0,0,0]);
 const rows=[
 [['~'],...Array.from('1234567890-=').map(t=>[t]),['<',2]],
 [['>',1.5],...Array.from('QWERTYUIOP[]').map(t=>[t]),['/',1.5]],
 [['^',1.75],...Array.from('ASDFGHJKL').map(t=>[t]),['.'],[','],['<',2.25]],
 [['^',2.25],...Array.from('ZXCVBNM,./').map(t=>[t]),['^',1.75],['^']],
 [['C',1.25],['/',1.25],['A',1.25],[' ',6.25],['A'],['F'],['<'],['V'],['>']]
 ];
 const unit=.262;
 for(let r=0;r<5;r++){
  let a=-7.5*unit;const z=(r-2)*.278,h=.304+(2-r)*.013;
  for(const [char,n=1] of rows[r]){
   const x=a+unit*n*.5,w=unit*n-.019;a+=unit*n;
   const m=(r===0&&x< -1.75)?cherry:char===' '?black:n>1?coal:brushed;
   g.move([0,.145,0]);
   for(const dx of [-.04,.04])g.cyl([x+dx,.157,z],.018,.005,gold,'y',6);
   g.move([0,.343,0]);
   g.box([x,.176,z],[.19,.034,.196],0,black);
   g.box([x,.202,z],[.165,.024,.156],0,ceramic);
   g.box([x,.217,z],[.119,.011,.1],0,coal);
   for(const axis of [0,1])g.box([x,.231,z],axis?[.041,.042,.082]:[.086,.042,.039],0,cherry);
   g.box([x,.189,z-.092],[.079,.018,.017],0,hot);
   // Captive wire stabilizers and guide rails travel with the switch assembly.
   if(n>=2){
     const half=w*.5-.108;
     for(const sign of [-1,1]){
       const pin=x+sign*half;
       g.box([pin,.181,z],[.104,.062,.14],0,ink);
       g.box([pin,.214,z],[.065,.022,.081],0,brushed);
       g.box([pin,.227,z],[.036,.022,.056],0,cherry);
     }
     g.tube([[x-half,.2,z],[x-half,.2,z+.07],[x-half+.026,.2,z+.099],
       [x+half-.026,.2,z+.099],[x+half,.2,z+.07],[x+half,.2,z]],.009,alloy,6)
   }
   g.move([x*.057,.73+(2-r)*.072+.085*Math.cos(x*2.85+r*.53),z*.146]);
   shell(g,x,z,[[.178,w-.009,.243,.02,black],[.186,w,.251,.019,coal],[h-.018,w-.032,.217,.023,black],[h-.004,w-.038,.198,.022,brushed],[h,w-.052,.186,.018,m]]);
   // A recessed underside socket stays with each cap when the layers part.
   g.cyl([x,.172,z],.061,.016,coal,'y',8);
   for(const axis of [0,1])g.box([x,.163,z],axis?[.043,.004,.084]:[.088,.004,.041],0,dark);
   if(r===2&&(char==='F'||char==='J'))g.box([x,h+.003,z+.065],[.083,.007,.011],.003,legend);
   if(char===' ')eraMark(g,.228,(u,v)=>[x+u,h+.002,z+v]);
   for(const p of (alpha[char]||'').split('|')){
    const pc=c=>[x+(Number(c)%3-1)*.027,h+.002,z+(Math.floor(Number(c)/3)-1)*.038];
    for(let k=1;k<p.length;k++){
     const [x1,y,z1]=pc(p[k-1]),[x2,,z2]=pc(p[k]),dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz)||.01,b=.005*dx/l,c=.005*dz/l;
     const aa=[x1-c,y,z1+b],bb=[x1+c,y,z1-b],cc=[x2+c,y,z2-b],dd=[x2-c,y,z2+b];
     g.tri(aa,bb,cc,legend);g.tri(aa,cc,dd,legend)
    }
   }
  }
 }
 g.move([0,0,0]);
 eraMark(g,.112,(u,v)=>[1.724+u,.087-v,.789]);
}

function station(){
 const groups=[];
 function add(build,id){
   const raw=mesh(build),bins=new Map();
   for(let i=0;i<raw.length;i+=45){
     const [x,y,z]=[raw[i+6],raw[i+7],raw[i+8]];
     // Batch identical timing into single draw calls, keeping rigid parts in sync.
     let layer=0;
     if(id===0 && y<0)layer=6;
     if(id===2)layer=y>.57?4:y>.3?3:y>.21?2:y>0?1:0;
     if(id===3 && Math.abs(y-.695)<.0001 && Math.abs(z+.25)<.0001 && !x)layer=5;
     if(!bins.has(layer))bins.set(layer,[]);
     bins.get(layer).push(i);
   }
   for(const [layer,list] of bins){
     const data=bins.size===1?raw:new Float32Array(list.length*45);
     if(data!==raw)for(let i=0;i<list.length;i++)data.set(raw.subarray(list[i],list[i]+45),i*45);
     groups.push({id,layer,data});
   }
 }
 add(deck,0);add(gamepad,1);add(keyboard,2);add(mouse,3);add(headset,4);
 return groups
}



return {station};
})();
const {renderer,packMesh}=(()=>{
// Perspective studio with an offscreen light-space depth pass for contact shadows.
// A fixed light relative to the product keeps the shadow map stable during drags.
const space=`
 uniform mat3 uModel;
 uniform vec3 uCenter;
 uniform float uApart;
 attribute vec3 aPosition,aOffset;
 vec3 world(){return uModel*(aPosition+aOffset*uApart)+uCenter;}
 vec3 lightSpace(vec3 p){
    return vec3(dot(p,vec3(.806,.0,.592)),dot(p,vec3(.489,.565,-.665)),dot(p,vec3(.335,-.825,-.455)))*.159;
 }`;
const depthVS=space+`
 void main(){gl_Position=vec4(lightSpace(world()),1.);}
`;
const depthFS=`
 precision highp float;
 void main(){
   vec2 d=fract(gl_FragCoord.z*vec2(1.,255.));
   gl_FragColor=vec4(d.x-d.y/255.,d.y,0.,1.);
 }
`;
const vertex=space+`
  attribute vec3 aNormal,aTint,aFinish;
  uniform mat3 uOrientation;
  uniform vec3 uPivot;
  uniform vec2 uScale,uShift;
  varying vec3 vNormal,vPosition,vTint,vFinish,vLocal,vLight;
  void main(){
    vec3 p=world();
    vLocal=aPosition;vPosition=uOrientation*(p-uPivot);
    vNormal=uOrientation*uModel*aNormal;
    vTint=aTint;vFinish=aFinish;
    vLight=lightSpace(p)*.5+.5;
    float w=1.-vPosition.z/16.5;
    gl_Position=vec4(vPosition.xy*uScale+uShift*w,-vPosition.z*.095,w);
  }`;
const fragment=`
 #ifdef GL_FRAGMENT_PRECISION_HIGH
   precision highp float;
 #else
   precision mediump float;
 #endif
 varying vec3 vNormal,vPosition,vTint,vFinish,vLocal,vLight;
 uniform highp sampler2D uShadow;
 uniform float uTexel,uClock,uFlash,uLift,uDevice,uPart,uHighlight,uDim;
 float occlusion(){
   if(uTexel==0.)return 1.;
   float a=0.;
   vec2 d=vLight.xy;
   float target=vLight.z-1.7*uTexel;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 s=vec2(float(i)+.3*float(j),float(j)-.3*float(i))*1.32;
      float z=dot(texture2D(uShadow,d+s*uTexel).rg,vec2(1.,.0039215686));
      a+=smoothstep(.0,.0018,target-z);
   }
   return 1.-a*.075;
 }
 float pulse(float x){float d=fract(x)-.5;return exp2(-105.*d*d);}
  // Rectangular light sources in a small studio, blurred by the surface finish.
  float softbox(vec3 r, vec3 axis, vec3 tangent, vec2 extent, float blur) {
    vec2 p = abs(vec2(dot(r,tangent),dot(r,cross(axis,tangent))));
    vec2 d = max(p - extent, vec2(0.));
    return smoothstep(.05,.65,dot(r,axis)) * exp2(-dot(d,d) / (blur*blur));
  }


 // Contact lighting and travelling charging current under the smoked acrylic.
 vec3 luminous(vec3 p,inout float power){
   float dock=1.-smoothstep(.009,.315,uLift);
   float scan=pulse(uClock*.39-.128*p.x);
   float glow=0.;
   if(uDevice<.5){
     float panel=step(1.943,p.z)*step(p.y,-.96)*step(abs(p.x),1.78)*step(-1.27,p.y);
     if(panel>.5){
        float lamp=step(.22,abs(p.x));
        float blockDist=abs(abs(p.x)-mix(.58,1.2,step(.9,abs(p.x))));
        float bank=floor(3.5+p.x*1.63);
        float progress=1.-smoothstep(.73,.98,fract(uClock*.38-bank*.081));
        float fade=.66+.34*progress;
        power*=dock*mix(.87,fade,lamp)+.008;
        glow+=.26*exp2(-24.*abs(p.y+1.123)-32.*max(0.,blockDist-.124))*dock;
     }
     float led=step(1.6,p.z)*step(p.y,-1.28);
     float stand=step(abs(p.x-1.665),.23)*step(abs(p.z+.89),.13)*step(-.67,p.y);
     float mast=pulse(uClock*.47-p.y*.32);
     if(panel<.5){
       float sweep=mix(scan,mast,stand);
       float coil=step(abs(p.y+.912),.02)*step(.0,p.z);
       float ripple=pulse(length(vec2(min(abs(p.x+.867),abs(p.x-2.23)),p.z-.77))*1.25-uClock*.55);
       power*=(.22+.54*dock+.35*coil+.38*coil*ripple+1.18*sweep+.8*uFlash);
       glow+=stand*(.035+.15*mast)*exp2(-17.*abs(p.x-1.665));
       glow+=led*(.015+.095*scan)*exp2(-27.*abs(p.y+1.36));
     }
     glow+=.068*dock*exp2(-36.*abs(p.y+.923));
     float ring=abs(length(p.xz)-4.7*(1.-uFlash));
     glow+=uFlash*.43*exp2(-10.*ring);
     // The two induction fields follow the coils in deck space, so even a
     // grazing camera angle or manual rotation leaves the light anchored.
     float field=length(vec2(min(abs(p.x+.867),abs(p.x-2.23)),p.z-.77));
     float mask=step(abs(p.y+.92),.04)*uFlash;
     float current=exp2(-34.*abs(field-.426))+.35*exp2(-14.*abs(field-.34));
     glow+=mask*(current*1.55+.35*exp2(-6.*field));
     power*=1.+mask*.69*step(field,.44);
   }else{
     power*=.88+dock*(.12+.38*scan)+.58*uFlash;
     if(abs(uDevice-2.)<.5){
       glow+=.106*exp2(-42.*abs(p.y-.175))*(1.-uPart)*(.42+scan);
     }
     if(abs(uDevice-4.)<.5)glow+=.018*exp2(-4.*abs(p.x))*(1.-uLift);
   }
   return glow*vec3(1.,.012,.004);
 }
  void main() {
    vec3 n = normalize(vNormal);
    if (dot(n,vec3(0.,0.,16.5)-vPosition)<0.) n=-n;
    float metal = vFinish.x, rough = vFinish.y, emission = vFinish.z;
    vec3 eye = normalize(vec3(0.,0.,16.5) - vPosition);
    // A finite lighting rig gives flat machined faces a moving highlight too.
    vec3 r = normalize(reflect(-eye,n) + .17*vPosition);
    float edge = 1. - clamp(dot(n,eye),0.,1.);
    float grazing = edge * edge * edge;
    float blur = .040 + rough*rough*.94;
    float gloss = 1. - rough*.86;
    float top = softbox(r,vec3(-.39,.694,.605),vec3(.874,.49,0.),vec2(.496,.075),blur*.9);
    float crown = softbox(r,vec3(.12,.966,-.224),vec3(.992,-.123,0.),vec2(.81,.058),blur*.75);
    float right = softbox(r,vec3(.947,.149,.285),vec3(-.155,.988,0.),vec2(.57,.027),blur*.75);
    float strip = softbox(r,vec3(-.791,.08,-.607),vec3(.101,.995,0.),vec2(.80,.09),blur);
    float back = softbox(r,vec3(.48,.49,-.728),vec3(-.835,0.,-.55),vec2(.70,.088),blur+.04);
    float key = max(0.,dot(n,vec3(-.51,.768,.388)));
    float fill = max(0.,dot(n,vec3(.74,.21,.639)));
    float floorLight = max(0.,-.44*n.x-.81*n.y-.39*n.z);
    float pool = smoothstep(-1.9,1.8,vPosition.y-.42*vPosition.x);
    float ambient = .119+.059*n.y+.205*fill+key*(.33+.88*pool);
    float sky = max(0.,.78*r.y-.32*r.x+.18);
    float f0 = .027+.085*metal;
    vec3 warm = vec3(1.,.967,.929);
    vec3 red = vec3(1.,.013,.004);
    vec3 base = vTint*vTint;
    vec3 glossTint = mix(vec3(1.),.35+.75*vTint,metal);
    vec3 reflection = vec3(.012+.12*sky*sky)*vec3(.8,.94,1.28);
    reflection += gloss*gloss*((top*4.8+crown*8.)*warm + right*6.8*vec3(.82,.89,1.));
    reflection += grazing*(.035+.37*max(0.,n.y))*warm;
    vec3 color = base*ambient + glossTint*(f0+.44*grazing)*reflection;
    color += red*(.055*floorLight*floorLight+(strip+.68*back)*gloss*gloss*(.31+metal*.53+.67*grazing));

    float shadow=occlusion();
    color*=shadow;
    color+=luminous(vLocal,emission);
    color+=emission*(2.14*base+.175*vTint);
    color+=uHighlight*vec3(1.,.165,.082)*(.18+2.6*grazing);
    color*=uDim;
    // Roll off highlights without lifting the black point.
    vec3 excess = max(vec3(0.),color-.56);
    color = min(color,vec3(.56))+.44*excess/(excess+.44);

    // Object-space micrograin. Elongated cells follow the brushed faces.
    vec3 cell = floor(vLocal*mix(vec3(160.),vec3(29.,178.,157.),metal));
    vec3 grain = fract(cell*vec3(.1031,.1030,.0973));
    grain += dot(grain,grain.yzx+19.19);
    float fleck = fract((grain.x+grain.y)*grain.z)-.5;
    gl_FragColor = vec4(sqrt(max(color,vec3(0.))) + fleck*(.012+.021*metal+.02*rough),1.);
  }
`;


// Screen-space halos follow the actual charge contacts and remain depth tested.
const sparkVS=`
 attribute vec3 aPosition;
 attribute vec3 aGlow;
 uniform mat3 uOrientation;
 uniform vec3 uCenter;
 uniform vec2 uScale,uShift;
 uniform float uPixels,uClock,uLift,uFlash;
 varying mediump float energy;
 void main(){
   vec3 p=uOrientation*(aPosition+uCenter);
   float w=1.-p.z/16.5;
   gl_Position=vec4(p.xy*uScale+uShift*w,-p.z*.095-.004,w);
   gl_PointSize=aGlow.x*uPixels/w;
   float d=fract(uClock*.39-aGlow.y)-.5;
   float powered=1.-smoothstep(.015,.32,uLift);
   energy=aGlow.z*(powered*(.4+1.6*exp2(-110.*d*d))+uFlash*2.);
 }`;
const sparkFS=`
 precision mediump float;
 varying mediump float energy;
 void main(){
    vec2 p=gl_PointCoord-.5;
    float g=max(0.,exp2(-30.*dot(p,p))-.0056)*energy;
    gl_FragColor=vec4(g,g*.041,g*.008,g*.64);
 }`;
// Share only identical corners of the same rigid subassembly. Keep world
// coordinates and the full disassembly vector at float precision. Normals
// use signed 16-bit units, while finish and sRGB are normalized bytes.
function packMesh(data){
 const n=data.length/15;
 const bits=new Uint32Array(data.buffer,data.byteOffset,data.length);
 const mask=(1<<Math.ceil(Math.log2(n*1.5)))-1;
 const table=new Uint32Array(mask+1),source=new Uint32Array(n);
 const indices=new Uint32Array(n);
 let unique=0;
 for(let i=0,j=0;i<n;i++,j+=15){
   let h=bits[j];
   for(let k=1;k<15;k++)h=Math.imul(h^bits[j+k],16777619);
   let slot=(h^(h>>>16))&mask;
   while(table[slot]){
     const ref=source[table[slot]-1];
     let k=0;
     while(k<15&&bits[j+k]===bits[ref+k])k++;
     if(k===15)break;
     slot=(slot+1)&mask
   }
   if(!table[slot]){source[unique]=j;table[slot]=++unique}
   indices[i]=table[slot]-1
 }
 const bytes=new Uint8Array(unique*36);
 const f32=new Float32Array(bytes.buffer), i16=new Int16Array(bytes.buffer);
 for(let i=0;i<unique;i++){
   const j=source[i];
   for(let k=0;k<3;k++){
      f32[i*9+k]=data[j+k];
      f32[i*9+3+k]=data[j+6+k];
      i16[i*18+12+k]=Math.round(data[j+3+k]*32767)
   }
   for(let k=0;k<6;k++)bytes[i*36+30+k]=Math.round(data[j+9+k]*255)
 }
 return {bytes,indices:unique<=65535?new Uint16Array(indices):indices}
}
function webgl(canvas,gl){
 const programs=[],buffers=[];
 const names=['aPosition','aNormal','aOffset','aTint','aFinish','aGlow'];
 function program(vs,fs){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);gl.deleteShader(shader)
    }
    names.forEach((n,i)=>gl.bindAttribLocation(p,i,n));
    gl.linkProgram(p);programs.push(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const locations={};
    const at=name=>locations[name]??(locations[name]=gl.getUniformLocation(p,'u'+name));
    return {use(){gl.useProgram(p)},num:(n,v)=>gl.uniform1f(at(n),v),
       pair:(n,a,b)=>gl.uniform2f(at(n),a,b),vec:(n,a)=>gl.uniform3fv(at(n),a),
       mat:(n,a)=>gl.uniformMatrix3fv(at(n),false,a)};
 }
 const main=program(vertex,fragment),shadow=program(depthVS,depthFS),spark=program(sparkVS,sparkFS);
 function buffer(data,target=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);
    gl.bufferData(target,data,gl.STATIC_DRAW);return b;
 }
 const vao=gl.getExtension('OES_vertex_array_object'),arrays=[];
 function layout(g){
   gl.bindBuffer(gl.ARRAY_BUFFER,g.buffer);
   for(let k=0;k<5;k++)gl.enableVertexAttribArray(k);
   if(!g.index){
     for(let k=0;k<5;k++)gl.vertexAttribPointer(k,3,gl.FLOAT,false,60,k*12)
   }else{
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.index);
     gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
     gl.vertexAttribPointer(1,3,gl.SHORT,true,36,24);
     gl.vertexAttribPointer(2,3,gl.FLOAT,false,36,12);
     gl.vertexAttribPointer(3,3,gl.UNSIGNED_BYTE,true,36,30);
     gl.vertexAttribPointer(4,3,gl.UNSIGNED_BYTE,true,36,33)
   }
 }
 function upload(g){
   const {bytes,indices}=g.packed||packMesh(g.data);
   g.packed=null;
   g.index=null;g.vao=null;
   if(indices.BYTES_PER_ELEMENT===2||gl.getExtension('OES_element_index_uint')){
     g.buffer=buffer(bytes);
     g.index=buffer(indices,gl.ELEMENT_ARRAY_BUFFER);
     g.type=indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
   }else g.buffer=buffer(g.data);
   if(vao){
     g.vao=vao.createVertexArrayOES();arrays.push(g.vao);
     vao.bindVertexArrayOES(g.vao);layout(g);vao.bindVertexArrayOES(null)
   }
 }
 const strobes=[];
 for(const x of [-1.2,-.58,.58,1.2])strobes.push(x,-1.12,2.09,.87,x*.128,.36);
 for(const z of [-1,1])for(let j=0;j<=22;j++)strobes.push((j-11)*.27,-1.36,2.024*z,.60,j*.27*.128,.073);
 for(let j=0;j<=10;j++)strobes.push(1.665,-.5+.2*j,-.869,.58,j*.066,.094);
 for(const x of [-1.34,1.665])strobes.push(x,x<0?-.735:-.834,-.34,.82,x*.128,.27);
 const glow=buffer(new Float32Array(strobes));
 const n=Math.min(canvas.clientWidth>600?1536:1024,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 const fbo=gl.createFramebuffer(),tex=gl.createTexture(),rb=gl.createRenderbuffer();
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const prop of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,prop,gl.NEAREST);
 for(const prop of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,prop,gl.CLAMP_TO_EDGE);
 gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 let previous=-1,previousID=-1;
 function render(p,groups){
   for(const g of groups){
     if(g.vao)vao.bindVertexArrayOES(g.vao);
     else layout(g);
     p.mat('Model',g.matrix);p.vec('Center',g.center);p.num('Apart',g.spread);
     if(p===main){
       const {s,dx,dy}=g.projection;
       p.mat('Orientation',g.camera);p.vec('Pivot',g.pivot);
       p.pair('Scale',s*2/canvas.width,s*2/canvas.height);
       p.pair('Shift',dx*2/canvas.width,-dy*2/canvas.height);
       p.num('Device',g.id);p.num('Part',g.spread);p.num('Lift',g.lift);
       p.num('Dim',g.dim);p.num('Highlight',g.highlight)
     }
     if(g.index)gl.drawElements(gl.TRIANGLES,g.data.length/15,g.type,0);
     else gl.drawArrays(gl.TRIANGLES,0,g.data.length/15)
   }
   if(vao)vao.bindVertexArrayOES(null)
 }
 return {
    setModel(groups){for(const g of groups)upload(g)},
    draw(groups,rot,scale,dx,dy,time,flash,t,key){
      const {width:w,height:h}=canvas;
      if(!w||!h)return;
      const id=groups[0].id;
      if(ready&&(key!==previous||id!==previousID)){
        previous=key;previousID=id;
        gl.bindTexture(gl.TEXTURE_2D,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,n,n);
        gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        shadow.use();render(shadow,groups);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      }
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.viewport(0,0,w,h);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const camera=p=>{
         p.use();p.mat('Orientation',rot);p.pair('Scale',scale*2/w,scale*2/h);
         p.pair('Shift',dx*2/w,-dy*2/h);p.num('Clock',time);p.num('Flash',flash);p.num('Lift',groups[0].lift)
      };
      camera(main);main.num('Texel',ready?1/n:0);
      render(main,groups);
      if(!id&&t<.23&&groups[0].retract<.02&&groups[0].dim>.99){
        camera(spark);spark.num('Pixels',scale);spark.vec('Center',groups[0].center);
        gl.bindBuffer(gl.ARRAY_BUFFER,glow);
        for(let i=1;i<5;i++)gl.disableVertexAttribArray(i);
        gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(5);
        gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(5,3,gl.FLOAT,false,24,12);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        gl.drawArrays(gl.POINTS,0,strobes.length/6);
        gl.disableVertexAttribArray(5);gl.disable(gl.BLEND);gl.depthMask(true)
      }
    },
    dispose(){
      for(const a of arrays)vao.deleteVertexArrayOES(a);
      for(const b of buffers)gl.deleteBuffer(b);
      for(const p of programs)gl.deleteProgram(p);
      gl.deleteFramebuffer(fbo);gl.deleteRenderbuffer(rb);gl.deleteTexture(tex);
    }
 }
}
// The CPU path uses the same 3D data and a Z buffer. Lighting at the vertices
// keeps the inner scanline loop down to depth tests and color interpolation.
function software(canvas) {
  const ctx = canvas.getContext('2d',{alpha:true});
  let image, depth;
  const scratch = new Float64Array(18);
  function render(groups,rotation,scale,shiftX,shiftY,time,flash,progress) {
    const {width:w,height:h} = canvas;
    if (!w || !h || !groups) return;
    if (!image || image.width!==w || image.height!==h) {
      image = ctx.createImageData(w,h);
      depth = new Float32Array(w*h);
    } else image.data.fill(0);
    const pixels = image.data, p = scratch;

    depth.fill(-Infinity);
    for(const group of groups){
    const {data,origin:[ox,oy,oz],spread:explosion,view,layer,id,projection,dim}=group;
    const originX=w*.5-.5+projection.dx,originY=h*.5-.5+projection.dy;
    const gain=255*Math.sqrt(dim);
    const [m0,m1,m2,m3,m4,m5,m6,m7,m8]=view;
    const unit=1/Math.hypot(m0,m1,m2);
    const charge=Math.max(.02,1-progress*5);
    const wave=.66+.34*Math.cos(time*3.0);
    for (let t=0; t<data.length; t+=45) {
      const power=id===0&&data[t+14]>.58 ? (data[t+2]>2.06&&data[t+1]<-1&&Math.abs(data[t])<1.63 ? .1+.9*charge:.48+.45*charge+.12*wave):1;
      const red = data[t+9]*power, green = data[t+10]*power, blue = data[t+11]*power;
      const metal = data[t+12], rough = data[t+13], led = data[t+14];
      const shine = 1-rough*.86, reflectivity = .031 + .093*metal;
      for (let j=t,k=0; k<18; j+=15,k+=6) {
        const x=data[j]+explosion*data[j+6], y=data[j+1]+explosion*data[j+7], z=data[j+2]+explosion*data[j+8];
        const depthZ=m2*x+m5*y+m8*z+oz;
        const px=projection.s*16.5/(16.5-depthZ);
        p[k]   = originX + px*(m0*x+m3*y+m6*z+ox);
        p[k+1] = originY - px*(m1*x+m4*y+m7*z+oy);
        p[k+2] = 1/(16.5-depthZ);
        const a=data[j+3]*unit, b=data[j+4]*unit, c=data[j+5]*unit;
        const nz=m2*a+m5*b+m8*c, sign=nz<0?-1:1;
        const u=(m0*a+m3*b+m6*c)*sign, v=(m1*a+m4*b+m7*c)*sign, l=nz*sign;
        const f=1-l, rim=f*f*f;
        const key=Math.max(0,-.501*u+.752*v+.427*l);
        const fill=Math.max(0,.74*u+.21*v+.639*l);
        const bottom=Math.max(0,-.44*u-.81*v-.39*l);
        const pool=Math.min(1,Math.max(0,.5+.27*((m1-.42*m0)*x+(m4-.42*m3)*y+(m7-.42*m6)*z)));
        const occlusion=id===0&&y>-.955&&y<-.9&&Math.abs(x)<3.12&&z>-.145 ? .56+.44*(1-charge):1;
        const ambient=(.101+.065*v+(.36+.87*pool)*key+.26*fill)*occlusion+led*2.6;
        let white=Math.max(0,-.218*u+.388*v+.896*l);
        let crown=Math.max(0,.096*u+.776*v+.623*l);
        crown*=crown; crown*=crown; crown*=crown; crown*=crown; crown*=crown;
        let cool=Math.max(0,.544*u+.21*v+.812*l);
        let ruby=Math.max(0,-.86*u+.12*v+.493*l);
        white*=white; white*=white; white*=white; white*=white;
        cool*=cool; cool*=cool; cool*=cool; cool*=cool;
        ruby*=ruby; ruby*=ruby; ruby*=ruby; ruby*=ruby;
        const highlight=(reflectivity+.44*rim)*
          (.008+.27*Math.max(0,v*l)+shine*shine*(5.5*white*white*white+3.4*cool*cool*cool+7.3*crown*crown));
        const edge=rim*Math.min(.19,Math.max(0,v*.27));
        const warm=group.highlight*(.18+2.6*rim)+.048*bottom*bottom+ruby*shine*shine*(.24+.61*metal)+
          (id===0 ? .035*flash+(y< -1.3 ? .016:0):0);
        const tint = 1-.65*metal;
        p[k+3]=gain*Math.sqrt(red*red*ambient+highlight*(tint+.78*metal*red)+warm+.2*edge);
        p[k+4]=gain*Math.sqrt(green*green*ambient+highlight*(tint+.78*metal*green)*.91+.014*warm+.69*edge);
        p[k+5]=gain*Math.sqrt(blue*blue*ambient+highlight*(tint+.78*metal*blue)*.89+.006*warm+.60*edge);
      }
      // Sort only the three scratch offsets, preserving all six vertex channels.
      let a=0,b=6,c=12,temp;
      if (p[a+1]>p[b+1]) {temp=a;a=b;b=temp;}
      if (p[b+1]>p[c+1]) {temp=b;b=c;c=temp;}
      if (p[a+1]>p[b+1]) {temp=a;a=b;b=temp;}
      const y0=Math.max(0,Math.ceil(p[a+1])), y1=Math.min(h,Math.ceil(p[c+1]));
      if (y1<=y0) continue;
      const bx=p[b]-p[a], by=p[b+1]-p[a+1], cx=p[c]-p[a], cy=p[c+1]-p[a+1];
      const det=bx*cy-cx*by;
      if (Math.abs(det)<1e-10) continue;
      const long=cx/cy, upper=by?bx/by:0, lower=cy>by?(cx-bx)/(cy-by):0;
      const dx1=cy/det, dx2=-by/det;
      const dz=(p[b+2]-p[a+2])*dx1+(p[c+2]-p[a+2])*dx2;
      const dr=(p[b+3]-p[a+3])*dx1+(p[c+3]-p[a+3])*dx2;
      const dg=(p[b+4]-p[a+4])*dx1+(p[c+4]-p[a+4])*dx2;
      const db=(p[b+5]-p[a+5])*dx1+(p[c+5]-p[a+5])*dx2;
      for (let y=y0; y<y1; y++) {
        const dy=y-p[a+1], left=p[a]+dy*long;
        const right=y<p[b+1]?p[a]+dy*upper:p[b]+(y-p[b+1])*lower;
        const x0=Math.max(0,Math.ceil(Math.min(left,right))), x1=Math.min(w,Math.ceil(Math.max(left,right)));
        if (x1<=x0) continue;
        const k=dy/cy, offset=x0-left;
        let z=p[a+2]+(p[c+2]-p[a+2])*k+dz*offset;
        let r=p[a+3]+(p[c+3]-p[a+3])*k+dr*offset;
        let g=p[a+4]+(p[c+4]-p[a+4])*k+dg*offset;
        let bl=p[a+5]+(p[c+5]-p[a+5])*k+db*offset;
        for (let i=y*w+x0,end=y*w+x1; i<end; i++,z+=dz,r+=dr,g+=dg,bl+=db) {
          if (z<depth[i]) continue;
          depth[i]=z;
          const pixel=i*4;
          pixels[pixel]=r;
          pixels[pixel+1]=g;
          pixels[pixel+2]=bl;
          pixels[pixel+3]=255;
        }
      }
    }
    }
    ctx.putImageData(image,0,0);
  }
  return {
    isSoftware:true,
    setModel() {},
    draw:render,
    dispose() {depth=image=null;}
  };
}

function renderer(canvas,forceCPU=false) {
  if(forceCPU)return software(canvas);
  const gl = canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,stencil:false});
  if (!gl) return software(canvas);
  let pass=webgl(canvas,gl), current=null, kind='pad', frame=null;
  function lost(event) {event.preventDefault();}
  function restore() {
    pass=webgl(canvas,gl);
    if (current) pass.setModel(current,kind);
    if (frame) pass.draw(...frame);
  }
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restore);
  return {
    isSoftware:false,
    setModel(data,id='pad') {current=data; kind=id; pass.setModel(data,id);},
    draw(...args) {
      frame=args;
      pass.draw(...frame);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',restore);
      current=frame=null;
      pass.dispose();
    }
  };
}

return {renderer,packMesh};
})();
const {pick}=(()=>{
// Immutable vertex buffers, 15 floats/vertex, three vertices/triangle.
// Adjacent triangles tend to be on the same part. Cache conservative bounds
// for small runs, not the whole projected mesh, so hover also works in motion.
const runs=new WeakMap(), span=64*45, eye=16.5;
function runBounds(data){
  let out=runs.get(data);
  if(out)return out;
  // Centre and half extent of both positions and disassembly vectors. At any
  // spread, their sum encloses all the moving vertices, even between poses.
  out=new Float64Array(Math.ceil(data.length/span)*12);
  for(let i=0,k=0;i<data.length;i+=span,k+=12){
    const end=Math.min(i+span,data.length);
    let xl=Infinity,yl=Infinity,zl=Infinity,dxl=Infinity,dyl=Infinity,dzl=Infinity;
    let xh=-Infinity,yh=-Infinity,zh=-Infinity,dxh=-Infinity,dyh=-Infinity,dzh=-Infinity;
    for(let j=i;j<end;j+=15){
      const x=data[j],y=data[j+1],z=data[j+2],dx=data[j+6],dy=data[j+7],dz=data[j+8];
      xl=Math.min(xl,x);yl=Math.min(yl,y);zl=Math.min(zl,z);
      xh=Math.max(xh,x);yh=Math.max(yh,y);zh=Math.max(zh,z);
      dxl=Math.min(dxl,dx);dyl=Math.min(dyl,dy);dzl=Math.min(dzl,dz);
      dxh=Math.max(dxh,dx);dyh=Math.max(dyh,dy);dzh=Math.max(dzh,dz);
    }
    out[k]=(xl+xh)*.5;out[k+1]=(yl+yh)*.5;out[k+2]=(zl+zh)*.5;
    out[k+3]=(xh-xl)*.5;out[k+4]=(yh-yl)*.5;out[k+5]=(zh-zl)*.5;
    out[k+6]=(dxl+dxh)*.5;out[k+7]=(dyl+dyh)*.5;out[k+8]=(dzl+dzh)*.5;
    out[k+9]=(dxh-dxl)*.5;out[k+10]=(dyh-dyl)*.5;out[k+11]=(dzh-dzl)*.5;
  }
  runs.set(data,out);
  return out;
}

// u,v are in the camera's z=0 plane, +Y up, without screen shift or scale.
// Shear the pick ray onto the Z axis. This is an affine transform so barycentric
// interpolation of the depth below stays exact with a perspective camera.
function pick(groups,u,v){
  if(!Number.isFinite(u)||!Number.isFinite(v))return -1;
  const sx=u/eye,sy=v/eye;
  // Match the WebGL clip planes, depth comparison and two-sided rasterization.
  let nearest=-1/(.095-1/eye),hit=-1;
  for(const g of groups){
    const {view:m,origin:o,data:d,spread:t}=g;
    if(!m||!o||!d)continue;
    const runs=runBounds(d),at=Math.abs(t);
    const xx=m[0]+sx*m[2],xy=m[3]+sx*m[5],xz=m[6]+sx*m[8],xo=o[0]+sx*o[2]-u;
    const yx=m[1]+sy*m[2],yy=m[4]+sy*m[5],yz=m[7]+sy*m[8],yo=o[1]+sy*o[2]-v;
    for(let i=0,k=0;i<d.length;i+=span,k+=12){
      const x=runs[k]+t*runs[k+6],y=runs[k+1]+t*runs[k+7],z=runs[k+2]+t*runs[k+8];
      const rx=runs[k+3]+at*runs[k+9],ry=runs[k+4]+at*runs[k+10],rz=runs[k+5]+at*runs[k+11];
      if(Math.abs(xx*x+xy*y+xz*z+xo)>Math.abs(xx)*rx+Math.abs(xy)*ry+Math.abs(xz)*rz+1e-9 ||
         Math.abs(yx*x+yy*y+yz*z+yo)>Math.abs(yx)*rx+Math.abs(yy)*ry+Math.abs(yz)*rz+1e-9)continue;
      const end=Math.min(i+span,d.length);
      for(let j=i;j<end;j+=45){
        const ax=d[j]+t*d[j+6],ay=d[j+1]+t*d[j+7],az=d[j+2]+t*d[j+8];
        const bx=d[j+15]+t*d[j+21],by=d[j+16]+t*d[j+22],bz=d[j+17]+t*d[j+23];
        const cx=d[j+30]+t*d[j+36],cy=d[j+31]+t*d[j+37],cz=d[j+32]+t*d[j+38];
        const a=xx*ax+xy*ay+xz*az+xo,b=xx*bx+xy*by+xz*bz+xo,c=xx*cx+xy*cy+xz*cz+xo;
        if((a>0&&b>0&&c>0)||(a<0&&b<0&&c<0))continue;
        const h=yx*ax+yy*ay+yz*az+yo,l=yx*bx+yy*by+yz*bz+yo,r=yx*cx+yy*cy+yz*cz+yo;
        const A=b*r-c*l,B=c*h-a*r,C=a*l-b*h;
        if((A<0||B<0||C<0)&&(A>0||B>0||C>0))continue;
        const area=A+B+C;
        if(!area)continue;
        const depth=o[2]+((A*ax+B*bx+C*cx)*m[2]+(A*ay+B*by+C*cy)*m[5]+(A*az+B*bz+C*cz)*m[8])/area;
        if(depth>=nearest&&depth<=1/(.095+1/eye)){nearest=depth;hit=g.id}
      }
    }
  }
  return hit;
}

return {pick};
})();
const {keycap}=(()=>{
// Geometry for the two technology studies. Both mounts use a vertical
// assembly axis. Y is up, +Z is the front edge of the workpiece.
const TAU = Math.PI * 2, HALF = Math.PI * .5
const finish = (color, metal, rough, glow = 0) => ({ color, metal, rough, glow })
const black = finish('#101014', .47, .41)
const cavity = finish('#07070a', .18, .52)
const graphite = finish('#24252a', .65, .38)
const graphiteEdge = finish('#46464e', .76, .26)
const ceramic = finish('#191a1f', .18, .5)
const silver = finish('#858895', .91, .23)
const steel = finish('#50515a', .87, .32)
const springMetal = finish('#b9aba2', .94, .19)
const copper = finish('#ba6a41', .91, .31)
const gold = finish('#eca069', .91, .25)
const trace = finish('#8b624e', .9, .36)
const cherry = finish('#87080a', .45, .23)
const vermilion = finish('#de1814', .33, .23)
const led = finish('#ff2116', .18, .23, .91)
const ledEdge = finish('#ff4120', .28, .18, .7)
const unit = v => {
  const l = Math.hypot(...v) || 1
  return v.map(x => x / l)
}

// A thin extruded outline in the XZ plane. Contours run clockwise as seen
// from above. The ledges between successive profiles can use different metals.
function bridge(g, lower, upper, mat) {
  for (let i = 0; i < lower.length; ++i) {
    const j = (i + 1) % lower.length
    g.tri(lower[i], upper[i], upper[j], mat)
    g.tri(lower[i], upper[j], lower[j], mat)
  }
}
function disk(g, p, mat, up = true) {
  for (let i = 1; i < p.length - 1; ++i) {
    if (up) g.tri(p[0], p[i+1], p[i], mat)
    else g.tri(p[0], p[i], p[i+1], mat)
  }
}
function rectProfile(x, y, z, w, d, c) {
  const a = w / 2, b = d / 2
  return [[c-a,-b], [a-c,-b], [a,c-b], [a,b-c], [a-c,b], [c-a,b], [-a,b-c], [-a,c-b]]
    .map(([u,v]) => [x+u,y,z+v])
}
function plate(g, pos, w, d, h, cut, bevel, material, edge = material) {
  const [x,y,z] = pos, b = Math.min(h * .48, bevel)
  const profiles = [[b,-h/2],[0,-h/2+b],[0,h/2-b],[b,h/2]]
    .map(([s,j]) => rectProfile(x,y+j,z,w-2*s,d-2*s,cut-s*.55))
  disk(g, profiles[0], material, false)
  bridge(g, profiles[0], profiles[1], edge)
  bridge(g, profiles[1], profiles[2], material)
  bridge(g, profiles[2], profiles[3], edge)
  disk(g, profiles[3], material)
}
function turn(side, x, y, z) {
  switch (side & 3) {
    case 1: return [z,y,-x]
    case 2: return [-x,y,-z]
    case 3: return [-z,y,x]
    default: return [x,y,z]
  }
}
function detail(g, s, x, y, z, w, h, d, mat, bevel = 0) {
  g.box(turn(s,x,y,z), s&1 ? [d,h,w] : [w,h,d], bevel, mat)
}
const bowl = (x,z) => 1.226 + .084*x*x + .027*z*z - .037*z
const slope = (x,z) => unit([-.168*x,1,.037-.054*z])
function capShell(g,variant) {
  const contour = []
  for (let k=0; k<4; ++k) {
    const [a,b] = [[1,-1],[1,1],[-1,1],[-1,-1]][k]
    const [c,d] = [[1,1],[-1,1],[-1,-1],[1,-1]][k]
    for (let i=0; i<=8; ++i) {
      const t = (k-1+i/8)*HALF
      contour.push([a,b,Math.cos(t),Math.sin(t)])
    }
    for (let i=1; i<15; ++i) {
      const t = k*HALF
      contour.push([a+(c-a)*i/15,b+(d-b)*i/15,Math.cos(t),Math.sin(t)])
    }
  }
  let old
  const surface = [finish('#363740',.42,.31),finish('#ffebd5',.28,.32),finish('#cb151b',.49,.23)][variant]
  const side = [finish('#212127',.36,.33),finish('#cdb6a2',.3,.39),finish('#8d080d',.46,.26)][variant]
  function ring(w, r, y, arc, mat, dished = false) {
    const points = contour.map(([a,b,nx,nz]) => {
      const x=(w-r)*a+r*nx, z=(w-r)*b+r*nz
      const h=dished?bowl(x,z)+y:y
      const c=Math.cos(arc), s=Math.sin(arc)
      return [[x,h,z],unit([nx*c-(dished ? .168*x*s : 0),s,nz*c+(dished ? (.037-.054*z)*s : 0)])]
    })
    if (old) for(let i=0; i<old.length; ++i) {
      const j=(i+1)%old.length
      const [a,na]=old[i], [b,nb]=points[i], [c,nc]=points[j], [d,nd]=old[j]
      g.tri(a,b,c,mat,na,nb,nc); g.tri(a,c,d,mat,na,nc,nd)
    }
    old=points
  }
  // Hollow underside, integral socket, red gasket and double-step skirt.
  ring(.822,.15,.999,Math.PI,cavity)
  for (let i=0;i<old.length;i++)
    g.tri([0,.999,0],old[i][0],old[(i+1)%old.length][0],cavity)
  ring(1.041,.207,.29,Math.PI+.22,black)
  ring(1.054,.212,.264,Math.PI+.96,black)
  ring(1.075,.214,.259,-HALF,graphiteEdge)
  ring(1.111,.222,.259,-HALF,black)
  ring(1.13,.23,.277,-.58,graphiteEdge)
  ring(1.13,.23,.302,0,black)
  ring(1.116,.224,.307,.32,cavity)
  ring(1.112,.221,.339,0,led)
  ring(1.132,.236,.348,-.58,cherry)
  ring(1.142,.239,.362,-.28,graphiteEdge)
  ring(1.144,.241,.386,.1,side)
  ring(1.122,.238,.486,.25,side)
  ring(.948,.196,-.147,.204,side,true)
  ring(.932,.188,-.073,.271,side,true)
  ring(.921,.186,-.043,.51,side,true)
  ring(.904,.182,-.019,.837,surface,true)
  ring(.879,.179,-.005,1.213,surface,true)
  ring(.85,.169,0,HALF,surface,true)
  for (let i=8;i>=1;i--) ring(.85*i/9,.169*i/9,0,HALF,surface,true)
  for (let i=0;i<old.length;++i) {
    const [a,na] = old[i], [b,nb] = old[(i+1)%old.length]
    g.tri([0,bowl(0,0),0],b,a,surface,slope(0,0),nb,na)
  }
  eraMark(g,1.02,(u,v)=>[u,bowl(u,v)+.0045,v],variant===2?eraWhite:eraRed,true)
  g.cyl([0,.75,0],.335,.52,graphite,'y',40,.03)
  g.cyl([0,.49,0],.243,.026,cavity,'y',32,.006)
  for (const w of [-1,1]) {
    g.box([0,.765,w*.591],[.046,.433,.54],.006,black)
    g.box([w*.591,.765,0],[.54,.433,.046],.006,black)
  }
}

function keycap(g,variant=0) {
  g.move([0,.99,0])
  capShell(g,variant)
  // Stem and sliding carriage.
  g.move([0,.32,0])
  g.box([0,.317,0],[.445,.477,.152],.023,vermilion)
  g.box([0,.317,0],[.152,.477,.445],.023,vermilion)
  plate(g,[0,.101,0],.78,.67,.166,.087,.026,vermilion,ledEdge)
  plate(g,[0,.012,0],.855,.736,.06,.11,.02,cherry)
  g.cyl([0,-.089,0],.219,.241,vermilion,'y',36,.024)
  for (const x of [-1,1]) {
    g.box([x*.441,-.129,0],[.094,.46,.52],.023,vermilion)
    g.box([x*.441,-.184,0],[.101,.25,.164],.018,cherry)
  }
  // Guide rails are separate from the sliding core.
  g.move([0,-.135,0])
  const path=[]
  for (let i=0;i<=150;i++) {
    const t=i/150, a=8.5*TAU*t
    path.push([.268*Math.cos(a),-.873+.823*t,.268*Math.sin(a)])
  }
  g.tube(path,.036,springMetal,8)
  for(const x of [-1,1]) for (const z of [-1,1]) {
    const v=.592*x, w=.566*z
    g.box([v,-.547,w],[.143,.753,.18],.03,black)
    g.box([v,-.536,w*1.125],[.094,.576,.037],.009,steel)
    g.box([v,-.503,w*1.174],[.031,.362,.024],.007,led)
    g.box([v,-.175,w],[.183,.116,.207],.024,graphiteEdge)
    g.box([v,-.115,w],[.112,.036,.102],.009,cherry)
  }
  for (const x of [-1,1]) {
    g.box([x*.584,-.182,0],[.158,.095,1.05],.025,graphite)
    g.box([x*.673,-.553,0],[.116,.654,.843],.018,cherry)
    for(let n=-2;n<=2;n++) {
      g.box([x*.739,-.58,n*.124],[.015,.466,.046],0,vermilion)
    }
    g.box([x*.744,-.500,0],[.074,.152,.692],.013,graphite)
    g.box([x*.787,-.5,0],[.014,.055,.36],0,led)
  }
  // A warm copper wiper visible through the cutaway.
  for (const s of [0,2]) for (const x of [-1,1]) {
    const leaf = [[.454,-.9],[.454,-.67],[.381,-.539],[.381,-.394],[.411,-.338]]
    for(let n=0;n<3;n++) g.tube(leaf.map(([a,y])=>turn(s,a*x,y,.407+.022*n)),.015,gold,6)
  }
  g.move([0,-.58,0])
  plate(g,[0,-.888,0],1.5,1.5,.132,.146,.025,graphite,steel)
  plate(g,[0,-.991,0],1.558,1.558,.09,.137,.013,cherry,vermilion)
  plate(g,[0,-1.025,0],1.569,1.569,.034,.145,.008,led)
  plate(g,[0,-1.125,0],1.668,1.668,.185,.18,.029,black,graphiteEdge)
  g.cyl([0,-.797,0],.153,.31,black,'y',32,.019)
  g.ring([0,-.814,0],.351,.021,steel,'y',44,6)
  for (let s=0;s<4;s++) {
    detail(g,s,0,-.776,.654,.724,.191,.129,cherry,.018)
    detail(g,s,0,-.755,.723,.574,.071,.014,vermilion)
    detail(g,s,0,-.735,.733,.387,.013,.012,ledEdge)
    for(const x of [-.497,-.355,.355,.497]) detail(g,s,x,-1.131,.838,.069,.074,.017,steel)
  }
  g.move([0,-.818,0])
  g.cyl([0,-1.31,0],.173,.204,black,'y',28,.015)
  for (const x of [-1,1]) {
    g.box([x*.449,-1.326,x*.311],[.124,.284,.053],.011,gold)
    g.cyl([x*.491,-1.29,-x*.347],.084,.181,graphite,'y',16,.012)
  }
  g.move([0,0,0])
}

return {keycap};
})();
const {makeScene,makeSwitches,prepareDock}=(()=>{






const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=t=>t*t*(3-2*t);
const tau=2*Math.PI;
const presets={dock:{build:station}};
function rotation(p,y,r){
 const a=Math.cos(p),b=Math.sin(p),c=Math.cos(y),d=Math.sin(y),e=Math.cos(r),f=Math.sin(r);
 return new Float32Array([e*c-f*b*d,f*c+e*b*d,-a*d,-f*a,e*a,b,e*d+f*b*c,f*d-e*b*c,a*c]);
}


// Column-major rigid transforms keep complete devices and their internals independent.
const xyz=(x,y,z=0)=>{
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
 return [c*e,c*f,-d,b*d*e-a*f,b*d*f+a*e,b*c,a*d*e+b*f,a*d*f-b*e,a*c];
};
function product3(a,b){
 const out=[];
 for(let i=0;i<9;i+=3)for(let k=0;k<3;k++)out.push(a[k]*b[i]+a[k+3]*b[i+1]+a[k+6]*b[i+2]);
 return out
}
const transform=(m,p)=>[0,1,2].map(k=>m[k]*p[0]+m[k+3]*p[1]+m[k+6]*p[2]);
const between=(t,start,end)=>ease(clamp((t-start)/(end-start),0,1));
const distance=16.5;
// The rack and the selected object use the same rigid bodies. The headband
// has to clear the saddle vertically before the headset can lean or turn.
const blend=(a,b,k)=>a+(b-a)*k;
// Angles in radians, relative to the hardware's local mounting axes.
const mountPitch=[0,-.19,.13,.12,-.115],mountYaw=[0,-.335,0,.62,-.53];
const heroPitch=[.442,.34,.44,.62,.315],heroYaw=[-.262,-.23,-.28,-.135,-.25];
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
function pose(group,dock,angle,id,flight,parts){
 const k=group.id, layer=group.layer, own=k===id&&k!==0;
 const r=between(dock,[0,.043,0,.021,.064][k],[.4,.374,.323,.347,.40][k]);
 const rise=between(flight,0,.45),approach=between(flight,.45,1);
 const lift=own?1-(1-r)*(1-rise):r;
 const quick=Math.sin(lift*Math.PI);
 const t=.4+.6*parts;
 const split=!own?0:k===2?between(t,.4+(4-layer)*.058,1-(layer-1)*.037):between(parts,0,1);
 const rail=between(dock,.064,.4), up=1-(1-between(rail,0,.64))*(1-(id===4?rise:0));
 let x=0,y=0,z=0,rx=0,ry=0,rz=0,size=1;
 switch(k){
 case 0:
   y=-.39*r;break;
 case 1:
   x=-1.34-.62*r;y=.353+1.26*lift+.15*quick;z=-1.038+.22*quick-.04*r;
   size=.55;rx=-.18-.102*r;ry=.11-.12*r;rz=.042*r+.04*quick;
   break;
 case 2:
   x=-.867-.21*r;y=-.871+.96*lift+.20*quick;z=.77+.83*r;
   rx=.069+.22*r;ry=.075*r+.085*quick;rz=-.021*r;
   break;
 case 3:
   x=2.24+.39*r;y=-.902+1.15*lift+.19*quick;z=.78+.81*r;
   rx=.23*r;ry=-.09+.49*r+.25*quick;rz=-.105*r;
   break;
 case 4:{
   const sweep=between(rail,.64,1);
   x=1.665+.57*sweep;y=-.665+1.15*up;z=-1.047+.26*sweep;
   rx=-.09*sweep;ry=-.51-.056*sweep;rz=-.061*sweep;
   break;
 }
 }
 if(own){
   rx=blend(rx,mountPitch[k],approach);
   ry=blend(ry,mountYaw[k],approach);
   rz*=1-approach;
   y+=approach*(k===4?.70:1.05);
   z+=approach*(k===4?1.52:k===1?1.46:.9);
 }
 let matrix=xyz(rx,ry,rz),center=[x,y,z];
 if(layer===5&&own){
   const pivot=[0,.394,-.404],twist=xyz(angle,0);
   const correction=transform(matrix,transform(twist,pivot).map((v,i)=>pivot[i]-v));
   const axle=transform(matrix,[0,.695,-.25]);
   center=center.map((v,i)=>v+size*(correction[i]+axle[i]*split));matrix=product3(matrix,twist)
 }
 // Keep the stationary cradle clear while the lifted device enters its own
 // inspection frame. All focus rotations now revolve about the part's centre.
 group.center=center;
 group.pivot=own?[x*approach,(y+(k===4?1.33:0))*approach,z*approach]:[0,0,0];
 group.matrix=matrix.map(v=>v*size);
 group.spread=layer===6?up:layer===5?0:split*(k===2?1.7:k===1?1.19:1);
 group.lift=lift;group.retract=up;
}
function cloud(data){
 const p=[];
 for(let i=0;i<data.length;i+=15*13)for(const k of [0,1,2,6,7,8])p.push(data[i+k]);
 return new Float32Array(p)
}
function bounds(groups,r){
 let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity;
 for(const group of groups){
  const orientation=group.camera||r;
  const m=group.view=product3(orientation,group.matrix),a=group.origin=transform(orientation,group.center.map((v,i)=>v-group.pivot[i]));
  const t=group.spread,p=group.points;
  for(let i=0;i<p.length;i+=6){
   const x=p[i]+p[i+3]*t,y=p[i+1]+p[i+4]*t,z=p[i+2]+p[i+5]*t;
   const d=distance/(distance-m[2]*x-m[5]*y-m[8]*z-a[2]);
   const u=(m[0]*x+m[3]*y+m[6]*z+a[0])*d,v=(m[1]*x+m[4]*y+m[7]*z+a[1])*d;
   minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v)
  }
 }
 return [maxU-minU,maxV-minV,(maxU+minU)*.5,(maxV+minV)*.5]
}
// Reuse the two projected boxes during takeoff and landing. A second pass
// over the vertices would repeat both projection and hit-test transforms.
function combinedBounds([w,h,x,y],[u,v,a,b]){
 const left=Math.min(x-w/2,a-u/2),right=Math.max(x+w/2,a+u/2);
 const bottom=Math.min(y-h/2,b-v/2),top=Math.max(y+h/2,b+v/2);
 return [right-left,top-bottom,(right+left)/2,(top+bottom)/2]
}

// Build the dock and its GPU buffers off the main thread on phones. Transfer
// ownership of the typed arrays so the large vertex data is never cloned.
if(typeof window==='undefined'){
 const groups=station(),buffers=[];
 for(const g of groups){
   g.points=cloud(g.data);
   g.packed=packMesh(g.data);
   buffers.push(g.data.buffer,g.points.buffer,g.packed.bytes.buffer,g.packed.indices.buffer)
 }
 self.postMessage(groups,buffers);
}
function prepareDock(){
 return new Promise(resolve=>{
   let worker;
   function finish(model){
     worker?.terminate();
     resolve(model)
   }
   try{
     worker=new Worker(import.meta.url,{type:'module'});
     worker.onmessage=e=>finish(e.data);
     worker.onerror=worker.onmessageerror=()=>finish(null)
   }catch{finish(null)}
 })
}
function makeScene(host,dialog,controls) {
 let canvas=host.querySelector('canvas'), theater=dialog.querySelector('#scene');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let pass;
 try{pass=renderer(canvas)}catch(error){
   // A context which rejects the shaders cannot be reused as a 2D canvas.
   const copy=canvas.cloneNode(false);
   canvas.replaceWith(copy);canvas=copy;pass=renderer(canvas,true);
 }
 const touches=new Map();
 const fast=!pass.isSoftware;
 let current,groups,focus=0,subject=0,flight=0,goal=0,parts=0,dock=0,dockGoal=0;
 // Scroll changes the camera and the four *intact* devices. A selection
 // or a manual action owns the scene until the next page movement.
 let rail=0, path=0, lockAt=null;
 let chargeTime=0,flash=0,zoom=1,zoomGoal=1,autoplay=false,open=false;
 let savedPitch=0,savedYaw=0,savedRoll=0,hover=0,views=[];
 let roll=0,view=0,returnView=0,turning=null,spinRate=0,assembly=null;
 let panX=0,panY=0,panTargetX=0,panTargetY=0;
 let pitch=0,yaw=0,vx=0,vy=0,mouseX=0,mouseY=0,x=0,y=0;
 let raf=0,last=0,dirty=true,visible=true,paused=false,phase=0,still=false,held=false;
 let pinch=null,recent=0,slowFrames=0,settled=false;
 let width=0,height=0,pixelRatio=1,resize=true;
 const lit=()=>fast&&!controls.mobile.matches&&!reduced.matches&&!settled&&!held&&!dialog.open&&dock===0&&!subject&&!still;
 const over=()=>hover&&!held&&!reduced.matches;
 let accent=0,lastHover=0;
 let lost=false,rendered=false;
 const allowIdle=()=>fast&&!controls.mobile.matches&&!reduced.matches&&!still&&!settled&&!dialog.open&&!open&&!subject&&!held;
 const active=()=>!lost&&!document.hidden&&!paused&&(dialog.open||visible);
 function schedule(){if(!raf&&active())raf=requestAnimationFrame(renderFrame)}
 function inFrame(){
   if(dialog.open)return true;
   const r=host.getBoundingClientRect?.();
   return r ? r.bottom>=-30&&r.top<=window.innerHeight+30 : visible;
 }
 function wake(){
   dirty=true;
   if(!visible&&!dialog.open&&!('IntersectionObserver' in window))visible=inFrame();
   schedule()
 }
 function sync(){
   open=!!focus||dockGoal>0;
   controls.onChange({id:current,open,autoplay,view,zoom:zoomGoal,progress:goal,display:assembly?assembly.value:goal,focus});
   canvas.setAttribute('aria-pressed',String(open));
   host.classList.toggle('disassembled',open);
   dialog.classList.toggle('disassembled',open);
 }
 function setSize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return false;
   const maxRatio=!fast?1.25:!controls.mobile.matches?2:dialog.open?1.75:1.5;
   pixelRatio=Math.min(Math.max(1.3,devicePixelRatio||1),maxRatio,(fast?1850:900)/w,(fast?1420:760)/h,Math.sqrt((fast?1650000:480000)/(w*h)));
   width=Math.round(w*pixelRatio);height=Math.round(h*pixelRatio);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   resize=false;return true;
 }
 function travel(value){
   if(!fast||!Number.isFinite(value))return;
   const next=clamp(value,0,1);
   if(next===rail)return;
   rail=next;
   if(lockAt!==null&&Math.abs(rail-lockAt)>.035)lockAt=null;
   if(!subject&&!dialog.open)wake();
 }
 function arcGoal(){return reduced.matches||dialog.open||subject||focus||dockGoal||held||autoplay||lockAt!==null ? 0:rail}
 // Fly to the nearest equivalent orientation, even after many auto rotations.
 function cameraTo(index){
   const id=focus;
   let p=0,y=0,r=0;
   if(index){
     p=(index===2?0:(index===3?Math.PI/2:0)-mountPitch[id])-heroPitch[id];
     y=(index===2?Math.PI/2:0)-mountYaw[id]-heroYaw[id];
     r=(index===2?mountPitch[id]:0)-(id ? .035 : .023)
   }
   turnTo(p,y,r,.38)
 }
 function turnTo(p,y,r,duration){
   turning={time:0,duration,p,y,r,dp:wrap(pitch-p),dy:wrap(yaw-y),dr:wrap(roll-r)}
 }
 function nudge(dp,dy){
   const p=turning?.p??pitch,y=turning?.y??yaw,r=turning?.r??roll;
   halt();view=-1;
   turnTo(p+dp,y+dy,r,.15)
 }
 function look(index){
   clearTouches();halt();lockAt=rail;
   view=index;
   if(focus===subject)cameraTo(index);
   else if(!focus)returnView=index;
   zoomGoal=1;panTargetX=panTargetY=0;
   sync();wake()
 }
 function settleCamera(dt,motion){
   if(!turning)return;
   const a=turning;
   a.time=motion?Math.min(1,a.time+dt/a.duration):1;
   const remaining=1-ease(a.time);
   pitch=a.p+a.dp*remaining;yaw=a.y+a.dy*remaining;roll=a.r+a.dr*remaining;
   if(a.time===1)turning=null
 }
 function changeSubject(){
   subject=focus;
   pitch=subject?0:savedPitch;yaw=subject?0:savedYaw;roll=subject?0:savedRoll;
   vx=vy=0;turning=null;
   if(view>=0)cameraTo(view)
 }
 function renderFrame(time){
   raf=0;
   if(!current||!active())return;
   const idle=allowIdle(),motion=!reduced.matches;
   const moving=held||autoplay||spinRate||Math.abs(vx)+Math.abs(vy)>.008||inTransit()||flash>0;
   // High-refresh displays should not run the ambient camera at 120/240 Hz.
   // Keep explicit input responsive. Prevent stale idle bursts after suspension.
   const lighting=motion&&(lastHover!==hover||Math.abs(accent-(over()?1:0))>.005);
   const budget=fast?(moving||lighting?15:48):32;
   if(!dirty&&time-last<budget){schedule();return}
   if(resize&&!setSize())return;
   const dt=last?clamp((time-last)/1000,.001,.083):1/60;
   last=time;dirty=false;
   if(!motion){lastHover=hover;accent=hover?1:0}
   else{
     if(hover)lastHover=hover;
     accent+=((over()?1:0)-accent)*(1-Math.exp(-dt*18));
     if(accent<.005&&!over()){accent=0;lastHover=0}
   }
   if(idle)phase+=dt;
   if(motion&&fast)chargeTime+=dt;
   if(!held){
     const speed=autoplay ? .55 : 0;
     spinRate=motion?blend(spinRate,speed,1-Math.exp(-dt*9)):speed;
     if(Math.abs(spinRate-speed)<.002)spinRate=speed;
     if(!motion)vx=vy=0;
     // Integrate exponential decay over the whole frame, independent of Hz.
     const drag=Math.exp(-dt*7.4),step=(1-drag)/7.4;
     yaw+=spinRate*dt+vx*step;pitch+=vy*step;
     vx*=drag;vy*=drag;
     if(Math.abs(vx)+Math.abs(vy)<.008)vx=vy=0;
   }
   const oldFlight=flight,oldDock=dock;
   const to=arcGoal();
   // Light damping equalizes discrete wheel steps and continuous trackpads.
   if(!motion)path=0;
   else if(!held){
     path+=(to-path)*(1-Math.exp(-dt*(subject?13:18)));
     if(Math.abs(to-path)<.0007)path=to
   }
   // Do not slide an exposed board through the housing on a quick change.
   // Always collapse, seat, lift the next object, then allow its own teardown.
   if(!motion){
     if(subject!==focus)changeSubject();
     flight=focus?1:0;parts=goal;dock=dockGoal;flash=0
   }else{
     dock=approachTo(dock,dockGoal,dt* .79);
     if(subject!==focus){
       parts=approachTo(parts,0,dt*2.75);
       if(!parts)flight=approachTo(flight,0,dt*(focus?2.24:1.72));
       if(!flight)changeSubject();
     }
     if(subject&&subject===focus){
       flight=approachTo(flight,1,dt*1.64);
       if(flight===1){
         if(assembly){
           assembly.t=Math.min(1,assembly.t+dt/assembly.duration);
           parts=assembly.t===1?goal:blend(assembly.from,goal,ease(assembly.t))
         }else{
           parts=blend(parts,goal,1-Math.exp(-dt*28));
           if(Math.abs(goal-parts)<.001)parts=goal
         }
       }
     }
     if(!subject&&!focus){parts=flight=0}
     if((oldFlight>0&&flight===0||oldDock>0&&dock===0)&&!subject)flash=1;
     flash=Math.max(0,flash-dt*1.47);
   }
   if(assembly&&subject===focus&&flight===1){
     assembly.value=parts;
     controls.onProgress(focus,parts);
     if(goal===parts)assembly=null
   }
   settleCamera(dt,motion);
   const zoomEase=motion&&!pinch?1-Math.exp(-dt*17):1;
   const follow=(v,target)=>Math.abs(target-v)<.0005?target:blend(v,target,zoomEase);
   zoom=follow(zoom,zoomGoal);panX=follow(panX,panTargetX);panY=follow(panY,panTargetY);
   const smoothing=motion?1-Math.exp(-dt*10):1;
   x+=((idle?mouseX:0)-x)*smoothing;y+=((idle?mouseY:0)-y)*smoothing;
   const arc=between(path,0,.92);
   const crest=Math.sin(Math.PI*arc);
   const wakeLevel=between(crest,.04,.995);
   const railDock=Math.max(dock,.29*wakeLevel);
   const lift=between(railDock,0,.4),stage=between(flight,.17,.93),turn=between(flight,.38,1);
   const bob=idle?Math.sin(phase*1.22):0,sway=Math.sin(Math.PI*lift);
   const p0=heroPitch[0]+.228*crest-.10*arc+.039*lift+.065*sway+(subject?savedPitch*(1-stage):pitch)+y*.088+bob*.012;
   const y0=heroYaw[0]+.97*arc+.10*crest+.074*lift-.14*sway+(subject?savedYaw*(1-stage):yaw)+x*.144+(idle?Math.sin(phase*.83)*.038:0);
   const r0=.023-.14*crest+.02*lift+.03*sway+(subject?savedRoll*(1-stage):roll);
   const rot=rotation(p0,y0,r0);
   const orbit=subject?rotation(blend(p0,heroPitch[subject]+pitch,turn),
      blend(y0,heroYaw[subject]+yaw,turn),blend(r0,.035+roll,turn)):rot;
   const front=[],rack=[];
   for(const g of groups){
      const own=subject&&g.id===subject;
      pose(g,railDock,parts*Math.PI*4,subject,flight,parts);
      g.camera=own?orbit:rot;
      const rim=own&&motion ? .09*Math.sin(Math.PI*stage):0;
      g.highlight=lastHover>0&&g.id===lastHover&&!held ? .1*accent:rim;
      g.dim=own?1:1-.26*stage;
      g.selected=own?stage:0;
      (own?front:rack).push(g)
   }
   const frame=(bounds,w,h,cy=0,min=0,margin=.934)=>{
      const [sw,sh,a,b]=bounds,s=Math.min(w/Math.max(min,sw),h/Math.max(min*.62,sh))*margin;
      return {s,dx:-s*a,dy:s*b+cy}
   };
   const room=dialog.open ? .89:.948;
   const dockFrame=box=>frame(box,width,height,height*bob*.006,6.52,room);
   const mixFrame=(f,t,m)=>({s:blend(f.s,t.s,m),dx:blend(f.dx,t.dx,m),dy:blend(f.dy,t.dy,m)});
   function assign(list,fr,mag){
     const cam={s:fr.s*mag,dx:fr.dx*mag+panX*width,dy:fr.dy*mag+panY*height};
     for(const g of list)g.projection=cam;
     views.push({list,...cam})
   }
   views=[];
   let visibleGroups=groups;
   if(subject){
     // Interpolate the on-screen edges of both fitted views, not just the
     // zoom factor. The remaining gear stays selectable on the small dock.
     const shelf=dialog.open?0:Math.min(height*.242,width*.24);
     const box=bounds(front,orbit);
     const rest=!dialog.open||stage<1?bounds(rack,rot):null;
     const whole=stage<1?dockFrame(combinedBounds(box,rest)):null;
     // Limit auto-fit to the assembled device's neutral projected span.
     // An edge-on keyboard should not expand to fill the screen.
     box[0]=Math.max(box[0],[0,2.42,4.35,1.37,2.04][subject]);
     box[1]=Math.max(box[1],[0,2.01,1.36,1.18,2.91][subject]);
     const large=frame(box,width,height-shelf,-shelf*.5,0,dialog.open ? .90:.929);
     if(rest){
       const small=frame(rest,width*.48,shelf,height*.481-shelf*.5,0,.97);
       assign(rack,whole?mixFrame(whole,small,stage):small,zoom)
     }else visibleGroups=front;
     assign(front,whole?mixFrame(whole,large,stage):large,zoom);
   }else assign(groups,dockFrame(bounds(groups,rot)),zoom);
   // The poster shows the initial pose. Keep its projected hit targets live
   // without drawing over it while the user is just reading or scrolling.
   if(controls.mobile.matches&&!dialog.open&&!still&&!open&&!held&&!hover&&!rendered){last=0;return}
   const before=performance.now(),primary=visibleGroups[0].projection;
   // Share the keyboard's camera transform with the transparent character.
   // Fold SHU away when the rack opens or the visitor looks behind it.
   if(controls.onHost && !dialog.open){
     const hide=held||open||subject||railDock>.035||Math.cos(y0)<.66||p0<.06||p0>.92;
     if(hide)controls.onHost(null);
     else{
       const [u,v,z]=transform(rot,[.22,-.58,.65]);
       const k=primary.s*distance/(distance-z);
       controls.onHost([.5+(primary.dx+u*k)/width,.5+(primary.dy-v*k)/height,3.06*k/width]);
     }
   }
   const key=railDock+'|'+subject+'|'+flight+'|'+parts;
   pass.draw(visibleGroups,rot,primary.s,primary.dx,primary.dy,chargeTime+arc*1.3,Math.max(flash,wakeLevel*.67),railDock,key);
   if(!rendered){host.classList.add('ready');rendered=true}
   if(!moving&&performance.now()-before>27&&++slowFrames>12)settled=true;
   if(lit()||allowIdle()||lighting||autoplay||spinRate||inTransit()||(!held&&(vx||vy))||flash||(!idle&&Math.abs(x)+Math.abs(y)>.002))schedule();
   else last=0;
 }
 function approachTo(value,target,step){return Math.abs(target-value)<=step?target:value+Math.sign(target-value)*step}
 function inTransit(){return turning||zoomGoal!==zoom||panX!==panTargetX||panY!==panTargetY||(!held&&path!==arcGoal())||dock!==dockGoal||focus!==subject||flight!==(focus?1:0)||parts!==goal}
 function halt(){
   if(turning)view=-1;
   vx=vy=spinRate=0;turning=null;autoplay=false;still=true
 }
 function clearTouches(){touches.clear();pinch=null;held=false;canvas.classList.remove('dragging')}
 function reset(){
   lockAt=rail||null;
   clearTouches();halt();
   assembly=null;goal=focus=dockGoal=0;zoomGoal=1;panTargetX=panTargetY=0;
   view=returnView=0;
   if(rendered)cameraTo(0);
   still=false;phase=0;highlight(0);sync();wake()
 }
 function seek(value,animate=false){
   if(!focus||!Number.isFinite(value))return;
   // Buttons play a timed sequence. Scrubbing takes over from the current
   // pose without interrupting a camera move or finishing the old sequence.
   autoplay=false;vx=vy=spinRate=0;
   goal=clamp(value,0,1);
   const from=focus===subject?parts:0;
   assembly=animate&&!reduced.matches&&from!==goal
     ?{from,value:from,t:0,duration:.24+.48*Math.abs(goal-from)}:null;
   sync();wake()
 }
 function toggle(){
   if(focus)return seek(goal>.001?0:1,true);
   lockAt=rail;halt();dockGoal=dockGoal===0 ? .4:0;sync();wake()
 }
 function inspect(id){
   if(!Number.isInteger(id)||id<0||id>4||id===focus)return;
   clearTouches();halt();highlight(0);lockAt=rail;
   const returning=id&&id===subject;
   if(!subject&&id){
     savedPitch=wrap(pitch);savedYaw=wrap(yaw);savedRoll=wrap(roll);returnView=view;
     subject=id;pitch=yaw=roll=0
   }else if(flight===1){
     pitch=wrap(pitch);yaw=wrap(yaw);roll=wrap(roll)
   }
   assembly=null;view=id?0:returnView;
   focus=id;goal=0;zoomGoal=1;panTargetX=panTargetY=0;dockGoal=0;
   if(returning)cameraTo(0);
   if(!id)still=view!==0;
   sync();wake()
 }
 function highlight(id){
   id=Math.max(0,id);
   if(hover===id)return;
   hover=id;canvas.classList.toggle('pickable',!!id);
   controls.onHover?.(id);wake()
 }
 function hitAt(px,py,touch=false){
   const rect=canvas.getBoundingClientRect?.()||{left:0,top:0,width:canvas.clientWidth,height:canvas.clientHeight};
   if(!rect.width||!rect.height||!views.length)return -1;
   const x=(px-rect.left)/rect.width*width-width*.5;
   const y=height*.5-(py-rect.top)/rect.height*height;
   const trace=(x,y)=>{
     for(let i=views.length-1;i>=0;i--){
       const {list,s,dx,dy}=views[i];
       if(s<=0)continue;
       const id=pick(list,(x-dx)/s,(y+dy)/s);
       if(id!==-1)return id
     }
     return -1
   };
   const id=trace(x,y);
   if(id>0||!touch)return id;
   // A narrow, transparent gap between keycaps or the seam of an ear pad
   // should not make touch selection depend on subpixel precision.
   for(const d of [3,7])for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const next=trace(x+d*u*pixelRatio,y+d*v*pixelRatio);if(next>0)return next
   }
   return id
 }
 function choose(id){
   if(id>0)inspect(id===focus?0:id);
   else if(focus)inspect(0);
   else if(id===0)toggle()
 }
 // Normalized offsets keep the same point beneath the fingers when zooming.
 function setZoom(v,from={x:0,y:0},to=from){
   if(!dialog.open)return;
   const z=clamp(v,.58,2.6),limit=Math.max(0,(z-1)/2);
   panTargetX=clamp(to.x+(panTargetX-from.x)*z/zoomGoal,-limit,limit);
   panTargetY=clamp(to.y+(panTargetY-from.y)*z/zoomGoal,-limit,limit);
   zoomGoal=z;controls.onZoom(z);wake()
 }
 function select(id,model){
   if(current===id){reset();return}
   groups=model||presets[id].build();
   for(const g of groups)g.points??=cloud(g.data);
   pass.setModel(groups);
   if(!fast)for(const g of groups)g.packed=null;
   current=id;host.dataset.active=id;
   zoom=1;flight=parts=dock=0;
   x=y=0;reset()
 }
 function expand(full){
   clearTouches();autoplay=false;vx=vy=spinRate=0;
   if(!full){zoomGoal=zoom=1;panX=panY=panTargetX=panTargetY=0}
   highlight(0);
   (full?theater:host).append(canvas);
   // Reparenting a canvas can drop a queued animation frame or deliver an
   // intersection for its old parent. Measure and paint the new viewport now.
   cancelAnimationFrame(raf);raf=last=0;
   resize=true;sync();dirty=true;
   renderFrame(performance.now());
   if(resize)wake();
 }
 function spin(){vx=vy=0;view=-1;turning=null;autoplay=!autoplay;still=true;sync();wake()}
 function aim(h,v){if(!allowIdle())return;mouseX=clamp(h,-1,1);mouseY=clamp(v,-1,1);schedule()}
 function point(x,y){
   const r=canvas.getBoundingClientRect();
   return {x:(x-r.left)/r.width-.5,y:(y-r.top)/r.height-.5}
 }
 function fingers(){
   const [a,b]=touches.values();
   return {...point((a.x+b.x)/2,(a.y+b.y)/2),gap:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   if(touches.size>=(dialog.open?2:1)){
     for(const p of touches.values())p.drag=true;
     vx=vy=0;return
   }
   // Native vertical pans often start on the model. Defer picking and
   // changing the pose until a tap or horizontal drag is confirmed.
   const pending=e.pointerType==='touch'&&!dialog.open;
   const hit=pending?null:hitAt(e.clientX,e.clientY,e.pointerType==='touch');
   if(!pending){halt();highlight(0);sync();held=true}
   canvas.setPointerCapture(e.pointerId);
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,time:e.timeStamp,start:e.timeStamp,drag:false,hit,pending});
   if(pending)return;
   if(touches.size>=2){
     for(const p of touches.values())p.drag=true;
     vx=vy=0;pinch=fingers();
   }
   wake();
 });
 canvas.addEventListener('pointerleave',()=>highlight(0));
 canvas.addEventListener('pointermove',e=>{
   const p=touches.get(e.pointerId);
   if(!p){
      if(!held&&e.pointerType==='mouse'&&focus===subject)highlight(hitAt(e.clientX,e.clientY));
      return
   }
   const a=e.clientX,b=e.clientY;
   const slop=e.pointerType==='touch'?8:5,travel=Math.hypot(a-p.x0,b-p.y0);
   if(!p.drag&&travel<slop)return;
   if(p.pending){
     if(p.drag||Math.abs(b-p.y0)>=Math.abs(a-p.x0)){touches.delete(e.pointerId);return}
     p.pending=false;held=true;halt();highlight(0)
   }
   if(!p.drag){
     p.x+=(a-p.x0)*slop/travel;p.y+=(b-p.y0)*slop/travel;
     p.drag=true;canvas.classList.add('dragging')
   }
   lockAt=rail;
   const dx=a-p.x,dy=b-p.y,dt=Math.max(.01,(e.timeStamp-p.time)/1000);
   p.x=a;p.y=b;p.time=e.timeStamp;
   if(touches.size>1){
     const next=fingers();
     setZoom(zoomGoal*next.gap/pinch.gap,pinch,next);
     pinch=next;return
   }
   if(dialog.open&&e.shiftKey&&zoomGoal>1){
     setZoom(zoomGoal,point(a-dx,b-dy),point(a,b));return
   }
   if(view!==-1){view=-1;sync()}
   const factor=3.8/(Math.max(300,Math.min(canvas.clientWidth,canvas.clientHeight))*Math.sqrt(Math.max(1,zoomGoal)));
   yaw=(yaw+dx*factor)%tau;pitch=(pitch+dy*factor)%tau;
   const weight=1-Math.exp(-dt*28);
   vx=clamp(blend(vx,dx*factor/dt,weight),-3.6,3.6);
   vy=clamp(blend(vy,dy*factor/dt,weight),-2.9,2.9);
   wake();
 });
 function drop(e){
   const p=touches.get(e.pointerId);if(!p)return;
   touches.delete(e.pointerId);pinch=null;held=touches.size>0;
   if(held){
     vx=vy=0;
     for(const finger of touches.values()){finger.time=e.timeStamp;finger.drag=true}
     return
   }
   canvas.classList.remove('dragging');
   if(e.type==='pointerup'&&!p.drag&&e.timeStamp-p.start<500&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<9){
     recent=performance.now();choose(p.hit??hitAt(e.clientX,e.clientY,true));
   }else if(!p.pending){
     if(e.timeStamp-p.time>80||e.type!=='pointerup')vx=vy=0;
     wake();
   }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,drop);
 canvas.addEventListener('click',e=>{
   if(e.detail===0&&performance.now()-recent>260){
     if(e.clientX||e.clientY)choose(hitAt(e.clientX,e.clientY));else if(focus)inspect(0);else toggle()
   }
 });
 // Only the model consumes vertical wheel input. At either travel limit the
 // next scroll goes back to the document. Never intercept browser pinch zoom.
 canvas.addEventListener('wheel',e=>{
   if(!dialog.open&&host.getBoundingClientRect?.().top< -host.clientHeight*.35)return;
   if(held||e.ctrlKey||e.metaKey||e.altKey||!e.deltaY||Math.abs(e.deltaX||0)>Math.abs(e.deltaY))return;
   const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?580:1);
   if(dialog.open&&(e.shiftKey||!focus)){
      e.preventDefault();setZoom(zoomGoal*Math.exp(-clamp(delta,-160,160)*.0016),point(e.clientX,e.clientY));return
   }
   // Free page scroll until a device is explicitly selected.
   if(!focus||delta>0&&goal===1||delta<0&&goal===0)return;
   e.preventDefault();
   let dest=goal+clamp(delta,-160,160)/630;
   if(dest<.005)dest=0;
   if(dest>.995)dest=1;
   seek(dest)
 },{passive:false});
 function keys(e){
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.target?.tagName==='INPUT')return;
   switch(e.key){
    case 'v':case 'V':if(!dialog.open)return;look((view+1)%4);break;
    case '1':case '2':case '3':case '4':inspect(Number(e.key));break;
    case 'Escape':if(!focus)return;inspect(0);break;
    case '[':seek(goal-.1);break;
    case ']':seek(goal+.1);break;
    case 'Enter':case ' ':if(e.target!==canvas)return;if(!e.repeat){if(focus)inspect(0);else toggle()}break;
    case 'ArrowLeft':nudge(0,-.18);break;case 'ArrowRight':nudge(0,.18);break;
    case 'ArrowUp':nudge(-.18,0);break;case 'ArrowDown':nudge(.18,0);break;
    case '+':case '=':if(!dialog.open)return;setZoom(zoomGoal*1.12);break;
    case '-':if(!dialog.open)return;setZoom(zoomGoal/1.12);break;
    case '0':reset();break;default:return;
   }
   e.preventDefault();sync();wake();
 }
 host.addEventListener('keydown',keys);dialog.addEventListener('keydown',keys);
 const onResize=()=>{resize=true;wake()};
 new ResizeObserver(onResize).observe(canvas);
 const visibility=()=>{
   if(!active()){
     clearTouches();vx=vy=0;
     cancelAnimationFrame(raf);raf=last=0;return
   }
   wake();
 };
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
   const next=entries[entries.length-1].isIntersecting;
   if(visible!==next){visible=next;visibility()}
 },{rootMargin:'30px'}).observe(host);
 else window.addEventListener('scroll',()=>{
   const now=inFrame();
   if(now!==visible){visible=now;visibility()}
 },{passive:true});
 controls.mobile.addEventListener('change',onResize);
 window.addEventListener?.('pageshow',onResize);
 document.addEventListener('visibilitychange',visibility);
 reduced.addEventListener?.('change',()=>{if(reduced.matches)halt();sync();wake()});
 canvas.addEventListener('webglcontextlost',()=>{lost=true;visibility()});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;onResize()});
 return {select,reset,toggle,spin,expand,aim,seek,inspect,travel,look,center:()=>setZoom(1),pickAt:(x,y)=>choose(hitAt(x,y,true)),adjust:k=>setZoom(zoomGoal*k),sync,pause(value){paused=value;visibility()}};
}

// The studio triptych has no independent clock. One page position always
// yields one pose, even on a fast reverse scroll. Construct only near view.
function makeSwitches(canvas){
 const pass=renderer(canvas);
 if(pass.isSoftware)return null;
 const groups=Array.from({length:3},(_,i)=>{
    const data=mesh(g=>keycap(g,i));
    return {data,points:cloud(data),id:5+i,pivot:[0,0,0],highlight:0,dim:1,lift:1}
 });
 pass.setModel(groups);
 let last='',w=0,h=0;
 return (t,force=false)=>{
   const cw=canvas.clientWidth,ch=canvas.clientHeight;
   if(!cw||!ch)return;
   const ratio=Math.min(devicePixelRatio||1,1.8,1100/cw,1080/ch);
   t=Math.round(clamp(t,0,1)*360)/360;
   const key=[cw,ch,t,ratio].join('/');
   if(!force&&key===last)return;
   last=key;
   w=Math.round(cw*ratio);h=Math.round(ch*ratio);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   // All dimensions are in switch units, so the top housing and electrical
   // pins separate along the same local axis even when the cap is tilted.
   const s=between(t,.035,.96),a=(s-.5)*2,expose=between(s,.08,.56)*(1-between(s,.58,.97));
   const wide=w>h*1.16;
   const rot=rotation(.354-.082*expose,.17*a,.014);
   for(const [i,g] of groups.entries()){
     const side=i===2?0:i?1:-1;
     const back=side!==0;
     const p=back?.77:1.035;
     g.center=back?[side*(wide?2.52:2.06),.97+.19*a*side,-.86]:[.06*a,wide?-.70:-1.27,1.46];
     g.matrix=xyz(back?.146:.09+.093*s,side*.247+(back?.45:.84)*a,-side*.143+.08*a).map(k=>k*p);
     g.camera=rot;g.spread=(back?.46:.98)*expose;
     g.dim=back?.82:1;g.highlight=back?0:.026*expose
   }
   const [sw,sh,x,y]=bounds(groups,rot);
   const sc=.918*Math.min(w/sw,h/sh),fr={s:sc,dx:-x*sc,dy:y*sc};
   for(const g of groups)g.projection=fr;
   pass.draw(groups,rot,sc,fr.dx,fr.dy,t*2.8,0,0,key)
 }
}

return {makeScene,makeSwitches,prepareDock};
})();
return {makeScene,makeSwitches,prepareDock};
})();
