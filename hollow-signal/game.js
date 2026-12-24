document.querySelector('[data-key=jump]').id='jumpControl';
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const floor=[[0,430,328],[501,787,310],[900,1180,335],[1270,1555,290],[1660,1955,319],[2080,2470,280],[2575,2890,320],[3040,3440,289],[3560,3990,315],[4110,4520,290]];
const lamps=[82,990,1720,2640,3640];
const relics=[[580,265],[1375,242],[2200,232],[3175,242],[4210,242]];
const movers=[[1935,2110,290,96,2.1],[2880,3070,290,88,1.8]];
const hazards=[[650,310,36,0],[1408,290,37,2],[2290,280,34,1],[3280,289,34,3],[3810,315,39,1]];
floor.push([4520,4870,290],[4960,5230,313],[5340,5645,290],[5865,6135,312],[6375,6510,312],[6615,7000,308],[7100,7400,293],[7510,7800,271],[7920,8270,306],[8375,8750,282]);
lamps.push(4620,5440,5880,6075,6700,7200,8020);
relics.push([5055,270],[5530,248],[5965,270],[6840,215],[7610,230],[8520,194]);
hazards.push([6040,312,34,0],[6840,308,35,1],[7650,271,36,2],[8515,282,35,3]);
const stages=[[0,'Floodplain'],[4520,'The Sluice'],[7100,'The Ridge']];
const gates=[{x:6130,y:312,stations:[5520,5900],label:'Sluice gate'},{x:8260,y:306,stations:[7200,8000],label:'Signal gate'}];
const levers=new Set();
const drainLever=5520,ferryLever=5900;
const steps=[[5650,5715,344],[5715,5785,354],[5785,5860,354]];
let water=310,ferryStart=0,practice=false;
function ferry(t){
 const progress=Math.max(0,t-ferryStart);
 const cycle=progress%7; const blend=cycle<1?0:cycle<3?(cycle-1)/2:cycle<4?1:cycle<6?(6-cycle)/2:0; return 6164+231*(.5-.5*Math.cos(Math.PI*blend));
}
function beam(p,x,y){
 const dx=(x-p.x)*p.face,dy=y-(p.y-18);
 return dx>=-16&&dx<210&&Math.abs(dy-12)<22+Math.max(0,dx)*.64;
}
const pendulums=[[5565,120,100,1.6],[6395,134,110,1.9],[7310,113,150,1.65],[8070,129,148,1.8]];
const endX=8680;
function swing(a,at=time){const [x,y,length,speed]=a,t=Math.sin(at*speed+x)*.8;return [x+Math.sin(t)*length,y+Math.cos(t)*length]}
function gateOpen(gate){return gate.stations.every(x=>levers.has(x))}

// Each trail uses local distances from its own start.
const trails=[
 {name:'Echo Bells',base:9000,finish:1510,land:[[0,650],[775,1080],[1210,1620]],camp:[60,825],loot:[[175,253],[708,222],[1145,174]],spikes:[950,1350],posts:[210,365,520]},
 {name:'Prism Pass',base:11000,finish:2070,land:[[0,310],[710,970],[1370,1610],[2010,2190]],camp:[60,775,1430],loot:[[510,258],[1085,218],[1700,207]],spikes:[846,1480],posts:[]},
 {name:'Nightfall',base:14000,finish:2180,land:[[0,350],[475,775],[915,1190],[1330,1600],[1740,2050],[2050,2300]],camp:[60,985,1800],loot:[[415,180],[1250,205],[1950,200]],spikes:[620,1070,1480,1920],posts:[240,1010,1820]}
];
let rank=0,trail=null,phase=0,sequence=[],shadow=0,chase=false,notice='',until=0,routeStep=0;
const bridges=[310,970,1610],colors=['#73ecff','#ffba50'],order=[1,0,2];
for(const t of trails){
 t.first=lamps.length;
 for(const x of t.camp)lamps.push(t.base+x);
 for(const [a,b] of t.land)floor.push([t.base+a,t.base+b,310]);
 for(const [x,y] of t.loot)relics.push([t.base+x,y]);
 for(const x of t.spikes)hazards.push([t.base+x,310,40,x%3])
}
function choose(t,demo=false){
 trail=t;practice=false;restart();watching=demo;
}
function trailReset(){
 sequence=[];routeStep=0;notice='';until=0;mask.clear();
 $('use').textContent=trail===trails[1]?'Shift':'Use';
 $('route').hidden=!trail;$('again').hidden=!trail;
 $('start').textContent='Full course';
}
function trailSpawn(){
 phase=0;shadow=lamps[checkpoint]-180;chase=false;
 if(trail===trails[1])phase=(checkpoint-trail.first)%2;
}
function tell(msg){notice=msg;until=time+1.2}
function operate(){
 const x=player.x-trail.base;
 if(trail===trails[1]){phase=1-phase;tell(phase?'Gold II active':'Blue I active');return}
 const i=trail.posts.findIndex(a=>Math.abs(a-x)<64);
 if(i<0){tell('Move closer to a tower.');return}
 if(trail===trails[0]){
 if(sequence.length===3)return;
 if(order[sequence.length]===i){sequence.push(i);tell(sequence.length===3?'Gate open!':'Bell '+(i+1)+' rings true.')}
 else{sequence=[];tell('Wrong bell! Start again at 2.')}
 }else if(!sequence.includes(i)){sequence.push(i);shadow-=185;tell('Light burst! The dark falls back.')}
}
function trailTick(p,dt){
 const x=p.x-trail.base;
 let hint='';
 if(trail===trails[0]){
 if(sequence.length<3 && x>613){p.x=trail.base+613;p.vx=0}
 hint=sequence.length===3?'Gate open. Jump the gaps and spikes.':'Use bells in order: 2 - 1 - 3   ('+sequence.length+'/3)';
 }else if(trail===trails[1]){
 const i=bridges.findIndex(a=>x<a+400);
 hint=i<0?'Reach the signal!':phase===i%2?'Bridge active. Jump both gaps.':'Shift to '+(i%2?'gold II':'blue I')+' before landing on the bridge.';
 }else{
 if(Math.abs(p.vx)>5)chase=true;
 if(chase)shadow+=dt*173;
 if(shadow>=p.x){fail();return true}
 hint=chase?'Darkness '+Math.round((p.x-shadow)/10)+' m behind. Use towers to push it back!':'Run! Use glowing towers to repel the dark.';
 }
 $('prompt').textContent=time<until?notice:echo&&!watching&&time<1.3?'Race your blue ghost • '+echo.time.toFixed(2)+'s':hint;
 return false
}
function trailPaint(){
 const b=trail.base;
 g.save();g.translate(b,0);g.font='bold 19px Georgia';g.textAlign='center';
 if(trail===trails[1])bridges.forEach((a,i)=>{
 const c=colors[i%2];g.globalAlpha=phase===i%2?1:.42;
 for(let j=0;j<10;j++){const x=a+100+j*20;rect(x,310,18,5,c);path(c,[[x,317],[x+18,317],[x+9,332+Math.sin(time*4+j)*6]])}
 g.globalAlpha=1;rect(a-60,242,40,30,'#0c2029');g.fillStyle=c;g.fillText(i%2?'II':'I',a-40,264)
 });
 trail.posts.forEach((x,i)=>{
 const lit=sequence.includes(i),c=lit?'#7afac0':'#ffce74';
 glow(x,244,53,c+'88');rect(x-4,250,8,60,'#372823');rect(x-18,222,36,36,'#12202a');rect(x-18,255,36,3,c);
 g.fillStyle=c;g.fillText(trail===trails[0]?i+1:lit?'*':'+',x,247);
 if(trail===trails[0]){
  const current=order[sequence.length]===i,near=Math.abs(player.x-b-x)<64;
  const step=order.indexOf(i)+1,ink=lit?'#88ffcd':current?'#ffe18a':'#ceced1';
  const y=181+(current?3*Math.sin(time*4):0);
  g.save();
  if(current)glow(x,y,63,'#ffd45a70');
  g.beginPath();g.roundRect(x-54,y-17,108,34,12);
  g.fillStyle=current?'#ffdc7b':'#09151df5';g.fill();
  g.strokeStyle=current?'#fffae0':ink;g.lineWidth=2;g.stroke();
  g.font='bold 18px system-ui';g.fillStyle=current?'#19191e':ink;
  g.fillText(lit?'✓ DONE':current?(near?'USE':'NEXT'):['','1st','2nd','3rd'][step],x,y+6);
  if(current){path(ink,[[x-10,y+19],[x+10,y+19],[x,y+30]]);g.strokeRect(x-19,221,38,38)}
  g.restore()
  if(current){
   const left=cam-b,offLeft=x<left+54;
   if(offLeft||x>left+width-54){
    const edge=left+(offLeft?65:width-65);
    g.save();g.font='bold 18px system-ui';rect(edge-58,86,116,34,'#ffdc7b');
    g.fillStyle='#181923';g.fillText(offLeft?'← Bell '+(i+1):'Bell '+(i+1)+' →',edge,109);g.restore()
   }
  }
 }
 });
 if(trail===trails[0]&&sequence.length<3){
 for(let j=0;j<5;j++)rect(624+j*5,156+j*5,3,154-j*5,'#663728');glow(630,245,40,'#ff6b4677')
 }
 if(trail===trails[2]){
 const u=shadow-b;rect(u-600,0,600,430,'#130e23ef');
 for(let j=0;j<22;j++)glow(u-30+Math.sin(time*4+j)*12,j*21,70,'#38174cb0')
 }
 const f=trail.finish;rect(f-4,189,8,121,'#243431');glow(f,202,80,'#ffd96cb0');path('#ffd473',[[f,189],[f+48,204],[f,218]]);
 g.restore()
}
function autoTrail(){
 const p=player,x=p.x-trail.base;
 keys.add('right');
 if(trail===trails[0]&&sequence.length<3){
 const delta=trail.posts[order[sequence.length]]-x;
 if(delta<0){keys.delete('right');keys.add('left')}else keys.delete('left');
 if(Math.abs(delta)<16)operate();
 return
 }
 keys.delete('left');
 if(trail===trails[2]&&trail.posts.some((a,i)=>Math.abs(x-a)<32&&!sequence.includes(i)))operate();
 if(trail===trails[1]){
 const i=bridges.findIndex(a=>x<a+400);
 if(i>=0&&phase!==i%2)operate()
 }
 const marks=trail===trails[0]?[615,882,1050,1280]:trail===trails[1]?[270,568,778,945,1220,1400,1585,1870]:[320,550,753,994,1180,1406,1594,1848,2018];
 while(x>marks[routeStep]+65)routeStep++;if(p.ground&&x>=marks[routeStep]){jump();routeStep++}
}
function badges(){
 $('overlay').classList.toggle('results',state==='win'||state==='timeout');
 let n=0;
 trails.forEach((t,i)=>{
 let best;try{best=JSON.parse(localStorage.getItem('hollow-v2-'+t.base))}catch{}
 const stars=best?.stars||0;n+=stars;
 $('t'+i).innerHTML='<small>0'+(i+1)+' &nbsp; '+ '★'.repeat(stars)+'☆'.repeat(3-stars)+'</small><strong>'+t.name+'</strong><span>'+['Ring 2 → 1 → 3 with Use','Switch bridge colors','Outrun the darkness'][i]+'</span>';
 $('t'+i).onclick=()=>choose(t);
 });
 rank=n;$('progress').textContent=n+'/9 stars  '+(n===9?'Dawn Keeper':n>=6?'Pathfinder':n>=3?'Scout':'Wanderer');
}

function interact(){
 if(state!=='run')return;
 if(trail)return operate();const station=gates.flatMap(g=>g.stations).find(x=>Math.abs(x-player.x)<90&&Math.abs(terrain(x)-player.y)<55);
 if(practice&&station>=7100)return; if(station===undefined||levers.has(station))return;
 levers.add(station);
 if(station===ferryLever)ferryStart=time;
}
const mask=new Set(), keys=new Set(), input=k=>mask.has(k)||keys.has(k);
let player,checkpoint=0,time=0,elapsed=0,deaths=0,cam=0,state='ready',collected=new Set(),last=0,bank=0,width=640,height=360;
const terrain=x=>floor.find(([a,b])=>x>=a&&x<=b)?.[2]??390;

function total(){if(trail)return trail.loot.length;return practice?4:11}
// Sample the fastest real clear at 15 Hz. Keep the star record independent.
let echo=null,samples=[];
const echoKey=()=> 'hollow-echo-'+(trail?.base||(practice?'sluice':rush?'rush':'forest'));
function startEcho(){
 samples=[];echo=null;
 try{const best=JSON.parse(localStorage.getItem(echoKey()));if(Array.isArray(best?.path))echo=best}catch{}
}
function trace(){
 if(watching||samples.length>=5400||samples.length>elapsed*15)return;
 samples.push([Math.round(player.x),Math.round(player.y),player.face])
}
function echoDraw(){
 if(!echo||watching||state!=='run')return;
 const frame=elapsed*15,i=Math.floor(frame),a=echo.path[i],b=echo.path[i+1]||a;
 if(!a)return;
 const k=Math.abs(b[0]-a[0])>35?0:frame-i,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;
 if(Math.hypot(x-player.x,y-player.y)<19)return;
 g.save();g.translate(x,y);g.scale(a[2],1);g.globalAlpha=.55;
 glow(0,-23,31,'#67fffba0');path('#86f8f5',[[-7,-30],[4,-30],[8,-8],[1,-13],[-5,-6],[-9,-12]]);
 g.fillStyle='#b5ffff';g.beginPath();g.arc(0,-34,7,0,7);g.fill();rect(1,-36,6,3,'#093b4b');
 rect(10,-23,5,7,'#fef1ab');g.restore()
}
function score(){
 const key=(rush?'hollow-rush-':'hollow-v2-')+(trail?.base||(practice?'sluice':'forest'));
 const stars=1+Number(!deaths)+Number(collected.size===total());
 const t=elapsed.toFixed(2);
 let record='';
 if(!watching)try{
 if(elapsed<360&&(!echo||elapsed<echo.time)){localStorage.setItem(echoKey(),JSON.stringify({path:samples,time:elapsed}));record='New pace ghost!'}
 const best=JSON.parse(localStorage.getItem(key)||'null');
 if(!best||stars>best.stars||stars===best.stars&&elapsed<Number(best.t)){
 localStorage.setItem(key,JSON.stringify({stars,t}));record=record||'New best!'
 }else if(!record)record='Best '+best.stars+'/3 in '+best.t+'s'
 }catch{}
 return [String.fromCharCode(9733).repeat(stars)+String.fromCharCode(9734).repeat(3-stars),collected.size+'/'+total()+' sparks',deaths+' retries',t+'s',watching?'Demo':record].filter(Boolean).join(' / ')
}
let rush=false,remaining=0;
$('rush').onclick=()=>{trail=null;practice=false;restart(true)};
function spawn(){if(trail)trailSpawn();const x=lamps[checkpoint];player={boost:true,x,y:terrain(x),vx:0,vy:0,ground:true,coyote:.1,buffer:0,face:1,safe:.6};cam=Math.max(0,x-width*.32)}
function hud(){const t=Math.floor(elapsed);if(rush){$('hud').textContent=Math.max(0,Math.ceil(remaining))+'s / '+collected.size+' sparks / '+Math.min(100,Math.floor(player.x/endX*100))+'%';return}$('hud').textContent= (trail?trail.name:practice?'The Sluice':stages.filter(([x])=>x<=player.x).at(-1)[1])+' · '+collected.size+'/'+total()+' sparks · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function restart(timed=false){shield=false;flare=-5;saveX=-10;rush=timed;startEcho();remaining=44;mask.clear();trailReset();watching=false;keys.clear();checkpoint=trail?trail.first:practice?5:0;deaths=0;water=310;ferryStart=0;elapsed=time=0;collected.clear();levers.clear();spawn();state='run';$('overlay').hidden=true;hud()}
function fail(){deaths++;routeStep=0;spawn()}
let shield=false,flare=-5,saveX=0;
function strike(){
 if(!shield){fail();return}
 shield=false;player.safe=1.25;flare=time;player.flash=time
}
function jump(){
 if(state!=='run')return;
 const p=player;
 const landing=p.vy>0&&platforms(time).some(q=>p.x>=q.a-10&&p.x<=q.b+10&&q.y>=p.y&&q.y-p.y<Math.min(36,p.vy*.105));
 if(p.ground||p.coyote>0||landing||!p.boost){p.buffer=.17;return}
 if(p.vy< -275){p.queued=true;return}
 kick(p)
}
function kick(p){
 p.vy=-365;p.boost=p.queued=p.held=false;p.buffer=0;p.flash=time
}
function preview(p){
 if(state!=='run')return;
 const dx=p.ground?p.face*237:p.vx;
 const start=p.ground?-475:p.vy;
 const list=platforms(time).filter(q=>q.a<p.x+270&&q.b>p.x-270);
 let prev=p.y;
 for(let i=1;i<=36;i++){
  const t=i/36,x=p.x+dx*t,y=p.y+start*t+585*t*t;
  if(y>prev){
   const land=list.find(q=>{
    if(prev>q.y||y<q.y)return false;
    const off=q.future?q.future(time+t)-(q.a+q.b)/2:0;
    return q.a+off-9<=x&&x<=q.b+off+9
   });
   if(land){
    const danger=pendulums.some(a=>{const [u,v]=swing(a,time+t);return Math.hypot(x-u,y-14-v)<22})||hazards.some(([u,v,w,d])=>Math.abs(x-u)<w/2+8&&v===land.y&&active(d+t));
    const color=danger?'#ff866f':'#99ffe1';
    glow(x,land.y-3,13,color+'70');path(color,[[x-6,land.y-12],[x+6,land.y-12],[x,land.y-6]]);
    return
   }
  }
  if(i%4===0&&p.ground)rect(x-1,y-2,2,2,'#ffedbc99');
  prev=y
 }
}
$('use').onclick=interact;$('sluice').onclick=()=>{trail=null;practice=true;restart()}; $('start').onclick=()=>{trail=null;practice=false;restart()};$('retry').onclick=()=>{if(watching)restart();else if(state==='run')fail();else restart(rush)};
const keymap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'jump'};
addEventListener('keydown',e=>{if(state!=='run'&&e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;if(e.key.toLowerCase()==='e'){if(!e.repeat)interact();return}const k=keymap[e.key];if(!k)return;e.preventDefault();keys.add(k);if(k==='jump'&&!e.repeat)jump()});
addEventListener('keyup',e=>keys.delete(keymap[e.key]));
addEventListener('blur',()=>{keys.clear();mask.clear()});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();mask.add(k);try{b.setPointerCapture(e.pointerId)}catch{}if(k==='jump')jump()};for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>mask.delete(k));b.onclick=e=>{if(!e.detail&&k==='jump')jump()}});
function platforms(t){const main=floor.map(([a,b,y])=>({a,b,y,dx:0,stone:true})).concat(movers.map(([a,b,y,w,s])=>{const x=t=>a+(b-a)*(.5+.5*Math.sin(t*s));return {a:x(t)-w/2,b:x(t)+w/2,y,future:x,dx:x(t)-x(t-1/120)}}));
 if(water>373)main.push(...steps.map(([a,b,y])=>({a,b,y,dx:0,stone:true,foothold:true})));
 if(levers.has(ferryLever)){const x=ferry(t);main.push({a:x-48,b:x+48,y:312,future:ferry,dx:x-ferry(t-1/120)})}
 if(trail===trails[1])bridges.forEach((a,i)=>{if(i%2===phase)main.push({a:trail.base+a+100,b:trail.base+a+300,y:310,dx:0,glass:true})});return main
}
const active=(offset)=>((time+offset)%3.2)>1.38;
let watching=false;
$('watch').onclick=()=>{trail=null;practice=true;restart();watching=true};
function guide(){

 interact();const p=player, edge=floor.find(([a,b,y])=>p.x>=a&&p.x<=b&&Math.abs(p.y-y)<1);
 const spikes=hazards.some(([x,y])=>x-p.x>48&&x-p.x<70&&Math.abs(y-p.y)<2);
 const swinging=pendulums.some(a=>{const [x,y]=swing(a);return x-p.x>30&&x-p.x<58&&y>p.y-65});
 const onFerry=Math.abs(p.y-312)<1&&p.x>6155&&p.x<6360;
 keys.add('right');
 if(p.x>5590&&p.x<5630&&water<=373){keys.delete("right");return} if(onFerry&&ferry(time)<6350)keys.delete('right');
 if(p.x>6090&&p.x<6140&&p.ground&&ferry(time)>6175)keys.delete('right');
 if(p.ground&&!onFerry&&(p.x>5790&&p.x<5866||swinging||spikes||(edge&&edge[1]-p.x<10&&!(edge[1]===6135))||(!edge&&movers.some(([a,b])=>p.x>a+25&&p.x<b))))jump();

}
function tick(dt){
 if(watching&&state==='run')trail?autoTrail():guide();
 else if(watching){watching=false;keys.clear()}

 time+=dt;if(state!=='run')return;elapsed+=dt;
 if(rush&&(remaining-=dt)<=0){
 state='timeout';$('overlay').classList.add('results');mask.clear();keys.clear();$('overlay').hidden=false;
 $('title').textContent='Time up';$('info').textContent=Math.floor(player.x/endX*100)+'% reached. Every spark adds 3 seconds. Try Spark Rush again.';
 $('again').hidden=$('route').hidden=true;hud();return
 }
 if(levers.has(drainLever))water=Math.min(407,water+dt*52);
 const p=player, direction=Number(input('right'))-Number(input('left'));
 if(direction)p.face=direction;
 p.vx+=(direction*237-p.vx)*Math.min(1,dt*(direction?(p.ground?24:15):p.ground?22:8));
 p.buffer-=dt;p.coyote=p.ground?.16:p.coyote-dt;
 if(p.buffer>0&&p.coyote>0){p.vy=-475;p.ground=false;p.coyote=0;p.buffer=0;p.held=input('jump')}
 if(p.held&&!input('jump'))p.held=false;
 if(!p.ground&&p.boost&&((p.queued&&p.vy>=-230)||(p.held&&p.vy>=-20))){
 kick(p)
 }
 const was=p.y,oldX=p.x;p.x=Math.max(trail?trail.base+15:practice?4520:17,Math.min(trail?trail.base+trail.finish+64:8730,p.x+p.vx*dt));for(const gate of gates)if(!gateOpen(gate)&&oldX<gate.x-9&&p.x>=gate.x-9){p.x=gate.x-9.02;p.vx=0}
 p.vy+=1170*dt;p.y+=p.vy*dt;p.ground=false;p.safe-=dt;
 if(p.vy>=0)for(const q of platforms(time)){if(p.x+12>=q.a&&p.x-12<=q.b&&was<=q.y+.2&&p.y>=q.y){p.y=q.y;p.vy=0;p.ground=true;p.held=p.queued=false;p.boost=true;p.x+=q.dx;break}}
 if(p.safe<=0&&pendulums.some(a=>{const [x,y]=swing(a);return Math.hypot(p.x-x,p.y-14-y)<20})){strike();return}
 if((p.x>5645&&p.x<5865&&water<=373&&p.y>water+18)){fail();return}
 if(p.y>465){fail();return}
 if(p.safe<=0&&hazards.some(([x,y,w,d])=>active(d)&&Math.abs(p.x-x)<w/2&&p.y>y-19&&p.y<y+8)){strike();return}
 if(trail&&trailTick(p,dt))return;lamps.forEach((x,i)=>{if(p.ground&&i>checkpoint&&p.x>=x-12){checkpoint=i;saveX=time}});
 relics.forEach(([x,y],i)=>{if(!collected.has(i)&&Math.hypot(p.x-x,p.y-16-y)<49){
 collected.add(i);if(collected.size%3===0)shield=true;if(rush)remaining+=3;p.pickup=time}});
 trace();if(p.x>=(trail?trail.base+trail.finish:practice?7105:endX)&&p.ground){state='win';$('title').textContent=trail?trail.name+' cleared':practice?'Sluice cleared':'Signal restored';$('info').textContent=score();$('start').textContent=practice||trail?'Full course':'Run again';badges();$('again').hidden=!trail;$('route').hidden=!trail;$('overlay').hidden=false}
 const near=gates.flatMap(g=>g.stations).find(x=>Math.abs(x-p.x)<90&&!levers.has(x));
 const closed=gates.find(g=>!gateOpen(g)&&Math.abs(g.x-p.x)<75);
 const prompt=$('prompt');$('jumpControl').textContent=p.ground?'Jump':p.boost?'Boost':'Jump';
 if(state==='win'){prompt.textContent='Earn stars for finishing, all sparks and zero retries.';hud();return}
 const hint=echo&&!watching&&time<2?'Race your blue ghost • '+echo.time.toFixed(2)+'s':rush&&time<3?'Reach the last beacon. Sparks add 3 seconds.':p.x>5610&&p.x<5645&&!levers.has(drainLever)?'Go left to open the drain.':watching?'Demo in progress / Retry to take control':near===drainLever?'Open the drain · E or Use':near===ferryLever?'Start the ferry · E or Use':near!==undefined?'Pull the lever · E or Use':closed?closed.label+' needs both levers.':p.x>5390&&p.x<5860&&levers.has(drainLever)?(water>373?'Follow the lantern-lit stones.':'Wait for the channel to drain.'):p.x<lamps[practice?5:0]+340?'Hold Jump for a long leap or tap twice.':!p.ground&&p.boost?'Jump again to boost!':'';
 if(!trail&&prompt.textContent!==hint)prompt.textContent=hint;
 cam+=(Math.max(0,p.x-width*.32+Math.max(-40,Math.min(34,p.vx*.14)))-cam)*dt*9;hud()
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function path(c,points){g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
const noise=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
function glow(x,y,r,color){const v=g.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,color);v.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,v)}
const mist=new Image();mist.src='mist.png';function draw(){
 const zoom=canvas.width/width;g.setTransform(zoom,0,0,zoom,0,0);

 rect(0,0,width,height,'#354952');
 if(mist.naturalWidth){
 const w=height*mist.naturalWidth/mist.naturalHeight,scroll=cam*.24;
 for(let i=Math.floor(scroll/w);i*w-scroll<width;i++){
 g.save();g.translate(i*w-scroll+(i%2?w:0),0);g.scale(i%2?-1:1,1);g.drawImage(mist,0,0,w+1,height);g.restore()}
 }
 for(let i=0;i<6;i++)glow((noise(i+47)*width*2+time*6)%(width*2)-width*.5,235,180,'#c9e3d81a');
 const shade=g.createLinearGradient(0,210,0,430);shade.addColorStop(0,'transparent');shade.addColorStop(1,'#06121bec');rect(0,210,width,220,shade);
 g.save();g.translate(-cam,0);
 if(player.pickup!=null&&time-player.pickup<.8){
 g.fillStyle='#ffdf80';g.font='bold 16px sans-serif';g.fillText(rush?'+3 sec':'+1 spark',player.x-23,player.y-56-(time-player.pickup)*38)
 }
 if(cam+width>5645&&cam<5865){
  const channel=g.createLinearGradient(0,water,0,430);channel.addColorStop(0,'#537c83b0');channel.addColorStop(.18,'#244b56df');channel.addColorStop(1,'#101f2af0');rect(5645,water,220,430-water,channel);
  for(let k=0;k<39;k++){const x=5646+(noise(k+30)*219+time*(13+k%4*7))%219,y=water+noise(k+300)*(430-water);const shimmer=.3+.7*Math.pow(Math.sin(k+time*2),2);g.globalAlpha=shimmer*.55;rect(x,y,Math.min(5865-x,3+noise(k)*31),1,k%3?'#9ec7c5':'#fee0a6')}g.globalAlpha=1;
  if(levers.has(drainLever)&&water<406){g.strokeStyle='#b9dfdf65';g.lineWidth=1;for(let i=0;i<14;i++){const x=5853+i*.8,y=water+((time*104+i*9)%Math.max(1,430-water));g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y+9);g.stroke()}}
 }
 for(const q of platforms(time)){
  if(q.glass)continue;if(q.b<cam-40||q.a>cam+width+40)continue;
  if(q.stone){
   if(q.foothold&&!beam(player,(q.a+q.b)/2,q.y)){rect(q.a,q.y,q.b-q.a,8,'#23373a55');continue}
   const ridge=[];for(let x=q.a;x<q.b;x+=13)ridge.push([x,q.y+noise(x)*3]);
   path('#152125',[...ridge,[q.b,q.y],[q.b-10,q.y+40],[q.b-36,470],[q.a+25,470],[q.a+13,q.y+67]]);
   if(q.a>=4520){
    const stone=g.createLinearGradient(0,q.y,0,q.y+55);stone.addColorStop(0,'#6c8380');stone.addColorStop(.16,'#34484a');stone.addColorStop(1,'#17262b');rect(q.a,q.y,q.b-q.a,q.foothold?15:50,stone);
    for(let x=q.a+3;x<q.b-5;x+=5){const n=noise(x);rect(x,q.y+3+n*(q.foothold?7:37),2+n*12,1,n>.7?'#a4c2b276':'#17252882')}
    rect(q.a,q.y,q.b-q.a,2,q.foothold?'#e1c394':'#849a91');
   }else rect(q.a,q.y,q.b-q.a,4,'#6d8567');

   for(let u=q.a;u<q.b-2;u+=3){
    const n=noise(u),v=q.y,m=noise(u+7);
    if(!q.foothold){
     path('#08151b66',[[u,v+4],[u+3,v+8],[u+6-m*14,v+21+n*76]]);
     if(n>.44)path(m>.45?'#4e6650':'#273f37',[[u,v+3],[u-6*m,v-15*(n-.44)],[u+2,v],[u+5,v-5*m],[u+2,v+6*m]]);
    }
    rect(u,v+n*2,2+m*4,.8,n>.52?'#c0d4bd99':'#10272f77')
   }
  }else{rect(q.a,q.y,q.b-q.a,12,'#59493e');rect(q.a,q.y,q.b-q.a,3,'#a48a63');for(let x=q.a+8;x<q.b;x+=12)rect(x,q.y+4,2,6,'#211f24')}
 }
 for(const [x,y,w,d] of hazards){
  rect(x-w/2,y-4,w,4,'#a18c73');
  if(active(d)){for(let j=0;j<4;j++){const a=x-w/2+j*w/4;path('#c2a597',[[a,y],[a+w/8,y-20],[a+w/4,y]])}}
  else if((time+d)%3.2>1)glow(x,y-2,23,'#ff965abb');
 }
 lamps.forEach((x,i)=>{const y=terrain(x);rect(x-2,y-39,4,39,'#2c322c');glow(x,y-34,49,i<=checkpoint?'#ffb457aa':'#fc9c546a');rect(x-5,y-41,10,13,'#ffc678');rect(x-6,y-43,12,3,'#372d28')});
 relics.forEach(([x,y],i)=>{if(collected.has(i))return;const at=y+Math.sin(time*3+i)*4;glow(x,at,23,'#fbd68086');path('#ffdc83',[[x,at-8],[x+6,at],[x,at+8],[x-6,at]])});
 if(trail)trailPaint();glow(4500,263,42,'#edaa6670');
 echoDraw();preview(player);const {x,y,vx,ground,face}=player;const stride=ground?Math.sin(time*(12+Math.min(8,Math.abs(vx)/24)))*Math.min(6,Math.abs(vx)/35):4;
 if(x>=4520){
  const bx=x+face*11,by=y-17,light=g.createLinearGradient(bx,by,bx+face*206,by+18);
  light.addColorStop(0,'#ffe2a979');light.addColorStop(.52,'#ffc78434');light.addColorStop(1,'#ffe2a900');
  path(light,[[bx,by-5],[bx+face*206,by-55],[bx+face*206,by+86],[bx,by+7]]);
 }

 if(shield){glow(x,y-20,37,'#5bffd958');g.strokeStyle='#98ffe6';g.beginPath();g.ellipse(x,y-20,19,27,0,0,7);g.stroke()}
 const fx=Math.max(player.pickup??-10,flare,saveX);
 if(time-fx<.8){const age=time-fx;g.save();g.globalAlpha=1-age/.8;g.textAlign='center';g.font='bold 14px system-ui';g.fillStyle='#ffea9d';g.fillText(fx===flare?'Shield saved you':fx===saveX?'Checkpoint':collected.size%3===0?'Shield ready':rush?'+3 seconds':'+1 spark',x,y-62-age*35);g.restore()}
 if(time-player.flash<.32){
 const r=(time-player.flash)*70;
 g.save();g.globalAlpha=1-r/23;g.strokeStyle='#ffdf86';g.lineWidth=2;g.beginPath();g.ellipse(x,y+r,r+4,r*.34,0,0,7);g.stroke();g.restore()
 }
 if(!ground&&player.boost)glow(x,y-48,8,'#ffe490');
 g.save();g.translate(x,y);g.scale(face*1.32,1.32);
 const line=(c,w,...pts)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();for(const pt of pts)g.lineTo(...pt);g.stroke()};
 const oval=(c,u,v,a,b)=>{g.fillStyle=c;g.beginPath();g.ellipse(u,v,a,b,0,0,7);g.fill()};
 const run=Math.min(1,Math.abs(vx)/200),bob=ground?run*Math.cos(time*32):1;
 if(ground)oval('#071114aa',0,0,11,1.6);
 for(const d of [-1,1]){
 const foot=d*stride,lift=ground?Math.max(0,d*Math.cos(time*16))*run*4:d===1?5:1;
 line(d<0?'#101921':'#293139',3.8,[0,-13+bob],[foot*.52+2+lift*.5,-7-lift*.5],[foot,-2-lift]);
 line('#120f11',3,[foot,-2-lift],[foot+2,-1.6-lift])}
 g.translate(0,bob);
 line('#442329',3,[-1,-22],[-5,-17],[-3-stride,-14]);
 path('#8e3830',[[-4,-24],[4,-23],[4,-16],[6,-11],[-7-run*2,-11],[-4,-17]]);
 line('#d17b46',1,[3,-22],[4,-15],[5,-12]);
 oval('#36292a',-5,-19,3,5);line('#886649',1.5,[-7,-21],[-4,-21]);
 oval('#702e2a',1,-27,6,6);oval('#201c21',3,-27,4,4.6);
 line('#cc7141',1.4,[-2,-32],[2,-33],[6,-30]);oval('#ffe8ac',5,-27,.8,.8);
 line('#ec9a47',2.5,[4,-23],[-4,-24],[-10-run*6,-22+Math.sin(time*9)*2]);
 line('#aa4930',3.8,[1,-21],[5,-16],[10,-18]);oval('#261f1a',10,-18,2,2);
 glow(11,-13,36,rank>=9?'#faf28fff':rank>=6?'#cc88ffaa':rank>=3?'#4affffaa':'#ffad396e');rect(8,-16,6,7,'#492c19');rect(9,-15,4,5,'#fff4ab');glow(11,-13,11,'#ffc43fb0');g.restore();
 for(const gate of gates){
  if(gateOpen(gate))continue;
  rect(gate.x-7,gate.y-105,14,105,'#354449');
  for(let bar=0;bar<7;bar++)rect(gate.x-10,gate.y-101+bar*14,20,3,'#8e8767');
 }
 for(const x of gates.flatMap(g=>g.stations)){
  const y=terrain(x),lit=levers.has(x);
  glow(x,y-22,42,lit?'#93f0ac8c':'#ffb96d99');rect(x-8,y-17,17,17,'#414b42');
  g.strokeStyle=lit?'#afdfad':'#ffd58e';g.lineWidth=4;g.beginPath();g.moveTo(x,y-6);g.lineTo(x+(lit?10:-10),y-25);g.stroke();
 }
 for(const a of pendulums){
  const [x,y]=swing(a);g.strokeStyle='#303938';g.lineWidth=2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(x,y);g.stroke();
  glow(x,y,27,'#f1975270');g.fillStyle='#715043';g.beginPath();g.arc(x,y,13,0,7);g.fill();rect(x-7,y-2,14,3,'#eac895');
 }
 rect(endX,203,7,79,'#4b5847');rect(endX+25,207,7,75,'#4b5847');glow(endX+15,211,78,'#fbd785a0');rect(endX+3,207,25,9,'#edb679');
 g.restore();
 for(let i=0;i<44;i++){const x=(noise(i+99)*width+time*(11+i%8))%width,y=(noise(i+52)*height+time*(7+i%4))%height;rect(x,y,1+i%2,1,'#d5e2ca65')}
}
function size(){const b=canvas.getBoundingClientRect(),ratio=window.devicePixelRatio||1;canvas.width=Math.round(b.width*ratio);canvas.height=Math.round(b.height*ratio);height=430;width=height*b.width/b.height}

$('menu').onclick=()=>{state='ready';rush=false;watching=false;keys.clear();mask.clear();$('overlay').hidden=false;$('title').textContent='Signal trails';$('info').textContent='Pick a trail. Finish, gather all sparks and avoid retries.';$('prompt').textContent='';$('start').textContent='Full course';badges()};
$('again').onclick=()=>choose(trail);
$('route').onclick=()=>choose(trail,true);
badges();
new ResizeObserver(size).observe(canvas);size();spawn();hud();
function frame(ms){if(last)bank+=Math.min(.05,(ms-last)/1000);last=ms;while(bank>=1/120){tick(1/120);bank-=1/120}draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);





