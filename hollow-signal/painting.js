// Rendering only. Coordinates use the course's existing 430-unit camera.
const picture=src=>{let im=new Image();im.src=src+'.webp';return im}
const traveler=picture('hero'),landscape=picture('wild'),objects=picture('props')
function stamp(n,x,y,w,h=w,img=objects){
 if(!img.naturalWidth)return
 const a=img.naturalWidth/4,b=img.naturalHeight/4
 g.drawImage(img,n%4*a+3,Math.floor(n/4)*b+3,a-6,b-6,x-w/2,y-h/2,w,h)
}
function district(){
 if(trail)return trails.indexOf(trail)+1
 return player.x<4520?0:player.x<7100?1:2
}
function panorama(){
 const zone=district(),base=trail?trail.base:[0,4520,7100][zone],offset=cam-base
 rect(0,0,width,430,'#08202d')
 if(landscape.naturalWidth){
 const w=1360,h=landscape.naturalHeight/4
 function layer(zone,offset,opacity){g.save();g.globalAlpha=opacity
 const start=[.39,.55,.47,.28][zone],scroll=offset*.22+w*start-width*.46
 for(let i=Math.floor(scroll/w);i*w-scroll<width;i++){
 g.save();g.translate(i*w-scroll+(i%2?w:0),0);g.scale(i%2?-1:1,1)
 g.drawImage(landscape,0,zone*h+4,landscape.naturalWidth,h-8,0,0,w+1,384);g.restore()}
 g.restore()}
 const boundary=!trail&&[4520,7100].find(b=>Math.abs(player.x-b)<200)
 if(boundary){
 const k=boundary===4520?0:1,blend=(player.x-boundary+200)/400
 layer(k,cam-(k?4520:0),1);layer(k+1,cam-boundary,blend*blend*(3-2*blend))
 }else layer(zone,offset,1)
 }
 const shade=g.createLinearGradient(0,48,0,383)
 shade.addColorStop(0,'#00132906');shade.addColorStop(.57,'#071b3544');shade.addColorStop(1,'#031222f5')
 rect(0,0,width,height,shade)
 for(let i=0;i<5;i++)glow((noise(i+47)*width*2+time*7)%(width*2)-width*.5,210,150,'#e7f9ff1f')
 const step=310
 for(let i=Math.floor(offset*.55/step)-1;i<offset*.55/step+width/step+2;i++){
 const x=i*step-offset*.55+noise(i)*80,h=115+noise(i+9)*115
 g.save();g.globalAlpha=.42;stamp(zone===2?15:i%3===0?14:13,x,352-h*.5,h*1.13,h);g.restore()
 }
 for(let i=0;i<52;i++){
 let x=((noise(i)*width+time*(5+noise(i)*11)-offset*.4)%width+width)%width,y=(noise(i+70)*360+Math.sin(i+time)*9+(zone===2?time*23:0))%360
 g.globalAlpha=.4+.34*Math.sin(time*2+i)
 if(i%4===0)glow(x,y,7,'#ffe997af')
 rect(x,y,1.8,2,zone===2?'#ecfaff':'#fff2ab')
 }g.globalAlpha=1
}
function cliff(q){
 const len=q.b-q.a,y=q.y,z=trail?district():q.a<4520?0:q.a<7100?1:2
 if(!q.stone){
 stamp(11,q.a+len/2,y+8,len+2,46)
 rect(q.a,y,len,2,'#ffe2a3')
 return
 }
 if(q.foothold){
 if(!beam(player,(q.a+q.b)/2,y)){rect(q.a,y,len,8,'#20373777');return}
 rect(q.a,y,len,16,'#3a4b50');rect(q.a,y,len,3,'#ffda86')
 for(let x=q.a;x<q.b-9;x+=10)rect(x,y+4+noise(x)*10,8,1,'#c5c7aa')
 return
 }
 const pieces=Math.max(1,Math.round(len/139)),w=len/pieces
 rect(q.a,y,len,430-y,'#051321')
 g.save();g.beginPath();g.rect(q.a,y-6,len,440-y);g.clip()
 for(let k=0;k<pieces;k++){
 let x=q.a+w*(k+.5)
 if(x+w<cam||x-w>cam+width)continue
 g.save();g.translate(x,y);if(k%2)g.scale(-1,1)
 stamp(z,0,65,w*1.16,165);g.restore()
 }
 rect(q.a,y,len,1,['#9bb95b99','#ffa44899','#b0f3ff99','#df9aff88'][z])
 const fade=g.createLinearGradient(0,y+8,0,y+125)
 fade.addColorStop(0,'#020d1900');fade.addColorStop(1,'#03111dfd');rect(q.a,y+8,len,126,fade)
 g.restore()
 for(let x=q.a+18;x<q.b-30;x+=79){
 if(noise(x)>.56)stamp(z===2?15:12,x,y-8,28+noise(x)*16,22)
 }
 for(let x of [q.a,q.b-10])rect(x,y,10,2,'#ffeebeab')
}
let poseOwner,lastLand=-4,air=false
function paintTraveler(){
 const {x,y,vx,vy,ground,face}=player
 if(poseOwner!==player){poseOwner=player;air=false;lastLand=-4}
 if(air&&ground)lastLand=time
 air=!ground
 let move=Math.abs(vx)>18,k=Math.floor(time*3)%4
 if(!ground)k=vy<-130?9:vy<85?10:11
 else if(time-lastLand<.11)k=12+Number(time-lastLand>.05)
 else if(move)k=4+Math.floor(time*12)%4
 else if(state==='win')k=15
 else if(trail===trails[0]&&trail.posts.some(n=>Math.abs(x-trail.base-n)<56))k=14
 const size=ground&&!move?53:58
 g.save();g.translate(x,y);g.scale(face,1)
 if(ground){g.fillStyle='#020a13a8';g.beginPath();g.ellipse(0,0,16,3,0,0,7);g.fill()}
 let lx=k<4?14:k===14?15:19,ly=k===14||k===15?-37:k===12?-10:-23
 glow(lx,ly,48+3*Math.sin(7*time),rank>=9?'#fff4789f':rank>=6?'#ce85ff8f':rank>=3?'#68fff789':'#ff9c287e')
 g.shadowColor='#080613b3';g.shadowBlur=4
 stamp(k,k>=4&&k<=7?-4:-2,-size/2+(k===10?7:2),size,size,traveler)
 g.shadowBlur=0;glow(lx,ly,11,'#ffcb5180')
 if(ground&&move)for(let i=0;i<6;i++){
 let t=(time*3+i/6)%1;g.globalAlpha=(1-t)*.8;rect(-7-t*27,-2-11*t*noise(i),2,2,'#ffd39e')
 }
 g.restore()
}
function beacon(x,y,on){
 rect(x-2,y-50,4,50,'#1c1716');rect(x-4,y-50,19,3,'#402c19')
 glow(x+11,y-34,53+Math.sin(time*4)*4,on?'#ffc35abc':'#ff934969')
 stamp(4,x+11,y-34,34,34)
}
