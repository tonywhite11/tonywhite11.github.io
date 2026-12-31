// The campaign shares the trail physics, checkpoints and player controls.
function crossing(name,base,special,land,camp,loot,spikes,posts=[]){
 const t={name,base,special,land,camp,loot,spikes,posts,first:lamps.length,finish:land.at(-1)[1]-100}
 for(const x of camp)lamps.push(base+x)
 for(const [a,b] of land)floor.push([base+a,base+b,310])
 for(const [x,y] of loot)relics.push([base+x,y])
 for(const x of spikes)hazards.push([base+x,310,40,x%3])
 return t
}
const sentinel=crossing('The Bell Eater',18000,'warden',[[0,390],[510,830],[960,1920]],[60,1060],[[430,218],[670,252],[875,207]],[251,680])
const pyre=crossing('The Ash Covenant',21000,'fire',[[0,420],[540,905],[1040,1360],[1490,1810],[1950,2300],[2440,2790],[2930,3400]],[60,1110,2020],[[450,190],[1190,217],[1890,211],[2840,200]],[267,740,1240,1660,2170,2600,3080],[165,840,1565,2270,3160])
const king=crossing('The Hollow King',25000,'king',[[0,320],[465,805],[940,1240],[1390,1720],[1850,2850]],[60,1010,1960],[[380,167],[866,220],[1320,188],[1790,186]],[176,630,1090,1540])
const chapters=[
 {t:trails[0],name:'Echo Bells',goal:'A voice calls from beneath the roots. Ring the bells 2 → 1 → 3, then cross the broken path.'},
 {t:trails[1],name:'Prism Pass',goal:'The trail has split in two. Shift the bridges from blue to gold and back. Change color from solid ground.'},
 {t:sentinel,name:sentinel.name,goal:'The bells woke a guardian. Jump its red pulse. Fire your lantern with Use when its eye glows gold.'},
 {t:null,name:'The Drowned Road',goal:'Cross the floodplain, drain the channel, start the ferry and pull both ridge levers.'},
 {t:pyre,name:pyre.name,goal:'Light five braziers in one run. Each flame gives you four seconds to reach the next. A fall breaks the chain.'},
 {t:trails[2],name:'Nightfall',goal:'The forest is closing in. Use all three towers before the darkness catches you.'},
 {t:king,name:king.name,goal:'Destroy the source of the signal. Dodge the marked column, jump the pulse, then fire at the golden eye.'}
]
const bookKey='hollow-adventure-1'
let book={open:0,best:[]},storedStory=true
try{const record=JSON.parse(localStorage.getItem(bookKey));if(record&&Number.isInteger(record.open)&&record.open>=0&&record.open<=7&&Array.isArray(record.best))book=record}catch{storedStory=false}
let nextChapter=0,enc=null
function saveBook(){try{localStorage.setItem(bookKey,JSON.stringify(book))}catch{storedStory=false}}
function describe(i){
 nextChapter=i
 $('start').textContent=i===7?'Chapter select':(i?'Continue · ':'Begin · ')+(i+1)+' / 7 · '+chapters[i].name
 $('story').textContent=(i===7?'The signal is silent. Return to any chapter to master its three stars.':chapters[i].goal)+(storedStory?'':' · Progress lasts this session.')
 $('overlay').scrollTop=0
}
function enter(i){
 if(i===7)return showBook()
 if(!chapters[i]||i>book.open)return
 chapter=i;entering=true;choose(chapters[i].t);entering=false
 $('prompt').textContent=chapters[i].goal
 $('again').hidden=true;$('route').hidden=true

}

function showBook(){
 const box=$('book');box.replaceChildren()
 const h=document.createElement('h2');h.textContent='The seven signals';box.append(h)
 chapters.forEach((a,i)=>{
 const b=document.createElement('button');b.disabled=i>book.open
 b.textContent=(i+1)+'   '+a.name+'   '+(b.disabled?'· Locked':book.best[i]?'★'.repeat(book.best[i]):'· Play')
 b.onclick=()=>{box.close();enter(i)};box.append(b)
 })
 const back=document.createElement('button');back.textContent='Back';back.onclick=()=>box.close();box.append(back);box.showModal()
}
function campaignClear(){
 if(chapter<0||watching){
 describe(book.open);$('again').hidden=false;$('again').onclick=()=>restart(rush)
 $('route').hidden=!trails.includes(trail)
 return
 }
 book.open=Math.max(book.open,chapter+1)
 book.best[chapter]=Math.max(book.best[chapter]||0,1+Number(!deaths)+Number(collected.size===total()))
 saveBook();describe(chapter+1)
 $('title').textContent=chapter===6?'Dawn returns':chapters[chapter].name+' · Cleared'
 $('again').hidden=false;$('again').onclick=()=>enter(chapter)
 $('route').hidden=!trails.includes(trail)
}
$('longrun').onclick=()=>{if(book.open>=3)enter(3);else choose(null)}
const oldMenu=$('menu').onclick
$('menu').onclick=()=>{oldMenu();chapter=-1;$('again').hidden=$('route').hidden=true;describe(book.open)}
$('start').onclick=()=>enter(nextChapter)
$('chapters').onclick=showBook
$('menu').textContent='Chapters'
$('again').hidden=$('route').hidden=true
describe(book.open)
function resetEncounter(){
 const final=trail===king
 enc={final,entry:final?1960:1060,hp:final?6:4,max:final?6:4,life:3,cycle:0,marked:null,fired:false,hit:false,active:false,beam:0,deadline:0,flash:0}
 if(trail===pyre){sequence=[];checkpoint=trail.first;shadow=trail.base-180}
 $('use').textContent=trail===pyre?'Light':'Fire'
}
function specialUse(x){
 if(trail===pyre){
 const i=sequence.length
 if(i>=5)return
 if(Math.abs(x-trail.posts[i])<66){sequence.push(i);enc.deadline=time+4;tell(i===4?'All five lit. Reach the flag!':'Flame '+(i+1)+' · Run!')}
 else tell('Stand by the glowing brazier.')
 return
 }
 if(!enc.active||!enc.hp)return
 if(!enc.open){tell('Wait for gold.');return}
 if(enc.fired)return
 enc.hp--;enc.fired=true;enc.beam=time+.26;enc.flash=time+.23
 if(!enc.hp){tell('The seal breaks. Go right!');$('use').textContent='Use'}
}
function specialTick(p,x,dt){
 if(trail===pyre){
 const i=sequence.length
 if(i<5){
 if(i&&time>enc.deadline){fail();tell('Flame expired. Relight the first brazier.');return true}
 if(x>trail.posts[i]+50){p.x=trail.base+trail.posts[i]+50;p.vx=0}
 $('prompt').textContent='Light brazier '+(i+1)+'/5 · '+(i?(enc.deadline-time).toFixed(1)+'s left':'Use or E to begin')
 }else $('prompt').textContent='The path is open. Reach the flag.'
 return false}
 const e=enc
 if(!e.active&&x>=e.entry){e.active=true;checkpoint=trail.first+trail.camp.length-1}
 if(!e.active||!e.hp){$('prompt').textContent=e.hp?'Reach the red seal. Jump the pulse, then Fire on gold.':'Seal broken · Reach the flag →';return false}
 p.x=trail.base+Math.max(e.entry-15,Math.min(x,e.entry+300))
 e.cycle+=dt
 const speed=e.final?(e.hp<=3?2.65:3.05):3.55
 if(e.cycle>=speed){e.cycle=0;e.marked=null;e.hit=e.fired=false}
 const t=e.cycle
 if(e.final&&e.marked===null)e.marked=p.x
 e.open=t>=1.63&&t<speed-.16
 if(!e.hit&&((e.final&&t>=.74&&t<1.04&&Math.abs(p.x-e.marked)<46)||(t>=1.36&&t<1.61&&p.y>266))){
 e.hit=true;e.flash=time+.21
 if(shield){shield=false;flare=time}else if(--e.life<=0){fail();tell('Lantern extinguished. Try again.');return true}
 }
 $('use').textContent=e.open&&!e.fired?'Fire!':'Fire'
 $('prompt').textContent=e.open?(e.fired?'Get ready for the next pulse.':'GOLD · Fire now! Press E or tap Fire.'):e.final&&t<.78?'Move out of the red column!':t<1.62?'Jump the red pulse!':'Ready your lantern.'
 return false
}
function paintEncounter(){
 const e=enc,b=trail.base
 if(!e)return
 g.save()
 if(trail===pyre){
 for(const [i,x] of trail.posts.entries()){
 const c=i<sequence.length?'#62ffcd':i===sequence.length?'#ffb344':'#86574f'
 glow(b+x,203,51,c+'89');stamp(5,b+x,265,57,76)
 if(i<=sequence.length)for(let j=0;j<6;j++){
 const h=(time*(64+7*j)+j*24)%43;glow(b+x+Math.sin(time*6+j)*9,236-h,14-h/5,c+'ab')
 }}
 g.restore();return}
 if(!e.hp){g.restore();return}
 const t=e.cycle,ox=b+e.entry,ex=ox+384,ey=170+Math.sin(time*2.6)*10,ink=e.final?'#bf73fc':'#ff694d',eye=e.open&&!e.fired?'#ffdb64':ink
 rect(ox-60,0,720,430,'#1008224a')
 if(e.active){
 if(e.final&&t<1.04){
 rect(e.marked-46,0,92,310,t<.74?'#ff302251':'#ff6040d9')
 rect(e.marked-2,0,4,310,'#fff1ae')
 }
 if(t<1.61){
 rect(ox-20,302,380,8,'#df33265c')
 rect(ox-20,302,380*Math.min(1,t/1.36),8,'#ff5142')
 if(t>=1.36)for(let j=0;j<40;j++)path('#ff5239',[[ox-24+j*10,310],[ox-19+j*10,262+Math.sin(time*18+j)*6],[ox-12+j*10,310]])
 }
 }
 glow(ex,ey,152,eye+'6a')
 for(let i=-5;i<=5;i++){
 let u=ex+i*12
 path(i%2?'#160f20':'#241933',[[u-16,ey+12],[u+14,ey+9],[u+24*Math.sin(time*2+i),310+Math.sin(i+time*4)*16]])
 }
 for(let d of [-1,1]){
 path('#120e1d',[[ex+d*15,ey-23],[ex+d*94,ey-90],[ex+d*59,ey-13],[ex+d*43,ey+30]])
 path(ink,[[ex+d*32,ey-21],[ex+d*94,ey-90],[ex+d*51,ey-22]])
 for(let j=0;j<4;j++)path('#20152b',[[ex+d*32,ey+5],[ex+d*(98+j*6),ey+20+j*15+12*Math.sin(time*3+j)],[ex+d*36,ey+45]])}
 if(e.final)for(let j=-2;j<=2;j++)path('#f3c676',[[ex+j*17-10,ey-40],[ex+j*23,ey-106+Math.abs(j)*13],[ex+j*17+10,ey-40]])
 path('#100e1b',[[ex-54,ey-23],[ex,ey-69],[ex+54,ey-23],[ex+36,ey+28],[ex,ey+62],[ex-36,ey+28]])
 glow(ex,ey,52,eye+'9d')
 path(eye,[[ex-34,ey],[ex,ey-15],[ex+34,ey],[ex,ey+15]])
 rect(ex-4,ey-12,8,24,'#1b0a19')
 if(e.beam>time){g.strokeStyle='#fff7a5';g.lineWidth=6;g.beginPath();g.moveTo(player.x,player.y-18);g.lineTo(ex,ey);g.stroke()}
 if(e.active){
 rect(cam+width/2-151,12,302,58,'#0a0618e0')
 g.fillStyle=eye;g.textAlign='center';g.font='bold 18px Georgia';g.fillText(trail.name+'     '+ '♥'.repeat(e.life),cam+width/2,37)
 for(let j=0;j<e.max;j++)rect(cam+width/2-135+j*270/e.max,47,270/e.max-4,9,j<e.hp?eye:'#473447')
 if(e.flash>time)rect(cam,0,width,430,'#ff784632')
 }
 g.restore()
}
// Weather and signal color change as the descent progresses.
function weather(){
 if(chapter<0)return
 g.save()
 const hue=['#09152c90','#14235481','#390d3266','#08193260','#67140868','#21073275','#30052078'][chapter]
 rect(0,0,width,height,hue)
 const mist=g.createRadialGradient(width*.42,205,45,width*.42,205,width*.67)
 mist.addColorStop(0,'#04101b00');mist.addColorStop(1,'#020817be');rect(0,0,width,height,mist)
 if(chapter===3||chapter===5){
 g.strokeStyle='#cdedff3b';g.lineWidth=1.25;g.beginPath()
 for(let i=0;i<68;i++){
 let y=(noise(i+4)*460+time*(340+noise(i)*190))%460-15,x=noise(i+904)*width-y*.2
 g.moveTo(x,y);g.lineTo(x-3,y+16)}
 g.stroke()
 }else{
 for(let i=0;i<38;i++){let x=noise(i+57)*width+Math.sin(i+time)*12,y=430-(noise(i+3)*440+time*(26+noise(i)*43))%440
 rect(x,y,2,3,chapter===1?'#70eeff9c':'#ff855a9c')}
 }
 g.restore()
}
