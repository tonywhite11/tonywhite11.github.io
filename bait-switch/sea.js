'use strict';
const $=id=>document.getElementById(id),c=document.querySelector('canvas'),g=c.getContext('2d'),tau=Math.PI*2,rand=random,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),keys=new Set();
let W,H,scale,mode='intro',clock=0,t=0,last=0,p,rocks,fish,loot,fx,warnings,marks,stage,points,kills,total,quota,spawn,drop,barrage,combo,chain,shake,stick,ac,sound=true,best=0,record=1,mods,run=0;
try{best=Number(localStorage.baitBest)||0;record=Number(localStorage.baitStage)||1}catch{}
const boats=[
 ['Marlin',0,141,4,.40,'#ff9429','Balanced • coins cut boost cooldown'],
 ['Mako',65,171,4.5,.52,'#6dffca','Fast • longer ram'],
 ['Orca',125,129,3.9,.38,'#aa91ff','Heavy • blocks one hit per wave'],
 ['Wisp',190,154,3,.31,'#ff65bb','Agile • escapes whirlpools']
];
const gear=['Turbo','Magnet','Ram'];
let saveData={cash:0,owned:[0],ship:0,lv:[0,0,0],day:'',high:0,won:false},stored=true;
try{Object.assign(saveData,JSON.parse(localStorage.baitPort||'{}'))}catch{}
let kind='chase',ship=0,earned=0,seed=1,dayKey,mission,wonNow=false,foe,mines=[],vortex,storm,warning,armored,practice=false;
function persist(){try{localStorage.baitPort=JSON.stringify(saveData)}catch{stored=false}}
function credit(n){if(kind==='practice')return;earned+=n;saveData.cash+=n;persist()}
function dailyDate(){
 const d=new Date(),number=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 if(saveData.day!==number){saveData.day=number;saveData.high=0;saveData.won=false;persist()}
 dayKey=number;mission=number%3
}
function random(){if(kind!=='daily')return Math.random();seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function link(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;$('links').append(b)}
const ports=['Breakwater','Mine Alley','Salvage Bay','Squall','Blockade','The Narrows','Lost Cargo','Thunderhead','Last Convoy','Flagship'];
let campaign=true,cargo=0;
const salvage=()=>campaign&&[3,7,9].includes(stage);
const nextPort=()=>saveData.next||Math.min(10,(saveData.cleared||0)+1);
let hurt=false,buoys=[],boatsDown=0,reinforce=0;
const dock=()=>({x:W*.48,y:H*.84});
const loaded=()=>salvage()&&cargo>=haul();
const par=()=>[20,19,12,9,21,16,14,13,16,28][stage-1];
const rating=()=>1+Number(!hurt)+Number(t<=par());
const haul=()=>stage===9?5:stage===7?4:3;
const route=()=>campaign&&(stage===4||stage===8);
const hunt=()=>campaign&&(stage===2||stage===6);
const orders=['Bait 5 torpedoes into reefs or boost through them','Ram the patrol boat and score 6 wrecks','Collect 3 coins, then reach the dock','Reach 3 numbered buoys in order','Ram Ironjaw or bait shots into its hull','Hunt down 3 patrol boats','Bring 4 coins back to the dock','Race through 8 buoys before time runs out','Deliver 5 coins through the storm','Sink the flagship. Watch for its last stand!'];
const objective=()=>foe?.boss?(stage===10?'Flagship ':'Boss ')+foe.hp+' / '+foe.max:loaded()?'Return to dock':salvage()?cargo+' / '+haul()+' coins':route()?'Buoy '+(stage===4?3-buoys.length:8-buoys.length)+' / '+(stage===4?3:8)+(stage===8?'   '+Math.max(0,Math.ceil(22-t))+'s':''):hunt()&&stage===6?boatsDown+' / 3 patrols':hunt()&&!boatsDown?'Ram patrol + 6 wrecks':kills+' / '+quota+' wrecks';
function preparePort(){
 hurt=false;boatsDown=reinforce=0;buoys=[];
 if(!campaign)return;
 warning=orders[stage-1];
 if(salvage())mines=mines.filter(m=>dist(m,loot[0])>45);
 if(route()){
  const locations=[[.14,.56],[.52,.19],[.86,.55],[.69,.82],[.29,.63],[.18,.28],[.81,.39],[.42,.81]];
  buoys=locations.slice(0,stage===4?3:8).map(([x,y],i)=>({x:x*W,y:y*H,n:i+1}));
  mines=mines.filter(m=>buoys.every(b=>dist(m,b)>42));
  rocks=rocks.filter(r=>buoys.every(b=>dist(r,b)>r.r+24))
 }
}
function progress(dt){
 if(route()){
  const b=buoys[0];
  if(dist(p,b)<32){buoys.shift();burst(b,'#91ffde');points+=250;p.cd=0;float(p,'BOOST READY')}
  if(!buoys.length)return win();
  if(stage===8&&t>=22)return lose('TIME UP!');
 }else if(hunt()&&stage===6){
  if(boatsDown>=3)return win();
  if(!foe&&(reinforce-=dt)<=0){
    const x=p.x<W/2?W*.84:W*.16;
    foe={boss:false,x,y:H*.22,r:15,hp:1,max:1,fire:1.7,guard:0,a:0}
  }
 }else if(stage%5&&(salvage()?loaded()&&dist(p,dock())<36:kills>=quota&&(!hunt()||boatsDown)))win()
}
function chart(){
 const stars=saveData.stars||[];
 return '<span class="chart">'+ports.map((name,i)=>'<span class="'+(i+1===nextPort()?'current':i<(saveData.cleared||0)?'done':'')+'">'+(i+1)+' '+name+'<b>'+'★'.repeat(stars[i]||0)+'</b></span>').join('')+'</span>'
}
function upgrade(i){
 if(i===0)mods.delay=Math.max(1.3,mods.delay*.76);
 if(i===1)mods.bonus*=2;
 if(i===2)mods.duration+=.13;
 if(i===3)mods.magnet+=42;
}
const perkNames=['Turbo · faster recharge','Salvage · double coin value','Afterburner · longer boost','Magnet · pull coins closer'];
function pendingPerk(){
 const port=saveData.pendingPort;
 function take(i){
  if(saveData.pendingPort!==port)return;
  saveData.kit.push(i);delete saveData.pendingPort;persist();start('chase',nextPort())
 }
 const a=(port-1)%4,b=(port+1)%4;
 menu('reward',ports[port-1]+' • cleared','PICK A <em>PERK</em>',orders[port],'Your previous reward is still waiting.',perkNames[a],()=>take(a),perkNames[b],()=>take(b))
}
function home(){
 campaign=true;
 kind='chase';dailyDate();ship=saveData.ship;reset();
 menu('intro',(saveData.cleared||0)+'/10 PORTS  •  '+(saveData.stars||[]).reduce((s,v)=>s+v,0)+'/30 ★  •  '+saveData.cash+' CR','BAIT <em>&</em> SWITCH',chart()+'<b>'+orders[nextPort()-1]+'</b><br>Drag anywhere or hold the mouse to steer. Release to coast. Boost to ram enemies.',stored?'Arrows or WASD + Space. Sink the flagship to win.':'Storage unavailable. Progress lasts this session.',(saveData.pendingPort?'Pick perk for ':saveData.cleared===10&&nextPort()===1?'Replay from ':'Sail to ')+ports[nextPort()-1],()=>saveData.pendingPort?pendingPerk():start('chase',nextPort()));
 link('Endless',()=>start('chase',0));
 link('Daily '+(saveData.won?'✓':''),dailyMenu);link('Boatyard',yard);link('Boss drill',drill)
}
function drill(){menu('drill','PRACTICE • NO SCORES OR CREDITS','IRON<em>JAW</em>','<b>Boost through the gunship</b> or lure its torpedoes back into its hull. Dodge the red mortar circles.','A boss guards every fifth wave.','Fight boss',()=>start('practice'),'Back',home)}
const targetCount=w=>4+w;
function dailyMenu(){
 dailyDate();menu('daily','DAILY • BEST '+saveData.high+(saveData.won?' • CLEARED':''),'TIDE <em>RUN</em>',[
 'Clear wave 3. Dodge mines and wreck '+targetCount(3)+' targets.',
 'Clear wave 4. Outrun the storm and wreck '+targetCount(4)+' targets.',
 'Sink Ironjaw in a single boss wave. Boost through its hull.'
 ][mission]+'<br><b>Stock Marlin • same opening each try</b>',saveData.won?'Bonus earned. Beat your daily best.':'First clear pays 75 extra credits. Resets at local midnight.','Play daily',()=>start('daily'),'Back',home)
}
function yard(){
 const d=saveData;
 menu('yard',d.cash+' CREDITS','BOAT<em>YARD</em>','',stored?'Earn 3 per wreck, 5 per coin and 15 per clear.':'Storage unavailable • session only','Back',home);
 const box=$('copy');
 function row(label,sub,price,fn,disabled){
 const el=document.createElement('span');el.className='row';el.innerHTML='<span><b>'+label+'</b><br>'+sub+'</span>';const btn=document.createElement('button');
 btn.textContent=price;btn.disabled=disabled;btn.onclick=fn;el.append(btn);box.append(el)
 }
 boats.forEach(([name,cost,v,cd,duration,col,desc],i)=>{
 const owned=d.owned.includes(i);
 row('<i class="boat" style="background-position:'+i*100/3+'% 0"></i>'+name,desc,owned?d.ship===i?'Active':'Equip':cost+' CR',()=>{if(!owned){if(d.cash<cost)return;d.cash-=cost;d.owned.push(i)}d.ship=i;persist();yard()},owned?d.ship===i:d.cash<cost)
 });
 gear.forEach((name,i)=>{const lv=d.lv[i],price=35+lv*45;
 row(name+' '+lv+'/3',['−0.25s recharge','+16 pickup range','+0.06s boost'][i],lv>=3?'Max':price+' CR',()=>{if(lv>=3||d.cash<price)return;d.cash-=price;d.lv[i]++;persist();yard()},lv>=3||d.cash<price)})
}
function fleet(){
 const boss=stage%5===0;
 armored=ship===2;storm=stage%5===4||stage>=7;
 vortex=stage>=3&&!boss?{x:W*.5,y:H*.72}:null;
 mines=[];if(stage>=2&&!boss)for(const [x,y] of [[.31,.52],[.69,.49],[.49,.24]].slice(0,Math.min(stage-1,3)))mines.push({x:x*W,y:y*H});
 const hp=campaign&&stage===10?7:boss?Math.min(9,3+stage/5):1;
 foe=stage>=2?{boss,x:W*.5,y:H*.18,r:boss?28:15,hp,max:hp,fire:2.6,guard:0,a:0}:null;
 if(boss){rocks=rocks.slice(0,3);spawn=1.5}
 warning=boss?'BOOST INTO THE BOSS':stage===2?'Ram the gunboat • avoid mines':storm?'Storm gusts push sideways':vortex?'Whirlpool! Boost to escape':''
}
function damage(){
 const f=foe;if(!f||f.guard>0||f.hp<=0)return;
 f.guard=.76;f.hp--;if(campaign&&stage===10&&f.hp===3){float(f,'LAST STAND');f.fire=.8}burst(f,'#ffbb4e',22);tone(190,47,.23);shake=6;points+=200;
 if(!f.hp){burst(f,'#ff6230',55);kills++;total++;points+=f.boss?1500:250;credit(f.boss?35:8);float(f,f.boss?'BOSS DOWN!':'GUNBOAT DOWN');if(!f.boss){foe=null;boatsDown++;reinforce=1.4;p.cd=0}}
}
function fleetTick(dt){
 if(storm&&p.dash<=0)p.x=clamp(p.x+35*Math.sin(t*1.7)*dt,13,W-13);
 if(vortex&&ship!==3&&p.dash<=0){
 const d=dist(p,vortex),pull=Math.max(0,1-d/94)*dt;
 p.x+=(vortex.x-p.x)*pull*3;p.y+=(vortex.y-p.y)*pull*3;
 if(d<16)hit(vortex)
 }
 for(const m of mines){
 const a=fish.find(a=>!a.dead&&dist(a,m)<18);
 if(a||dist(p,m)<21){m.dead=true;burst(m,'#ff842f',22);if(a)wreck(a);if(dist(p,m)<35&&p.dash<=0)hit(m)}
 }
 mines=mines.filter(m=>!m.dead);
 if(!foe||mode!=='play')return;
 const f=foe;f.guard-=dt;
 const angle=Math.atan2(p.y-f.y,p.x-f.x);
 f.a=angle;
 if(f.boss){f.x=W*(.5+.28*Math.sin(t*(.88+Math.min(.45,(stage-5)*.035))));f.y=H*(.28-.10*Math.cos(t*1.3))}
 else{f.x+=Math.cos(angle)*70*dt;f.y+=Math.sin(angle)*70*dt}
 for(const r of rocks)if(dist(f,r)<r.r+f.r){const a=Math.atan2(f.y-r.y,f.x-r.x);f.x=r.x+Math.cos(a)*(r.r+f.r);f.y=r.y+Math.sin(a)*(r.r+f.r)}
 if((f.fire-=dt)<=0){
 f.fire=campaign&&stage===10&&f.hp<=3?1.35:f.boss?Math.max(1.85,3.15-stage*.05):3.7;
 if(f.boss&&stage>=10)marks.push({x:clamp(p.x+Math.cos(p.a)*95,20,W-20),y:clamp(p.y+Math.sin(p.a)*95,72,H-75),wait:1.75});
 if(dist(f,p)>112)fish.push({x:f.x,y:f.y,a:angle,age:0,fast:false,from:true});
 else marks.push({x:p.x,y:p.y,wait:1.75})
 }
 if(dist(p,f)<f.r+13){if(p.dash>0){if(campaign&&f.boss&&f.guard<=0){p.safe=Math.max(p.safe,1.35);p.cd=Math.min(p.cd,1.65);float(p,'RAM!')}damage()}else hit(f)}
 if(!foe)return;
 for(const a of fish)if(!a.dead&&(!a.from||a.age>.68)&&dist(a,f)<f.r+7){wreck(a);damage();if(!foe||!f.hp)break}
}
function fleetDraw(){
 if(storm){g.fillStyle='#14214955';g.fillRect(0,0,W,H);g.strokeStyle='#a7deff66';g.lineWidth=1;g.beginPath();for(let i=0;i<80;i++){const x=(i*137+clock*95)%W,y=(i*91+clock*420)%H;g.moveTo(x,y);g.lineTo(x-5,y-17)}g.stroke()}
 if(vortex){g.save();g.translate(vortex.x,vortex.y);circle(0,0,44,'#26237765');for(let i=0;i<5;i++){g.strokeStyle='#a699ffbb';g.lineWidth=3;g.beginPath();g.arc(0,0,9+i*8,clock*3+i,clock*3+i+4);g.stroke()}g.restore()}
 for(const m of mines){g.save();g.translate(m.x,m.y);ring(0,0,17+2*Math.sin(t*5),'#ff7865aa');sprite(6,0,0,32);circle(0,0,3+Math.sin(clock*7),'#ff4939');g.restore()}
 if(loaded()){const b=dock();sprite(7,b.x,b.y,64);circle(b.x,b.y,23,'#081427aa');ring(b.x,b.y,31+Math.sin(t*6)*3,'#85ffd7',4);text(b.x,b.y+5,'DOCK','#faffaf',15)}
 if(route())for(const b of buoys.slice(0,3).reverse()){const on=b===buoys[0];circle(b.x,b.y,18,on?'#ffba23':'#053655aa');ring(b.x,b.y,on?24+3*Math.sin(t*6):18,on?'#fffddd':'#8bdade99',3);text(b.x,b.y+6,b.n,on?'#122943':'#a9edea',17)}
 if(foe){
 const f=foe;g.save();g.translate(f.x,f.y);g.rotate(f.a);if(f.boss)g.scale(1.8,1.8);
 shipArt(f.boss?5:4,48);if(f.guard>0)ring(0,0,23,'#fff39a',2);g.restore();
 if(f.boss){g.fillStyle='#16223d';g.fillRect(f.x-35,f.y-42,70,7);g.fillStyle='#ff7857';g.fillRect(f.x-35,f.y-42,70*f.hp/f.max,7)}
 }
 if(armored)ring(p.x,p.y,24,'#afabff');
 if(t<3&&warning&&mode==='play')text(W/2,H-92,warning,'#fffadd',Math.min(14,(W-20)/(warning.length*.61)))
}

function size(){
 const r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),w=W,h=H;
 c.width=r.width*d;c.height=r.height*d;scale=Math.min(r.width/380,r.height/530);W=r.width/scale;H=r.height/scale;
 if(p){for(const a of [p,...rocks,...fish,...warnings,...marks,...loot,...mines,...buoys,...[vortex,foe].filter(Boolean)]){a.x*=W/w;a.y*=H/h}fx=[];stick=null}
}
size();new ResizeObserver(size).observe(c);
function tone(f,end,len=.15,type='triangle'){
 if(!sound)return;try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume();const v=ac.createGain(),o=ac.createOscillator();o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,ac.currentTime+len);v.gain.value=.12;v.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+len);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+len)}catch{}
}
function hud(){
 $('score').textContent=points.toLocaleString();$('wave').textContent=(campaign?stage+'/10 '+ports[stage-1]:'WAVE '+stage)+ (combo>1&&chain>0?'   ×'+combo:'');
 $('hp').textContent='♥'.repeat(Math.max(0,p.hp))+'♡'.repeat(3-Math.max(0,p.hp));$('goal').textContent=objective();
 document.querySelector('i').style.width=100*(1-p.cd/mods.delay)+'%';$('boost').disabled=p.cd>0||mode!=='play'
}
function menu(m,label,title,copy,tip,action,fn,other,fn2){
 $('links').innerHTML='';document.querySelector('section').className=m;
 mode=m;stick=null;keys.clear();$('overlay').hidden=false;$('label').textContent=label;$('title').innerHTML=title;$('copy').innerHTML=copy;$('tip').textContent=tip;
 $('go').textContent=action;$('go').onclick=fn;$('alt').hidden=!other;if(other){$('alt').textContent=other;$('alt').onclick=fn2}if(['reward','end','pause'].includes(m))link('Home',home);document.querySelector('section').scrollTop=0;hud()
}
function resume(){mode='play';last=0;$('overlay').hidden=true;tone(310,700);hud()}
function pause(){if(mode==='play')menu('pause',campaign?ports[stage-1]+' / '+stage:'WAVE '+stage,'TIME OUT','Drag anywhere or use arrow keys to steer. <b>Boost</b> or Space smashes through torpedoes.',campaign?orders[stage-1]+'. Stars for clearing, no damage and finishing within '+par()+'s.':'Reefs stop torpedoes. You can slide along their edges.','Resume',resume,campaign?'Restart port':'Restart run',()=>start(kind))}
function wave(){
 cargo=0;stick=null;keys.clear();p.speed=0;p.buffer=0;fish=[];warnings=[];loot=[];marks=[];fx=[];p.x=W*.5;p.y=H*.61;p.a=-Math.PI/2;p.cd=0;p.dash=0;p.safe=1;spawn=.25;drop=3;barrage=4;t=0;kills=0;combo=0;chain=0;shake=0;quota=targetCount(stage);
 const flip=stage%2?.0:1;
 rocks=[[.21,.32,34],[.79,.67,31],[.25,.78,23],[.75,.22,24]].map(([x,y,r],i)=>({x:W*(flip?1-x:x),y:H*(y+(stage>1?(rand()-.5)*.09:0)),r,i}));
 if(stage>=3)rocks.push({x:W*.5,y:H*.37,r:25,i:4});
 loot.push({x:W*.5,y:H*.39,r:9,kind:'coin'});if(stage>=3)loot[0].x=W*.35;
 fleet();
 preparePort();
 hud()
}
function reset(){stage=1;points=total=0;const l=kind==='daily'?[0,0,0]:saveData.lv;mods={delay:boats[ship][3]-.25*l[0],magnet:32+l[1]*16,duration:boats[ship][4]+.06*l[2],bonus:1};p={hp:3};wave()}
function start(k='chase',port=campaign?stage:0){
 campaign=k==='chase'&&port>0;
 kind=k;earned=0;ship=k==='daily'?0:saveData.ship;
 if(k==='daily'){dailyDate();seed=dayKey}
 reset();if(campaign){stage=port;if(saveData.kitPort===stage)(saveData.kit||[]).forEach(upgrade);wave()}if(k!=='chase'){stage=k==='daily'?3+mission:5;wave()}run++;resume()
}
function recordScore(){if(kind==='practice')return;if(kind==='daily'){saveData.high=Math.max(saveData.high,points);persist();return}best=Math.max(points,best);record=Math.max(stage,record);try{localStorage.baitBest=best;localStorage.baitStage=record}catch{}}
function win(){
 if(kind!=='chase'){
 const bonus=kind==='daily'&&!saveData.won;
 if(bonus){saveData.won=true;credit(75)}
 recordScore();menu('end',kind==='practice'?'BOSS DRILL':'DAILY CLEARED','VICTORY!',points+' points • '+earned+' CR',bonus?'Includes your 75 credit daily bonus.':'Run complete.','Again',()=>start(kind));return
 }
 if(campaign){
 const stars=rating();
 saveData.stars??=[];saveData.stars[stage-1]=Math.max(stars,saveData.stars[stage-1]||0);
 saveData.kit=saveData.kitPort===stage?saveData.kit:[];saveData.kitPort=stage+1;if(stage<10)saveData.pendingPort=stage;else delete saveData.pendingPort;
 const first=stage>(saveData.cleared||0);
 saveData.cleared=Math.max(stage,saveData.cleared||0);saveData.next=stage===10?1:stage+1;persist();
 if(stage===10){
 saveData.kit=[];saveData.kitPort=1;credit(first?250:40);recordScore();tone(340,1440,.7);
 menu('end','10 / 10 PORTS FREED','VICTORY!', 'Flagship sunk! The coast is clear.<br>'+saveData.stars.reduce((s,v)=>s+v,0)+' / 30 ★<br>'+points+' points / '+earned+' credits',first?'250 credit victory bonus included.':'All ports liberated.', 'Endless chase',()=>start('chase',0));return
 }
 }
 credit(15);
 recordScore();tone(400,1500,.45);
 const kit=perkNames.map((label,i)=>[label,()=>{upgrade(i);if(campaign){saveData.kit.push(i);delete saveData.pendingPort;persist()}}]);
 const a=kit[(stage-1)%4],b=!campaign&&p.hp<3?['Repair · restore one heart',()=>p.hp++]:kit[(stage+1)%4];
 function take(k){if(mode!=='reward')return;k[1]();if(campaign)p.hp=Math.min(3,p.hp+1);stage++;recordScore();wave();resume()}
 if(campaign){menu('reward',ports[stage-1].toUpperCase()+'  /  '+stage+' OF 10','PORT <em>CLEAR!</em>', '<b>'+('★'.repeat(rating()))+'</b>  '+t.toFixed(1)+'s · '+(hurt?'Hull damaged':'No damage')+'<br>Next up • '+orders[stage],'One heart repaired if needed. Pick a perk to carry forward.',a[0],()=>take(a),b[0],()=>take(b));return}
 menu('reward',campaign?'NEXT / '+ports[stage].toUpperCase():earned+' CR EARNED • PICK ONE','WAVE '+stage+'<br><em>CLEAR!</em>',points+' points · '+total+' wrecks',campaign&&[2,6,8].includes(stage)?'Collect three coins to free the port. Pick a perk.':stage===1?'Next up: fast orange torpedoes with wider turns.':stage===2?'Dodge the purple whirlpool and shrinking mortar rings.':stage%5===4?'Boss ahead. Boost into its hull or bait torpedoes back into it.':'The fleet gets faster. Perks last for this run.',a[0],()=>take(a),b[0],()=>take(b))
}
function lose(reason='SUNK!'){const high=kind==='chase'&&points>best;recordScore();tone(200,35,.6,'sawtooth');menu('end',high?'NEW BEST':'WAVE '+stage,reason,'<b>'+points+' points</b> · '+total+' wrecks<br>+'+earned+' CR • '+(kind==='daily'?'Daily best '+saveData.high:kind==='practice'?'Practice':'Best '+best+' • Wave '+record),'Turn sharply just before a reef or boost straight through a torpedo.',campaign?'Retry '+ports[stage-1]:'Go again',()=>start(kind))}
function burst(a,color,n=14){
 for(let i=0;i<n;i++){const h=rand()*tau,v=rand()*140+25;fx.push({x:a.x,y:a.y,vx:v*Math.cos(h),vy:v*Math.sin(h),life:.2+rand()*.36,r:2+rand()*4,color:i%3?color:'#fffadd'})}
}
function float(a,text){fx.push({x:a.x,y:a.y-15,vx:0,vy:-38,text,life:.86})}
function boost(){if(mode!=='play')return;if(p.cd>0){if(p.cd<.22)p.buffer=.23;return}p.buffer=0;p.cd=mods.delay;p.dash=mods.duration;p.safe=Math.max(p.safe,p.dash+.2);tone(140,770,.35,'sawtooth');burst(p,'#59fff2')}
function hit(a){
 if(p.safe>0)return;
 if(armored){armored=false; p.safe=1.6;float(p,'BLOCK');return}hurt=true;p.hp--;p.safe=1.7;shake=10;burst(p,'#ff6241',24);tone(190,32,.3,'square');combo=chain=0;
 if(!p.hp)lose()
}
function wreck(a){
 if(a.dead)return;a.dead=true;combo=chain>0?Math.min(8,combo+1):1;chain=2.3;credit(3);kills++;total++;
 const gain=100*combo;points+=gain;float(a,'+'+gain);burst(a,'#ff9c37',21);shake=4;tone(110+combo*40,43,.24,'sawtooth')
}
function signal(){
 let a;
 for(let i=0;i<24;i++){
 const side=Math.floor(rand()*4);
 a={x:side<2?side*W:W*(.1+.8*rand()),y:side<2?H*(.2+.6*rand()):side===2?0:H,wait:1,fast:stage>=2&&rand()<.38};
 if(dist(a,p)>210&&warnings.every(b=>dist(a,b)>100))break
 }
 warnings.push(a)
}
function tick(dt){
 t+=dt;chain-=dt;p.safe-=dt;p.cd=Math.max(0,p.cd-dt);p.dash-=dt;shake=Math.max(0,shake-dt*24);
 const k=x=>Number(keys.has(x)),dx=k('ArrowRight')+k('d')-k('ArrowLeft')-k('a'),dy=k('ArrowDown')+k('s')-k('ArrowUp')-k('w');

 if(p.buffer>0){p.buffer-=dt;if(!p.cd)boost()}
 const aim=stick?.mouse?Math.atan2(stick.q.y-p.y,stick.q.x-p.x):stick?.angle;
 const target=dx||dy?Math.atan2(dy,dx):aim;
 const thrust=dx||dy?1:stick?.mouse?clamp((dist(stick.q,p)-6)/32,0,1):stick?.power||0;
 const delta=target==null?0:Math.atan2(Math.sin(target-p.a),Math.cos(target-p.a));
 if(thrust)p.a+=delta*(1-Math.exp(-dt*(p.dash>0?17:26)));
 const desired=boats[ship][2]*thrust;
 p.speed+=(desired-p.speed)*(1-Math.exp(-dt*(desired>p.speed?17:12)));
 const speed=p.dash>0?365:p.speed*Math.max(.32,Math.cos(delta*.5));
 p.x+=Math.cos(p.a)*speed*dt;p.y+=Math.sin(p.a)*speed*dt;
 for(const r of rocks){
   const d=dist(p,r),gap=r.r+11;
   if(d<gap){const a=Math.atan2(p.y-r.y,p.x-r.x);p.x=r.x+Math.cos(a)*gap;p.y=r.y+Math.sin(a)*gap}
 }
 p.x=clamp(p.x,14,W-14);p.y=clamp(p.y,67,H-71);
 fleetTick(dt);if(mode!=='play')return;if(foe?.boss&&!foe.hp){win();return}
 if((spawn-=dt)<=0&&fish.length+warnings.length<Math.min(10,4+stage)){signal();if(stage>3&&rand()<.34)signal();spawn=Math.max(.76,1.95-stage*.13)}
 for(const a of warnings)if((a.wait-=dt)<=0){fish.push({...a,a:Math.atan2(p.y-a.y,p.x-a.x),age:0});tone(620,240)}
 warnings=warnings.filter(a=>a.wait>0);
 if(stage>=3&&(barrage-=dt)<0){marks.push({x:p.x,y:p.y,wait:1.75});barrage=Math.max(2,5-stage*.26)}
 for(const m of marks)if((m.wait-=dt)<=0){burst(m,'#ff7537',25);fish.forEach(a=>{if(dist(a,m)<64)wreck(a)});if(dist(p,m)<58)hit(m);if(mode!=='play')return}
 marks=marks.filter(m=>m.wait>0);
 for(const a of fish){
 if(a.dead)continue;a.age+=dt;
 const target=Math.atan2(p.y-a.y,p.x-a.x),diff=target-a.a,turn=(a.fast?1.22:1.86)*dt;
 a.a+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-turn,turn);
 const v=(a.fast?207:137)+Math.min(54,stage*6+a.age*2);
 a.x+=Math.cos(a.a)*dt*v;a.y+=Math.sin(a.a)*dt*v;
 if(a.x<0||a.x>W){a.a=Math.PI-a.a;a.x=clamp(a.x,0,W)}
 if(a.y<0||a.y>H){a.a=-a.a;a.y=clamp(a.y,0,H)}
 if(rocks.some(r=>dist(a,r)<r.r+6)){wreck(a);continue}
 const b=fish.find(b=>b!==a&&!b.dead&&dist(a,b)<18);
 if(b){wreck(a);wreck(b);continue}
 if(dist(a,p)<19){if(p.dash>0)wreck(a);else{a.dead=true;hit(a);if(mode!=='play')return}}
 }
 fish=fish.filter(a=>!a.dead);
 if((drop-=dt)<0&&loot.length<5&&(!salvage()||p.hp<3)){const a={x:30+rand()*(W-60),y:98+rand()*(H-196),kind:salvage()||p.hp<3&&rand()<.26?'heart':'coin'};if(rocks.every(r=>dist(a,r)>r.r+22)){loot.push(a);drop=3.8}}
 for(const a of loot){
 const d=dist(a,p);if(d<mods.magnet){a.x+=(p.x-a.x)*dt*8;a.y+=(p.y-a.y)*dt*8}
 if(d<23){a.dead=true;if(a.kind==='heart'){p.hp=Math.min(3,p.hp+1);float(p,'REPAIR')}else{cargo++;credit(5);points+=75*mods.bonus;float(p,'+'+75*mods.bonus);p.cd=Math.max(0,p.cd-1.4)}burst(a,'#ffd74a');tone(660,1400)}
 }
 loot=loot.filter(a=>!a.dead);
 for(const a of fx){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt}fx=fx.filter(a=>a.life>0);
 if(salvage()&&!loaded()&&!loot.some(a=>a.kind==='coin')){
 // Prefer the opposite side of the bay and keep pickup zones clear of hazards.
 const spots=[[.14,.52],[.85,.55],[.48,.19],[.65,.78],[.32,.68],[.62,.36],[.14,.19],[.86,.80]];
 const safe=spots.map(([x,y])=>({x:x*W,y:y*H,r:9,kind:'coin'}))
  .filter(a=>rocks.every(r=>dist(a,r)>r.r+23)&&mines.every(m=>dist(a,m)>38))
  .sort((a,b)=>dist(b,p)-dist(a,p));
 loot.push(safe.find(a=>dist(a,p)>W*.43&&Math.abs(a.x-p.x)>W*.3)||safe[0]||{x:.16*W,y:.53*H,r:9,kind:'coin'})
 }
 if(mode==='play')progress(dt);hud()
}

function circle(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
function poly(col,...pts){g.fillStyle=col;g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()}
function ring(x,y,r,col,w=2){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,tau);g.stroke()}
function text(x,y,str,col='#fff6c9',size=15){g.font='900 '+size+'px system-ui';g.textAlign='center';g.fillStyle='#032138';g.fillText(str,x,y+2);g.fillStyle=col;g.fillText(str,x,y)}
const sprites=new Image();sprites.src='atlas.webp'
function sprite(n,x,y,w,h=w){
 if(!sprites.naturalWidth)return
 let a=sprites.naturalWidth/4,b=sprites.naturalHeight/4
 g.drawImage(sprites,a*(n%4)+3,b*Math.floor(n/4)+3,a-6,b-6,x-w/2,y-h/2,w,h)
}
const zones=[[8,9,'#005680','#19b3b4'],[10,9,'#15395f','#147d94'],[12,8,'#074f65','#21bca1'],[13,9,'#183758','#558da9'],[11,10,'#273859','#1a89a4'],[13,12,'#184573','#58b6c6'],[12,11,'#073955','#09a889'],[10,13,'#1a1c47','#435b95'],[9,11,'#12294b','#077797'],[11,10,'#301e41','#1d566f']]
let oceanKey='',water,tail=[],driver
function ocean(){
 const zone=zones[(stage-1)%10]||zones[0],key=stage+' '+W+' '+H
 if(oceanKey!==key){
 oceanKey=key;water=document.createElement('canvas');water.width=Math.ceil(W);water.height=Math.ceil(H)
 let d=water.getContext('2d'),grad=d.createLinearGradient(0,0,W,H)
 grad.addColorStop(0,zone[2]);grad.addColorStop(.52,zone[3]);grad.addColorStop(1,zone[2]);d.fillStyle=grad;d.fillRect(0,0,W,H)
 for(let i=0;i<200;i++){
 let x=W*(.5+.51*Math.cos(i*379)),y=H*(.5+.5*Math.sin(i*217)),r=22+i%80
 let a=d.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,i%3?'#00134824':'#69ffd526');a.addColorStop(1,'#00335000')
 d.fillStyle=a;d.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<1700;i++){
 let x=i*i*41.3%W,y=i*173.17%H;d.strokeStyle=i%3?'#b1ffee15':'#000f381d';d.lineWidth=.5+i%3*.4;d.beginPath();d.moveTo(x,y);d.quadraticCurveTo(x+6,y-2,x+13+i%11,y+1);d.stroke()}
 }
 g.drawImage(water,0,0,W,H)
 for(let i=0;i<135;i++){
 let x=(i*171.35+clock*6)%W,y=(i*81.737)%H,s=Math.sin(i+clock*1.7)
 if(s<0)continue;g.fillStyle='#defff977';g.fillRect(x,y+s*2,9*s,1);if(s>.96)g.fillRect(x+4,y,1,5)}
}
function land(r){
 let u=r.r,z=zones[(stage-1)%10]||zones[0]
 g.save();g.translate(r.x,r.y)
 let lagoon=g.createRadialGradient(0,0,u*.7,0,0,u+26);lagoon.addColorStop(0,'#69ffe3c2');lagoon.addColorStop(1,'#3cffee00');g.fillStyle=lagoon;g.fillRect(-u-26,-u-26,u*2+52,u*2+52)
 for(let k=0;k<3;k++){
 let v=(clock*.55+k/3+r.i)%1
 g.globalAlpha=(1-v)*.83;g.strokeStyle='#dcfff7';g.lineWidth=1.9-v;g.beginPath()
 for(let a=0;a<=65;a++){let b=a*tau/64,rad=u+1+14*v+1.5*Math.sin(6*b+clock*2)+Math.sin(11*b+r.i);g.lineTo(rad*Math.cos(b),rad*Math.sin(b))}g.stroke()}
 g.globalAlpha=1;circle(0,3,u,'#0036479c');sprite(z[r.i%3===1?1:0],0,-1,u*2.12)
 g.restore()
}
function trail(){
 if(driver!==p){tail=[];driver=p}
 if(mode==='play'&&p.speed>10&&(!tail.length||dist(tail.at(-1),p)>3))tail.push({x:p.x,y:p.y,a:p.a,b:p.dash>0,t:clock})
 tail=tail.filter(a=>clock-a.t<.84).slice(-48)
 for(let i=0;i<tail.length;i++){
 const a=tail[i],q=(clock-a.t)/.84
 g.globalAlpha=(1-q)*.43;g.save();g.translate(a.x,a.y);g.rotate(a.a)
 for(let side of [-1,1])circle(-13,side*(6+20*q+Math.sin(i+q*15)),2+q*3,a.b?'#ffe787':'#eefffc')
 circle(-12,0,4+q*5,a.b?'#ffac3a':'#abf6ff');g.restore()
 }
 g.globalAlpha=1
}
function shipArt(n,size){
 g.save();g.rotate(Math.PI/2);g.translate(0,Math.sin(clock*5)*.65);sprite(n,0,0,size);g.restore()
}
function missile(a){
 g.save();g.translate(-12,0);g.scale(1+.18*Math.sin(clock*32),1)
 poly('#ff802e',0,-5,-15,0,0,5);poly('#fff694',0,-3,-10,0,0,3);g.restore()
 poly('#a1213b',-5,0,-14,-9,-12,0,-14,9);g.fillStyle='#432a45';g.fillRect(-11,-6,19,13)
 g.fillStyle=a.fast?'#ff9b26':'#fc3544';g.fillRect(-10,-6,17,11);circle(7,0,5.7,g.fillStyle);g.fillStyle='#fff6cd';g.fillRect(1,-6,3,11);g.fillRect(-8,-4,15,2)
}

function draw(){
 g.setTransform(c.width/W,0,0,c.height/H,0,0);
 ocean();
 g.save();if(shake&&mode==='play')g.translate((rand()-.5)*shake,(rand()-.5)*shake);
 for(const r of rocks)land(r);trail();fleetDraw();for(const m of marks){circle(m.x,m.y,58,'#ff284943');ring(m.x,m.y,58,'#ff6654');ring(m.x,m.y,58*m.wait/1.75,'#fff0cc');text(m.x,m.y+6,'+',undefined,25)}
 for(const a of loot){const y=a.y+Math.sin(clock*4+a.x)*3;circle(a.x,y,17,'#ffe75b66');sprite(a.kind==='coin'?14:15,a.x,y,26)}
 for(const a of warnings){const x=clamp(a.x,18,W-18),y=clamp(a.y,96,H-110);circle(x,y,13,'#d92b42');ring(x,y,14+a.wait*10,'#ffe7bd');text(x,y+6,'!',undefined,18)}
 for(const a of [...fish,p]){
 const me=a===p;g.save();g.translate(a.x,a.y);g.rotate(a.a);
 if(!me||p.speed>12||p.dash>0)for(let i=0;i<9;i++){const x=-11-i*4;circle(x,Math.sin(clock*19+i)*2,4-i*.32,me?'#bcffff6b':'#ffe9d950')}
 if(me){
 if(p.speed>12||p.dash>0)poly('#b8f8ff88',9,0,-37,-19,-12,0,-37,19);if(p.safe>0)ring(0,0,22,'#b1fffc',2);
 if(p.dash>0)poly('#ffb92a',-7,8,-61,0,-7,-8);
 shipArt(ship,46);if(p.dash>0)ring(0,0,23,'#fff19e',2)
 }else{missile(a)}
 g.restore()
 }
 for(const a of fx){g.globalAlpha=Math.min(1,a.life*4);if(a.text)text(a.x,a.y,a.text);else circle(a.x,a.y,a.r*a.life*2,a.color)}g.globalAlpha=1;
 if(stick?.mouse){ring(stick.q.x,stick.q.y,12,"#acfff2")}else if(stick){ring(stick.x,stick.y,31,'#d2ffff88');circle(stick.x+Math.cos(p.a)*23*stick.power,stick.y+Math.sin(p.a)*23*stick.power,10,'#fffbdcaa')}
 g.restore()
}
function point(e){const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}

c.onpointerdown=e=>{
 if(mode!=='play'||stick||e.button!==0)return;
 const q=point(e);stick={...q,q,id:e.pointerId,mouse:e.pointerType==='mouse',power:0};
 c.setPointerCapture(e.pointerId)
};
c.onpointermove=e=>{
 if(stick?.id!==e.pointerId)return;
 const q=stick.q=point(e);if(stick.mouse)return;
 const d=dist(q,stick),radius=34/scale;
 stick.power=clamp((d*scale-3)/21,0,1);
 if(!stick.power){stick.angle=null;return}
 stick.angle=Math.atan2(q.y-stick.y,q.x-stick.x);
 if(d>radius){stick.x=q.x-radius*Math.cos(stick.angle);stick.y=q.y-radius*Math.sin(stick.angle)}
};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId===stick?.id)stick=null};
$('boost').onpointerdown=e=>{e.preventDefault();boost()};$('boost').onclick=boost;
$('pause').onclick=pause;$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'♫':'Off';tone(500,900)};
addEventListener('keydown',e=>{if(mode!=='play')return;keys.add(e.key.length===1?e.key.toLowerCase():e.key);if(e.key===' '){e.preventDefault();if(!e.repeat)boost()}if(e.key==='Escape')pause()});addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function frame(ms){let dt=last?Math.min(.08,(ms-last)/1000):0;last=ms;clock+=dt;while(dt>0&&mode==='play'){const step=Math.min(dt,1/100);tick(step);dt-=step}draw();requestAnimationFrame(frame)}
home();
requestAnimationFrame(frame)


