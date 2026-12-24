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
const {mouse}=(()=>{
// Erashu gaming mouse, resting on the XZ plane. Wheel towards -Z.
function mouse(g) {
  const coat={color:'#26272e',metal:.24,rough:.38}
  const key={color:'#303139',metal:.3,rough:.36}
  const frame={color:'#16161a',metal:.54,rough:.23}
  const satin={color:'#484a51',metal:.66,rough:.27}
  const grip={color:'#0f1013',metal:.08,rough:.75}
  const rib={color:'#26262b',metal:.1,rough:.52}
  const glossy={color:'#0b0a0d',metal:.62,rough:.17}
  const cut={color:'#060507',metal:.05,rough:.92}
  const led={color:'#ff2216',metal:.14,rough:.28,glow:.96}
  const red={color:'#ce0f0b',metal:.3,rough:.26,glow:.54}
  const gold={color:'#d49b48',metal:.78,rough:.22}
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
    levels.push(...line(Math.max(2,Math.ceil((b-a)/.05)),a,b).slice(0,-1))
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
  const cols=[-1,-.98,-.942,-.89,-.78,-.61,-.445,-.28,-.19,-.13,-.073,-.021,0,.021,.073,.13,.19,.28,.445,.61,.78,.89,.942,.98,1]
  surf(cols,levels,top,(u,z)=>z>.02-.112*u*u?coat:Math.abs(u)<.022?cut:key)
  for(const s of [-1,1]) {
    surf([0,.032,.057,.09,.16,.24,.35,.48,.6,.71,.76,.79,.84,.89,.936,1],levels,
      (v,z)=>flank(s,v,z),(v,z)=>v<.032?satin:v<.057?cut:v<.09?frame:v>.84?frame:v>.79?glossy:v>.76?red:z<-.55||z>.57?glossy:grip,s<0)
    // Recessed shoulder line and palm seam.
    g.tube(levels.slice(1,-1).map(z=>flank(s,.045,z,.001)),.005,cut,5)
    g.tube(line(17,0,1).map(t=>top(s*t,.021-.114*t*t,.0005)),.006,cut,6)
    g.tube(line(16,-.738,-.092).map(z=>top(s*.918,z,.0002)),.0046,cut,5)
    g.tube(line(18,-.725,-.093).map(z=>top(s*.928,z,.00065)),.0029,satin,4)
    // Diagonal molded ribs wrap the thumb rest.
    for(let j=0;j<16;j++){
      const z=-.454+j*.0585
      g.tube(line(3,0,1).map(t=>flank(s,.72-(s<0?.294:.513)*t,z+.102*t,.001)),.007,rib,5)
    }
    g.tube(levels.slice(3).map(z=>flank(s,.776,z,.003)),.0081,led,5)
    g.tube(line(10,.524,.751).map(z=>flank(s,.22,z,.001)),.005,red,5)
  }
  surf([-1,1],levels,(u,z)=>[u*section(z)[0]*.943,.016,z],frame,true)
  // Central optical sensor and two gold dock contacts.
  for(const z of [-.58,.57])g.box([0,.008,z],[.536,.016,.137],.004,grip)
  g.cyl([0,.014,.081],.105,.015,cut,'y',22)
  g.cyl([0,.009,.081],.056,.007,glossy,'y',16)
  for(const s of [-1,1])g.cyl([.082*s,.012,.361],.032,.012,gold,'y',12)
  // Narrow splitter and scroll-wheel surround follow the crown.
  surf([-1,1],line(9,-.679,.021),(u,z)=>top(u*.026,z,.002),cut)
  surf([-1,-.92,.92,1],line(16,-.591,-.216),(u,z)=>top(u*.176*(1-.21*((z+.399)/.2)**6),z,.007),(u)=>Math.abs(u)>.92?satin:glossy)
  const wheel=[0,.377,-.404]
  g.cyl(wheel,.126,.108,red,'x',32,.007)
  g.cyl(wheel,.133,.074,grip,'x',32,.005)
  for(const s of [-1,1]){
    g.ring([s*.047,wheel[1],wheel[2]],.125,.009,led,'x',30,6)
    g.cyl([s*.055,wheel[1],wheel[2]],.109,.011,glossy,'x',24,.003)
    g.ring([s*.061,wheel[1],wheel[2]],.085,.003,red,'x',24,5)
    g.cyl([s*.062,wheel[1],wheel[2]],.038,.007,satin,'x',18)
  }
  for(let i=0;i<16;i++){
    const a=(i-9)*Math.PI/17
    g.box([0,wheel[1]+.133*Math.cos(a),wheel[2]+.133*Math.sin(a)],[.069,.009,.011],0,rib,[a,0,0])
  }
  g.box([0,.501,-.116],[.109,.028,.101],.008,frame,[-.38,0,0])
  g.box([0,.514,-.123],[.051,.006,.011],.002,led,[-.38,0,0])
  for(const z of [-.254,-.023]){
    // The side paddles are tangent to the thumb contour.
    const [x,y]=flank(-1,.258,z)
    const pitch=z<-.15?-.21:-.155
    g.box([x-.017,y,z],[.052,.067,.207],.011,frame,[pitch,z<-.15?.136:-.036,0])
    g.box([x-.046,y+.002,z],[.011,.037,.156],.004,satin,[pitch,z<-.15?.136:-.036,0])
  }
  // Surface-conforming illuminated slash inlays on the palm.
  for(const index of [-1,0,1]){
    const logo=(t,z)=>{
      const x=index*.082+t*.026-(z-.424)*.475
      return top(x/section(z)[0],z,.0023)
    }
    surf([-1,0,1],line(7,.33,.518),logo,led)
  }
}

return {mouse};
})();
const {headset}=(()=>{
// Wireless over-ear headset. Y up, ear cups face ±X. At X=Z=0 the
// inner headband rests on the dock at Y=2.51. The dock owns all offsets.
function headset(g) {
 const {tri,cyl,tube}=g,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
 const mat=(color,metal,rough,glow=0)=>({color,metal,rough,glow});
 const carbon=mat('23242c',.52,.32),graphite=mat('31313a',.69,.26),
   velvet=mat('27262b',.08,.81),leather=mat('282832',.07,.52),
   rubber=mat('131319',.18,.59),voids=mat('09080d',.1,.76),
   steel=mat('787481',.91,.23),alloy=mat('464652',.87,.24),
   inset=mat('731716',.64,.32),crimson=mat('c82119',.42,.25,.32),
   red=mat('ff2515',.31,.19,.92),gold=mat('ebac66',.92,.22);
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
 ribbon(-1.47,1.47,-.039,.037,.141,.015,alloy,42);
 ribbon(-1.13,1.13,-.068,.092,.196,.038,carbon,36,crimson);
 ribbon(-.98,.98,-.178,-.045,.175,.045,leather,28);
 for(const z of [-.136,.136])tube(list(29,i=>point(-.95+i*1.9/28,.0868,z)),.005,rubber,4);
 for(const z of [-.076,0,.076])cyl([0,2.516,z],.024,.014,gold,'y',12);
 for(const s of [-1,1]){
   // Telescoping assembly, locking ferrule and graduation notches.
   ribbon(s*1.03,s*1.18,-.082,.098,.202,.021,graphite,4);
   ribbon(s*1.107,s*1.13,-.084,.102,.205,.012,crimson,2);
   ribbon(s*1.39,s*1.527,-.062,.071,.181,.018,carbon,4);
   for(let j=0;j<4;j++){
     const a=s*(1.235+j*.039);
     tube([point(a,.037,.02),point(a,.037,.104)],.006,j===0?red:rubber,4);
   }
   // Cushions, acoustic baffle, brushed chamfer and recessed light pipe
   // are separate profiles. Each ring is elliptical and tilted forward.
   const cy=.674,lean=.096,u=cos(lean),v=sin(lean),b=.874;
   function map(x,y,z){return [s*x,cy+u*y-v*z,v*y+u*z]}
   function radial(x,y,z){return [s*x,u*y-v*z,v*y+u*z]}
   function surface(profile,n=40) {
     let prev;
     for(const [x,r,angle,m] of profile) {
       const ring=list(n,j=>{
         const a=tau*j/n,t=angle*pi/180;
         return [map(x,r*cos(a),r*b*sin(a)),radial(cos(t),sin(t)*cos(a),sin(t)*sin(a)/b)];
       });
       if(prev)bridge(prev,ring,m);prev=ring;
     }
   }
   surface([[.542,0,180],[.542,.364,180,voids],[.531,.4,180,rubber],[.554,.571,180,rubber],
     [.563,.616,137,carbon],[.583,.649,114,graphite],[.609,.662,90,alloy],
     [.628,.662,90,alloy],[.638,.652,43,steel],[.641,.652,90,rubber],[.659,.652,90,voids],
     [.666,.664,144,carbon],[.681,.674,90,alloy],[.759,.674,90,carbon],[.783,.67,74,carbon],
     [.797,.664,70,inset],[.818,.65,56,graphite],[.913,.572,47,graphite],
     [.938,.542,43,alloy],[.95,.522,30,carbon],[.955,.498,0,carbon],[.955,.477,0,steel],
     [.948,.467,-47,voids],[.94,.451,-49,voids],[.94,.431,45,crimson],[.959,.421,48,red],
     [.973,.411,40,red],[.981,.398,30,inset],[.995,.38,38,graphite],[1.026,.33,24,alloy],
     [1.032,.316,0,carbon],[1.028,.303,-41,rubber],[1.032,.294,30,graphite],
     [1.04,.265,4,carbon],[1.04,0,0,carbon]]);
   surface([[.548,.394,-113],[.492,.369,-90,voids],[.398,.377,-126,rubber],
     [.348,.418,-145,velvet],[.329,.471,180,leather],[.326,.534,178,leather],
     [.341,.589,150,leather],[.38,.627,124,leather],[.43,.639,99,leather],
     [.467,.642,90,velvet],[.483,.64,90,rubber],[.493,.637,77,leather],
     [.529,.617,46,velvet],[.571,.56,0,rubber],
     [.571,.416,0,rubber],[.548,.394,-113,voids]]);
   function trace(x,r,a0,a1,width,m,n){
     tube(list(n+1,i=>{const a=a0+(a1-a0)*i/n;return map(x,r*cos(a),r*b*sin(a))}),width,m,5)
   }
   trace(.884,.597,-1.54,1.54,.0075,alloy,18);
   trace(.459,.642,0,tau,.005,graphite,36);
   for(let j=0;j<3;j++){
     const a=tau*j/3+.025;
     trace(.963,.449,a,a+1.97,.01,crimson,14);
     trace(.962,.449,a+.035,a+.25,.011,red,3);
   }
   for(let i=-1;i<=1;i++){
     const slash=(x,w,h,m)=>{
       const pt=(dy,dz)=>[x*s,cy+dy,-s*(i*.092+dz+dy*.46)];
       const p=[pt(-h,-w),pt(-h,w),pt(h,w),pt(h,-w)],N=[s,0,0];
       for(let j=1;j<=2;j++)tri(p[0],p[j],p[j+1],m,N,N,N);
     };
     slash(1.041,.037,.119,rubber);slash(1.044,.027,.106,red)
   }
   // Two floating yokes, fixed by anodized journals on ±Z.
   for(const d of [-1,1]){
     const path=list(11,i=>{
       const a=1.416*i/10;
       return [s*(.923-.177*sin(a)**2),.669+.745*cos(a),d*.593*sin(a)];
     });
     tube(path,.052,graphite,7);
     tube(path.map(([x,y,z])=>[x+s*.049,y,z]),.008,steel,4);
     cyl([s*.746,.778,d*.595],.099,.069,rubber,'z',16);
     cyl([s*.746,.778,d*.633],.07,.012,alloy,'z',14);
     cyl([s*.746,.778,d*.637],.037,.004,voids,'z',6);
   }
   for(let j=0;j<15;j++){
     const a=2.71+j*.061;
     tube([map(.822,.654*cos(a),.654*b*sin(a)),map(.884,.602*cos(a),.602*b*sin(a))],.009,voids,4)
   }
   if(s>0){
     cyl([.731,.364,.52],.068,.046,alloy,[0,-.48,.88],16);
     tube([[.689,.409,.546],[.762,.409,.546]],.009,red,5);
   }else{
     for(const dx of [-.045,.045])cyl([-.719+dx,.005,.003],.026,.01,gold,'y',10);
   }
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
 line(g,0,-1.36,0,6.7,4.03,.325,cherry,.011);
 line(g,0,-.947,0,6.32,3.7,.247,ink,.012);
 // A machined, sloped front panel, with light pipes recessed behind the bezel.
 const panel=(x,y,w,h,m,f=.0)=>box([x,y,2.075-(y+1.18)*.60+f],[w,h,.018],.005,m,[-.54,0,0]);
 panel(0,-1.118,3.55,.222,black);
 for(const x of [-1.2,-.58,.58,1.2]){
   panel(x,-1.127,.371,.085,dark,.013);
   panel(x,-1.127,.314,.041,red,.027);
   panel(x,-1.129,.262,.013,white,.038);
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
 box([a,-.735,b+.675],[.61,.048,.045],.017,hot);
 for(const s of [-1,1])box([a+s*.905,-.523,b+.045],[.56,.15,.76],.07,rubber);
 shell(g,a,b,[[-.606,1.45,.71,.07,dark],[.055,.95,.55,.06,brushed],[.087,.91,.51,.06,ink]]);
 for(const dx of [-.14,0,.14])g.cyl([a+dx,.125,b],.039,.087,gold,'y',12,.012);
 // Headset stand, padded crown and guide rails.
 const u=1.665,v=-1.047;
 shell(g,u,v,[[-.945,2.43,1.34,.14,ink],[-.89,2.38,1.29,.13,black],[-.714,2.19,1.16,.12,coal],[-.696,2.145,1.11,.11,brushed],[-.685,2.124,1.09,.11,rubber]]);
 box([u,-.834,v+.689],[.53,.052,.045],.017,hot);
 box([u,.475,v],[.282,2.333,.26],.055,brushed);box([u,.504,v+.134],[.148,2.17,.028],.013,black);
 box([u,.50,v+.156],[.038,2.04,.018],.009,red);
 box([u,1.651,v],[.56,.26,.42],.058,black);box([u,1.805,v],[.61,.08,.47],.037,rubber);
 for(const dx of [-.072,.072])g.cyl([u,1.855,v+dx],.033,.065,gold,'y',12,.01);
 // Induction coils and two recessed charging areas.
 for(const [x,z,w,d] of [[-.867,.77,4.36,1.872],[2.23,.77,1.60,1.872]]){
   shell(g,x,z,[[-.953,w,d,.143,dark],[-.934,w,d,.143,black],[-.926,w-.033,d-.033,.137,rubber]]);
   line(g,x,-.926,z,w-.066,d-.066,.125,red,.009);
   for(let i=0;i<4;i++)g.ring([x,-.921,z],.36-i*.032,.009,i===0?cherry:brushed,'y',40,5);
   for(const dx of [-.056,0,.056])g.cyl([x+dx,-.916,z],.018,.022,gold,'y',12,.004)
 }
}
const alpha={
 A:'607228',B:'6001244376|345',C:'2068',D:'6015876',E:'2068|34',F:'206|34',G:'206854',H:'06|28|35',I:'02|17|68',J:'0286',K:'06|238',L:'068',M:'60428',N:'6082',O:'02680',P:'60253',Q:'02860|48',R:'60253|48',S:'203586',T:'02|17',U:'0682',V:'072',W:'06482',X:'08|26',Y:'042|47',Z:'0268',
 0:'02860',1:'317|68',2:'025368',3:'0286|45',4:'035|28',5:'203586',6:'206853',7:'026',8:'02860|35',9:'85302', '-':'35','+':'35|17','<':'238','>':'056','^':'618','?':'02547','/':'26','.':'67',',':'47','=':'02|35','[':'1067',']':'1287','!':'14|47','~':'342'
};
function keyboard(g){
 shell(g,0,0,[[0,4.08,1.54,.09,dark],[.029,4.127,1.57,.09,black],[.046,4.132,1.57,.09,brushed],[.135,4.13,1.57,.09,coal],[.15,4.1,1.54,.082,brushed],[.153,4.03,1.474,.07,dark]]);
 line(g,0,.157,0,3.995,1.444,.052,cherry,.008);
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
   g.box([x,.168,z],[w,.025,.247],0,red);
   shell(g,x,z,[[.18,w,.25,.018,black],[h-.013,w-.035,.206,.022,coal],[h,w-.059,.181,.016,m]]);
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
 for(let i=0;i<3;i++)g.box([1.644+i*.06,.087,.789],[.032,.071,.011],0,red,[0,0,-.43]);
}
function station(){
 const chunks=[];
 function add(build,x,y,z,size,rx,ry,offset){
   const data=mesh(build),cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry);
   for(let i=0;i<data.length;i+=15){
     for(const j of [i,i+3]){
       const a=data[j],b=data[j+1]*cx-data[j+2]*sx,c=data[j+1]*sx+data[j+2]*cx;
       const k=j===i?size:1;
       data[j]=(a*cy+c*sy)*k+(j===i?x:0);data[j+1]=b*k+(j===i?y:0);data[j+2]=(-a*sy+c*cy)*k+(j===i?z:0)
     }
     data[i+6]=offset[0];data[i+7]=offset[1];data[i+8]=offset[2]
   }
   chunks.push(data)
 }
 add(deck,0,0,0,1,0,0,[0,0,0]);
 add(gamepad,-1.34,.353,-1.038,.55,-.18,.11,[-.84,1.53,.38]);
 add(keyboard,-.867,-.871,.77,1,.069,0,[-.46,1.48,1.33]);
 add(mouse,2.24,-.902,.78,1,0,-.09,[.67,1.63,1.06]);
 add(headset,1.665,-.665,-1.047,1,0,-.51,[1.78,1.76,1.39]);
 const out=new Float32Array(chunks.reduce((t,c)=>t+c.length,0));let cursor=0;
 for(const c of chunks){out.set(c,cursor);cursor+=c.length}
 return out
}

return {station};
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
    gl_Position = vec4(vPosition.xy * uScale + uShift, -vPosition.z * .128, 1.);
  }
`;
const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  varying mediump vec2 vAssembly;
  varying vec3 vNormal, vPosition, vTint, vFinish, vLocal;

  // Rectangular light sources in a small studio, blurred by the surface finish.
  float softbox(vec3 r, vec3 axis, vec3 tangent, vec2 extent, float blur) {
    vec2 p = abs(vec2(dot(r,tangent),dot(r,cross(axis,tangent))));
    vec2 d = max(p - extent, vec2(0.));
    return smoothstep(.05,.65,dot(r,axis)) * exp2(-dot(d,d) / (blur*blur));
  }

  // Reflection of the under-key lighting and the charging rails.
  vec2 dockLight(vec3 p){
    float lift=vAssembly.y;
    float front=exp2(-15.*abs(p.y+1.14)-10.*abs(p.z-2.08))*step(abs(p.x),1.72);
    float seat=exp2(-14.*abs(p.y+.92))*smoothstep(.0,.17,p.z);
    float shadow=(1.-lift)*seat*.58;
    float keys=exp2(-26.*abs(p.y+.694))*step(.09,p.z)*step(p.x,1.20);
    float pole=exp2(-16.*abs(p.x-1.665)-12.*abs(p.z+.895));
    return vec2(1.-shadow,(1.-lift)*(.24*front+.081*seat)+.092*keys+.22*pole);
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
    vec2 light = dockLight(vLocal);
    color = color * light.x + red * light.y;
    if(vLocal.z>2.06 && vLocal.y< -1. && abs(vLocal.x)<1.63){float powered=1.-smoothstep(.0,.18,vAssembly.y);emission*=powered;color*=.15+.85*powered;}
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

  const open = gl.getUniformLocation(program, 'uOpen');
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0,0,0,0);
  let count = 0;
  return {
    isSoftware:false,
    setModel(data,id='pad') {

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
      const power=(data[t+2]>2.06&&data[t+1]<-1&&Math.abs(data[t])<1.63&&data[t+14]>.6)?Math.max(.14,1-explosion*7):1;
      const red = data[t+9]*power, green = data[t+10]*power, blue = data[t+11]*power;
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
const presets={dock:{build:station,closed:[.35,-.21,.028],open:[.47,-.208,.061],minWidth:6.7,minHeight:4.13}};
function rotation(p,y,r){
 const a=Math.cos(p),b=Math.sin(p),c=Math.cos(y),d=Math.sin(y),e=Math.cos(r),f=Math.sin(r);
 return new Float32Array([e*c-f*b*d,f*c+e*b*d,-a*d,-f*a,e*a,b,e*d+f*b*c,f*d-e*b*c,a*c]);
}

// Sample each component before upload. Impose both a fit limit and a minimum
// frame so that objects viewed edge-on do not lurch towards the visitor.
function samplePositions(vertices){
 const points=[];
 for(let i=0;i<vertices.length;i+=15*7){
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
    spread+=clamp(target-spread,-dt*1.32,dt*1.15);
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
   const room=dialog.open ? .918 : .948;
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
    const vertices=config.build();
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
   if(e.ctrlKey||e.altKey||e.metaKey)return;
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
