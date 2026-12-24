"use strict";
window.ErashuScene=(()=>{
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
const {gamepad}=(()=>{
// Erashu Studio / game controller. All distances are in model units.
// Sculpted shell halves, removable panels, circuit inlays and machined controls.
function gamepad(g) {
  const {sin,cos,hypot,PI} = Math, TAU = 2 * PI
  const mat = (color,metal=.5,rough=.4,glow=0) => ({color,metal,rough,glow})
  const m = {
    polymer:mat('#252429',.34,.39), soft:mat('#16161a',.21,.44),
    crown:mat('#464349',.67,.33), panel:mat('#353338',.54,.38),
    carbon:mat('#28272b',.59,.32), shine:mat('#555158',.84,.27),
    gap:mat('#09090b',.16,.58), gasket:mat('#111014',.22,.42),
    edge:mat('#1d1c21',.5,.32), core:mat('#371214',.46,.3),
    rubber:mat('#222225',.1,.66), tread:mat('#373538',.11,.64),
    key:mat('#28262a',.23,.31), ivory:mat('#fff0d8',.15,.34,.25),
    bolt:mat('#716b6b',.87,.25), graphite:mat('#37363b',.56,.38),
    led:mat('#ff301f',.17,.22,.99), red:mat('#fa1d10',.49,.24,.5),
    scarlet:mat('#c3120b',.71,.19,.15), ox:mat('#5a0c0e',.65,.23,.09),
    ruby:mat('#930909',.63,.18,.13), vin:mat('#260d10',.58,.21,.04),
    amber:mat('#ff5931',.52,.27,.7), foil:mat('#c93a20',.84,.22,.25),
    ghost:mat('#a1998e',.7,.46), copper:mat('#df9460',.82,.26,.08),
    enamel:mat('#32161a',.43,.31), silicon:mat('#22232a',.56,.27),
    nickel:mat('#b3a9a4',.93,.23), brass:mat('#ffbe74',.75,.31,.12),
  }
  const lerp=(x,y,t)=>x*(1-t)+y*t
  const back=[0,0,-1.13], face=[0,0,1.35], board=[0,0,-.12]
  const rail=s=>[s*.53,-.27,.48]
  const line = (arr,z,r,ma,k=7) => g.tube(arr.map(([x,y])=>[x,y,z]),r,ma,k)
  const cylinder=(x,y,z,r,d,ma,n=40,b=.0) => g.cyl([x,y,z],r,d,ma,'z',n,b)
  const halo=(x,y,z,r,t,ma,n=44,k=8) => g.ring([x,y,z],r,t,ma,'z',n,k)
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
  function panelLogo(cx,cy,z,s,ma,side=1){
    for(let i=-1;i<=1;i++){
      let x=cx+s*i*.102
      plate([[x-.080*s,cy-.081*s],[x-.013*s,cy-.081*s],[x+.080*s,cy+.081*s],[x+.013*s,cy+.081*s]],z,z+side*.009,.002,ma)
    }
  }
  function screw(x,y,z,dir=1,r=.043){
    cylinder(x,y,z,r*1.25,.009,m.gap,18)
    cylinder(x,y,z+.005*dir,r,.013,m.bolt,14,.005)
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
    g.tube(h.map(([x,y])=>[x*.988,y*.976,-.004]),.009,s===-1?m.red:m.scarlet,6)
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
  rimPath(innerCase,.068,.021,m.graphite)
  g.box([0,.407,.083],[1.583,1.065,.068],.03,m.gasket)
  g.box([0,.407,.128],[1.461,.995,.065],.03,m.carbon)
  g.box([0,.427,.167],[1.275,.757,.018],.009,m.soft)
  panelLogo(0,.424,.178,1.76,m.shine)
  for(let i=-4;i<=4;i++)
    g.box([.115*i,.012,.162],[.069,.047,.018],0,m.copper)
  for(const s of [-1,1]){
    g.box([.743*s,.395,.149],[.04,.754,.061],.008,m.shine)
    g.box([.741*s,.395,.18],[.017,.542,.01],0,m.scarlet)
    for (const [x,y] of [[.868,.805],[.871,-.149],[1.736,.467],[1.836,-1.203],[2.278,-.936]]){
      cylinder(s*x,y,.114,.068,.115,m.graphite,16)
      cylinder(s*x,y,.174,.058,.01,m.bolt,16)
      cylinder(s*x,y,.182,.034,.009,m.gap,12)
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
    const axis=[s*.345,-.939,0]
    const pos=t=>[s*1.852+axis[0]*t,-.477+axis[1]*t,.142]
    const can=(t,d,r,ma,seg=20)=>g.cyl(pos(t),r,d,ma,axis,seg)
    can(0,.547,.131,m.bolt)
    can(0,.35,.134,m.carbon)
    can(-.217,.028,.134,m.ox)
    can(-.247,.017,.134,m.red)
    can(.211,.027,.134,m.soft)
    can(.279,.031,.084,m.graphite)
    can(.379,.204,.03,m.nickel,12)
    const weight=pos(.442)
    weight[0]+=.055*s
    g.cyl(weight,.109,.111,m.copper,axis,16)
    for(let j=0;j<3;j++){
      const ribbon=[[1.746+j*.037,-.218],[1.633+j*.037,-.093],[1.431+j*.037,-.093],
        [1.223+j*.037,.106+j*.04],[.773,.106+j*.04]]
      line(mirror(ribbon,s),.145,.014,[m.scarlet,m.gap,m.foil][j],6)
    }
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
  plate(pcb.map(([x,y])=>[x*.983,.42+.953*(y-.42)]),.061,.048,.005,m.enamel,m.foil)
  plate(pcb.map(([x,y])=>[x*.983,.42+.953*(y-.42)]),.112,.119,.004,m.vin,m.copper)
  // A small pin grid and a graphite heat spreader on each IC.
  function chip(x,y,size,pins,main=false){
    g.box([x,y,.15],[size,size,.06],.012,m.gasket)
    g.box([x,y,.18],[size*.88,size*.88,.017],.006,m.silicon)
    if(main) {
      panelLogo(x,y,.189,.76,m.red)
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
      line(p,.123,i===8?.012:.008,[m.red,m.foil,m.copper,m.led,m.scarlet][i%5],5)
      cylinder(x,y,.129,.018,.008,i%4===0?m.amber:m.copper,8)
    })
    for(let i=0;i<6;i++){
      const x=s*(.074+.087*i)
      g.box([x,1.002,.134],[.057,.123,.026],0,m.brass)
      g.box([x,1.026,.15],[.057,.021,.008],0,m.nickel)
    }
    for(const [x,y] of [[.369,.485],[.778,.794],[1.011,-.225],[1.071,.931],[1.534,.262]]){
      cylinder(x*s,y,.161,.052,.071,m.silicon,14)
      cylinder(x*s,y,.198,.047,.012,m.nickel,14)
      g.box([x*s,y,.205],[.056,.008,.004],0,m.soft)
    }
    for(const [x,y] of [[.401,.98],[.92,-.26],[1.488,.11],[1.618,.944]]){
      cylinder(x*s,y,.135,.047,.021,m.brass,14)
      cylinder(x*s,y,.146,.025,.005,m.gap,12)
    }
    for(let i=0;i<6;i++){
      const x=(.43+.082*i)*s
      g.box([x,-.145,.144],[.047,.076,.026],0,m.nickel)
      g.box([x,-.145,.153],[.051,.043,.029],0,i%3===0?m.led:m.gasket)
    }
    // Rear side of the board. Plated holes carry a second set of traces.
    for(const [x,y] of [[.401,.98],[.92,-.26],[1.488,.11],[1.618,.944]]){
      cylinder(x*s,y,.044,.047,.012,m.brass,12)
      cylinder(x*s,y,.036,.025,.008,m.gap,12)
    }
    for(let i=0;i<7;i++){
      const pins=[[.78,.61],[.81,.718],[.865,.31],[1.138,.552],[1.3,.237],[1.561,.56],[1.654,.454]]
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
    g.box([.564*s,.655,.032],[.317,.3,.052],.011,m.polymer)
    for(let i=0;i<8;i++){
      g.box([(.445+.034*i)*s,.473,.035],[.019,.075,.017],0,m.copper)
    }
  }
  g.box([0,.415,.023],[.385,.385,.051],.009,m.gasket)
  panelLogo(0,.415,-.003,.72,m.copper,-1)
  // Two independent gimbal housings with collars and keyed drive shafts.
  for (const [x,y] of [[-1.287,.724],[.646,.075]]){
    cylinder(x,y,.026,.163,.055,m.gasket,22)
    cylinder(x,y,-.009,.118,.021,m.shine,22)
    cylinder(x,y,-.021,.066,.012,m.gap,12)
    g.box([x,y,.146],[.432,.432,.064],.021,m.carbon)
    cylinder(x,y,.185,.177,.038,m.bolt,28,.008)
    cylinder(x,y,.198,.147,.024,m.gap,28)
    halo(x,y,.201,.144,.011,m.red,28,6)
    cylinder(x,y,.215,.077,.046,m.nickel,18,.006)
    g.box([x,y,.24],[.08,.038,.007],0,m.gasket)
  }
  for(let i=0;i<4;i++){
    const a=TAU*i/4
    for (const [x,y,d] of [[-.654,.072,.193],[1.315,.744,.344]]){
      const u=x+d*cos(a), v=y+d*sin(a)
      cylinder(u,v,.143,.098,.038,m.ox,18)
      cylinder(u,v,.164,.077,.022,m.copper,18)
      cylinder(u,v,.174,.048,.021,m.gasket,16)
    }
  }
  // Bridge / central machined crest.
  g.move(face)
  const centerPlate = bez([[-.817,1.178],[-.431,1.115,.431,1.115,.817,1.178],
    [.524,.604],[.24,.331],[-.24,.331],[-.524,.604]],8)
  plate(centerPlate,.246,.281,.012,m.gap,m.gap)
  plate(centerPlate.map(([x,y])=>[x*.963, .83+(y-.83)*.952]),.278,.32,.022,m.carbon,m.crown)
  panelLogo(0,.864,.321,1.30,m.red)
  line([[-.324,1.07],[.324,1.07]],.32,.011,m.gap)
  line([[-.119,1.07],[.119,1.07]],.326,.007,m.led)
  for(const s of [-1,1]){
    screw(s*.441,.665,.321,1,.025)
    const shellWing=bez([[.291,.407],[.55,.619],[.817,1.19],
      [1.022,1.242,1.213,1.287,1.359,1.264],[1.68,1.23,1.84,.982,1.949,.766],[1.169,.068],[1.105,-.23],[.924,-.26]],6)
    plate(mirror(shellWing,s),.244,.273,.014,m.panel,m.shine)
    line(mirror([[.821,1.169],[.559,.614],[.299,.38]],s),.277,.009,m.gap)
    line(mirror([[.247,.333],[.05,.15],[.019,.084]],s),.254,.011,m.edge)
    g.box([s*.115,-.19,.268],[.174,.094,.045],.023,m.gap)
    g.box([s*.115,-.19,.289],[.137,.067,.039],.017,m.graphite)
    g.box([s*.115,-.19,.309],[.046,.008,.003],.001,m.ghost)
    if(s===1)g.box([s*.115,-.19,.309],[.008,.037,.003],.001,m.ghost)
    screw(s*1.781,.851,.276,1,.035)
    screw(s*.994,-.325,.247,1,.035)
  }
  cylinder(0,.174,.273,.114,.068,m.gap,30,.011)
  cylinder(0,.174,.304,.094,.041,m.carbon,30,.012)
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
    g.move([s*.48,.395,.06])
    const shoulder=bez([[.825,1.185],[.89,1.414,1.165,1.515,1.39,1.482],
      [1.629,1.45,1.835,1.238,1.84,1.091],[1.643,1.021],[.858,1.016]],7)
    plate(mirror(shoulder,s),-.121,.172,.064,m.graphite,m.crown,true)
    plate(mirror(inset(shoulder,1.31,1.26,.935),s),-.083,.185,.027,m.gasket,m.edge,true)
    const trigger=bez([[1.018,1.125],[1.081,1.371,1.147,1.594,1.371,1.59],
      [1.567,1.586,1.689,1.392,1.68,1.08],[1.526,.99],[1.134,1.043]],8)
    plate(mirror(trigger,s),-.096,-.417,.058,m.edge,m.soft,true)
    plate(mirror(inset(trigger,1.362,1.24,.861),s),-.404,-.449,.029,m.rubber,m.graphite,true)
    const seam=bez([[.955,1.342],[1.211,1.57,1.613,1.476,1.771,1.229]],12)
    line(mirror(seam,s),.062,.013,s===-1?m.led:m.scarlet)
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
    g.box([-x,y,.348],[s,s,.028],.01,m.core)
    g.box([-x,y,.363],[s*.82,s*.82,.016],.006,m.vin)
    for(let k=0;k<5;k++){
      let q=s*(k/5-.4)
      g.box([-x+q,y+s*.513,.35],[s*.09,s*.17,.012],0,m.foil)
      g.box([-x+q,y-s*.513,.35],[s*.09,s*.17,.012],0,m.foil)
    }
    g.box([-x+s*.15,y+s*.15,.375],[s*.12,s*.12,.008],.001,m.red)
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
  // Rear inspection hatch, conductive contacts and vents.
  g.move([0,0,-1.28])
  const hatch=bez([[-.708,.873],[-.638,.978],[.638,.978],[.708,.873],[.631,.056],[.512,-.064],[-.512,-.064],[-.631,.056]],4)
  plate(hatch,-.376,-.392,.012,m.gap)
  plate(inset(hatch,0,.42,.966),-.388,-.423,.029,m.soft,m.graphite)
  panelLogo(0,.617,-.423,1.56,m.graphite,-1)
  for(let j=-3;j<=3;j++)g.box([j*.124,.153,-.428],[.074,.04,.011],.004,m.bolt)
  g.box([0,.332,-.423],[.359,.023,.012],.003,m.scarlet)
  for(let s of [-1,1]){
    for(let i=0;i<6;i++){
      const a=.887+.098*i
      g.box([s*a,.411,-.383],[.047,.41,.016],.007,m.gap,[0,0,-s*.295])
    }
    screw(s*1.677,.866,-.382,-1)
    screw(s*.71,-.187,-.381,-1,.038)
    cylinder(s*1.21,.89,-.383,.143,.018,m.gap,28,.007)
    cylinder(s*1.21,.89,-.409,.117,.043,m.carbon,28,.012)
    halo(s*1.21,.89,-.432,.062,.005,m.bolt,24,6)
  }
  g.move(back)
  g.box([0,1.217,-.061],[.419,.049,.189],.021,m.gap)
  g.box([0,1.231,-.061],[.326,.03,.128],.012,m.bolt)
  g.box([0,1.245,-.061],[.297,.028,.094],.013,m.gap)
  g.box([0,1.26,-.061],[.2,.007,.019],.002,m.scarlet)
  g.cyl([0,-.36,-.059],.102,.026,m.gap,'y',30,.009)
  g.ring([0,-.373,-.059],.07,.01,m.bolt,'y',28,6)
  // Revolve a hand-cut radial section around the z axis. Each point is
  // [radius, height, normal tilt in radians, finish of its outgoing strip].
  function turn(x,y,sections,n=46){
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
    cylinder(x,y,.318,r*.826,.034,m.gap,48,.008)
    // Pivot socket is revealed as the rubber cap lifts off.
    cylinder(x,y,.339,r*.475,.024,m.polymer,26)
    cylinder(x,y,.352,r*.325,.022,m.graphite,26)
    cylinder(x,y,.365,r*.273,.01,m.gap,26)
    g.box([x,y,.373],[.136,.072,.028],.009,m.bolt)
    g.box([x,y,.387],[.077,.03,.005],0,m.gap)
    halo(x,y,.353,r*.926,.004,m.shine)
    halo(x,y,.346,r*.794,.023,m.scarlet)
    halo(x,y,.356,r*.767,.017,m.led)
    halo(x,y,.347,r*.713,.008,m.red,48,6)
    g.move([0,0,1.89])
    cylinder(x,y,.328,.299*v,.012,m.gap,36)
    cylinder(x,y,.288,.119*v,.072,m.graphite,24)
    cylinder(x,y,.251,.078*v,.012,m.gap,24)
    turn(x,y,[
      [.303*v,.329,0,m.soft],[.297*v,.37,.235,m.gasket],[.26*v,.412,.818,m.soft],
      [.16*v,.452,1.17,m.graphite],[.135*v,.482,.452,m.graphite],[.129*v,.55,.1,m.soft],
      [.239*v,.572,-1.4,m.gasket],[.294*v,.589,-.764,m.rubber],[.31*v,.608,-.364,m.rubber],
      [.31*v,.675,.196,m.rubber],[.29*v,.694,1.088,m.tread],[.249*v,.702,1.6,m.rubber],
      [.216*v,.69,2.12,m.rubber],[.16*v,.68,1.749,m.rubber],[.084*v,.672,1.72,m.rubber]
    ],50)
    cylinder(x,y,.667,.085*v,.01,m.rubber,32)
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
  cylinder(dx,dy,.313,.425,.101,m.gap,52,.029)
  halo(dx,dy,.329,.403,.016,m.carbon,48)
  for(let i=0;i<4;i++){
    const a=TAU*i/4
    cylinder(dx+.231*cos(a),dy+.231*sin(a),.365,.062,.017,m.graphite,14)
  }
  cylinder(dx,dy,.37,.085,.026,m.polymer,20)
  g.move([0,0,1.74])
  const rocker=[]
  for(let k=0;k<4;k++) {
    const t=k*PI/2
    for(const [u,v] of [[.347,-.094],[.347,.094],[.327,.113],[.145,.113],[.113,.145],[.113,.327]])
      rocker.push([dx+u*cos(t)-v*sin(t),dy+u*sin(t)+v*cos(t)])
    g.box([dx+.256*cos(t),dy+.256*sin(t),.511],[.104,.013,.004],.001,m.ghost,[0,0,t])
  }
  plate(rocker,.35,.509,.022,m.graphite,m.edge)
  // Abstract face glyphs, positioned in a diamond on a central black surround.
  const [cx,cy]=[1.315,.744]
  for(let k=0;k<4;k++){
    const t=k*PI/2, x=cx+.344*cos(t), y=cy+.344*sin(t)
    g.move(face)
    cylinder(x,y,.299,.205,.079,m.gap,34,.018)
    halo(x,y,.329,.192,.011,m.carbon,32,6)
    cylinder(x,y,.341,.108,.014,m.carbon,18)
    cylinder(x,y,.353,.062,.012,m.bolt,16)
    g.move([.043*cos(t),.043*sin(t),1.77])
    cylinder(x,y,.401,.177,.184,m.key,40,.031)
    cylinder(x,y,.484,.147,.024,m.polymer,36,.011)
    const glyph=p=>line(p.map(([a,b])=>[a+x,b+y]),.498,.01,m.ivory,8)
    if(k===0)halo(x,y,.498,.083,.01,m.ivory,28,8)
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
const {keycap,chip}=(()=>{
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
function slashes(g, size, yAt, normAt, pad = 0, inset = cavity) {
  for (let k=-1; k<=1; ++k) {
    const x0 = size * .294 * k
    for (const [add, height, mat] of [[.024,.003,inset],[.007,.007,cherry],[0,.012,led]]) {
      const extent = (.361 + add) * size, halfWidth = (.096 + add) * size
      const point = (x,z) => [x, yAt(x,z) + height * size + pad, z]
      let prevL, prevR, prevNL, prevNR
      for (let i=0; i<=12; ++i) {
        const z = (i/6 - 1) * extent, x = x0 - .442*z
        const l=point(x-halfWidth,z), r=point(x+halfWidth,z)
        const nl=normAt(l[0],z), nr=normAt(r[0],z)
        if (i) {
          g.tri(prevL,l,r,mat,prevNL,nl,nr)
          g.tri(prevL,r,prevR,mat,prevNL,nr,prevNR)
        }
        prevL=l; prevR=r; prevNL=nl; prevNR=nr
      }
    }
  }
}

// Topography sampled analytically. This keeps the gloss rolling smoothly
// along the bowl while the slash inlays stay flush with the concave surface.
const bowl = (x,z) => 1.226 + .084*x*x + .027*z*z - .037*z
const slope = (x,z) => unit([-.168*x,1,.037-.054*z])
function capShell(g) {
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
  const surface = finish('#26262b',.13,.42)
  const side = finish('#1a1a20',.21,.39)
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
  for (let i=14;i>=1;i--) ring(.85*i/15,.169*i/15,0,HALF,surface,true)
  for (let i=0;i<old.length;++i) {
    const [a,na] = old[i], [b,nb] = old[(i+1)%old.length]
    g.tri([0,bowl(0,0),0],b,a,surface,slope(0,0),nb,na)
  }
  slashes(g,1.027,bowl,slope)
  g.cyl([0,.75,0],.335,.52,graphite,'y',40,.03)
  g.cyl([0,.49,0],.243,.026,cavity,'y',32,.006)
  for (const w of [-1,1]) {
    g.box([0,.765,w*.591],[.046,.433,.54],.006,black)
    g.box([w*.591,.765,0],[.54,.433,.046],.006,black)
  }
}

function keycap(g) {
  g.move([0,.99,0])
  capShell(g)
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
  for (let i=0;i<=240;i++) {
    const t=i/240, a=8.5*TAU*t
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

// Stamped contacts. A single profile at either side of the strip describes
// the gull-wing bends. One contact is 36 triangles including both end caps.
function pin(g,side,x) {
  const p=[[1.255,-.094],[1.462,-.094],[1.534,-.158],[1.598,-.339],[1.716,-.339]]
  const l=.094
  const strip = (i,d) => turn(side,x+d*l/2,p[i][1],p[i][0])
  for(let i=1;i<p.length;i++) {
    const a=strip(i-1,-1), b=strip(i-1,1), c=strip(i,1), d=strip(i,-1)
    const lower=[a,b,c,d].map(([x,y,z])=>[x,y-.053,z])
    const [e,f,h,k]=lower
    const quad=(a,b,c,d,m)=>{ g.tri(a,b,c,m);g.tri(c,d,a,m) }
    quad(a,d,c,b,gold)
    quad(e,f,h,k,copper)
    quad(a,e,k,d,copper)
    quad(b,c,h,f,copper)
    if (i===1) quad(a,b,f,e,gold)
    if (i===p.length-1) quad(c,d,k,h,gold)
  }
}
function route(g,side,y,points,width,mat) {
  // Route a thin strip through a sequence of 45° bends, with miter joins.
  let left,right
  const normal=(i,j)=>{
    const [x,z]=points[i], [x2,z2]=points[j], n=Math.hypot(x2-x,z2-z)
    return [(z2-z)/n,(x-x2)/n]
  }
  for (let i=0;i<points.length;i++) {
    const [x,z]=points[i], j=Math.min(i+1,points.length-1)
    const a=i?normal(i-1,i):normal(0,1), b=i===j?a:normal(i,j)
    const scale=width*.5/(1 + a[0]*b[0]+a[1]*b[1])
    const dx=(a[0]+b[0])*scale, dz=(a[1]+b[1])*scale
    const l=turn(side,x-dx,y,z-dz), r=turn(side,x+dx,y,z+dz)
    if(i) {g.tri(left,l,r,mat); g.tri(left,r,right,mat)}
    left=l;right=r
  }
}
function smd(g,s,x,y,z,w,d) {
  detail(g,s,x,y,z,w,.051,d,graphite)
  for(const t of [-1,1]) detail(g,s,x,y,z+t*d*.39,w+.004,.059,d*.209,silver)
}
function chip(g) {
  // Lead frame, its underbody solder pads and recessed die access.
  g.move([0,-.94,0])
  plate(g,[0,-.261,0],2.513,2.513,.099,.13,.026,ceramic,steel)
  plate(g,[0,-.317,0],1.41,1.41,.036,.12,.012,cavity,graphiteEdge)
  for(let s=0;s<4;s++) {
    for(let k=-5;k<=5;k++) {
      for(let j=0;j<3;j++) {
        if (Math.abs(k)===5 && j<2)continue
        detail(g,s,k*.18,-.316,.821+j*.145,.110,.024,.094,gold)
      }
    }
    for(let k=-2;k<=2;k++) smd(g,s,k*.202,-.327,.558,.105,.157)
  }
  // Lower substrate and exposed contacts.
  g.move([0,-.49,0])
  plate(g,[0,-.091,0],2.747,2.747,.243,.146,.025,black,graphiteEdge)
  plate(g,[0,.038,0],2.663,2.663,.043,.141,.01,led,cherry)
  plate(g,[0,.060,0],2.478,2.478,.013,.137,.003,ceramic,graphiteEdge)
  plate(g,[0,.066,0],1.474,1.474,.014,.118,.004,black,steel)
  plate(g,[0,.075,0],1.273,1.273,.009,.113,.003,graphite,graphiteEdge)
  for(let s=0;s<4;s++) {
    for(let i=-4;i<=4;i++) {
      const x=i*.122
      detail(g,s,x,.070,.882,.061,.009,.117,trace)
      detail(g,s,x,.070,1.055,.061,.009,.117,gold)
      detail(g,s,x*.75,.081,.453,.053,.004,.041,steel)
    }
    for(const x of [.747,.844,.941]) {
      route(g,s,.07,[[x,.378],[x,.701],[x+.126,.827],[x+.126,1.087]],.013,graphiteEdge)
      detail(g,s,x+.126,.072,1.087,.044,.008,.043,copper)
    }
    for(let i=-6;i<=6;i++) {
      pin(g,s,i*.181)
      detail(g,s,i*.181,-.115,1.371,.137,.126,.034,cavity)
    }
    detail(g,s,0,-.025,1.376,1.63,.012,.012,steel)
  }
  // Organic substrate, four banks of discrete components and copper traces.
  g.move([0,-.11,0])
  plate(g,[0,.104,0],2.805,2.805,.104,.152,.02,graphite,steel)
  plate(g,[0,.159,0],2.658,2.658,.015,.149,.004,black)
  for (let s=0;s<4;s++) {
    for (let i=-7;i<=7;i++) {
      const x=i*.145
      const k=(i+8)%4
      const points=[[x*.72,.672],[x*.72,.754+k*.032],[x*.89,.754+k*.032+Math.abs(x*.17)],[x*.89,1.032],[x,1.032+Math.abs(x*.11)],[x,1.267]]
      route(g,s,.169,i?points:[[0,.699],[0,1.267]],.013,i%4?trace:gold)
      g.cyl(turn(s,x,.17,1.265),.023,.012,copper,'y',8)
      if (i%2) smd(g,s,x,.2,1.161,.066,.103)
    }
    g.cyl(turn(s,1.17,.177,1.169),.076,.017,steel,'y',16)
    g.cyl(turn(s,1.17,.188,1.169),.045,.009,cavity,'y',8)
  }
  // Separate die and its beveled ceramic carrier.
  g.move([0,.269,0])
  plate(g,[0,.217,0],1.658,1.658,.095,.117,.015,steel,graphiteEdge)
  plate(g,[0,.277,0],1.558,1.558,.054,.103,.01,copper,gold)
  const glass = finish('#31080c',.69,.13)
  for (const s of [0,1,2,3]) {
    const pos=turn(s,.363,.322,.363)
    plate(g,pos,.694,.694,.075,.042,.008,glass,cherry)
    for(let i=0;i<6;i++) {
      const x=.061+i*.046
      route(g,s,.361,[[x,.059],[x,.338],[x+.17,.508],[x+.17,.641]],.013,i%3?cherry:vermilion)
    }
    for(let j=0;j<3;j++)detail(g,s,.533,.362,.116+j*.1,.228,.006,.069,cherry)
  }
  // Dark, milled, stepped heat spreader with shoulder engraving.
  g.move([0,.934,0])
  plate(g,[0,.334,0],2.323,2.323,.136,.219,.031,black,graphiteEdge)
  plate(g,[0,.412,0],2.283,2.283,.038,.211,.008,cherry,ledEdge)
  plate(g,[0,.492,0],2.332,2.332,.14,.202,.037,graphite,steel)
  plate(g,[0,.553,0],2.068,2.068,.047,.16,.015,cavity)
  plate(g,[0,.58,0],2.00,2.00,.04,.154,.011,ceramic,graphiteEdge)
  for (let s=0;s<4;s++) {
    // Long outer chamfer and a row of dark cooling ribs.
    detail(g,s,0,.565,1.068,1.455,.008,.024,cavity)
    detail(g,s,-.534,.574,1.068,.276,.01,.013,s===0?led:steel)
    for(let i=0;i<6;i++) {
      detail(g,s,.309+i*.082,.494,1.168,.045,.071,.009,cavity)
    }
    route(g,s,.603,[[.508,.865],[.74,.865],[.865,.74],[.865,.508]],.017,graphiteEdge)
    for (let i=0;i<3;i++)
      route(g,s,.602,[[.10+i*.094,.844],[.159+i*.094,.754]],.037,steel)
  }
  // Orientation pin on the lid, physically offset from the facing edge.
  g.cyl([-.775,.606,.758],.045,.01,cavity,'y',20)
  g.cyl([-.775,.613,.758],.024,.009,led,'y',16)
  slashes(g,1.19,()=>.602,()=>[0,1,0],.001)
  g.move([0,0,0])
}

return {keycap,chip};
})();
const {renderer}=(()=>{
// Model coordinates are Y-up, in front of an orthographic camera looking along -Z.
// Each triangle has position, normal, disassembly vector, sRGB color and finish.
const vertex = `
  attribute vec3 aPosition, aNormal, aOffset, aTint, aFinish;
  uniform mat3 uOrientation;
  uniform vec2 uScale, uShift;
  varying mediump vec2 vAssembly;
  uniform float uOpen;
  varying vec3 vNormal, vPosition, vTint, vFinish, vLocal;
  void main() {
    vLocal = aPosition;
    vAssembly = vec2(aOffset.z,uOpen);
    vPosition = uOrientation * (aPosition + uOpen * aOffset);
    vNormal = uOrientation * aNormal;
    vTint = aTint;
    vFinish = aFinish;
    gl_Position = vec4(vPosition.xy * uScale + uShift, -vPosition.z * .18, 1.);
  }
`;
const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif
  uniform int uKind;
  varying mediump vec2 vAssembly;
  varying vec3 vNormal, vPosition, vTint, vFinish, vLocal;

  // Rectangular light sources in a small studio, blurred by the surface finish.
  float softbox(vec3 r, vec3 axis, vec3 tangent, vec2 extent, float blur) {
    vec2 p = abs(vec2(dot(r,tangent),dot(r,cross(axis,tangent))));
    vec2 d = max(p - extent, vec2(0.));
    return smoothstep(.05,.65,dot(r,axis)) * exp2(-dot(d,d) / (blur*blur));
  }

  // Distance to the three luminous slash inlays in their own plane.
  float inlay(vec2 q, float dz, float pitch, float width, float height) {
    float x = abs(q.x);
    vec2 d = vec2(min(x,abs(x-pitch))-width,abs(q.y)-height);
    return length(vec3(max(d,vec2(0.)),dz));
  }

  // Return light visibility and reflected red light. Work in the original
  // part coordinates so reflections stay attached as the assembly opens.
  vec2 controls(vec3 p) {
    vec2 stick = p.x < 0. ? p.xy-vec2(-1.287,.724) : p.xy-vec2(.646,.075);
    float radius = p.x < 0. ? .485 : .438;
    vec2 rocker = p.xy - vec2(-.654,.072);
    vec2 buttons = abs(p.xy - vec2(1.315,.744));
    vec2 button = vec2(max(buttons.x,buttons.y)-.344,min(buttons.x,buttons.y));
    float seat = min(length(stick)-radius,min(length(rocker)-.425,length(button)-.205));
    float base = smoothstep(.15,.225,p.z) * (1.-smoothstep(.277,.336,p.z));
    float contact = base * (1.-smoothstep(-.05,.085,seat));
    vec2 offset = vec2(.096,-.128);
    float shade = length(stick-offset) - radius;
    float under = 1.-smoothstep(.31,.49,p.z);
    float shadow = (1.-smoothstep(-.25,.19,shade)) * under;
    shadow *= smoothstep(.15,.24,p.z) * (1.-smoothstep(.0,.62,vAssembly.y));
    float visibility = (1.-.82*contact) * (1.-.8*shadow);

    // Spill from the LED rings falls off with distance to the actual tubes.
    float ring = length(vec2(length(stick)-.767*radius,p.z-.356));
    float lift = abs(vAssembly.x-1.35)*vAssembly.y;
    float spill = .36*exp2(-26.*(ring+lift));
    vec2 badge = vec2(p.x-.574*(p.y-.864),p.y-.864);
    spill += .102*exp2(-35.*inlay(badge,p.z-.33,.133,.043,.105));
    return vec2(visibility,spill);
  }

  // The switch skirt and CPU lid shade the lower layers while assembled.
  vec2 hardwareLight(vec3 p) {
    bool cap = uKind == 2;
    float extent = max(abs(p.x),abs(p.z));
    float size = cap ? 1.027 : 1.19;
    float height = cap ? 1.226+.084*p.x*p.x+.027*p.z*p.z-.037*p.z : .605;
    vec2 q = vec2(p.x+.442*p.z,p.z);
    float logo = inlay(q,p.y-height,.294*size,.096*size,.361*size);
    vec2 seam = vec2(extent,p.y) - (cap ? vec2(1.112,.323) : vec2(1.14,.412));
    float spill = .11*exp2(-17.*logo) + .21*exp2(-31.*length(seam));
    float shade = (1.-smoothstep(.70,1.47,extent)) * (1.-smoothstep(.20,.43,p.y));
    return vec2(1.-shade*.67*(1.-smoothstep(0.,.83,vAssembly.y)),spill);
  }
  void main() {
    vec3 n = normalize(vNormal);
    if (n.z < 0.) n = -n;
    float metal = vFinish.x, rough = vFinish.y, emission = vFinish.z;
    vec3 eye = normalize(vec3(0.,0.,11.) - vPosition);
    // A finite lighting rig gives flat machined faces a moving highlight too.
    vec3 r = normalize(reflect(-eye,n) + .23*vPosition);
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
    float ambient = .08+.055*n.y+.14*fill+key*(.22+.83*pool);
    float sky = max(0.,.78*r.y-.32*r.x+.18);
    float f0 = .027+.085*metal;
    vec3 warm = vec3(1.,.91,.83);
    vec3 red = vec3(1.,.013,.004);
    vec3 base = vTint*vTint;
    vec3 glossTint = mix(vec3(1.),.35+.75*vTint,metal);
    vec3 reflection = vec3(.007+.125*sky*sky);
    reflection += gloss*gloss*((top*4.8+crown*8.)*warm + right*6.8*vec3(.82,.89,1.));
    reflection += grazing*(.035+.37*max(0.,n.y))*warm;
    vec3 color = base*ambient + glossTint*(f0+.44*grazing)*reflection;
    color += red*(.055*floorLight*floorLight+(strip+.68*back)*gloss*gloss*(.19+metal*.47+.59*grazing));
    vec2 light = uKind == 1 ? controls(vLocal) : hardwareLight(vLocal);
    color = color * light.x + red * light.y;
    color += emission*(2.75*base+.12*vTint);
    // Roll off highlights without lifting the black point.
    vec3 excess = max(vec3(0.),color-.56);
    color = min(color,vec3(.56))+.44*excess/(excess+.44);

    // Object-space micrograin. Elongated cells follow the brushed faces.
    vec3 cell = floor(vLocal*mix(vec3(160.),vec3(29.,178.,157.),metal));
    vec3 grain = fract(cell*vec3(.1031,.1030,.0973));
    grain += dot(grain,grain.yzx+19.19);
    float fleck = fract((grain.x+grain.y)*grain.z)-.5;
    gl_FragColor = vec4(sqrt(max(color,vec3(0.))) + fleck*(.015+.025*metal),1.);
  }
`;

function webgl(canvas, gl) {
  const program = gl.createProgram();
  for (const [stage, source] of [[gl.VERTEX_SHADER,vertex], [gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(stage);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(error);
  }
  const buffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [i,name] of ['aPosition','aNormal','aOffset','aTint','aFinish'].entries()) {
    const location = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,3,gl.FLOAT,false,60,i*12);
  }
  const orientation = gl.getUniformLocation(program, 'uOrientation');
  const scaleXY = gl.getUniformLocation(program, 'uScale');
  const shift = gl.getUniformLocation(program, 'uShift');
  const kind = gl.getUniformLocation(program, 'uKind');
  const open = gl.getUniformLocation(program, 'uOpen');
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0,0,0,0);
  let count = 0;
  return {
    isSoftware:false,
    setModel(data,id='pad') {
      gl.uniform1i(kind,id==='pad'?1:id==='key'?2:3);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      count = data.length/15;
    },
    draw(rotation, scale, explosion=0, shiftX=0, shiftY=0) {
      const {width, height} = canvas;
      if (!width || !height) return;
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(scaleXY,scale*2/width,scale*2/height);
      gl.uniform2f(shift,shiftX*2/width,-shiftY*2/height);
      gl.uniformMatrix3fv(orientation,false,rotation);
      gl.uniform1f(open,explosion);
      gl.drawArrays(gl.TRIANGLES,0,count);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}

// The CPU path uses the same 3D data and a Z buffer. Lighting at the vertices
// keeps the inner scanline loop down to depth tests and color interpolation.
function software(canvas) {
  const ctx = canvas.getContext('2d',{alpha:true});
  let model, image, depth;
  const scratch = new Float64Array(18);
  function render(rotation, scale, explosion=0, shiftX=0, shiftY=0) {
    const {width:w,height:h} = canvas, data = model;
    if (!w || !h || !data) return;
    if (!image || image.width!==w || image.height!==h) {
      image = ctx.createImageData(w,h);
      depth = new Float32Array(w*h);
    } else image.data.fill(0);
    const pixels = image.data, p = scratch;
    const originX = w*.5-.5+shiftX, originY = h*.5-.5+shiftY;
    depth.fill(-Infinity);
    const [m0,m1,m2,m3,m4,m5,m6,m7,m8] = rotation;
    for (let t=0; t<data.length; t+=45) {
      const red = data[t+9], green = data[t+10], blue = data[t+11];
      const metal = data[t+12], rough = data[t+13], led = data[t+14];
      const shine = 1-rough*.86, reflectivity = .031 + .093*metal;
      for (let j=t,k=0; k<18; j+=15,k+=6) {
        const x=data[j]+explosion*data[j+6], y=data[j+1]+explosion*data[j+7], z=data[j+2]+explosion*data[j+8];
        p[k]   = originX + scale*(m0*x+m3*y+m6*z);
        p[k+1] = originY - scale*(m1*x+m4*y+m7*z);
        p[k+2] = m2*x+m5*y+m8*z;
        const a=data[j+3], b=data[j+4], c=data[j+5];
        const nz=m2*a+m5*b+m8*c, sign=nz<0?-1:1;
        const u=(m0*a+m3*b+m6*c)*sign, v=(m1*a+m4*b+m7*c)*sign, l=nz*sign;
        const f=1-l, rim=f*f*f;
        const key=Math.max(0,-.501*u+.752*v+.427*l);
        const fill=Math.max(0,.74*u+.21*v+.639*l);
        const bottom=Math.max(0,-.44*u-.81*v-.39*l);
        const pool=Math.min(1,Math.max(0,.5+.27*((m1-.42*m0)*x+(m4-.42*m3)*y+(m7-.42*m6)*z)));
        const ambient=.13+.075*v+(.27+.71*pool)*key+.21*fill+led*2.8;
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
        const warm=.055*bottom*bottom+ruby*shine*shine*(.19+.47*metal);
        const tint = 1-.65*metal;
        p[k+3]=255*Math.sqrt(red*red*ambient+highlight*(tint+.78*metal*red)+warm+.2*edge);
        p[k+4]=255*Math.sqrt(green*green*ambient+highlight*(tint+.78*metal*green)*.91+.014*warm+.69*edge);
        p[k+5]=255*Math.sqrt(blue*blue*ambient+highlight*(tint+.78*metal*blue)*.89+.006*warm+.60*edge);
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
    ctx.putImageData(image,0,0);
  }
  return {
    isSoftware:true,
    setModel(data) {model=data;},
    draw:render,
    dispose() {model=depth=image=null;}
  };
}

function renderer(canvas) {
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
    draw(rotation,scale,explosion=0,shiftX=0,shiftY=0) {
      frame=[rotation,scale,explosion,shiftX,shiftY];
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

return {renderer};
})();
const {makeScene}=(()=>{





const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=t=>t*t*(3-2*t);
const tau=2*Math.PI;
const presets={
  pad:{build:gamepad,closed:[-.32,.18,.095],open:[-.75,.23,.045],minWidth:4.73,minHeight:3.06},
  key:{build:keycap,closed:[.63,-.53,-.125],open:[.35,-.55,-.1],minWidth:2.91,minHeight:3.0},
  chip:{build:chip,closed:[.88,-.52,.075],open:[.56,-.52,.06],minWidth:4.24,minHeight:3.65}
};
function rotation(p,y,r){
 const a=Math.cos(p),b=Math.sin(p),c=Math.cos(y),d=Math.sin(y),e=Math.cos(r),f=Math.sin(r);
 return new Float32Array([e*c-f*b*d,f*c+e*b*d,-a*d,-f*a,e*a,b,e*d+f*b*c,f*d-e*b*c,a*c]);
}

// Sample each component before upload. Impose both a fit limit and a minimum
// frame so that objects viewed edge-on do not lurch towards the visitor.
function samplePositions(vertices){
 const points=[];
 for(let i=0;i<vertices.length;i+=15*5){
  for(const k of [0,1,2,6,7,8])points.push(vertices[i+k]);
 }
 return new Float32Array(points);
}
function bounds(points,r,t){
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
 for(let i=0;i<points.length;i+=6){
  const x=points[i]+points[i+3]*t,y=points[i+1]+points[i+4]*t,z=points[i+2]+points[i+5]*t;
  const u=r[0]*x+r[3]*y+r[6]*z,v=r[1]*x+r[4]*y+r[7]*z;
  xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v);
 }
 return [xmax-xmin,ymax-ymin,(xmax+xmin)*.5,(ymax+ymin)*.5];
}

function makeScene(host,dialog,controls) {
 const canvas=host.querySelector('canvas'), theater=dialog.querySelector('#scene');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pass=renderer(canvas), cache=new Map(), touches=new Map();
 const fast=!pass.isSoftware;
 let current,config,points,zoom=1,zoomGoal=1,autoplay=false,open=false,spread=0;
 let pitch=0,yaw=0,vx=0,vy=0,mouseX=0,mouseY=0,x=0,y=0;
 let raf=0,last=0,dirty=true,visible=true,paused=false,phase=0,still=false,held=false;
 let pinchDistance=0,pinchZoom=1,entrance=1,recent=0,slowFrames=0,settled=false;
 let width=0,height=0,pixelRatio=1,resize=true;
 const allowIdle=()=>fast&&!reduced.matches&&!still&&!settled&&!dialog.open&&!open&&!held;
 const active=()=>!document.hidden&&!paused&&(dialog.open||visible);
 function schedule(){if(!raf&&active())raf=requestAnimationFrame(renderFrame)}
 function wake(){dirty=true;schedule()}
 function sync(){
   controls.onChange({id:current,open,autoplay,zoom:zoomGoal});
   canvas.setAttribute('aria-pressed',String(open));
   host.classList.toggle('disassembled',open);
   dialog.classList.toggle('disassembled',open);
 }
 function setSize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return false;
   pixelRatio=Math.min(devicePixelRatio||1,fast?1.8:1.25,(fast?1850:900)/w,(fast?1420:760)/h,Math.sqrt((fast?1650000:480000)/(w*h)));
   width=Math.round(w*pixelRatio);height=Math.round(h*pixelRatio);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   resize=false;return true;
 }
 function renderFrame(time){
   raf=0;
   if(!current||!active())return;
   const idle=allowIdle(),motion=!reduced.matches;
   const moving=held||autoplay||Math.abs(vx)+Math.abs(vy)>.008||Math.abs(spread-Number(open))>.0001||entrance<1||Math.abs(zoom-zoomGoal)>.001;
   const budget=fast?(moving?0:32):32;
   if(!dirty&&time-last<budget){schedule();return}
   if(resize&&!setSize())return;
   const dt=last?clamp((time-last)/1000,.001,.05):1/60;
   last=time;dirty=false;
   if(idle)phase+=dt;
   if(!held){
     if(autoplay)yaw+=dt*.55;
     if(!motion){vx=vy=0}
     yaw+=vx*dt;pitch+=vy*dt;
     const drag=Math.exp(-dt*6.8);
     vx*=drag;vy*=drag;
     if(Math.abs(vx)+Math.abs(vy)<.008)vx=vy=0;
   }
   const target=Number(open);
   if(!motion){spread=target;zoom=zoomGoal;entrance=1}
   else{
    spread+=clamp(target-spread,-dt*1.56,dt*1.37);
    entrance=Math.min(1,entrance+dt*1.95);
    zoom+=(zoomGoal-zoom)*(1-Math.exp(-dt*15));
    if(Math.abs(zoomGoal-zoom)<.001)zoom=zoomGoal;
   }
   const approach=motion?1-Math.exp(-dt*8):1;
   x+=((idle?mouseX:0)-x)*approach;
   y+=((idle?mouseY:0)-y)*approach;
   const t=ease(spread), mix=i=>config.closed[i]+t*(config.open[i]-config.closed[i]);
   const bob=idle?Math.sin(phase*1.37):0, arrive=1-ease(entrance);
   const rot=rotation(mix(0)+pitch+y*.067+bob*.017,mix(1)+yaw+x*.105+arrive*.51+(idle?Math.sin(phase*.91)*.043:0),mix(2)+arrive*.06);
   const [dw,dh,cx,cy]=bounds(points,rot,t);
   const room=dialog.open ? .918 : current==='key' ? .94 : .953;
   const scale=Math.min(width/Math.max(config.minWidth,dw),height/Math.max(config.minHeight,dh))*room*zoom*(1-arrive*.13);
   const before=performance.now();
   pass.draw(rot,scale,t,-scale*cx,scale*cy+height*(bob*.008+arrive*.038));
   if(!moving&&performance.now()-before>27&&++slowFrames>12)settled=true;
   if(allowIdle()||autoplay||spread!==target||entrance<1||zoomGoal!==zoom||vx||vy||(!idle&&Math.abs(x)+Math.abs(y)>.002))schedule();
 }
 function halt(){vx=vy=0;autoplay=false;still=true}
 function clearTouches(){touches.clear();held=false;canvas.classList.remove('dragging')}
 function reset(){
   clearTouches();pitch=yaw=vx=vy=0;autoplay=false;open=false;
   zoomGoal=1;still=false;phase=0;sync();wake();
 }
 function toggle(){
   halt();open=!open;sync();wake();
 }
 function setZoom(v){if(!dialog.open)return;zoomGoal=clamp(v,.58,2.6);sync();wake()}
 function select(id){
   if(current===id){reset();return}
   const previous=current;
   config=presets[id];
   if(!cache.has(id)){
    const vertices=mesh(config.build);
    cache.set(id,{vertices,cloud:samplePositions(vertices)});
   }
   const {vertices,cloud}=cache.get(id);
   pass.setModel(vertices,id);current=id;points=cloud;
   host.dataset.active=id;
   zoom=1;spread=0;entrance=previous&&!reduced.matches?0:1;
   x=y=0;reset();
   if(previous&&!reduced.matches&&canvas.animate)canvas.animate([{opacity:.3},{opacity:1}],{duration:260,easing:'ease-out'});
 }
 function expand(full){
   clearTouches();autoplay=false;vx=vy=0;
   if(!full)zoomGoal=zoom=1;
   (full?theater:host).append(canvas);
   resize=true;sync();wake();
 }
 function spin(){haltMotion();autoplay=!autoplay;still=true;sync();wake()}
 function haltMotion(){vx=vy=0}
 function aim(h,v){if(!allowIdle())return;mouseX=clamp(h,-1,1);mouseY=clamp(v,-1,1);schedule()}
 function gap(){
   const [a,b]=touches.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
 }
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||touches.size>=(dialog.open?2:1))return;
   halt();sync();held=true;
   canvas.setPointerCapture(e.pointerId);
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,time:e.timeStamp,drag:false});
   if(touches.size>=2){
     for(const p of touches.values())p.drag=true;
     pinchDistance=gap();pinchZoom=zoomGoal;
   }
   wake();
 });
 canvas.addEventListener('pointermove',e=>{
   const p=touches.get(e.pointerId);if(!p)return;
   const a=e.clientX,b=e.clientY;
   if(!p.drag&&Math.hypot(a-p.x0,b-p.y0)<(e.pointerType==='touch'?8:5))return;
   p.drag=true;canvas.classList.add('dragging');
   const dx=a-p.x,dy=b-p.y,dt=Math.max(.01,(e.timeStamp-p.time)/1000);
   p.x=a;p.y=b;p.time=e.timeStamp;
   if(touches.size>1){setZoom(pinchZoom*gap()/pinchDistance);return}
   const factor=4.4/Math.max(300,Math.min(canvas.clientWidth,canvas.clientHeight));
   yaw=(yaw+dx*factor)%tau;pitch=(pitch+dy*factor)%tau;
   vx=clamp(.48*vx+.52*dx*factor/dt,-4.1,4.1);
   vy=clamp(.48*vy+.52*dy*factor/dt,-3.4,3.4);
   wake();
 });
 function drop(e){
   const p=touches.get(e.pointerId);if(!p)return;
   touches.delete(e.pointerId);held=touches.size>0;
   if(held)return;
   canvas.classList.remove('dragging');
   if(e.type==='pointerup'&&!p.drag&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<9){
     recent=performance.now();toggle();
   }else{
     if(e.timeStamp-p.time>80||e.type!=='pointerup')vx=vy=0;
     wake();
   }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,drop);
 canvas.addEventListener('click',e=>{if(e.detail===0&&performance.now()-recent>260)toggle()});
 canvas.addEventListener('wheel',e=>{
   if(!dialog.open||e.ctrlKey)return;
   e.preventDefault();setZoom(zoomGoal*Math.exp(-clamp(e.deltaY,-160,160)*.0016));
 },{passive:false});
 function keys(e){
   if(e.target.closest('.choices')||e.ctrlKey||e.altKey||e.metaKey)return;
   switch(e.key){
    case 'Enter':case ' ':if(e.target!==canvas)return;if(!e.repeat)toggle();break;
    case 'ArrowLeft':halt();yaw-=.18;break;case 'ArrowRight':halt();yaw+=.18;break;
    case 'ArrowUp':halt();pitch-=.18;break;case 'ArrowDown':halt();pitch+=.18;break;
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
   if(!active()){cancelAnimationFrame(raf);raf=last=0;return}
   wake();
 };
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()},{rootMargin:'30px'}).observe(host);
 document.addEventListener('visibilitychange',visibility);
 reduced.addEventListener?.('change',()=>{if(reduced.matches)halt();sync();wake()});
 canvas.addEventListener('webglcontextrestored',onResize);
 return {select,reset,toggle,spin,expand,aim,adjust:k=>setZoom(zoomGoal*k),sync,pause(value){paused=value;visibility()}};
}

return {makeScene};
})();
return {makeScene};
})();
