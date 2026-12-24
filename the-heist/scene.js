const extras=new Image();extras.src='extras.webp'
const places=new Image(),people=new Image()
places.src='places.webp';people.src='team.webp'
const themes=[
['#61767c','#b4c2b7','#74ffca'],['#243647','#67899d','#55d9ff'],['#684031','#a37c53','#ffd48d'],['#451737','#852645','#ffbd67'],['#24303e','#475467','#fec555'],['#49362f','#966e55','#ff8326'],['#122337','#213f62','#2edfff'],['#143134','#336466','#4dffe7'],['#302246','#57396e','#ff5bde'],['#17182a','#38364a','#ffb344']]
let cached,base
const sin=Math.sin,cos=Math.cos
function sprite(ctx,img,n,x,y,w,h){
 if(!img.naturalWidth)return
 const a=img.naturalWidth/4,b=img.naturalHeight/4
 ctx.drawImage(img,n%4*a+1,Math.floor(n/4)*b+1,a-2,b-2,x-w/2,y-h/2,w,h)
}
function halo(ctx,x,y,r,color){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function line(ctx,x,y,X,Y,color,w=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
}
function floorArt(){
 if(cached===walls)return
 cached=walls;base=document.createElement('canvas');base.width=900;base.height=1100
 let d=base.getContext('2d');d.scale(2,2)
 let [dark,light,glow]=themes[j]
 function box(x,y,w,h,col){d.fillStyle=col;d.fillRect(x,y,w,h)}
 box(0,0,450,550,dark)
 for(let i=0;i<99;i++){
 let [x,y]=pt(i);d.save();d.translate(x,y)
 box(-25,-25,50,50,(i%2&&j!==1)?light:dark)
 if(j===0){for(let m=0;m<4;m++)box(-25+m%2*25,-25+Math.floor(m/2)*25,24,24,(m===0||m===3)?'#91a3aa':'#435868')}
 if(j===1){box(-25,-25,49,49,'#354959');for(let m=0;m<6;m++)line(d,-24,-21+m*5,23,4+m*4,'#caddef24');d.rotate(Math.PI/4);box(-4,-4,8,8,'#baa064')}
 if(j===2||j===5){for(let m=0;m<5;m++){box(-25,m*10-25,50,9,m%2?dark:light);line(d,-24,m*10-22,23,m*10-21,'#fbe3ac44');box(-23,m*10-21,2,2,'#120b18aa')}if(j===5){box(-25,-25,3,50,'#272839');box(-21,-25,1,50,'#e6b685')}}
 if(j===3){d.rotate(Math.PI/4);d.strokeStyle='#d98e4977';d.strokeRect(-17,-17,34,34);d.rotate(-Math.PI/4);d.fillStyle='#fad88b88';d.font='bold 18px serif';d.textAlign='center';d.fillText(['♦','♣','♥','♠'][i%4],0,6)}
 if(j===4||j>=6){box(-24,-24,48,48,dark);d.strokeStyle=light;d.lineWidth=2;d.strokeRect(-22,-22,44,44);for(let s of [-19,19])for(let t of [-19,19])box(s,t,2,2,'#b8c7cf88')
 if(j===6){for(let u of [-6,6]){line(d,u,-25,u,25,'#5ddaff55');box(u-2,-6,4,5,glow)}}
 if(j===7){for(let u=-20;u<=20;u+=8)box(-15,u,30,3,light)}
 if(j===8||j===9){d.rotate(Math.PI/4);d.strokeStyle=glow+'55';d.strokeRect(-13,-13,26,26);box(-3,-3,6,6,glow+'99')}}
 d.restore()
 }
 for(let i=0;i<5000;i++)box(i*53.617%450,i*i*3.791%550,1,1,i%2?'#06051429':'#ffffff15')
 box(0,0,450,550,'#05081b48')
 for(let y of [25,275,525])for(let x of [30,420])halo(d,x,y,145,glow+'43')
 if(j===5||j===4||j===9)for(let y of [150,395])for(let x=0;x<450;x+=14)line(d,x,y,x+6,y-6,'#ffbe4877',4)
 for(let i of walls){let [x,y]=pt(i);box(x-25,y-24,50,55,'#030613ac');box(x-25,y-25,50,50,'#12141b')}
 for(let i of walls){
 let [x,y]=pt(i);let pattern=(i*17+X(i)*3+Y(i)*7+j)%11
 let other=[10,11,12,11,13,14,15,14,15,15][j]
 if(pattern<5)sprite(d,places,j,x,y-2,52,51)
 else sprite(d,extras,pattern<9?j:other,x,y-2,51,50)
 if(j===0||j===5){box(x-23,y+20,46,3,'#110d10aa');box(x-22,y-24,44,2,'#ffefcb99')}

 }
 for(let i=0;i<4;i++){let x=i%2*449,y=Math.floor(i/2)*549;halo(d,x,y,115,'#04081adb')}
}
function scene(){
 floorArt();c.drawImage(base,0,0,450,550)
 for(let i=0;i<99;i++){
 let [x,y]=pt(i)
 if(walls.has(i)){
 if([1,4,6,8,9].includes(j)&&sin(elapsed*2+i*41)>.79)halo(c,x,y-5,20,themes[j][2]+'77')
 continue
 }
 if(wet(i)){
 rect(x-25,y-25,50,50,'#008bd5b8')
 for(let k=0;k<5;k++)for(let u=-25;u<25;u+=5){
 let wave=t=>y-20+k*10+2*sin(elapsed*3+(t+x)*.18+k)
 line(c,x+u,wave(u),x+u+5,wave(u+5),'#9eebff99',1)}
 }
 if(gate(i)){let col=live(i)?'#ff354d':'#5cffbd';rect(x-25,y-24,50,48,'#0c0e21bb')
 for(let a=-10;a<=10;a+=10){rect(x-25,y+a-3,50,7,col+'66');rect(x-25,y+a-1,50,2,col)}
 rect(x-23,y-21,46*(1-((elapsed+(Y(i)===3?2:0)+X(i)*.4)%2)/2),4,col)}
 }
}
function person(a){
 let p=a===hero,x=a.x*50+25,y=a.y*50+25,col=p?'#54ffda':'#ff4a52',moving=p?path.length:a.path.length,
 angle=a.angle||0,phase=elapsed*(p?17:10)+a.y*.4,dir=!moving?0:Math.abs(sin(angle))>.75?(sin(angle)<0?3:0):1+Number(sin(phase)>0)
 c.save();c.translate(x,y)
 c.beginPath();c.ellipse(0,14,17,7,0,0,7);c.fillStyle='#040819bf';c.fill();c.strokeStyle=col;c.lineWidth=2;c.stroke()
 if(p)halo(c,0,0,28,'#20ffc96e')
 if(p&&cloak)c.globalAlpha=.59
 let bob=moving?Math.abs(sin(phase))*3:sin(elapsed*4)*.9
 c.save();if(cos(angle)<0)c.scale(-1,1)
 let row=p?(cloak||work?1:0):(j>6||j>=4&&guards.indexOf(a)%2?3:2)
 let height=(p?46:42)-bob*.35
 sprite(c,people,4*row+dir,0,(y<=26?0:-4)-bob,height,height)
 c.restore();c.globalAlpha=1
 if(!p){let dx=cos(angle)*17,dy=sin(angle)*17;halo(c,dx,dy,11,'#ffcc88df');dot(dx,dy,2.5,'#ffeead')}
 else{
 if(cloak){c.beginPath();c.arc(0,0,22,-1.57,-1.57+6.28*cloak/(4+.5*save.gear[9]));c.strokeStyle=col;c.lineWidth=2;c.stroke()}
 if(work||seen&&!alarm){rect(-20,-24,40,6,'#060813');rect(-20,-24,40*(seen&&!alarm?seen:work),6,seen&&!alarm?'#ff5366':'#ffcb58')}
 if(y>27)txt('▼',0,-21,col,12)
 }
 c.restore()
}
function escapeCar(){
 let color=cars[car()][3]
 rect(201,500,48,50,'#0b1421');for(let x of [201,247])rect(x,500,2,50,color)
 for(let x of [215,235]){halo(c,x,505,23,'#ffe6a978');halo(c,x,546,10,'#ff3030a0')}
 sprite(c,places,12+car(),225,525+sin(elapsed*11)*.4,51,50)
 if(tile(hero)!==van){rect(204,535,42,14,'#09121ddd');txt('EXIT',225,546,color,12)}
}
function camera(g){
 let x=g.x*50+25,y=g.y*50+25;c.save();c.translate(x,y);dot(0,0,11,'#10151c');dot(0,0,8,'#74798c')
 if(jam)txt(Math.ceil(jam),0,5,'#70ffdb')
 else{c.rotate(g.angle);rect(-6,-6,18,12,'#dae4f1');rect(-6,2,18,4,'#98a3b4');rect(10,-5,5,10,'#151f2f');dot(14,0,3,'#ff465d');halo(c,14,0,9,'#ff334597')}
 c.restore()
}

