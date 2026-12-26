/* Original chunky display lettering on a ten-row grid. */
(() => {
const glyph={
'1':['0011','0111','1111','0011','0011','0011','0011','0011','0011'],
'0':['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
'S':['0111111','1111111','1100000','1100000','0111110','0000011','0000011','1111111','1111110'],
'A':['0111110','1111111','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
'N':['1100011','1110011','1111011','1111011','1101111','1101111','1100111','1100011','1100011'],
'İ':['11','00','11','11','11','11','11','11','11'],
'Y':['1100011','1100011','1100011','0110110','0011100','0011100','0011100','0011100','0011100'],
'E':['111111','111111','110000','110000','111110','111110','110000','111111','111111'],
'O':['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
'R':['1111110','1111111','1100011','1100011','1111110','1111100','1101110','1100111','1100011'],
'L':['110000','110000','110000','110000','110000','110000','110000','111111','111111'],
'T':['111111','111111','001100','001100','001100','001100','001100','001100','001100'],
'C':['011111','111111','110000','110000','110000','110000','110000','111111','011111'],
'D':['1111100','1111110','1100111','1100011','1100011','1100011','1100111','1111110','1111100'],
' ':['000']
};
function line(t,word,px,yy,pal){
 const w=[...word].reduce((a,b)=>a+glyph[b][0].length+1,0)-1;
 const origin=Math.round((t.canvas.width-px*w)/2);
 const stamps=[];
 let x=origin;
 for(let c of word){
  const g=glyph[c];g.forEach((row,j)=>{for(let k=0;k<row.length;k++)if(row[k]=='1')stamps.push([x+k*px,yy+j*px-(c==='İ'&&j===0?24:0),j,row[k-1],g[j-1]?.[k],g[j+1]?.[k]])});
  x+=px*(g[0].length+1)
 }
 const layer=(y,extra,fill)=>{t.fillStyle=fill;for(const [u,v] of stamps)t.fillRect(u-extra,v-extra+y,px+extra*2,px+extra*2)};
 for(let i=0;i<2*px;i+=2)layer(i,Math.round(px*.63),'#190e3b');
 layer(px*1.36,Math.floor(px*.23),'#552453');
 layer(px,Math.floor(px*.18),pal[4]);layer(px*.6,Math.floor(px*.1),pal[3]);
 const g=t.createLinearGradient(0,yy,0,yy+9*px);
 g.addColorStop(0,pal[0]);g.addColorStop(.52,pal[1]);g.addColorStop(.53,pal[2]);g.addColorStop(1,pal[3]);
 layer(0,0,g);
 for(const [u,v,j,l,a,b] of stamps){
  if(l!='1'){t.fillStyle='#ffffff4b';t.fillRect(u,v,px/5,px)}
  if(a!='1'){t.fillStyle=pal[0];t.fillRect(u,v,px,px*.33)}
  if(b!='1'){t.fillStyle=pal[3];t.fillRect(u,v+px*.76,px,px*.24)}
 }
}
function title(canvas,en){
 canvas.width=1120;canvas.height=516;
 let c=canvas.getContext('2d');
 line(c,en?'10 SECONDS':'10 SANİYE',en?14:18,en?77:41,['#fffdec','#fff9f1','#fff2f4','#dfdcff','#8760c4']);
 line(c,en?'LATER':'SONRA',24,238,['#fff7ae','#ffdc6d','#ffc252','#ff8c46','#b5335a']);
 for(let [x,y,s] of [[53,303,10],[1097,167,7],[1091,237,5],[23,254,5],[1035,393,7],[92,407,5]]){
  c.fillStyle='#341341';c.fillRect(x-s*1.5,y-s*3,3*s,6*s);c.fillRect(x-s*3,y-s*1.5,s*6,3*s);
  c.fillStyle='#ffd671';c.fillRect(x-s*.5,y-s*3,s,6*s);c.fillRect(x-s*3,y-s*.5,6*s,s);c.fillRect(x-s*1.5,y-s*1.5,3*s,3*s);c.fillStyle='#fff9d1';c.fillRect(x-s*.6,y-s*.6,s*1.2,s*1.2)
 }
}
globalThis.letterGameTitle=title;
})();
