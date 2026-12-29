/* Erashu / Parazit — shadowed miniature. X forward (-), Y up, Z toward us.
   Contour stations are [x,y,z, radius in plane, thickness]. All sculpture
   geometry is generated here, independent of Unreal and third-party models. */
function gladeModels(indexed=false){
 const {PI,cos,sin,sqrt,hypot}=Math, twopi=PI*2, sides=[1,-1];
 const cross3=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const plus=([x,y,z],[a,b,c],s=1)=>[x+a*s,y+b*s,z+c*s];
 const sub=(a,b)=>plus(a,b,-1);
 const normalize=([x,y,z])=>{const r=hypot(x,y,z)||1;return [x/r,y/r,z/r]};
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 let seed=9320;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Weld adjacent loft bands only where the material is continuous. Retain
 // a flat export for offline framing tools; WebGL consumes the indexed data.
 let buffer=new Float32Array(180000),offset=0,joint=0;
 const elements=new Uint16Array(65535);
 let count=0;
 const finish=()=>{
  const vertices=buffer.slice(0,offset),indices=elements.slice(0,count);
  offset=joint=count=0;
  if(indexed)return {vertices,indices};
  const flat=new Float32Array(indices.length*10);
  indices.forEach((k,i)=>flat.set(vertices.subarray(k*10,k*10+10),i*10));
  return flat
 };
 function add(i){
  if(count>=elements.length||i>=65535)throw Error('Host mesh exceeds index budget');
  elements[count++]=i
 }
 function vert(p,n,m){
  if(offset+10>buffer.length){const larger=new Float32Array(buffer.length*2);larger.set(buffer);buffer=larger}
  buffer[offset++]=p[0];buffer[offset++]=p[1];buffer[offset++]=p[2];
  buffer[offset++]=n[0];buffer[offset++]=n[1];buffer[offset++]=n[2];
  buffer[offset++]=((m>>16)&255)/255;buffer[offset++]=((m>>8)&255)/255;buffer[offset++]=(m&255)/255;
  buffer[offset++]=joint;
  add(offset/10-1);return offset/10-1;
 }
 function tri3(a,b,c,mat){
  const n=normalize(cross3(sub(b,a),sub(c,a)));
  vert(a,n,mat);vert(b,n,mat);vert(c,n,mat);
 }
 // Loft a sequence of rings. Parallel transport gives the antlers a continuous
 // grain and lets the feathers taper without changing their flattened plane.
 function loft(mat,points,ref=Z,n=12,grain=0){
  let u=ref;
  const rings=points.map((p,i)=>{
   const axis=normalize(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
   if(Math.abs(axis[0]*u[0]+axis[1]*u[1]+axis[2]*u[2])>.998)u=Math.abs(axis[1])>.9?X:Y;
   const v=normalize(cross3(axis,u));u=cross3(v,axis);
   const r=Math.max(p[3],.00005),d=Math.max(p[4]??p[3],.00005);
   return Array.from({length:n},(_,j)=>{
    const a=j*twopi/n, k=1+grain*(rnd()-.5);
    return plus(plus(p,u,sin(a)*d*k),v,cos(a)*r*k)
   })
  });
  const last=points.length-1;
  const normals=rings.map((r,i)=>r.map((p,j)=>{
   const ds=sub(r[(j+1)%n],r[(j+n-1)%n]);
   const dt=sub(rings[Math.min(last,i+1)][j],rings[Math.max(0,i-1)][j]);
   return normalize(cross3(dt,ds))
  }));
  // Compute smooth end normals on the small helper rings above, but submit
  // closed triangle fans instead of a second row of degenerate triangles.
  const poles=points.map(p=>p[3]<1e-6&&!(p[4]>1e-6));
  let lower=new Int32Array(n),upper=new Int32Array(n),prior;
  for(let i=1;i<=last;i++){
   const m=typeof mat==='function'?mat(i):mat;
   if(prior!==m)lower.fill(-1);
   upper.fill(-1);prior=m;
   const v=(band,row,j)=>{
    if(band[j]<0)band[j]=vert(poles[row]?points[row]:rings[row][j],normals[row][j],m);
    else add(band[j])
   };
   for(let j=0;j<n;j++){
    const h=(j+1)%n;
    if(!poles[i]){v(lower,i-1,j);v(upper,i,j);v(upper,i,h)}
    if(!poles[i-1]){v(lower,i-1,j);v(upper,i,h);v(lower,i-1,h)}
   }
   const tmp=lower;lower=upper;upper=tmp
  }
 }
 function form(m,p,r,n=12,q=8,grain=0){
  loft(m,Array.from({length:q+1},(_,i)=>{
   const a=i*PI/q;return [p[0]+cos(a)*r[0],p[1],p[2],sin(a)*r[1],sin(a)*r[2]]
  }),Z,n,grain)
 }
 function leaf(m,p,t,r,d,ref=Z,n=9){
  const at=(k,f)=>[...plus(p,sub(t,p),k),f*r,f*d];
  loft(m,[at(0,0),at(.22,.85),at(.5,1),at(.78,.69),at(1,0)],ref,n)
 }
 const chocolate=0x3d2320,black=0x180f15,ivory=0xffe6c1,cinnamon=0xb45129,redwood=0x8f3921;
 function eye(p,s,size,iris=0x743817){
  joint=8;
  // A recessed iris, dark pupil and small catchlight survive grazing views.
  form(black,p,[size,size,.81*size],12,8);
  form(iris,plus(p,[-.22,0,s*.45],size),[size*.82,size*.84,size*.53],11,7);
  form(0x100c13,plus(p,[-.34,.024,s*.68],size),[size*.641,size*.685,size*.388],10,7);
  form(0xfff5d9,plus(p,[-.59,.381,s*.975],size),[size*.19,size*.19,size*.16],7,5);
  joint=2
 }
 function deer(){
  // Pelt, light belly, brisket. The spots follow each station's exact radii.
  const skin=[[-.74,1.15,0,.01],[-.68,1.14,0,.228,.18],[-.53,1.116,0,.353,.271],[-.31,1.114,0,.385,.325],[-.074,1.11,0,.367,.342],[.17,1.13,0,.327,.316],[.4,1.17,0,.3,.285],[.61,1.19,0,.321,.313],[.77,1.18,0,.306,.29],[.916,1.154,0,.203,.209],[.98,1.15,0,.005]];
  joint=1;loft(cinnamon,skin,Z,32);
  loft(0xf5cd9e,[[-.60,.97,0,0],[-.34,.927,0,.201,.255],[0,.94,0,.202,.284],[.32,.985,0,.153,.224],[.68,1.03,0,.144,.198],[.83,1.11,0,0]],Z,18);
  for(const s of sides)for(let i=2;i<9;i++){
   for(let j=0;j<3;j++){
    const f=.09+.83*rnd(),p=skin[i].map((k,h)=>k+(skin[i+1][h]-k)*f);
    const t=.18+j*.39+.15*rnd(),r=.016+.021*rnd();
    
    if(rnd()>.13){
     const coat=([x,y,z,ry,rz],a)=>[x,y+ry*sin(a),s*rz*cos(a)];
     const at=(da,dx)=>{
      const x=p[0]+dx;
      const k=skin.findIndex(q=>q[0]>=x);
      const e=(x-skin[k-1][0])/(skin[k][0]-skin[k-1][0]);
      const mix=skin[k].map((b,g)=>skin[k-1][g]+(b-skin[k-1][g])*e);
      mix[3]+=.0016;mix[4]+=.0016;
      const a=t+da;return [coat(mix,a),normalize([0,sin(a),s*cos(a)])]
     };
     const center=at(0,0),circle=Array.from({length:9},(_,j)=>at(.91*r*sin(twopi*j/9)/p[3],1.14*r*cos(twopi*j/9)));
     for(let j=0;j<9;j++)for(const v of [center,circle[j],circle[(j+1)%9]])vert(v[0],v[1],0xffdd98)
    }
   }
  }
  // Shanks, hocks, pasterns and hooves.
  joint=0;
  for(const s of sides){
   const a=s*.18,x=-.413+.068*s;
   loft(i=>i>5?0xd08550:i<3?cinnamon:0xad4b26,[[x+.04,1.3,a,0],[x,1.09,a,.198,.132],[x,.89,a,.14,.113],[x+.045,.74,a,.1,.075],[x+.008,.51,a,.055,.051],[x,.444,a,.067,.053],[x,.349,a,.044],[x+.017,.17,a,.037],[x+.008,.135,a,.046],[x-.024,.06,a,.027],[x-.025,.044,a,0]],Z,10);
   const b=.63+s*.057,h=.69+s*.116;
   loft(i=>i>6?0xc17a4b:0xb45129,[[b,1.436,a*.72,.009],[b,1.314,a*.8,.211,.142],[b,1.17,a*.82,.248,.168],[b-.042,.99,a,.233,.143],[b-.106,.78,a,.143,.091],[h+.035,.58,a*1.05,.077,.062],[h+.082,.49,a*1.06,.065,.056],[h+.066,.426,a*1.06,.045],[h+.006,.18,a*1.07,.037],[h+.003,.154,a*1.07,.047],[h-.015,.064,a*1.07,.028],[h-.015,.045,a*1.07,0]],Z,12);
   for(const [k,z] of [[x,a],[h,a*1.07]])loft(chocolate,[[k-.008,.119,z,0],[k-.018,.101,z,.042,.048],[k-.037,.042,z,.081,.057],[k-.046,.009,z,.087,.058],[k-.05,.006,z,0]],Z,9)
  }
  leaf(ivory,[.82,1.26,0],[1.06,1.06,0],.085,.098);
  leaf(0x6d3222,[.82,1.36,0],[1.049,1.138,0],.084,.086);
  joint=1;
  loft(i=>i<5?0xb45129:0xb96231,[[-.33,.895,0,0],[-.404,1.025,0,.292,.265],[-.486,1.26,0,.305,.267],[-.541,1.411,0,.239,.222],[-.628,1.64,0,.186,.16],[-.717,1.84,0,.157,.139],[-.767,1.964,0,.13,.128],[-.78,2.049,0,0]],Z,17);
  leaf(0xf6d3a6,[-.854,1.983,0],[-.702,1.222,0],.104,.132);
  for(let i=-3;i<=3;i++)leaf(i%2?0xf6cf9e:ivory,[-.811+.008*i*i,1.723,i*.028],[-.761+.007*i*i,1.264+Math.abs(i)*.035,i*.033],.044,.04);
  joint=2;
  loft(0xbe6533,[[-1.127,1.85,0,0],[-1.086,1.865,0,.091,.098],[-.96,1.94,0,.12,.121],[-.888,1.968,0,.168,.162],[-.79,1.99,0,.195,.169],[-.70,2.01,0,.157,.14],[-.64,2.017,0,.088,.106],[-.611,1.988,0,0]],Z,18);
  loft(ivory,[[-1.18,1.826,0,0],[-1.139,1.816,0,.074,.1],[-1.04,1.816,0,.085,.101],[-.914,1.86,0,.074,.137],[-.765,1.932,0,.024,.065],[-.735,1.98,0,0]],Z,13);
  form(black,[-1.149,1.862,0],[.064,.059,.094]);
  for(const s of sides){
   leaf(0xda9158,[-1.025,1.94,.092*s],[-.80,1.939,.147*s],.039,.032);
   leaf(0xffe4b9,[-.989,2.038,.119*s],[-.8,2.087,.153*s],.019,.019);
   eye([-.921,1.994,.151*s],s,.04);
   loft(0x58271d,[[-1.183,1.792,.067*s,0],[-1.133,1.791,.097*s,.006],[-1.062,1.798,.101*s,.005],[-1.017,1.814,.111*s,0]],Z,5);
   joint=9;
   leaf(0x81412a,[-.736,2.033,.078*s],[-.598,2.252,.459*s],.095,.052,X,12);
   leaf(0xf7cead,[-.759,2.077,.142*s],[-.643,2.231,.424*s],.062,.028,X,10);
   leaf(0x602b22,[-.777,2.075,.143*s],[-.717,2.151,.322*s],.029,.015,X,8);
   joint=2;
   const tines=(path,shade=1)=>loft(i=>[0x75402a,0x965128,0xc57d33,0xe7ad5c,0xf7cb83,0xffe3ad][Math.min(5,i-2+shade)],path.map(([x,y,z,r])=>[x,y,s*z,r]),X,9,.14);
   tines([[-.781,2.083,.081,.044],[-.75,2.20,.142,.051],[-.68,2.304,.24,.044],[-.567,2.35,.363,.039],[-.442,2.459,.443,.035],[-.39,2.565,.47,.03],[-.394,2.679,.495,.024],[-.442,2.797,.48,0]]);
   tines([[-.729,2.223,.172,.035],[-.779,2.301,.19,.032],[-.866,2.382,.216,.026],[-.909,2.455,.226,.018],[-.918,2.546,.204,0]],2);
   tines([[-.57,2.352,.363,.034],[-.599,2.425,.428,.03],[-.65,2.497,.47,.026],[-.679,2.605,.463,0]],3);
   tines([[-.455,2.45,.439,.03],[-.403,2.516,.586,.025],[-.414,2.569,.679,.017],[-.462,2.634,.731,0]],4);
   tines([[-.386,2.56,.47,.027],[-.319,2.613,.50,.024],[-.246,2.701,.527,.017],[-.235,2.77,.541,0]],4)
  }
  return finish()
 }
 function mouse(){
  const tawny=0xcd793b,pink=0xf9a284;
  joint=1;
  loft(tawny,[[-.714,.66,0,0],[-.57,.671,0,.40,.39],[-.285,.676,0,.55,.51],[0,.713,0,.641,.584],[.404,.70,0,.718,.659],[.689,.67,0,.667,.636],[.931,.62,0,.525,.514],[1.083,.61,0,.355,.381],[1.17,.56,0,0]],Z,24);
  form(0xfce1b7,[-.026,.451,0],[.946,.423,.511],20,12);
  joint=3;
  const tail=Array.from({length:36},(_,i)=>{const f=i/35,t=4.1*f-1.32;return [.756+.521*cos(t),.076+.44*(1-f)**7+.041*cos(10*f)+.025*f,.567+.553*sin(t),.065*(1-f)+.013]});
  loft(pink,tail,Y,8);
  for(const s of sides){
   joint=0;
   form(0xbe6933,[.535,.527,s*.387],[.498,.471,.312],16,10);
   for(let j=-1;j<=1;j++){
    const z=s*(.443+j*.072);
    leaf(pink,[.588,.118,z],[.028,.055,z+j*.038],.064,.053);
    leaf(pink,[-.424,.085,z],[-.867,.045,z+j*.041],.078,.05);
   }
   leaf(0xc16f39,[-.35,.675,.308*s],[-.577,.052,.434*s],.155,.151)
  }
  joint=2;
  loft(tawny,[[-1.334,.497,0,0],[-1.242,.535,0,.149,.176],[-1.044,.63,0,.27,.291],[-.868,.743,0,.38,.39],[-.677,.841,0,.472,.454],[-.51,.838,0,.489,.445],[-.378,.86,0,.4,.382],[-.146,.848,0,0]],Z,24);
  loft(ivory,[[-1.356,.487,0,0],[-1.232,.445,0,.089,.168],[-1.024,.498,0,.159,.307],[-.811,.516,0,.181,.383],[-.538,.512,0,.214,.40],[-.32,.491,0,0]],Z,20);
  form(0xe77661,[-1.322,.509,0],[.069,.067,.091]);
  for(const s of sides){
   const e=s*.371;
   eye([-.994,.777,e*.87],s,.093);
   leaf(0xf8ce97,[-1.066,.886,e*.726],[-.884,.975,e*.945],.032,.027);
   joint=9;
   form(0xa95331,[-.51,1.268,e],[.131,.317,.247],18,14);
   form(pink,[-.572,1.295,e*1.03],[.096,.248,.201],18,14);
   form(0xd96d55,[-.619,1.203,e],[.049,.143,.108]);
   // Rolled outer ear and a pair of fine inner folds.
   const helix=Array.from({length:12},(_,j)=>{
    const a=j*.253-.33;
    return [-.591,1.289+.248*sin(a),e*1.03+.201*cos(a)*s,j===0||j===11?0:.019]
   });
   loft(0xffbb92,helix,X,7);
   leaf(0xffbb92,[-.649,1.189,e-.054*s],[-.637,1.369,e-.091*s],.027,.014,X,7);
   joint=10;
   for(let j=0;j<5;j++){
    const k=j-2;
    loft(0xffdcaf,[[-1.169+j*.021,.515+k*.022,.198*s,.009],[-1.279+j*.025,.50+k*.046,.438*s,.006],[-1.358+j*.026,.451+k*.082,.67*s,.0035],[-1.39+j*.029,.403+k*.109,.828*s,.0002]],Y,4)
   }
  }
  return finish()
 }
 function crow(){
  const blue=0x1e314a,coal=0x152135,pewter=0x374b69;
  joint=0;
  for(const s of sides){
   const z=s*.151;
   loft(coal,[[.101,.81,z,.078],[.183,.385,z,.066],[.219,.32,z,.052],[.178,.25,z,.04],[.065,.087,z,.039]],Z,8);
   for(const dir of [1,-1,0,2]){
    const dx=dir===2?.19:-.322+.039*Math.abs(dir),dz=dir===2?0:.121*dir;
    loft(0x34303b,[[.09,.12,z,.041],[.069,.064,z,.035],[.079+dx*.7,.047,z+dz*.7,.024],[.064+dx,.011,z+dz,0]],Y,7)
   }
  }
  joint=1;
  for(let j=-4;j<=4;j++)
   leaf(j%2?coal:blue,[.467,.87,0],[1.531-.028*j*j,.468,.115*j],.051,.131,Z,9);
  loft(blue,[[-.754,1.35,0,0],[-.667,1.239,0,.282,.264],[-.47,1.11,0,.457,.36],[-.275,1.076,0,.544,.455],[.049,.962,0,.472,.439],[.226,.937,0,.404,.385],[.53,.921,0,.254,.32],[.973,.805,0,.067,.19],[1.099,.765,0,0]],Z,18);
  leaf(0x284561,[-.617,1.231,0],[.162,.489,0],.169,.266,Z,17);
  // Overlapping breast plumage curves around the keel on both sides.
  for(const s of sides)for(let i=0;i<5;i++){
   const f=i/4;
   leaf([0x243b56,0x314b66,0x263e5c][i%3],[-.578+.45*f,1.28,s*(.242+.118*f)],[-.412+.661*f,.69-.054*f,s*(.217+.117*f)],.111,.079,Z,8)
  }
  for(const s of sides){
   // Wing skins follow elbow, wrist and flight feather pivots.
   joint=4;
   loft(blue,[[-.169,1.213,.138*s,0],[-.149,1.339,.332*s,.241,.26],[.049,1.489,.7*s,.17,.291],[.015,1.717,.983*s,.117,.205],[.073,1.86,1.222*s,0,0]],X,14);
   for(let i=0;i<11;i++){
    const k=i/10;
    const x=.055+1.422*sin(k*1.965), y=2.385-1.4*k, z=1.672-.933*k*k;
    const base=[.017,1.687-.361*k,s*(.974-.535*k)];
    const tip=[x,y,s*z];
    const upper=plus(base,sub(tip,base),.54);
    upper[1]+=.064;upper[2]+=.078*s;
    loft([0x1d304d,0x344867,0x243852,0x304762][i%4],[[...base,.012,.041],[...plus(base,sub(upper,base),.39),.083,.129],[...upper,.079,.15],[...plus(upper,sub(tip,upper),.6),.052,.089],[...tip,0,0]],X,8);
   }
   for(let i=0;i<9;i++){
    const k=i/8;
    leaf(i%2?pewter:0x2c3e5d,[-.197+.119*(1-k),1.456,s*(.789-.58*k)],[-.052+.96*sin(k*1.8),2.043-.81*k,s*(1.354-.683*k*k)],.086,.147,X,8)
   }
  }
  joint=2;
  loft(coal,[[-.353,.788,0,0],[-.43,1.237,0,.312,.337],[-.543,1.51,0,.355,.331],[-.642,1.695,0,.342,.31],[-.66,1.838,0,.285,.26],[-.615,1.945,0,.158,.175],[-.61,1.971,0,0]],Z,18);
  for(let i=-3;i<=3;i++)leaf(i%2?blue:coal,[-.729+.011*i*i,1.527,.082*i],[-.654+.024*i*i,.976+.039*Math.abs(i),.079*i],.071,.067);
  loft(0x26354a,[[-1.416,1.551,0,0],[-1.333,1.627,0,.049,.058],[-1.146,1.689,0,.085,.092],[-.928,1.711,0,.124,.156],[-.778,1.68,0,.037,.113]],Z,9);
  loft(black,[[-1.376,1.56,0,0],[-1.18,1.578,0,.042,.089],[-.889,1.588,0,.072,.155],[-.769,1.663,0,.048,.131]],Z,10);
  for(const s of sides){
   eye([-.836,1.736,s*.255],s,.068,0xe4852b);
   leaf(0x0c1627,[-1.36,1.579,s*.039],[-.893,1.611,s*.151],.012,.009,Y,7);
   leaf(pewter,[-.973,1.8,.159*s],[-.545,1.819,.265*s],.024,.041);
   form(black,[-1.075,1.717,s*.10],[.036,.014,.009],7,5)
  }
  return finish()
 }
 function bed(){
  joint=6;
  loft(i=>i<3?0x544331:0x455224,[[0,-.74,0,.2],[0,-.354,0,1.584],[0,-.239,0,1.65],[0,-.072,0,1.561],[0,-.026,0,1.35],[0,-.01,0,1.13],[0,0,0,0]],Z,37,.06);
  for(let i=0;i<54;i++){
   const a=twopi*i/54,w=.15+.11*rnd(),r=1.53+rnd()*.058;
   form([0x4b4437,0x44392f,0x39342b,0x5a553a][i%4],[r*cos(a),-.261+rnd()*.113,r*sin(a)],[w,.147+.095*rnd(),w],7,4,.57)
  }
  for(let i=0;i<51;i++){
   const a=rnd()*twopi,r=1.22+rnd()*.355;
   form([0x63752b,0x445725,0x85812a][i%3],[r*cos(a),-.05,r*sin(a)],[.081+rnd()*.146,.057+rnd()*.068,.15],7,4,.4)
  }
  joint=7;
  for(let i=0;i<1280;i++){
   const a=rnd()*twopi,r=.1+1.49*sqrt(rnd()),t=twopi*rnd(),x=r*cos(a),z=r*sin(a);
   const y=-.021-Math.max(0,r-1.25)*.12;
   const h=.043+(.053+.148*Math.max(0,r-.84))*rnd();
   const w=.01+rnd()*.021;
   const m=[0x718026,0xab8b23,0x717a2f,0x414e21,0x87a12c,0xb89132][i%6];
   tri3([x-w*cos(t),y,z-w*sin(t)],[x+w*cos(t),y,z+w*sin(t)],[x-h*.54*sin(t),y+h,z+h*.54*cos(t)],m)
  }
  for(let i=0;i<20;i++){
   const a=i*2.92,r=1.17+rnd()*.26,x=r*cos(a),z=r*sin(a);
   for(let j=0;j<6;j++){
    const t=j*2.399;
    leaf([0x7f8e31,0x9b9c33,0x445c27][j%3],[x,-.047,z],[x+.184*cos(t),.08+.151*rnd(),z+.184*sin(t)],.057,.012,Y,4)
   }
   if(i%3===0){
    const p=[x+.024,.214,z];
    loft(0x8a912b,[[x,0,z,.009],[x+.04,.14,z,.007],[...p,.006]],Z,4);
    for(let j=0;j<6;j++){
     const t=twopi*j/6;
     leaf(0xffc334,p,[p[0]+.067*cos(t),.255,p[2]+.067*sin(t)],.025,.01,Y,5)
    }
    form(0x9e501c,p,[.032,.029,.032],7,4)
   }
  }
  return finish()
 }
 function ember(){
  joint=5;
  form(0x6d1819,[0,0,0],[.091,.074,.077]);
  form(0xff301f,[.025,.016,0],[.079,.073,.07]);
  form(0xffba55,[.044,.066,.041],[.027,.024,.017]);
  for(const s of sides){
   for(let i=-1;i<=1;i++){
    const x=i*.061;
    loft(0xb32214,[[x*.7,0,.041*s,.014],[x,.03,.089*s,.012],[1.4*x,-.014,.111*s,.011],[1.4*x,-.102,.127*s,.004]],X,6)
   }
   loft(0xff4926,[[-.05,.02,s*.042,.01],[-.092,.052,s*.053,.007],[-.137,.054,s*.071,.005]],Z,4)
  }
  return finish()
 }
 return [deer(),mouse(),crow(),bed(),ember()]
}

const gladeCamera=`
uniform float angle, tilt, aspect, host, clock, scale, phase, originY;
mat2 rot(float a){float s=sin(a),c=cos(a); return mat2(c,s,-s,c);}
vec3 toEye(vec3 v){v.xz=rot(-angle)*v.xz;v.yz=rot(tilt)*v.yz;return v;}
vec4 project(vec3 v){
 float w=8.5-v.z;
 return vec4(v.xy*scale/vec2(aspect,1.),-v.z,w);
}
vec3 center(){return vec3(0.,originY,0.);}
vec3 lamp(vec3 pos){
 vec3 l=normalize(vec3(.68,.99,-.56)),r=normalize(cross(vec3(0,1,0),l));
 vec3 q=pos-vec3(0,1,0);
 return vec3(dot(q,r),dot(q,cross(l,r)),-dot(q,l))*.44;
}
vec3 bug(float k){
 vec3 origin=host==0.?vec3(.114,1.507,0.):host==1.?vec3(.238,1.446,0.):vec3(-.283,1.605,.189);
 origin.y+=.015*sin(clock*2.24);
 vec3 p=toEye(origin-center());
 float f=clamp(k,0.,1.);
 float a=6.283185*f;
 float b=sin(a*.5);
 return mix(p,vec3(sin(a)*1.28,.855-.445*cos(a*2.),.43+cos(a)),smoothstep(.005,.28,b));
}`;
const gladeVS=`#version 300 es
precision highp float;
layout(location=0)in vec3 point;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 base;
layout(location=3)in float joint;
out vec3 N,C,P,S;flat out float tag;
uniform float shadowPass;
`+gladeCamera+`
void main(){
 vec3 p=point,n=normal;
 float breath=sin(clock*2.24);
 float part=joint>=8.?2.:joint;
 if(part>=1.&&part<=4.){
  if(joint==8.){
   float y=host==0.?1.994:host==1.?.777:1.736;
   float blink=abs(mod(clock+1.03+host*.42,4.23)-2.115);
   float lid=.125+.875*smoothstep(.012,.109,blink);
   p.y=y+(p.y-y)*lid;n.y/=lid;
  }else if(joint==9.){
   float side=sign(p.z);
   vec2 hinge=host==0.?vec2(2.033,.078):vec2(1.077,.365);
   hinge.y*=side;
   float t=mod(clock+side*.31+4.7,4.7);
   float flick=.26*sin(t*14.)*(1.-smoothstep(.06,.48,t));
   mat2 ear=rot(side*(flick+.036*sin(clock*3.4+side)));
   p.yz=hinge+ear*(p.yz-hinge);n.yz=ear*n.yz;
  }else if(joint==10.){
   float sweep=smoothstep(.194,.83,abs(point.z));
   p.x+=.073*sweep*sin(clock*8.6+point.y*3.);
   p.y+=.029*sweep*sin(clock*10.1+abs(point.z)*3.);
  }
  p.y+=.015*breath*smoothstep(.14,1.,point.y);
  if(part==2.){
   vec3 pivot=host==0.?vec3(-.727,1.89,0.):host==1.?vec3(-.489,.815,0.):vec3(-.44,1.49,0.);
   p-=pivot;
   float yaw=(host==0.?.41:host==1.?.13:.05)+.116*sin(clock*1.31)+.067*sin(clock*2.02);
   float nod=.039*breath+(host==1.?.054*sin(7.*clock):.014*sin(clock*3.4));
   p.xy=rot(nod)*p.xy;n.xy=rot(nod)*n.xy;
   p.xz=rot(-yaw)*p.xz;n.xz=rot(-yaw)*n.xz;
   p+=pivot;
  }
  if(joint==3.)p.x+=.084*sin(clock*2.+point.z*4.)*smoothstep(.3,1.2,point.z);
  if(joint==4.){
   float s=sign(point.z);
   // A wingbeat travels from the shoulder out to the last primary.
   float span=smoothstep(.22,1.71,abs(point.z));
   float stroke=clock*2.6-.46*span;
   float flutter=.18*sin(stroke)+.043*sin(stroke*2.)-.114;
   p.x+=.045*span*span*sin(stroke-.81);
   vec2 root=vec2(1.18,.235*s);
   p.yz=root+rot(s*flutter)*(p.yz-root);n.yz=rot(s*flutter)*n.yz;
  }
 }
 if(joint==7.)p.x+=.148*p.y*sin(clock*1.86+2.*point.z+point.x);
 vec3 view=toEye(p-center());
 if(joint==5.)view=toEye(p)+bug(phase);
 vec3 world=view+toEye(center());
 N=toEye(n);P=point;C=base;tag=part;
 vec3 light=lamp(world);
 S=light*.5+.5;
 gl_Position=shadowPass>.5?vec4(light,1.):project(view);
}`;
const gladeFS=`#version 300 es
precision highp float;
in vec3 N,C,P,S;flat in float tag;
out vec4 pixel;
uniform highp sampler2D depths;
uniform float shadowPass, cut, clock, host;
float random2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
void main(){
 float edge=0.;
 if(cut<1.176&&tag<5.){
  float ymax=host==0.?2.93:host==1.?1.72:2.62;
  float h=.28+.254*P.y/ymax+.104*sin(11.*P.x+5.*P.y+P.z*8.)+.117*sin(16.*P.z-12.*P.y)+.362*random2(floor(P.xy*108.)+P.z);
  if(h>cut)discard;
  edge=1.-smoothstep(0.,.068,cut-h);
 }
 if(shadowPass>.5){pixel=vec4(1.);return;}
 float grain=random2(gl_FragCoord.xy);
 vec3 n=normalize(N);
 vec3 flatN=normalize(cross(dFdx(P),dFdy(P)));
 float facets=mix(.968,1.026,abs(flatN.y));
 vec3 l=normalize(vec3(.68,.99,-.56));
 float diff=dot(n,l);
 float shade=0.;
 if(diff>-.27){
  // Rotated five-sample shadow filter. The far side receives no direct sun.
  float z=S.z-.0022-.0046*(1.-diff);
  vec2 du=vec2(.00158,.00076),dv=vec2(-du.y,du.x);
  shade=.2*(step(z,texture(depths,S.xy).x)
           +step(z,texture(depths,S.xy+du).x)+step(z,texture(depths,S.xy-du).x)
           +step(z,texture(depths,S.xy+dv).x)+step(z,texture(depths,S.xy-dv).x));
 }
 float front=max(dot(n,normalize(vec3(-.65,.71,.56))),0.);
 float rim=pow(max(0.,1.-abs(n.z)),2.);
 float ao=mix(.58,1.,smoothstep(-.08,.41,P.y));
 vec3 ambient=vec3(.18,.14,.15)+vec3(.27,.31,.31)*max(0.,.6*n.y+.4)+vec3(.53,.45,.40)*front;
 float antler=(host==0.&&tag==2.)?smoothstep(2.203,2.535,P.y):0.;
 vec3 gold=vec3(1.,.639,.219);
 vec3 sun=gold*max(0.,diff)*shade*2.27;
 vec3 colour=C*C*(ambient+sun)*ao;
 if(tag<5.){
  float mottling=random2(floor(P.xy*vec2(86.,133.))+floor(P.z*27.));
  colour*=.954+.091*mottling;
  if(host==2.)colour+=vec3(.009,.024,.044)*pow(max(0.,dot(n,normalize(vec3(.15,1.,.65)))),2.);
 }
 colour+=vec3(.078,.103,.128)*rim*front;
 colour+=gold*rim*shade*max(0.,diff+.27)*.62;
 colour+=gold*antler*(.16+.31*rim);
 colour+=vec3(.86,.93,1.)*pow(max(0.,dot(n,normalize(vec3(-.46,.64,1.3)))),45.)*(tag==2.&&C.x<.099?.19:.035);
 if(tag==5.)colour+=vec3(.73,.019,.007)*C.r;
 colour+=vec3(1.,.41,.06)*edge*2.;
 if(tag>5.){
  float grass=.5+.23*cos(P.x*15.+4.*P.z)+.15*sin(41.*P.z-19.*P.x);
  colour*=.58+.45*smoothstep(.43,1.42,length(P.xz));
  colour+=sun*.003;
  colour*=.69+.36*random2(floor(P.xz*62.));
  if(P.y>-.08)colour*=vec3(.72,.93,.89)+.59*grass;
 }
 colour=sqrt(max(colour,vec3(0.)))*facets;
 pixel=vec4(colour+(grain-.5)*.014,1.);
}`;
const gladeScreen=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,.99,1.);
}`;
const gladeSky=`#version 300 es
precision highp float;
in vec2 uv;out vec4 pixel;
uniform sampler2D wood;
uniform float clock,aspect,angle,tilt,fade,tint;
void main(){
 vec2 x=(uv-.5)*vec2(aspect,1.);
 vec2 tc=vec2(x.x,-x.y)/vec2(1.7778,1.)*min(.969,1.71/aspect)+.5;
 tc+=vec2(.026*sin(angle-.47),.064*(tilt-.163));
 vec3 tree=texture(wood,tc,1.1).rgb;
 float ray=x.x-.69*x.y;
 vec3 c=mix(vec3(.035,.068,.057),vec3(.8,.606,.3),exp(-2.7*dot(x-vec2(.27,.32),x-vec2(.27,.32))));
 c=mix(c,tree*vec3(.864,.912,.958),fade);
 float shaft=.5+.36*sin(21.*ray+clock*.19)+.14*sin(57.*ray-clock*.16);
 c+=vec3(.146,.092,.05)*shaft*exp(-4.*ray*ray)*smoothstep(-.56,.5,x.y);
 c=mix(c,c.bgr,tint);
 c*=1.-.53*smoothstep(.36,.75,length(uv-.5));
 pixel=vec4(c,1.);
}`;
const gladeMotes=`#version 300 es
precision highp float;
`+gladeCamera+`
uniform float px;
out vec3 tint;
float hash(float s){return fract(sin(s*138.12)*14832.526);}
void main(){
 float n=float(gl_VertexID);
 if(n<92.){
  float a=hash(n+1.)*6.283;
  vec3 p=vec3(cos(a)*(1.11+hash(n+42.)*2.8),fract(hash(n+27.)+.027*clock)*3.6-.25,sin(a)*2.4);
  p.x+=.233*sin(n+clock*.63);
  vec3 v=toEye(p-center());
  gl_Position=project(v);
  gl_PointSize=(.008+.027*hash(n+17.))*px;
  tint=vec3(1.,.697,.192)*(.43+.35*sin(clock*1.85+n*153.))*smoothstep(-.2,.43,p.y);
 }else{
  float i=n-92.,u=i/38.;
  float passed=smoothstep(.0,.23,phase)*(1.-smoothstep(.78,1.,phase));
  vec3 p=bug(phase-u*.203);
  float strength=passed*(1.-u);
  p+=vec3(cos(i*1.79),sin(i*1.37),0.)*.154*strength*u;
  gl_Position=project(p+vec3(0.,0.,.14));
  gl_PointSize=(i==0.?.21:.045)*px;
  tint=vec3(1.,.131,.023)*((i==0.)?.373+passed:strength);
 }
}`;
const gladeSpark=`#version 300 es
precision highp float;
in vec3 tint;out vec4 pixel;
void main(){
 float r=length(gl_PointCoord-.5);
 float f=1.-smoothstep(0.,.5,r);
 pixel=vec4(tint*(f*f*.63+.83*(1.-smoothstep(0.,.125,r))),1.);
}`;
function gladeFraming(host,aspect,tilt){
 // Clearance for fully open wings, yawing antlers and the curled tail.
 const high=Math.max(0,tilt-.166),low=Math.max(0,.14-tilt);
 const v=host===0?4.43-.51*high-.57*low:host===1?5.65-2.74*Math.max(0,tilt-.252):4.65-1.36*high-2.25*low;
 return Math.min(v,[5.28,4.61,3.91][host]*aspect);
}
export function mountHosts(canvas,emit,reduce,lost,_onLimb=undefined,saved=null){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL unavailable');
 const programs=[];
 function program(vs,fs){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  programs.push(p);
  const uniforms={};
  return props=>{
   gl.useProgram(p);
   for(const prop in props){
    if(!(prop in uniforms))uniforms[prop]=gl.getUniformLocation(p,prop);
    gl.uniform1f(uniforms[prop],props[prop])
   }
  }
 }
 const ground=program(gladeScreen,gladeSky),drawModel=program(gladeVS,gladeFS),light=program(gladeMotes,gladeSpark);
 // Each host owns a vertex stream. The woodland and parasite share one
 // stream, with independent attribute offsets into it and a common index atlas.
 const geometries=[],buffers=[];
 function uploadMeshes(){
  const meshes=gladeModels(true),bed=meshes[3].vertices,bug=meshes[4].vertices;
  const stage=new Float32Array(bed.length+bug.length);
  stage.set(bed);stage.set(bug,bed.length);
  const atlas=new Uint16Array(meshes.reduce((n,m)=>n+m.indices.length,0));
  let pos=0;
  const ibo=gl.createBuffer();buffers.push(ibo);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  for(const m of meshes){atlas.set(m.indices,pos);pos+=m.indices.length}
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,atlas,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  pos=0;
  meshes.forEach(({vertices,indices},i)=>{
   const vao=gl.createVertexArray();
   gl.bindVertexArray(vao);
   if(i!==4){
    const buf=gl.createBuffer();buffers.push(buf);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,i===3?stage:vertices,gl.STATIC_DRAW)
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
   const start=i===4?bed.byteLength:0;
   for(let j=0;j<4;j++){
    gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===3?1:3,gl.FLOAT,false,40,start+j*12)
   }
   geometries.push({vao,count:indices.length,offset:pos});
   pos+=indices.byteLength
  });
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 }
 uploadMeshes();
 const show=i=>{
  const g=geometries[i];
  gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,g.offset)
 };
 const tex=gl.TEXTURE_2D,fb=gl.FRAMEBUFFER;
 function texture(sampling){
  const map=gl.createTexture();
  gl.bindTexture(tex,map);
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,sampling);
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,sampling);
  return map
 }
 const shadow=texture(gl.NEAREST),shadowSize=768,pass=gl.createFramebuffer();
 gl.texImage2D(tex,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.bindFramebuffer(fb,pass);
 gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,shadow,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth buffer unavailable');
 gl.bindFramebuffer(fb,null);
 const forest=texture(gl.LINEAR);
 gl.texImage2D(tex,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([12,27,19,255]));
 let ready=false,alive=true,fade=0,frame=0,clock=0,previous=-1,drag=null;
 const validHost=i=>Number.isInteger(i)&&i>=0&&i<3;
 const restore=validHost(saved?.index)&&Array.isArray(saved.visited)&&saved.visited.length<=3
   &&saved.visited.includes(saved.index)&&[...saved.visited].every(validHost);
 let index=restore?saved.index:0,source=index,visits=restore?[...new Set(saved.visited)]:[0],phase=1;
 const facing=i=>i===2?.83:.53;
 let angle=facing(index),tilt=.17,yaw=angle,elevation=tilt,bounds=null;
 const focus=[1.232,.754,1.228],tints=[0,.22,.33];
 const picture=new Image();
 picture.onload=()=>{
  if(!alive)return;
  gl.bindTexture(tex,forest);
  gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,picture);
  gl.generateMipmap(tex);gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  ready=true;queue()
 };
 picture.src='./wood.webp';
 function render(ms){
  frame=0;
  if(!alive||paused||offscreen||document.hidden)return;
  // Run the dissolve and orbit at display cadence, keeping the idle cap.
  const moving=phase<1||drag?.moved||Math.abs(angle-yaw)+Math.abs(tilt-elevation)>.004;
  if(previous>=0&&ms-previous<(moving?15:30)&&!reduce.matches){queue();return}
  const r=bounds??=canvas.getBoundingClientRect();
  if(!r.width||!r.height){bounds=null;return}
  const dt=previous<0?.016:Math.min(.085,(ms-previous)/1000);previous=ms;
  if(!reduce.matches)clock+=dt;
  if(ready)fade=reduce.matches?1:Math.min(1,fade+dt*2.8);
  phase=reduce.matches?1:Math.min(1,phase+dt*1.21);
  const damp=reduce.matches?1:1-Math.exp(-dt*(drag?.moved?46:12));
  angle+=(yaw-angle)*damp;tilt+=(elevation-tilt)*damp;
  const dpr=Math.min(1.8,window.devicePixelRatio||1,Math.sqrt(1216*900/(r.width*r.height)),1216/r.width,1512/r.height);
  const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  const aspect=w/h,host=phase<.5?source:index;
  const focusT=Math.min(1,Math.max(0,(phase-.332)/.336));
  const blend=focusT*focusT*(3-2*focusT),size=i=>gladeFraming(i,aspect,tilt);
  const scale=(1-blend)*size(source)+blend*size(index);
  const props={aspect,clock,originY:focus[source]*(1-blend)+focus[index]*blend,angle:angle+.062*Math.sin(clock*.46),tilt,host,scale,phase};
  const model={...props,cut:-.088+Math.abs(phase-.5)*2.53,shadowPass:1};
  gl.enable(gl.DEPTH_TEST);gl.bindTexture(tex,forest);
  gl.bindFramebuffer(fb,pass);gl.viewport(0,0,shadowSize,shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);
  drawModel(model);show(host);show(4);
  gl.bindFramebuffer(fb,null);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.bindTexture(tex,forest);
  ground({...props,fade,tint:tints[source]*(1-blend)+tints[index]*blend});gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.bindTexture(tex,shadow);
  drawModel({...model,shadowPass:0});show(3);show(host);show(4);
  gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  light({...props,px:h});gl.drawArrays(gl.POINTS,0,phase===1?93:130);gl.disable(gl.BLEND);
  if(!reduce.matches)queue()
 }
 let paused=false,offscreen=false;
 function visibility(){
  previous=-1;drag=null;bounds=null;
  if(paused||offscreen||document.hidden){cancelAnimationFrame(frame);frame=0}
  else queue()
 }
 function pause(stop){
  if(!alive||paused===!!stop)return;
  paused=!!stop;visibility()
 }
 function queue(){if(!frame&&alive&&!paused&&!offscreen&&!document.hidden)frame=requestAnimationFrame(render)}
 function orient(){
  // Return along the shortest arc even after several complete rotations.
  const d=facing(index)-angle;
  yaw=angle+Math.atan2(Math.sin(d),Math.cos(d));elevation=.17;queue()
 }
 function notify(){emit({index,visited:visits.slice()})}
 function select(i){
  if(!alive||!validHost(i))return;
  drag=null;
  if(i===index)return;
  if(phase>=.5)source=index;
  index=i;phase=source===index?1:0;
  if(!visits.includes(i))visits.push(i);
  orient();notify()
 }
 function reset(){
  if(!alive)return;
  drag=null;visits=[0];
  if(index!==0)select(0);
  else {orient();notify()}
 }
 const clamp=a=>Math.max(-.024,Math.min(.65,a));
 const handlers={
  pointerdown(e){
   if(!alive||paused||document.hidden)return;
   if(drag){drag=null;return}
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   const gain=Math.max(.006,Math.min(.013,5.5/(canvas.clientWidth||500)));
   yaw=angle;elevation=tilt;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,gain,moved:false,start:e.timeStamp,time:e.timeStamp,speed:0,slop:e.pointerType==='touch'?10:5}
  },
  pointermove(e){
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   let gain=drag.gain;
   if(!drag.moved){
    const distance=Math.hypot(dx,dy);
    if(distance<drag.slop)return;
    gain*=1-drag.slop/distance;drag.moved=true
   }
   const dt=Math.max(.01,(e.timeStamp-drag.time)/1000);
   drag.speed=Math.max(-3.5,Math.min(3.5,.45*drag.speed+.55*dx*gain/dt));
   drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
   yaw+=dx*gain;elevation=clamp(elevation+dy*gain*.55);queue()
  },
  pointerup(e){
   if(!drag||drag.id!==e.pointerId)return;
   const prev=drag;drag=null;
   if(!alive||paused||document.hidden)return;
   if(prev.moved){
    // Project a short arc only on a fresh flick, never after a hold.
    if(!reduce.matches&&e.timeStamp-prev.time<75)yaw+=prev.speed*.10;
    queue();return
   }
   if(e.timeStamp-prev.start>500)return;
   if(Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<prev.slop)select((index+1)%3)
  },
  lostpointercapture(e){if(drag?.id===e.pointerId)drag=null},pointercancel(e){if(drag?.id===e.pointerId)drag=null},
  keydown(e){
   if(!alive||paused||document.hidden||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home',' ','Enter'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();drag=null;
   if(e.key==='Home')orient();
   else if(e.key===' '||e.key==='Enter'){if(!e.repeat)select((index+1)%3)}
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.065:.26);
   else elevation=clamp(elevation+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?.03:.12));
   queue()
  },
  webglcontextlost(){if(alive){dispose();lost()}}
 };
 const resize=new ResizeObserver(()=>{drag=null;bounds=null;queue()});resize.observe(canvas);
 const viewport=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  const hidden=!entries[entries.length-1].isIntersecting;
  if(alive&&hidden!==offscreen){offscreen=hidden;visibility()}
 }):null;
 viewport?.observe(canvas);
 for(const name in handlers)canvas.addEventListener(name,handlers[name]);
 document.addEventListener('visibilitychange',visibility);
 reduce.addEventListener?.('change',queue);
 function dispose(){
  if(!alive)return;alive=false;
  cancelAnimationFrame(frame);resize.disconnect();viewport?.disconnect();picture.onload=null;
  document.removeEventListener('visibilitychange',visibility);
  reduce.removeEventListener?.('change',queue);
  for(const k in handlers)canvas.removeEventListener(k,handlers[k]);
  for(const g of geometries)gl.deleteVertexArray(g.vao);
  for(const b of buffers)gl.deleteBuffer(b);
  for(const p of programs)gl.deleteProgram(p);
  gl.deleteFramebuffer(pass);gl.deleteTexture(shadow);gl.deleteTexture(forest);
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }
 notify();queue();return {select,reset,pause,dispose}
}

