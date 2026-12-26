(()=>{
'use strict';
// The invite identifies a lobby. Only this tab holds the reconnect token.
class MatchRoom{
 constructor(game,events,count=2,track=0){
  this.count=count;this.track=track;
  this.game=game;this.events=events;this.code='';this.token='';this.seat=-1;
  this.round=0;this.dead=false;this.unavailable=0;this.attempt=0;
  this.lastSeen=Date.now();this.lastPing=0;this.socket=null;this.lastMove=null;
  this.closedRound=0;this.voted=0;this.ready=false;
 }
 send(msg){
  if(this.dead||this.socket?.readyState!==1)return false;
  try{this.socket.send(JSON.stringify(msg));return true}catch{return false}
 }
 control(t){
  if(t==='done')this.closedRound=this.round;
  if(t==='rematch')this.voted=this.round;
  if(t==='ready')this.ready=true;
  return this.send({t,round:this.round})
 }
 frame(d){
  if(this.dead)return;
  // Retain the final snapshot until all participants acknowledge the result.
  if((d?.k==='f'&&d.phase==='end')||d?.final===true)this.lastMove=d;
  this.send({t:'data',round:this.round,d})
 }
 connect(code='',resume=false){
  if(this.dead)return;
  const url=new URL('/arcade/online/v1',location.href);
  url.protocol=location.protocol==='https:'?'wss:':'ws:';
  url.searchParams.set('action',resume?'resume':code?'join':'create');
  url.searchParams.set('game',this.game);if(code)url.searchParams.set('code',code);
  if(!code){url.searchParams.set('count',this.count);url.searchParams.set('track',this.track)}
  let s;
  try{s=new WebSocket(url);this.socket=s}catch{this.fail('connection');return}
  this.lastSeen=Date.now();
  let hello=false;
  const check=()=>{if(this.socket===s&&!this.dead&&!hello)this.reconnect()};
  this.watchdog=setTimeout(check,11500);
  s.onopen=()=>{
   if(this.socket!==s||this.dead)return;
   if(resume)this.send({t:'auth',token:this.token})
  };
  s.onmessage=e=>{
   if(this.socket!==s||this.dead)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   this.lastSeen=Date.now();
   if(m.t==='error'){
    if(m.reason==='busy'&&this.token){this.reconnect();return}
    if(m.reason==='rate'&&hello){this.reconnect();return}
    this.fail(m.reason);return
   }
   if(m.t==='hello'){
    if(m.game!==this.game||(resume&&this.seat!==m.seat)){this.fail('invalid');return}
    this.seat=m.seat;this.code=m.code;this.token=m.token;hello=true;
    this.attempt=this.unavailable=0;clearTimeout(this.watchdog);
    this.lastPing=0;this.heartbeat();clearInterval(this.loop);
    this.loop=setInterval(()=>this.heartbeat(),4000);
    return
   }
   if(!hello)return;
   if(m.t==='pong'){this.events.ping(Math.max(1,Date.now()-(m.n||this.lastPing)));return}
   if(m.t==='data'&&m.round===this.round&&this.round){
    this.events.receive(m.d,m.from);return
   }
   if(m.t!=='state')return;
   if(m.round!==this.round){this.round=m.round;this.lastMove=null;this.closedRound=0;this.voted=0}
   const recovered=this.syncing;this.syncing=false;
   const returnOfPeer=this.status?.online?.some(x=>!x)&&m.online.every(Boolean);
   this.status=m;
   if(m.phase==='lobby'&&this.ready&&!m.ready[this.seat])this.control('ready');
   if(this.round>0&&(recovered||returnOfPeer)){
    if(this.lastMove&&m.done.some((x,i)=>i!==this.seat&&!x))this.frame(this.lastMove);
    if(this.closedRound===this.round&&!m.done[this.seat])this.control('done');
    if(this.voted===this.round&&!m.votes[this.seat])this.control('rematch')
   }
   this.events.status(m,!!recovered)
  };
  s.onclose=()=>{if(this.socket===s&&!this.dead)this.reconnect()};
  s.onerror=()=>{};
 }
 heartbeat(){
  if(this.dead)return;
  const n=Date.now();
  if(n-this.lastSeen>25500){this.reconnect();return}
  if(n-this.lastPing>=15500){this.lastPing=n;this.send({t:'pulse'})}
 }
 reconnect(){
  if(this.dead)return;
  if(!this.token){this.fail('connection');return}
  this.disposeSocket();this.syncing=true;
  if(!this.unavailable)this.unavailable=Date.now();
  if(Date.now()-this.unavailable>39500){this.fail('timeout');return}
  this.events.retry();clearTimeout(this.retryTimer);
  this.retryTimer=setTimeout(()=>this.connect(this.code,true),Math.min(3200,380*Math.pow(1.65,this.attempt++)))
 }
 disposeSocket(){
  clearTimeout(this.watchdog);clearInterval(this.loop);
  const s=this.socket;this.socket=null;
  if(s){s.onmessage=s.onclose=s.onopen=null;try{s.close()}catch{}}
 }
 fail(reason){if(!this.dead){this.close(false);this.events.error(reason)}}
 close(leave=true){
  if(this.dead)return;
  if(leave)this.send({t:'leave'});
  this.dead=true;this.token='';clearTimeout(this.retryTimer);this.disposeSocket()
 }
}
window.MatchRoom=MatchRoom
})();
