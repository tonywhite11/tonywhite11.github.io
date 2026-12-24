const saveKey='copper.operations.1'
let campaign={stage:1,best:0,level:1,perks:[0,0,0],pick:false,prev:-1}
try{Object.assign(campaign,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{}
function saveRun(){try{localStorage.setItem(saveKey,JSON.stringify(campaign))}catch{}}
const stage=campaign.stage,perks=campaign.perks
const scenarios=[
 ['Broken Ford',[-26,4,19],0,'Rush','Hold two flags for +1/sec'],
 ['White Pass',[-18,-5,26],2,'Armor','Tank kills earn 12 supply'],
 ['Last Light',[-24,0,24],1,'Siege','Enemy HQ worth 60 points'],
 ['Floodplain',[-19,5,22],0,'Flank','Gold flag scores triple'],
 ['Cold Steel',[-26,-4,18],2,'Raid','Supply caches every 30s'],
 ['Red Sky',[-21,2,26],1,'Rush','Support charges twice as fast']]
if(!campaign.deck?.length){
 campaign.deck=scenarios.map((_,i)=>i)
 for(let i=campaign.deck.length-1;i>0;i--){
 let j=Math.floor(Math.random()*(i+1))
 ;[campaign.deck[i],campaign.deck[j]]=[campaign.deck[j],campaign.deck[i]]}
 if(campaign.deck[0]===campaign.prev)campaign.deck.reverse()
}
const mission=campaign.deck.shift()
const crewStats={shots:0,kills:0}
const [sector,bridges,weatherIndex,doctrine,rule]=scenarios[mission]
campaign.prev=mission;saveRun()
function supportRate(){return 3.4*(mission===5?2:1)*(1+.2*perks[2])}
function income(){
 let ramp=1-Math.exp(-elapsed/58)
 return 1.8+.25*level+.13*Math.min(stage-1,8)+ramp*(1.2+1.45*level+.26*Math.min(stage-1,8))+.35*perks[0]
}
function flow(){return income()+flags.filter(f=>!f.owner&&!f.contested).length*.52}
function award(win){
 campaign.best=Math.max(campaign.best,win?stage:stage-1)
 if(win){
 if(stage%6===0){campaign.perks=[0,0,0];campaign.pick=false}
 else campaign.pick=true
 campaign.stage++
 }
 saveRun()
}
let cacheAt=30,waveAt=32
function operationStep(dt){
 if(mission===0)for(let t of teams)if(t.alive&&flags.filter(f=>f.owner===t.s&&!f.contested).length>=2)t.score+=dt
 if(mission===4&&elapsed>=cacheAt){cacheAt+=30;teams[0].budget+=28;notice('Supply convoy arrived  +28')}
 if(elapsed>=waveAt){
 waveAt+=Math.max(22,42-stage*2-3*level)
 let s=1+(Math.floor(elapsed/30)+mission)%2
 if(!teams[s].alive)s=3-s
 let b=teams[s]
 if(b.alive){
 let n=0
 for(let j of [-1,1,0]){
 if(units.filter(a=>a.s===s).length>=16||n>=1+level+Math.floor(stage/3))break
 let x=b.x+j*5,z=b.z+7
 if(!canPlace(x,z,s))continue
 make(s,doctrine==='Siege'?2:doctrine==='Armor'||!n?1:0,x,z);n++}
 if(n)notice(b.name+' reinforcements  •  '+n+' incoming')}
 }
}
function brief(){
 $('chapter').textContent='LV '+stage+' · '+sector
 $('mission').textContent=doctrine+'  /  '+rule
 $('level').textContent=['Rookie','Regular','Veteran'][level]
 $('perks').hidden=!campaign.pick
 for(let i=0;i<3;i++)$('perk'+i).onclick=()=>{
 if(!campaign.pick)return
 perks[i]++;campaign.pick=false;saveRun();$('perks').hidden=true;hud()
 notice(['Supply income +0.35/s','All tanks reload 10% faster','Support charges 20% faster'][i])}
 season(weatherIndex)
}

// Permanent fleet lives independently of the rolling six-victory operation.
const fleetKey='copper.fleet.1'
const models=[
 {name:'M4 Pine',role:'Standard',price:0,hp:302,damage:102,load:1.84,speed:6.4,color:0x566044},
 {name:'Lynx',role:'Fast scout',price:1100,hp:285,damage:106,load:1.5,speed:8.4,color:0x617871},
 {name:'Bison',role:'Heavy assault',price:2600,hp:465,damage:148,load:2.18,speed:5.1,color:0x897352},
 {name:'Vanguard',role:'Main battle',price:5400,hp:405,damage:137,load:1.62,speed:7.2,color:0x475865}
]
const mods=['Main gun','Armor plating','Autoloader'],prices=[250,480,850,1350,2100]
function newFleet(){return {credits:0,total:0,owned:[0],active:0,rank:[0,0,0]}}
let fleet=newFleet(),storageOK=true,receipt=null
function readFleet(){
 try{let data=localStorage.getItem(fleetKey)
 if(data)fleet=JSON.parse(data)
 else localStorage.setItem(fleetKey,JSON.stringify(fleet))
 storageOK=true
 }catch{storageOK=false}
}
readFleet()
function commitFleet(next){
 fleet=next
 try{localStorage.setItem(fleetKey,JSON.stringify(fleet));storageOK=true}
 catch{storageOK=false}
}
function stats(i=fleet.active,rank=fleet.rank){
 const m=models[i]
 return {...m,hp:Math.round(m.hp*(1+.09*rank[1])),damage:Math.round(m.damage*(1+.08*rank[0])),load:m.load*.95**rank[2]}
}
function fitTank(a){
 if(a.s||a.k!==1)return
 const m=stats()
 a.model=fleet.active;a.max=a.hp=m.hp;a.power=Math.round(61*m.damage/102)
 a.fire=2.7*m.load/1.84;a.speed=m.speed*.5
 a.driverPower=m.damage;a.reload=m.load
}
function buyItem(kind,i){
 if(storageOK)readFleet()
 let next=JSON.parse(JSON.stringify(fleet)),cost
 if(kind==='tank'&&models[i]){
 cost=next.owned.includes(i)?0:models[i].price
 if(cost)next.owned.push(i)
 next.active=i
 }else if(kind==='mod'&&mods[i]){
 cost=prices[next.rank[i]]
 if(cost===undefined)return false
 next.rank[i]++
 }else return false
 if(next.credits<cost)return false
 next.credits-=cost;commitFleet(next);return true
}
function payBattle(win){
 if(receipt)return receipt
 if(storageOK)readFleet()
 const service=100+Math.min(12,stage-1)*15
 const combat=kills*12+crewStats.kills*20+Math.floor(teams[0].score)
 const bonus=win?300:0
 const earned=Math.round((service+combat+bonus)*[1,1.15,1.35][level])
 commitFleet({...fleet,credits:fleet.credits+earned,total:fleet.total+earned})
 return receipt={earned,service,combat,bonus}
}

import * as T from './three.mjs'
const $=id=>document.getElementById(id),{abs,sin,cos,sqrt,hypot,min,max,floor,round,PI,exp,atan2}=Math,TAU=PI*2,V=(...p)=>new T.Vector3(...p),clamp=(a,b,c)=>min(c,max(a,b)),mix=(a,b,f)=>a+(b-a)*f,dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),smooth=(l,h,x)=>{let u=clamp((x-l)/(h-l),0,1);return u*u*(3-2*u)}
let seed=714715+mission*7123+Math.floor(Math.random()*90000)
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(l,h)=>mix(l,h,random()),pick=a=>a[floor(random()*a.length)]
const canvas=$('world'),ui=$('overlay'),g=ui.getContext('2d'),scene=new T.Scene();let cam=new T.OrthographicCamera(-52,52,32,-32,.5,320)
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffedc9,2.38),hemi=new T.HemisphereLight(0xe4f5ff,0xb99376,1.61)
sun.position.set(-54,67,-32);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);Object.assign(sun.shadow.camera,{left:-63,right:63,top:54,bottom:-54,far:185,near:1});sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.00017;sun.shadow.normalBias=.033;scene.add(sun,hemi,sun.target)
scene.background=new T.Color(0xe0d7c6);scene.fog=new T.Fog(0xe8dfce,133,188)
let W,H,dpr,camX=0,camZ=0,zoom=1,tilt=.84,scale=1,high=true,shake=0
function size(){W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio,high?1.8:1);renderer.setPixelRatio(high?dpr:min(dpr,.82));renderer.setSize(W,H,false);ui.width=W*dpr;ui.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}
function camera(){
let tall=H>W
let width=max(tall?97:99,(tall?70:60)*W/H)/zoom
scale=W/width
let off=tall?1:1.6
cam.position.set(camX+shake*.26*sin(performance.now()*.12),119*sin(tilt),camZ+off+119*cos(tilt))
cam.lookAt(camX,0,camZ+off)
cam.left=-width/2;cam.right=width/2;cam.top=H/(2*scale);cam.bottom=-cam.top
cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
size();camera();addEventListener('resize',size)
const slate=0x374043,coal=0x202b2e,iron=0x606660,wood=0x795a40,sand=0xcebc94,ivory=0xf1ead1
const teams=[
{name:'PINE',c:0x248957,trim:0x98cd8b,accent:'#72ffc1',shade:'#24664c',x:0,z:18},
{name:'EMBER',c:0xc64032,trim:0xff9372,accent:'#ff9281',shade:'#98352e',x:-27,z:-16},
{name:'OCHRE',c:0xe39623,trim:0xffd477,accent:'#ffd16b',shade:'#b37221',x:27,z:-16}]
const crossings=bridges
let villages=[[-36,7],[36,8],[-11,-19],[12,-19],[-18,20],[18,20]]
const river=x=>1.7*sin(x*.203)+.92*sin(x*.42+.5)-.6
let values=Float32Array.from({length:65536},()=>random()-.5)
function noise(x,z){let a=floor(x),b=floor(z),f=x-a,h=z-b;f*=f*(3-2*f);h*=h*(3-2*h);let k=(a+256*b)&65535
return mix(mix(values[k],values[(k+1)&65535],f),mix(values[(k+256)&65535],values[(k+257)&65535],f),h)}
function height(x,z){
let d=abs(z-river(x)),m=max((abs(x)-39)/11,(-z-23)/10,(z-24)/15)
let ridge=smooth(-.12,1,m)*(z>20?5:14)
let b=abs(x),mesa=smooth(9.8,7.2,hypot((b-27)*.85,z+16))*2.15
let relief=noise(x*.16,z*.16)*.85+noise(x*.61,z*.61)*.17+noise(x*.057,z*.057)*1.5
return .92+mesa+ridge*(1+noise(x*.19,z*.19)*1.23+noise(x*.46,z*.46)*.39)+relief*.81*smooth(2,7,d)*(1-smooth(12,7,hypot(b-27,z+16)))*(1-smooth(12,7,hypot(x,z-18)))-1.72*smooth(2.76,1.63,d)}
function onBridge(x,z){return crossings.some(c=>abs(x-c)<2.5&&abs(z-river(c))<4.8)}
let groundMesh=null;function floorY(x,z){let h=height(x,z);if(groundMesh&&abs(x)<71&&abs(z)<71){let fx=(x+72)*2.5,fz=(z+72)*2.5,i=floor(fz)*361+floor(fx);fx%=1;fz%=1;let b=groundMesh;h=mix(mix(b.getY(i),b.getY(i+1),fx),mix(b.getY(i+361),b.getY(i+362),fx),fz)}return onBridge(x,z)?max(h,1.08):h}
// Locally embedded material atlas. Split before mip generation to avoid seams.
function swatch(){
 const c=document.createElement('canvas');c.width=c.height=512
 let g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,512,512)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=4;return t
}
const [sod,trail,masonry,patina]=Array.from({length:4},swatch)
if(typeof Image!=='undefined'){
 const atlas=new Image()
 atlas.onload=()=>[sod,trail,masonry,patina].forEach((t,i)=>{
 let w=atlas.width/2,h=atlas.height/2
 t.image.getContext('2d').drawImage(atlas,i%2*w+4,(i>>1)*h+4,w-8,h-8,0,0,512,512);t.needsUpdate=true})
 atlas.src='./field.webp'
}
const fatigues=[0x566044,0x715648,0x968055],insignia=[0x36b483,0xd64631,0xf3b737]
function finishMaterial(mat,moving,k){
 if(k==='grass'){mat.side=T.DoubleSide;mat.vertexColors=true;return}
 if(k==='wake')return
 mat.flatShading=['r','chip','fir','turret','b'].includes(k)
 mat.roughness=moving?.68:.88
 mat.metalness=moving&&['b','turret','c','wheel','rod'].includes(k)?.23:.015
 mat.customProgramCacheKey=()=>moving?'paint':'plaster'
 mat.onBeforeCompile=s=>{
 s.uniforms.finishTex={value:moving?patina:masonry}
 s.vertexShader='varying vec3 facet;varying vec3 axes;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 facet=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))+instanceMatrix[3].xyz*${moving?'0.':'1.'};
 axes=abs(normal);`)
 s.fragmentShader='uniform sampler2D finishTex;varying vec3 facet;varying vec3 axes;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 surfaceUV=axes.y>max(axes.x,axes.z)?facet.xz:(axes.x>axes.z?facet.zy:facet.xy);
 float grain=texture2D(finishTex,surfaceUV*${moving?'1.6':'.43'}+.5).r;
 ${moving?`float blot=texture2D(finishTex,surfaceUV*.49+.31).r;
 float paint=smoothstep(.31,.33,blot)+smoothstep(.37,.39,blot);
 diffuseColor.rgb*=clamp(.95+(grain-.34)*2.5,.54,1.7)*mix(.64,1.26,paint*.5);`:
 `diffuseColor.rgb*=clamp(.96+2.25*(grain-.67),.35,1.56);`}
 `)}
}
function needles(){
 let verts=[]
 for(let i=0;i<19;i++){
 let a=i*TAU/19,d=.47+.12*sin(7*i),y=-.43+.12*cos(i*3)
 let root=[0,.5,0],tip=[d*cos(a),y,d*sin(a)],l=[.29*cos(a-.29),-.21,.29*sin(a-.29)],r=[.29*cos(a+.29),-.21,.29*sin(a+.29)]
 verts.push(...root,...tip,...l,...root,...r,...tip)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();return geo
}

function meadow(){
 const blades=[],colors=[]
 for(let j=0;j<23;j++){
 let a=j*2.4,r=.46*sqrt(j/23),x=r*cos(a),z=r*sin(a),dx=.033*sin(a),dz=.033*cos(a)
 blades.push(x-dx,0,z+dz,x+dx,0,z-dz,x*1.39+.12,.71+.26*sin(5*j),z*1.44)
 colors.push(.19,.22,.16,.21,.25,.18,1,.96,.82)}
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals();return g
}
function stone(){
 let g=new T.IcosahedronGeometry(.56,2),p=g.attributes.position
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=.95+.12*sin(9*x+z)*cos(7*z-4*y)+.045*sin(x*25+y*16)
 p.setXYZ(i,x*r,y*r,z*r)}
 g.computeVertexNormals();return g
}

let recording=null,forest=[],hamlet=[],architecture=[[],[],[]]
const shape={wake:new T.RingGeometry(.91,1,22).rotateX(-PI/2),limb:new T.CylinderGeometry(.42,.55,1,9),rod:new T.CylinderGeometry(.5,.5,1,6),b:new T.BoxGeometry(),c:new T.CylinderGeometry(.5,.5,1,12),wheel:new T.CylinderGeometry(.5,.5,1,16),ball:new T.SphereGeometry(.5,12,9),grass:meadow(),r:stone(),fir:needles(),cone:new T.CylinderGeometry(.31,.5,1,9),chip:new T.IcosahedronGeometry(.57),turret:new T.CylinderGeometry(.39,.5,1,8),trunk:new T.CylinderGeometry(.3,.5,1,5)}
let groups={},tmp=new T.Object3D(),cc=new T.Color()
function put(k,c,x,y,z,w,h,d,ry=0,rx=0,rz=0,mobile=false){
let key=k+(mobile?'m':'s'),o=groups[key]
if(!o){
let mat=new T.MeshStandardMaterial({roughness:k==='wheel'?.61:.91,flatShading:k!=='ball'})
finishMaterial(mat,mobile,k)
let n=k==='limb'?11000:k==='b'?26000:k==='fir'||k==='chip'?18000:6000
o=groups[key]=new T.InstancedMesh(shape[k],mat,n);o.count=0;o.frustumCulled=false;o.castShadow=o.receiveShadow=k!=="wake";scene.add(o)
if(mobile)o.instanceMatrix.setUsage(T.DynamicDrawUsage)}
let i=o.count++
if(!mobile&&recording)recording.parts.push({i,k,c,x,y,z,w,h,d,threshold:.22+.7*abs(sin(i*42.15+x))})
if(i>=o.instanceMatrix.count)throw Error('Geometry capacity '+key)
tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);o.setColorAt(i,cc.set(c))}
function refresh(){for(let k in groups){let m=groups[k];if(k.endsWith('m')||!m.frozen){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.frozen=true}}}
const dyn=(k,c,x,y,z,w,h,d,a=0,b=0,r=0)=>put(k,c,x,y,z,w,h,d,a,b,r,true)
function tex(w,h,fn){let a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const roads=[]
function road(path,width){roads.push({path,width})}
for(let i of [-1,1]){
road([[0,18],[9*i,15],[15*i,11],[bridges[i+1],7],[bridges[i+1],-7],[27*i,-16]],2.6)
road([[bridges[i+1],6],[32*i,4],[39*i,7],[47*i,8]],1.35)
road([[27*i,-16],[17*i,-11],[10*i,-10],[0,-9]],2)
road([[0,18],[14*i,21],[24*i,20],[33*i,15],[40*i,8]],1.2)}
road([[0,25],[0,16],[-2,9],[bridges[1],5],[bridges[1],-6],[0,-9],[1,-18],[-4,-26]],2.5)
const SIZE=144
let terrainTex=tex(2048,2048,(ctx,w,h)=>{
let img=ctx.createImageData(w,h),data=img.data
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
let x=(i/w-.5)*SIZE,z=(j/h-.5)*SIZE,id=4*(i+w*j)
let n=noise(x*.155,z*.155)*.52+noise(x*.52,z*.52)*.27+noise(x*1.8,z*1.8)*.21
let a=clamp(.46+n*1.7,0,1),q=random()*25-13+noise(x*5,z*5)*28
let bank=smooth(3.7,1.9,abs(z-river(x))+noise(x*1.4,z)*.42)
let rock=clamp(max((abs(x)-37)/10,(-z-20)/11,(z-23)/9)+n,0,1)
let frost=clamp((rock-.61)*3.5+n,0,1)
for(let k=0;k<3;k++){
let c=mix([123,140,83][k],[199,180,118][k],a)
data[id+k]=mix(mix(mix(c,[179,165,134][k],bank),[135,127,115][k],rock),[237,236,224][k],frost)+q}data[id+3]=255}
ctx.putImageData(img,0,0);ctx.translate(w/2,w/2);ctx.scale(w/SIZE,w/SIZE);ctx.lineCap='round';ctx.lineJoin='round'
for(let {path,width} of roads){
for(let [f,c] of [[1.52,'#a18c5858'],[1.27,'#88714d7a'],[1,'#ddbe90dc'],[.76,'#c4a577aa'],[.38,'#ead1a580']]){
ctx.beginPath();path.forEach(([x,z])=>ctx.lineTo(x,z));ctx.lineWidth=width*f;ctx.strokeStyle=c;ctx.stroke()}}
for(let i=0;i<75000;i++){ctx.fillStyle=i%2?'#e7dbb236':'#503f3038';ctx.fillRect(rand(-46,46),rand(-30,30),rand(.05,.23),rand(.04,.15))}
})
let landG=new T.PlaneGeometry(SIZE,SIZE,360,360);landG.rotateX(-PI/2)
let vert=landG.attributes.position
for(let i=0;i<vert.count;i++)vert.setY(i,height(vert.getX(i),vert.getZ(i)))
groundMesh=vert;landG.computeVertexNormals()
let land=new T.Mesh(landG,new T.MeshStandardMaterial({map:terrainTex,roughness:1,bumpMap:terrainTex,bumpScale:.045}));land.receiveShadow=true;land.castShadow=true;scene.add(land)
let waterTex=tex(512,256,c=>{c.fillStyle='#408f97';c.fillRect(0,0,512,256);for(let i=0;i<3300;i++){c.fillStyle=i%2?'#dbfbff49':'#144e674a';c.fillRect(random()*512,random()*256,rand(2,24),rand(.5,2.3))}})
waterTex.wrapS=waterTex.wrapT=T.RepeatWrapping;waterTex.repeat.set(12,4)
let water=new T.Mesh(new T.PlaneGeometry(140,17),new T.MeshStandardMaterial({map:waterTex,roughness:.28,bumpMap:waterTex,bumpScale:.15}));water.rotation.x=-PI/2;water.receiveShadow=true;scene.add(water)
let stain=tex(1024,1024,()=>{}),paint=stain.image.getContext('2d')
let controlG=landG.clone(),cp=controlG.attributes.position
for(let i=0;i<cp.count;i++){let x=cp.getX(i),z=cp.getZ(i);cp.setY(i,max(.015,cp.getY(i),onBridge(x,z)?1.075:0))}
let groundColor=new T.Mesh(controlG,new T.MeshBasicMaterial({map:stain,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));groundColor.position.y=.016;groundColor.renderOrder=1;scene.add(groundColor)

function pine(x,z,h){
let y=height(x,z)-.21,n=y>4,rot=rand(0,6),palette=pick([[0x254b40,0x335d4b,0x427353,0x658758],[0x354f39,0x47653e,0x678246,0x899853],[0x2a4137,0x30564a,0x4e6b54,0x769272]])
recording={x,y,z,h,parts:[]};forest.push(recording);put('trunk',wood,x,y+h*.28,z,h*.094,h*.69,h*.094)
for(let j=0;j<4;j++){let r=h*(.51-j*.085),py=y+h*(.37+j*.159);put('fir',palette[j],x,py,z,r,h*.46,r,rot+j,.045)
if(n)put('fir',0xf2eee3,x,py+h*.045,z,r*.88,h*.422,r*.88,rot+j,.045)}
recording=null
}
for(let i=0;i<1150;i++){
let x=rand(-53,53),z=rand(-37,32),d=abs(z-river(x)),h=height(x,z)
if(h<1.6&&abs(x)<40&&z>-24&&z<23)continue
if(d<3||h<.2||h>9||teams.some(b=>hypot(x-b.x,z-b.z)<10))continue
pine(x,z,rand(1.7,5.2))}
for(let [x,z] of [[-35,-7],[-14,4],[12,5],[35,-6],[-25,16],[24,16],[-8,-16],[10,-18],[-37,14],[37,13]]){
for(let j=0;j<19;j++){let a=x+rand(-3,3),b=z+rand(-2,2);if(abs(b-river(a))>3.6)pine(a,b,rand(1.7,3.5))}}
for(let i=0;i<1050;i++){
let x=rand(-53,53),z=rand(-36,34),h=height(x,z)
if(h<3||abs(x)<35&&z>-21)continue
let r=rand(.6,2.5);put('r',h>7?0xdbddd5:pick([0x8f8979,0xa49887,0x797569]),x,h,z,r*1.4,r*1.7,r,random()*5,.32)}
for(let i=0;i<640;i++){let x=rand(-47,47),z=river(x)+pick([-1,1])*rand(1.86,2.75);if(onBridge(x,z))continue
let r=rand(.14,.78);put('r',pick([0x707368,0x978c79,0xb3a792]),x,max(-.15,height(x,z)),z,r*1.3,r*.74,r,random()*6)}
for(let i=0;i<5000;i++){
let x=rand(-43,43),z=rand(-26,25),y=height(x,z)
if(y<.4||noise(x*.3,z*.26)<.02)continue
let b=rand(.05,.25);put('grass',pick([0x9ca35a,0x7a873e,0x817738,0xb6ad64,0xded3a2]),x,y-.02,z,b*2.6,b*1.13,b*2.6,x)}
for(let x of crossings){
let z=river(x)
put('b',iron,x,.72,z,5.55,.58,9.75)
for(let j=-14;j<=14;j++)put('b',j%2?0xac8054:0x976944,x,1,z+j*.326,5,.15,.312)
for(let s of [-1,1]){
put('b',slate,x+s*2.54,1.36,z,.18,.2,9.6)
for(let i=-3;i<=3;i++)put('b',slate,x+s*2.54,.74,z+i*1.52,.24,1.7,.24)
for(let j of [-1,1])put('b',sand,x+s*2.45,.9,z+j*4.7,.62,1.6,1.05)}}
function house(x,z,w,d,c){recording={x,z,hp:85,parts:[]};hamlet.push(recording)
let y=height(x,z)
put('b',0xb2a494,x,y+.69,z,w,2.3,d)
for(let s of [-1,1]){
put('b',c,x+s*w*.26,y+2.17,z,w*.69,.21,d+.48,0,0,-s*.58)
for(let j of [-.28,0,.28])put('b',slate,x+j*w,y+1.05,z+s*(d*.5+.01),.43,.59,.07)}
for(let j of [-1,1]){
let wall=z+j*(d*.5+.056)
put('b',0x6e604d,x,y+.62,wall,.57,1.32,.095)
put('b',0x524637,x,y+1.35,wall,.72,.095,.19)
for(let side of [-1,1]){
let a=x+side*w*.28
put('b',0xaaa292,a,y+.73,wall,.55,.085,.17)
put('b',wood,a,y+1.05,wall,.035,.61,.06)
put('b',wood,a,y+1.13,wall,.45,.04,.06)
put('b',0x615d51,x+side*w*.536,y+1.73,z,.09,.11,d+.5)}
for(let i=-6;i<=6;i++)put('b',0x645448,x+j*w*.26,y+2.286,z+i*(d+.41)/12,w*.68,.034,.042,0,0,-j*.58)
}
put('c',0x735747,x,y+2.712,z,.16,d+.51,.16,0,PI/2)
put('b',slate,x-.65,y+2.43,z-.46,.41,1.05,.41);recording=null}
for(let [x,z] of villages){house(x,z,2.6,3.3,0x874d39);house(x+2.9,z+.46,2.2,2.4,0x696356)
for(let i=-2;i<=4;i++){put('b',wood,x+i,height(x+i,z+2.5)+.23,z+2.5,.13,.72,.13)}
put('b',wood,x+1,height(x+1,z+2.5)+.36,z+2.5,6,.12,.12)}
for(let [s,t] of teams.entries()){recording={parts:architecture[s]}
let {x,z}=t,c=fatigues[s],y=height(x,z),sg=s?1:-1
put('b',0x91887a,x,y+.045,z,13,.14,8.7)
for(let j of [-1,1]){
for(let i=-4;i<=4;i++)put('b',i%2?0x958878:0xa89c84,x+j*6.29,y+.5,z+i*.92,.48,1,.86)
for(let k=-6;k<=6;k++)if(abs(k)>2)put('b',sand,x+k,y+.47,z+j*4.14,.93,.94,.5)
for(let l of [-1,1]){
let a=x+j*5.9,b=z+l*3.8
put('b',iron,a,y+1.25,b,1.27,2.6,1.27);put('b',0x283e40,a,y+2.51,b,1.55,.64,1.55);put('b',c,a,y+2.94,b,1.88,.26,1.88);put('c',ivory,a,y+3.23,b,.21,.47,.21)}}
put('b',slate,x,y+1,z,5,2,3.46);put('b',c,x,y+2.06,z,5.45,.4,3.97);put('b',iron,x,y+2.44,z,3.24,.55,2.25);put('b',c,x,y+2.84,z,3.75,.27,2.76)
for(let i=-2;i<=2;i++)put('b',0x697979,x+i,y+1.32,z+sg*1.74,.73,.5,.05)
put('c',slate,x+1,y+4.34,z,.12,3.2,.12);put('b',t.c,x+2,y+5.45,z,2,1,.11)
for(let j of [-1,1]){
let a=x+4.19*j
for(let k=-2;k<=2;k++)put('b',k%2?c:0x736c56,a,y+.92,z+k*.7,2.01,1.85,.66)
put('b',iron,a,y+1.88,z,2.12,.15,3.65)}
for(let j=-5;j<6;j++)if(abs(j)>1)put('b',ivory,x+j,y+.134,z+sg*2.65,.73,.02,.09)}
recording=null;const cameraRay=new T.Raycaster()
function groundAt(x,y){
cameraRay.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam);let {origin:o,direction:d}=cameraRay.ray,q=V(),h=1
for(let i=0;i<4;i++){q.copy(o).addScaledVector(d,(h-o.y)/d.y);h=floorY(q.x,q.z)}
return q}
function screen(x,y,z){let p=V(x,y,z).project(cam);return {x:(1+p.x)*W*.5,y:(1-p.y)*H*.5}}


// Fortifications, supply tents and guarded crossings
for(let [s,t] of teams.entries()){recording={parts:architecture[s]}
let {x,z,c}=t,y=height(x,z),sign=s?1:-1
for(let i=-2;i<=2;i++)for(let j of [-1,1]){
put('b',ivory,x+i*.87,y+2.47,z+j*1.21,.49,.22,.09)
put('b',0x202b31,x+i*.88,y+1.4,z+j*1.758,.63,.31,.055)}
for(let j of [-1,1]){
let a=x+j*5.95,b=z+sign*3.8
put('wheel',coal,a,y+3.22,b,.79,.3,.79)
put('turret',t.trim,a,y+3.45,b,.7,.36,.75)
put('b',coal,a,y+3.48,b+sign*.58,.16,.125,1.13)
for(let k=0;k<6;k++)put('b',coal,x+4.22*j,y+1.983,z-1.48+k*.59,1.87,.06,.087)
for(let k=0;k<12;k++){
let a=x+j*(2.3+k*.34),b=z+sign*4.48
put('ball',k%2?0xab936e:0xbaa782,a,y+.31,b,.58,.45,.6)
put('ball',sand,a-.12,y+.58,b,.55,.42,.55)}
for(let m=0;m<3;m++){
let px=x+j*(2.1+.79*m),pz=z-sign*2.96
put('b',wood,px,y+.53,pz,.74,.79,.72)
for(let q of [-1,1])put('b',iron,px+q*.22,y+.54,pz,.061,.82,.76)}}
let px=x-1.22
put('b',iron,px,y+3.75,z,.11,2,.11)
put('ball',ivory,px,y+4.36,z,.38,1.5,1.5,.41,0,-.59)
put('b',coal,px+.46,y+4.76,z,.74,.064,.07,0,0,.45)
for(let i=0;i<8;i++)put('b',ivory,x-.99,y+.154,z+sign*(2.14+i*.234),.1,.012,.116)
}
recording=null;for(let c of crossings)for(let side of [-1,1]){
let z=river(c),x=c+side*2.53
for(let i=-4;i<=4;i++){
put('b',slate,x,1.46,z+i,.105,.88,.12)
if(i<4)put('b',iron,x,1.5,z+i+.5,.084,.086,1.25,0,(i%2?.68:-.68))}
put('b',slate,x,1.93,z,.16,.1,8.42)
for(let j of [-1,1]){
let p=z+j*4.56
put('b',sand,x,1.46,p,.61,1.1,.63);put('b',0xe4bc5d,x,2.08,p,.68,.18,.71)}}
for(let [a,b] of [[-32,15],[31,15],[-12,-24],[10,-24]]){
for(let j=-1;j<=1;j++){
let x=a+j*2.75,y=height(x,b)
put('b',0x767757,x,y+.39,b,2.24,1.5,3.74)
for(let l of [-1,1])put('b',0x969263,x+l*.59,y+1.41,b,1.49,.19,4.05,0,0,-l*.51)
put('b',coal,x,y+.61,b+1.9,.87,1.19,.09)}}
for(let i=0;i<60;i++){
let x=rand(-37,37),z=rand(-22,21)
if(abs(z-river(x))<4||teams.some(t=>hypot(t.x-x,t.z-z)<8))continue
for(let j=0;j<6;j++){let px=x+rand(-.57,.57),pz=z+rand(-.48,.48)
put('r',pick([0x737b42,0x617139,0x94a34f]),px,height(px,pz)+.18,pz,.59,.61,.56,px)}}



let level=campaign.level;const types=[
{name:'Infantry',cost:12,hp:140,range:7.8,speed:2.65,fire:.92,power:19,r:.96,min:0},
{name:'Armor',cost:28,hp:302,range:11,speed:3.2,fire:2.7,power:61,r:1.33,min:0},
{name:'Mortar',cost:20,hp:104,range:19,speed:1.95,fire:4.35,power:58,r:1.1,min:5.1}]
const flags=[{x:bridges[0],z:river(bridges[0]),name:'WEST'},{x:bridges[1],z:-8,name:'RIDGE'},{x:bridges[2],z:river(bridges[2]),name:'EAST'}].map(b=>({...b,owner:-1,pressure:0,claim:-1,contested:false}))
let units=[],shells=[],particles=[],craters=[],elapsed=0,playing=false,paused=false,finished=false,tempo=1,support=100,mode=0,nextID=0,selected=null,mouse=null,orderMark=null,clock=0,losses=0,kills=0,flashes=[],tactical=0,expense=0,settings=1
for(let [i,t] of teams.entries())Object.assign(t,{s:i,hp:1250,max:1250,score:0,budget:i?0:196,base:true,next:10+i*3,alive:true})
const NX=81,NZ=47,grid=new Float32Array(NX*NZ),blocked=new Uint8Array(grid.length)
function idAt(x,z){return clamp(round(x)+40,0,80)+NX*clamp(round(z)+23,0,46)}
function coords(n){return {x:n%NX-40,z:floor(n/NX)-23}}
for(let i=0;i<grid.length;i++){
let {x,z}=coords(i);grid[i]=floorY(x,z)
blocked[i]=villages.some(([a,b])=>x>a-2&&x<a+5&&abs(z-b)<2.7)||teams.some(t=>abs(x-t.x)<6.8&&abs(z-t.z)<4.7)?2:!onBridge(x,z)&&abs(z-river(x))<2.36?1:0}
function route(a,target){
let start=idAt(a.x,a.z),end=idAt(target.x,target.z),heap=[],came=new Int32Array(grid.length).fill(-1),cost=new Float32Array(grid.length).fill(1e7),best=start,low=1e7
function add(i,w){let n=heap.length;while(n>0&&heap[(n-1)>>1].w>w){heap[n]=heap[(n-1)>>1];n=(n-1)>>1}heap[n]={i,w}}
function pop(){let first=heap[0],last=heap.pop();if(heap.length){let n=0;while(2*n+1<heap.length){let k=2*n+1;if(k+1<heap.length&&heap[k+1].w<heap[k].w)k++;if(heap[k].w>=last.w)break;heap[n]=heap[k];n=k}heap[n]=last}return first.i}
add(start,0);cost[start]=0;let dest=coords(end)
while(heap.length){
let n=pop(),p=coords(n),d=dist(p,dest);if(d<low){low=d;best=n}if(n===end||d<=1.2&&blocked[end]||target.base&&d<7)break
for(let step of [-1,1,NX,-NX,NX+1,NX-1,-NX+1,-NX-1]){
let i=n+step;if(i<0||i>=grid.length||abs(i%NX-n%NX)>1||blocked[i]===2||a.k&&blocked[i])continue
let c=cost[n]+(abs(step)===1||abs(step)===NX?1:1.414)+(blocked[i]?2.1:0)+abs(grid[i]-grid[n])*.85
if(c>=cost[i])continue;cost[i]=c;came[i]=n;add(i,c+dist(coords(i),dest)*1.1)}}
let path=[];for(let i=best;i!==start&&i>=0;i=came[i])path.push(coords(i));return path.reverse()}
// Each company has a favored specialist in each branch. Reserves can mix in other roles.
const rivalRoles=[['Scouts','Medics','Hunters'],['Prowler','Bulwark','Lancer'],['Salvo','Howitzer','Salvo']]
const rivalFirst=new Set()
function specialize(a){
 const token=a.s+'-'+a.k,first=!rivalFirst.has(token)
 rivalFirst.add(token)
 if(!first&&random()<.4)return
 const index=(mission+a.s+a.k+(first?0:1+floor(random()*2)))%3
 a.role=rivalRoles[a.k][index]
 const spec={
 Scouts:[94,4.2,6,12,.72],Medics:[110,2.8,6,10,1.2],Hunters:[100,2.35,10,15,1.55],
 Prowler:[195,4.8,9,35,1.69],Bulwark:[410,1.86,9,75,3.7],Lancer:[216,2.9,14,76,3.4],
 Salvo:[84,2,17,24,5.6],Howitzer:[112,1.4,22,76,6.2]
 }[a.role]
 ;[a.hp,a.speed,a.range,a.power,a.fire]=spec;a.max=a.hp
 if(a.k===1)a.model=index+1
}
function make(s,k,x,z){
let t=types[k],a={...t,s,k,x,z,id:nextID++,max:t.hp,cd:rand(.25,1.35),dir:s?PI/2:-PI/2,tur:s?PI/2:-PI/2,flash:0,path:[],step:random()*5,lock:0,manual:null,wait:0,mode:0,walking:false,stun:0,armor:0}
if(s)specialize(a);fitTank(a);units.push(a);return a}
function startEnemies(){
rivalFirst.clear()
for(let s of [1,2])for(let [x,z,k] of [[15,-13,0],[20,-8,1],[24,-7,0],[28,-7,0],[31,-10,2],[9,-15,1],[14,-8,0],[7,-17,2]]){
if((x===7&&level<2)||(x===9&&level===0))continue;let kind=doctrine==='Armor'&&x===15?1:doctrine==='Siege'&&x===14?2:doctrine==='Raid'&&x===31?1:k
let a=make(s,kind,x*(s===1?-1:1)+rand(-1,1),z+rand(-.55,.55));a.dir=a.tur=atan2(-a.z,-a.x*.5)}
}
startEnemies()
function preset(){
units=units.filter(a=>a.s);teams[0].budget=196
for(let [x,z,k] of [[bridges[0],9,1],[bridges[2],9,1],[bridges[0]+4,9,0],[bridges[2]-4,9,0],[bridges[1]-4,8,0],[bridges[1],8,1],[bridges[1]+4,8,0],[-20,13,2],[20,13,2]]){
make(0,k,x,z);teams[0].budget-=types[k].cost}}
function canPlace(x,z,side=0){return abs(x)<38&&abs(z)<22&&!blocked[idAt(x,z)]&&(side||z>max(5.8,abs(x)*.17+4.4)&&inTerritory(x,z)||playing&&flags.some(f=>f.owner===0&&dist({x,z},f)<6))&&!units.some(a=>hypot(a.x-x,a.z-z)<3.15)}
function assign(a,p){a.manual={x:p.x,z:p.z};a.path=route(a,p);a.wait=12;a.goal=a.manual;a.mode=1;a.last=null}
function choose(a){
if(a.manual&&a.wait>0)return a.manual
a.manual=null;a.mode=0
let best=null,c=1e5,owned=flags.filter(f=>f.owner===a.s).length
for(let [i,f] of flags.entries()){
let ally=units.filter(b=>b.s===a.s&&b.goal===f).length
let value=dist(a,f)+ally*3+(f.owner===a.s?(f.contested?-8:25):0)+(a.id%3===i?-6:0)
if(a.s){
 if(a.role==='Scouts'&&f.owner!==a.s)value-=16
 if(a.role==='Prowler'&&i===(a.s===1?0:2))value-=17
 if(doctrine==='Rush'&&f===hotFlag())value-=15
 if(doctrine==='Flank'&&i===(a.s===1?0:2))value-=14
 if(doctrine==='Siege'&&i===1)value-=9}
if(value<c){best=f;c=value}}
for(let t of teams)if(t.alive&&t.s!==a.s){let value=dist(t,a)+(owned>=2?-14:13);if(doctrine==='Raid'&&a.s&&!t.s&&a.id%2)value-=38;if(value<c){best=t;c=value}}
return best}
function plan(a){
let p=choose(a)
if(!p)return
a.goal=p;a.path=route(a,p)
}
function centerDist(a,b){return dist(a,b)-(b.base?4.3:0)}
function nearEnemy(a){
let b=null,best=1e4
for(let q of [...units,...teams]){
if(q.s===a.s||q.hp<=0)continue
let d=centerDist(a,q);if(d>a.range||d<a.min)continue
let w=d+(q.base?2:0)-(a.k===1&&q.k===1?3:0)-(a.k===2&&q.k===0?4:0)
if(a.role==='Hunters'||a.role==='Lancer')w-=q.k===1?12:0
if(w<best){best=w;b=q}}
return b}
function shot(a,b){
a.cd=a.fire*rand(.9,1.08)*(!a.s&&a.k===1?.9**perks[1]:1);a.flash=.16;a.tur=atan2(b.z-a.z,b.x-a.x)
let t=a.k===2?1.08:a.k===1?.34:.18
let x=b.x,z=b.z;if(b.base){let d=dist(a,b);x+=3.7*(a.x-x)/d;z+=2.9*(a.z-z)/d}
let power=a.power*(a.k===0?(.45+.55*a.hp/a.max):1)
if(a.role==='Hunters'&&b.k===1)power*=3.5
if(a.role==='Salvo')for(let j of [-1,1]){
 let delay=t+(j===1?.48:.24)
 shells.push({from:a,s:a.s,x:x+j*2.1,z:z-j*.85,startX:a.x,startZ:a.z,t:delay,dur:t,k:2,power,target:b})}
shells.push({from:a,s:a.s,x,z,startX:a.x,startZ:a.z,t,dur:t,k:a.k,power,target:b})
sound(a.k===0?'rifle':'tank',a.x)}
function impact(p){
let hit=false
if(p.k)groundDamage(p)
let radius=[1,2.65,4.1,5.5][p.k]
for(let b of [...units,...teams]){
if(b.s===p.s||b.hp<=0)continue
let d=centerDist(p,b)
if(d>radius&&!(p.k===0&&p.target===b))continue
if(p.k===0&&p.target!==b)continue
let k=b.k===1&&p.k===0?.34:p.k===1&&b.k===0?.8:p.k===2&&b.k===0?1.38:1
if(p.driver){
 if(pilot===p.from){drive.hit=elapsed+.6;drive.result='HIT'}
 if(b.k===1){let facing=cos(b.dir-atan2(p.startZ-b.z,p.startX-b.x))
 k*=facing>.67?.79:facing<-.6?1.65:1.18
 if(facing<-.6&&pilot===p.from)drive.result='REAR HIT'}}
 if(b===pilot&&p.from&&p.k===1)k*=cos(b.dir-atan2(p.startZ-b.z,p.startX-b.x))>.5?.62:1.12
 if(p.gun){if(b.base)k*=.12;else hit=true}
if(b.armor>0)k*=.64
if(b.base&&p.k===3)k*=.36
b.hp-=p.power*k*(p.k===0?1:1-.61*clamp(d/radius,0,1));if(p.k>=2&&!b.base)b.stun=.67
if(b.base)ruinBase(b,p);if(b.hp<=0){destroyed(b);if(b.base){b.alive=false;notice(teams[b.s].name+' headquarters has fallen');for(let q of units)if(q.s===b.s)q.hp=0;for(let f of flags)if(f.owner===b.s)f.owner=-1}
if(p.driver)crewStats.kills++
if(p.driver&&pilot===p.from)drive.result='DESTROYED'
if(mission===1&&b.k===1)teams[p.s].budget+=12
if(mission===2&&b.base)teams[p.s].score+=60
if(p.s===0)kills++;if(!b.s)losses++;explosion(b.x,b.z,b.base?2.8:1.45,true)}}
if(p.gun)gunHit(p,hit)
if(p.k)explosion(p.x,p.z,p.k===3?1.5:p.k===2?1.04:.7,false)}
function turn(a,b,f){return a+atan2(sin(b-a),cos(b-a))*min(1,f)}
function move(a,dt){
a.flash=max(0,a.flash-dt);a.armor-=dt;a.stun-=dt;a.cd-=dt;a.wait-=dt;a.walking=false;a.lock-=dt;if(a.stun>0)return;if(a===pilot)return tankMove(a,dt)
if(a.role==='Medics'&&elapsed>=(a.aid||0)){
 let wounded=units.filter(u=>u!==a&&u.s===a.s&&u.hp>0&&u.k===0&&u.hp<u.max&&dist(u,a)<6).sort((l,r)=>l.hp-r.hp)[0]
 if(wounded){wounded.hp=min(wounded.max,wounded.hp+24);wounded.healed=elapsed+.7;a.aid=elapsed+3.5}
 else a.aid=elapsed+.35}
if(a.lock<=0){
a.lock=rand(.28,.46)
if((!a.goal||a.goal.base&&!a.goal.alive||!a.path.length&&!a.manual||a.manual&&a.wait<=0||a.goal?.owner===a.s&&!a.manual)&&a.cd<1.3)plan(a)
a.last=nearEnemy(a)}
let b=a.last;if(b&&(b.hp<=0||centerDist(a,b)>a.range+.8||centerDist(a,b)<a.min))a.last=b=null
let forced=a.manual&&a.path.length||a.role==='Scouts'&&a.path.length&&a.goal?.owner!==a.s
if(b){
let d=atan2(b.z-a.z,b.x-a.x);a.tur=turn(a.tur,d,dt*8)
if(a.cd<=0&&cos(a.tur-d)>.91)shot(a,b)
if(!forced){if(!a.k)a.dir=turn(a.dir,d,dt*7);return}}
while(a.path.length&&dist(a,a.path[0])<.37)a.path.shift()
let p=a.path[0];if(!p)return
let theta=atan2(p.z-a.z,p.x-a.x)
a.dir=turn(a.dir,theta,dt*(a.k?5:10));if(!b)a.tur=turn(a.tur,theta,dt*6)
let speed=a.speed*dt*(blocked[idAt(a.x,a.z)]===1?.37:1)
let dx=cos(theta)*speed,dz=sin(theta)*speed
for(let q of units){if(q===a||q.hp<=0)continue;let d=dist(a,q);if(d>0&&d<a.r+q.r){let push=(a.r+q.r-d)/d*dt*1.28;dx+=(a.x-q.x)*push;dz+=(a.z-q.z)*push}}
let code=blocked[idAt(a.x+dx,a.z+dz)]
if(code===2||code&&a.k){dx=cos(theta)*speed;dz=sin(theta)*speed}
a.x+=dx;a.z+=dz;
if(a.k===1&&(!a.track||dist(a,a.track)>.56)){a.track={x:a.x,z:a.z,a:a.dir};tracks.push(a.track);if(tracks.length>780)tracks.shift()}a.walking=true;a.step+=speed*4.9}
function capture(dt){
for(let f of flags){
let count=[0,0,0];for(let a of units)if(dist(a,f)<5.65)count[a.s]+=a.role==='Scouts'?1.8:a.k===1?1.55:1
let sides=count.filter(n=>n>0).length;f.contested=sides>1
if(sides===1){let side=count.findIndex(n=>n>0)
if(side!==f.owner){
if(f.claim!==side){f.claim=side;f.pressure=0}
f.pressure+=dt*.22*min(2,count[side])
if(f.pressure>=1){f.owner=side;f.pressure=0;notice(teams[side].name+' secured '+f.name);sound('flag',f.x)}}
else f.pressure=0}
else f.pressure=max(0,f.pressure-dt*.1)
if(f.owner>=0&&!f.contested){let t=teams[f.owner];t.score+=dt*(f===hotFlag()?(mission===3?3:2):1);t.budget+=dt*.52}}
}
function reinforce(t){
let slots=[[-7,6],[0,7],[6,6],[9,2],[-9,2]]
for(let [x,z] of slots){let p={x:t.x+x,z:t.z+z};if(canPlace(p.x,p.z,t.s)){let k=t.budget>=28&&random()<.6?1:t.budget>=20&&random()<.53?2:0;t.budget-=types[k].cost;make(t.s,k,p.x,p.z);break}}}
function sim(dt){
elapsed+=dt;fieldTick();operationStep(dt);support=min(100,support+dt*supportRate())
for(let t of teams)if(t.alive){t.budget+=dt*(t.s?[.82,1.06,1.28][level]+.16*min(stage-1,10):income());if(t.s&&elapsed>t.next&&t.budget>=12&&units.filter(u=>u.s===t.s).length<16){reinforce(t);t.next=elapsed+rand(6,10)}}
for(let t of teams)if(t.alive){
t.reload=(t.reload||0)-dt
if(t.reload<=0){
let enemy=units.filter(a=>a.s!==t.s&&dist(a,t)<13).sort((a,b)=>dist(a,t)-dist(b,t))[0]
if(enemy){t.reload=1.88;let j=enemy.x<t.x?-1:1
shells.push({s:t.s,x:enemy.x,z:enemy.z,startX:t.x+5.9*j,startZ:t.z+(t.s?3.8:-3.8),t:.36,dur:.36,power:39,k:1});sound('tank',t.x)}}}
for(let a of units)if(a.hp>0)move(a,dt)
for(let p of shells)if((p.t-=dt)<=0)impact(p)
shells=shells.filter(p=>p.t>0);units=units.filter(a=>a.hp>0)
if(pilot&&pilot.hp<=0)leaveTank('Tank lost • Press T for another tank');if(selected&&selected.hp<=0)selected=null
capture(dt)
let alive=teams.filter(t=>t.alive),winner=alive.find(t=>t.score>=180)
if(!teams[0].alive||winner||alive.length<=1||elapsed>=240){winner=winner||alive.sort((a,b)=>b.score-a.score||b.hp-a.hp)[0];endBattle(winner)}
}


// Detached building parts and armor share a substepped ballistic simulation.
let bodies=[],wrecks=[],embers=[],waves=[],plumes=[],sparks=[],fallen=[],sparksTime=0
let cosmeticSeed=2026
function fxRand(lo=0,hi=1){cosmeticSeed=(Math.imul(cosmeticSeed,1664525)+1013904223)>>>0;return mix(lo,hi,cosmeticSeed/4294967296)}
function removePart(o){
if(o.gone)return
o.gone=true
let mesh=groups[o.k+'s'];mesh.setMatrixAt(o.i,new T.Matrix4().makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true}
function toss(k,c,x,y,z,w,h,d,force=1,ang=fxRand(0,TAU),mass=1){
let v=force*fxRand(2.2,7.1)/sqrt(mass)
let o={k,c,x,y,z,w,h,d,vx:cos(ang)*v,vy:force*fxRand(3.6,10.5)/sqrt(mass),vz:sin(ang)*v,
spin:fxRand(-8,8)/mass,angle:fxRand(0,TAU),roll:0,age:0,restitution:mass>=2?.18:.37}
bodies.push(o);if(bodies.length>360)bodies.shift();return o}
function fracture(o,x,z,power){
removePart(o)
let count=clamp(Math.ceil(o.w*o.d*o.h*.9),1,10)
for(let i=0;i<count;i++){
let u=o.x+o.w*fxRand(-.43,.43),v=o.z+o.d*fxRand(-.43,.43),s=fxRand(.48,1)
toss(i%4?'b':'chip',o.c,u,o.y,v,min(1.3,o.w)*s,min(.66,o.h)*s,min(1.12,o.d)*s,power,atan2(v-z,u-x)+fxRand(-.45,.45),1.35)}}
function ruinBase(t,p){
let loss=1-max(0,t.hp/t.max)
for(let o of architecture[t.s]){
if(o.gone||o.y<height(t.x,t.z)+.18)continue
let distance=hypot(o.x-p.x,o.z-p.z)
if(loss<1&&(distance>1.1+loss*5||o.threshold>loss))continue
if(o.w*o.h*o.d>.37||o.h>1.5)fracture(o,p.x,p.z,1.4)
else removePart(o)}
}
function scar(x,z,r){
if(onBridge(x,z)||height(x,z)<.14)return
let n=360,cx=round((x/SIZE+.5)*n),cz=round((z/SIZE+.5)*n),reach=Math.ceil(r*n/SIZE)+1
for(let j=cz-reach;j<=cz+reach;j++)for(let i=cx-reach;i<=cx+reach;i++){
let id=j*(n+1)+i,px=vert.getX(id),pz=vert.getZ(id),d=hypot(px-x,pz-z)/r
if(d>1||onBridge(px,pz))continue
let displace=-.26*r*(1-smooth(.03,.77,d))+.105*r*exp(-((d-.77)**2)*63)
let y=clamp(vert.getY(id)+displace,max(.09,height(px,pz)-.65),height(px,pz)+.18)
vert.setY(id,y);cp.setY(id,y)}
terrainDirty=true}
let terrainDirty=false,contactDirty=false
function groundDamage(p){
let {x,z,k}=p,r=k===3?4.5:k===2?3.25:1.82
if(floorY(x,z)<.2&&!onBridge(x,z)){splash(x,z,1.4);return}
scar(x,z,r*.56)
for(let tr of forest){
if(tr.fallen||hypot(tr.x-x,tr.z-z)>r*.86)continue
tr.fallen=true;contactDirty=true
for(let item of tr.parts)removePart(item)
let angle=atan2(tr.z-z,tr.x-x)+fxRand(-.33,.33)
fallen.push({...tr,angle,t:0})
if(fallen.length>70)fallen.shift()}
for(let home of hamlet){
if(home.down||hypot(home.x-x,home.z-z)>r+1.2)continue
home.hp-=p.power
if(home.hp<=0){
home.down=true;contactDirty=true
for(let obj of home.parts)fracture(obj,x,z,.86)
embers.push({x:home.x,z:home.z,y:height(home.x,home.z),t:12,rate:0})}}
for(let i=0;i<9;i++){let s=fxRand(.07,.32);toss('chip',i%2?0x775a38:0x4c463b,x,floorY(x,z)+.22,z,s,s*.72,s*.86,r*.37)}
}
function destroyed(b){
if(!b.k||b.base)return
let {x,z,dir}=b,y=floorY(x,z)
wrecks.push({x,y,z,a:dir,k:b.k});if(wrecks.length>44)wrecks.shift()
if(b.k===1){
let part=toss('turret',0x38372c,x,y+1.63,z,1.96,.76,1.68,1.8,dir+PI*.6,3);part.angle=-b.tur
for(let j of [-1,1])toss('b',0x413d32,x,y+1,z,.49,.26,1.45,1.6,dir+j*PI/2)
}else toss('c',slate,x,y+1,z,.39,1.92,.39)
embers.push({x,z,y:y+.65,t:fxRand(9,18),rate:0})}
function splash(x,z,s){
waves.push({x,z,t:0,size:s})
if(s>.7)for(let i=0;i<17;i++)toss('ball',0xb8e0dc,x,.08,z,.108,.2,.11,.7)
}
function physicsFX(dt){if(contactDirty){bakeContact();contactDirty=false}
if(terrainDirty){vert.needsUpdate=cp.needsUpdate=true;landG.computeVertexNormals();terrainDirty=false}
for(let o of bodies){
o.age+=dt
for(let left=dt;left>0&&!o.rest;left-=1/90){
let step=min(1/90,left)
o.vy-=22*step;o.x+=o.vx*step;o.y+=o.vy*step;o.z+=o.vz*step;o.roll+=o.spin*step;o.angle+=o.spin*.52*step
let h=floorY(o.x,o.z)
if(h<0&&o.y<.02){o.age=30;break}
let bottom=(abs(cos(o.roll))*o.h+abs(sin(o.roll))*o.w)*.46
if(o.y<h+bottom&&o.vy<0){
o.y=h+bottom;o.vy=-o.vy*o.restitution;o.vx*=.63;o.vz*=.63;o.spin*=-.54
if(o.vy<.46){o.rest=true;o.roll=round(o.roll/PI)*PI;o.y=h+o.h*.45}}}
if(o.rest)o.y=floorY(o.x,o.z)+o.h*.45;if(o.age<28)dyn(o.k,o.c,o.x,o.y,o.z,o.w,o.h,o.d,o.angle,0,o.roll)}
bodies=bodies.filter(b=>b.age<28)
for(let w of wrecks){
w.y=floorY(w.x,w.z);let a=-w.a
dyn('b',0x34332d,w.x,w.y+.42,w.z,w.k===1?3.1:1.51,.65,1.76,a,.115,.06)
for(let j of [-1,1])dyn('b',coal,w.x-j*sin(w.a)*.86,w.y+.31,w.z+j*cos(w.a)*.86,w.k===1?3.23:1.12,.54,.47,a+j*.12,0,.08)}
for(let t of fallen){
t.t=min(1,t.t+dt*1.36);let r=t.t*t.t*1.5,s=sin(r),c=cos(r),dx=s*cos(t.angle),dz=s*sin(t.angle)
let y=t.y+.16
link(wood,t.x,y,t.z,t.x+t.h*.84*dx,y+t.h*.84*c,t.z+t.h*.84*dz,t.h*.084,'rod')
for(let i=0;i<3;i++){
let d=t.h*(.4+i*.195)
dyn('chip',i===2?0x495d33:0x304332,t.x+d*dx,y+d*c+.18,t.z+d*dz,t.h*.35,t.h*.29,t.h*.36,t.angle)}}
for(let p of embers){
p.t-=dt;p.rate-=dt
if(p.rate<=0&&dt){p.rate=.17;plume(p.x,p.y+.25,p.z,1.66,'soot')}
for(let j=0;j<3;j++){let q=(clock*2.42+j*.34+p.x)%1;q=q<0?q+1:q
let s=min(1,p.t/3)*sin(PI*q);if(s<=0)continue
let x=p.x+.46*sin(j*132+p.z),z=p.z+.38*cos(j*41)
dyn('chip',j%2?0xff8a14:0xf04d18,x,p.y+s*.52,z,s*.49,s*1.03,s*.54,j,0,-.26)
flare(x,p.y+.43,z,2.41*s)}}
embers=embers.filter(p=>p.t>0)
for(let q of waves){q.t+=dt;let r=(.26+q.t*1.53)*q.size;dyn('wake',0xc4e2db,q.x,.047,q.z,r,1,r)}
waves=waves.filter(q=>q.t<.83)
}


// Local body axes: forward, up, sideways. Both arm and leg chains meet at the grip and soles.
const localY=V(0,1,0),along=V()
function link(col,x1,y1,z1,x2,y2,z2,r,kind='limb'){
along.set(x2-x1,y2-y1,z2-z1);let l=along.length()
if(l<.001)return
let o=groups[kind+'m']
if(!o){dyn(kind,col,0,0,0,1,1,1);o=groups[kind+'m'];o.count=0}
let n=o.count++
if(n>=o.instanceMatrix.count)throw Error('Limb capacity')
tmp.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);tmp.quaternion.setFromUnitVectors(localY,along.multiplyScalar(1/l))
tmp.scale.set(r,l+.039,r);tmp.updateMatrix();o.setMatrixAt(n,tmp.matrix);o.setColorAt(n,cc.set(col))}
function infantry(a,dt){
let crew=a.k===2,n=crew?3:Math.ceil(12*a.hp/a.max),kit={c:fatigues[a.s],trim:insignia[a.s]},cs=cos(a.dir),sn=sin(a.dir)
let near=scale>17,detail=scale>27
if(!a.men)a.men=[]
for(let i=0;i<n;i++){
let seed=i*37.61+a.id*79.75,jitter=sin(seed*4.51)
let moving=a.walking&&a.stun<=0,shooting=!!a.last&&!moving&&!crew
let fx=crew?[-1.49,-.77,-1.23][i]:(i%3-1)*.92+.12*jitter
let fz=crew?[-.98,1.26,.2][i]:(floor(i/3)-1.5)*.74+.065*cos(seed)
let tx=a.x+fx*cs-fz*sn,tz=a.z+fx*sn+fz*cs
let man=a.men[i]??={x:tx,z:tz,y:floorY(tx,tz),dir:a.dir,phase:seed,pace:0,stance:0,aim:0}
let dx=tx-man.x,dz=tz-man.z,gap=hypot(dx,dz),s=min(gap*(1-exp(-dt*(10+jitter*1.7))),dt*5.8)
if(gap>.0001){man.x+=dx*s/gap;man.z+=dz*s/gap}
let x=man.x,z=man.z,fy=max(-.33,floorY(x,z)),fording=fy<.18
man.y=mix(man.y,fy,1-exp(-dt*23))
man.pace=mix(man.pace,clamp(s/max(.001,dt)/2.4,0,1),1-exp(-dt*18))
man.phase+=s*(fording?6.5:5.75)
let face=shooting?a.tur:crew&&!moving?atan2(a.z-z,a.x-x):gap>.33?atan2(dz,dx):a.dir
man.dir=turn(man.dir,face+sin(clock*1.63+seed)*.09*(moving||shooting?0:1),dt*11)
let aim=shooting?1:0,low=a.stun>0?1:crew&&!moving?.87:shooting&&i%3!==2&&!fording?.83:0
man.aim=mix(man.aim,aim,1-exp(-dt*12));man.stance=mix(man.stance,low,1-exp(-dt*8))
let pace=man.pace,kneel=man.stance,ang=man.dir,u=cos(ang),v=sin(ang)
let ph=man.phase,sway=.032*sin(ph)*pace,hip=.6-.228*kneel+.038*pace*cos(ph*2)+.009*sin(clock*3.2+seed),base=man.y
let kick=shooting?max(0,1-abs(.151-a.flash-(i%3)*.041)/.046):0
let lean=pace*.14+.085*kneel-.073*kick,twist=.09*sin(ph)*pace-.24*man.aim
function shape(k,c,l,y,b,w,h,d,r=0,tw=0){dyn(k,c,x+u*l-v*b,base+y,z+v*l+u*b,w,h,d,-ang+tw,0,r)}
function limb(c,l,h,b,L,H,B,r,k){link(c,x+u*l-v*b,base+h,z+v*l+u*b,x+u*L-v*B,base+H,z+v*L+u*B,r,k)}
for(let j of [-1,1]){
let q=sin(ph)*j,up=max(0,-cos(ph)*j),foot=q*.236*pace+j*(.065+.138*kneel),side=.089*j
let sole=.086+.152*pace*up+clamp(floorY(x+u*foot-v*side,z+v*foot+u*side)-fy,-.065,.103)
let h=hip-sole,reach=hypot(h,foot),bend=sqrt(max(.0008,.272**2-(reach*.5)**2))
let kx=foot*.5+h*bend/max(.01,reach),ky=(hip+sole)/2+foot*bend/max(.01,reach)
limb(kit.c,0,hip,side,kx,ky,side,.147)
limb(0x414739,kx,ky,side,foot,sole,side,.119)
shape('b',coal,foot+.046,sole-.016,side,.197,.116,.123,-up*pace*.24)
if(near)shape('ball',0x514f39,kx+.044,ky,side,.156,.147,.14)}
let chest=hip+.244,head=hip+.518-.056*kneel
shape('cone',kit.c,lean*.57,chest-.04,sway,.36,.476,.424,-lean*1.9,twist)
shape('b',0x3e4734,lean*.37,hip+.036,sway,.32,.094,.397,-lean)
shape('b',0x50563d,lean*.51-.186,chest+.03,sway,.21,.36,.342,-lean*1.8,twist)
shape('ball',i%4===2?0x965f45:0xc88a60,lean+.022,head,sway,.216,.256,.209,-.08)
shape('ball',kit.c,lean,head+.082,sway,.286,.182,.276,-.06)
shape('wheel',kit.c,lean+.014,head+.058,sway,.301,.036,.287,-.091)
if(a.role==='Medics'){
 shape('b',ivory,lean*.51-.317,chest+.04,sway,.04,.21,.065)
 shape('b',ivory,lean*.51-.317,chest+.04,sway,.04,.06,.22)}
if(a.role==='Hunters')shape('rod',iron,lean,chest+.185,sway-.19,.115,.81,.115,1.44)
if(near){
shape('b',0x282f2c,lean+.118,head+.019,sway,.039,.067,.201)
shape('b',kit.trim,lean-.138,head+.082,sway,.024,.042,.097)
shape('b',0x716b45,lean*.51-.274,chest+.034,sway,.066,.23,.28,-lean*1.8)
if(detail){
shape('ball',0x514736,lean+.053,head-.057,sway,.166,.138,.184)
shape('b',0x3c3d30,lean-.026,head-.132,sway,.17,.103,.188)
for(let j of [-1,1]){
shape('b',kit.trim,lean,chest+.093,sway+j*.247,.111,.073,.038,-lean)
shape('b',0x635e47,lean*.47,chest+.084,sway+j*.141,.34,.064,.047,-lean)
shape('b',0x444537,lean*.44-.219,chest-.022,sway+j*.172,.14,.17,.075)
}}
if(detail)for(let j of [-1,1]){shape('b',0x756848,.15+lean*.45,hip+.16,sway+j*.082,.122,.173,.14);shape('ball',slate,lean-.02,head,sway+j*.107,.096,.113,.055)}}
let reload=crew&&!moving?.5+.5*cos(a.cd*TAU/4.35+i):0
let gunAngle=crew?-.72:mix(-.64+.12*sin(ph)*pace,.03+.105*kick,man.aim)
let shoulderX=lean+.005,shoulderY=chest+.123,stock=shoulderX-.032-.069*kick,stockY=shoulderY-.032
for(let j of [-1,1]){
let l=j===1?.215:.45
let palm=crew?.21+reload*.17:stock+cos(gunAngle)*l
let palmY=crew?chest-.106+reload*.23:stockY+sin(gunAngle)*l
let palmZ=crew?j*.125:.112,elbow=.06+lean-.065*j-pace*.06*j*qsin(ph),elbowY=chest-.097+.04*man.aim
limb(kit.c,shoulderX,shoulderY,sway+j*.19,elbow,elbowY,j*.263,.127)
limb(kit.c,elbow,elbowY,j*.263,palm,palmY,palmZ,.106)
if(near)shape('ball',coal,palm,palmY,palmZ,.131,.136,.12)}
if(!crew){
let muzzle=stock+.787*cos(gunAngle),my=stockY+.787*sin(gunAngle)
limb(coal,stock,stockY,.112,muzzle,my,.112,.048,'rod')
if(near){shape('b',slate,stock+.266*cos(gunAngle),stockY+.266*sin(gunAngle),.112,.342,.089,.067,gunAngle)
shape('b',coal,stock+.31*cos(gunAngle),stockY+.31*sin(gunAngle)-.086,.112,.092,.164,.069,gunAngle)}
if(kick>.18&&(i+a.id)%2===0)flare(x+u*muzzle-v*.112,base+my,z+v*muzzle+u*.112,1.32*kick)}
}
}
function qsin(a){return sin(a)}


// Wind, smoke and ground contact effects. Cosmetic randomness never changes combat rolls.
let mistMap=tex(192,192,(c,w,h)=>{
let img=c.createImageData(w,h)
for(let i=0;i<w;i++)for(let j=0;j<h;j++){
let n=noise(i/32,j/32)*.42+noise(i/14,j/14)*.25+noise(i/5,j/5)*.12
let d=hypot(i-w*.5,j-h*.5)/(w*.5),id=(j*w+i)*4
let l=clamp(1-j/h*.46+n,.26,1)
img.data[id]=img.data[id+1]=img.data[id+2]=255*l;img.data[id+3]=255*smooth(.98,.12,d-n*.46)*(1-smooth(.87,1,d))}
c.putImageData(img,0,0)})
let puffG=new T.PlaneGeometry(1,1),puffAlpha=new T.InstancedBufferAttribute(new Float32Array(400),1)
puffG.setAttribute('density',puffAlpha)
let puffMat=new T.MeshBasicMaterial({map:mistMap,transparent:true,depthWrite:false})
puffMat.onBeforeCompile=s=>{
s.vertexShader='attribute float density; varying float fade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfade=density;')
s.fragmentShader='varying float fade;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=fade;')}
let cloud=new T.InstancedMesh(puffG,puffMat,400);cloud.frustumCulled=false;cloud.renderOrder=5;cloud.count=0;scene.add(cloud)
function plume(x,y,z,r,kind='dust',dx=0,dz=0){
let smoke=kind==='soot',fire=kind==='blast'
plumes.push({x,y,z,r,kind,t:0,age:fxRand(.78,1.46)*(smoke?3.22:fire?1.84:1.17),dx,dz,angle:fxRand(-3,3),color:smoke?0x504a45:fire?0x988571:0xe7c795})
if(plumes.length>360)plumes.shift()}
function vehicleFX(a,dt){
if(!dt)return
a.puff=(a.puff||0)-dt
if(a.puff<0&&a.walking){
a.puff=a.k===1?.13:.32
let x=a.x-cos(a.dir)*1.28,z=a.z-sin(a.dir)*1.28,y=floorY(x,z)
if(y<.16){splash(x,z,.66);return}
if(onBridge(x,z))return
for(let j of [-1,1])plume(x-sin(a.dir)*j*.75,y+.33,z+cos(a.dir)*j*.75,a.k===1?1.43:.76)}
if(a.k&&a.hp/a.max<.38&&clock>(a.leak||0)){a.leak=clock+.24;plume(a.x,a.y||floorY(a.x,a.z)+1.2,a.z,.81,'soot')}}
function atmosphere(dt){
cloud.count=0;let k=0
for(let p of plumes){
p.t+=dt;let u=p.t/p.age;if(u>=1)continue
let soot=p.kind==='soot',fire=p.kind==='blast'
p.x+=dt*(p.dx+u*(1.35+sin(clock*.33)*.46));p.z+=dt*(p.dz+.36*u);p.y+=dt*(soot?1.47:fire?1.08:.42)
p.dx*=exp(-dt*2);p.dz*=exp(-dt*2)
let s=p.r*(.54+sqrt(u)*2.26)
tmp.position.set(p.x,p.y,p.z);tmp.rotation.set(tilt-PI/2,0,p.angle+u*1.27,'XYZ');tmp.scale.set(s,s,1);tmp.updateMatrix()
cloud.setMatrixAt(k,tmp.matrix);cloud.setColorAt(k,cc.set(p.color));puffAlpha.setX(k,(1-u)**1.4*(soot?.84:fire?.89:.48));k++}
plumes=plumes.filter(p=>p.t<p.age)
cloud.count=k;cloud.instanceMatrix.needsUpdate=true;puffAlpha.needsUpdate=true;if(cloud.instanceColor)cloud.instanceColor.needsUpdate=true
weatherTime.value=clock
}
let weatherTime={value:0}
let weatherTex=tex(256,256,(ctx,w,h)=>{
let img=ctx.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let q=4*(i+j*w),l=clamp(.5+noise(i*.028,j*.028)*.85+noise(i*.08,j*.08)*.32+noise(i*.22,j*.22)*.12,0,1)
img.data[q]=img.data[q+1]=img.data[q+2]=255*l;img.data[q+3]=255}ctx.putImageData(img,0,0)})
weatherTex.colorSpace=T.NoColorSpace;weatherTex.wrapS=weatherTex.wrapT=T.MirroredRepeatWrapping
land.material.onBeforeCompile=s=>{
s.uniforms.weatherTime=weatherTime;s.uniforms.weatherMap={value:weatherTex};s.uniforms.winter=winter
s.fragmentShader='uniform float weatherTime;uniform sampler2D weatherMap;uniform float winter;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
float cover=texture2D(weatherMap,vMapUv*.84+vec2(-.006,.0028)*weatherTime).r;
float patchiness=texture2D(weatherMap,vMapUv*11.).r;
outgoingLight*=mix(1.05,.69,smoothstep(.37,.76,cover))*(.92+patchiness*.155);
float mask=smoothstep(.11,.64,patchiness+.16*cover);
outgoingLight=mix(outgoingLight,vec3(.71,.79,.9)*(.74+patchiness*.34)*clamp(length(outgoingLight)*1.57,.33,1.),winter*(.33+.61*mask));
#include <opaque_fragment>`)}
water.material.onBeforeCompile=s=>{
s.uniforms.weatherTime=weatherTime
s.fragmentShader='uniform float weatherTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
vec2 rip=vMapUv*vec2(64.,81.);
rip+=vec2(13.,39.)*texture2D(map,vMapUv*.48+vec2(weatherTime*.008,0.)).r;
float sparkle=sin(rip.y*2.2+sin(rip.x+weatherTime)*2.+weatherTime*1.9)*cos(rip.x*.72-rip.y*.45+weatherTime);
outgoingLight+=vec3(.41,.47,.46)*smoothstep(.903,1.,sparkle);
#include <opaque_fragment>`)}
// Finer branches and forest floor shadows
for(let tr of forest){
if(tr.h<2.05||tr.y>3||abs(tr.x)>42||abs(tr.z)>26)continue
recording=tr
for(let j=0;j<7;j++){
let a=j*2.4+tr.x,h=tr.h*(.33+j*.055),d=tr.h*(.163-.013*j)
put('fir',j<3?0x2c4736:0x466648,tr.x+cos(a)*d,tr.y+h,tr.z+sin(a)*d,tr.h*.196,tr.h*.26,tr.h*.18,-a,0,-.34)}
recording=null}



// A separate road mask keeps soil in the wheel ruts independently of the seasonal tint.
const lanes=tex(1024,1024,(g,w)=>{
 g.fillStyle='#000';g.fillRect(0,0,w,w);g.translate(w/2,w/2);g.scale(w/SIZE,w/SIZE)
 g.lineJoin=g.lineCap='round'
 for(let {path,width} of roads){
 g.beginPath();path.forEach(([x,z])=>g.lineTo(x,z))
 for(let [size,color] of [[1.3,'#444'],[1.07,'#aaa'],[.94,'#fff'],[.32,'#ccc']]){
 g.lineWidth=size*width;g.strokeStyle=color;g.stroke()}}
})
lanes.colorSpace=T.NoColorSpace
const lightLand=land.material.onBeforeCompile
land.material.onBeforeCompile=s=>{
 lightLand(s)
 for(let [k,value] of Object.entries({sod,trail,lanes}))s.uniforms[k]={value}
 s.fragmentShader='uniform sampler2D sod,trail,lanes;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 p=vMapUv*144.;
 vec3 pasture=texture2D(sod,p*.19).rgb;
 vec3 fine=texture2D(sod,mat2(.76,.65,-.65,.76)*p*.41).rgb;
 vec3 dirt=texture2D(trail,p*.32).rgb;
 float lane=texture2D(lanes,vMapUv+(pasture.rg-.4)*.0024).r;
 float exposed=smoothstep(.47,.69,texture2D(weatherMap,p*.053).r+.22*(fine.r-.4));
 float soil=max(lane,exposed*.69);
 vec3 grain=mix((pasture*.66+fine*.34)*vec3(2.64,2.82,4.2),dirt*vec3(1.84,2.13,2.59),soil);
 diffuseColor.rgb*=clamp(grain*grain*.87,.21,1.83)*vec3(.83,.9,.94);
 `).replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 float relief=dot(grain,vec3(.24,.53,.23));
 normal=normalize(normal+vec3(-dFdx(relief),-dFdy(relief),0.)*.42);
 `)
}

// Contact shading is layered over the control map so it stays attached to the terrain.
function shadePosition(c,x,z,w,d,a,strength){
c.save();c.translate(x,z);c.rotate(a);c.scale(w,d)
let shadow=c.createRadialGradient(0,0,.06,0,0,1)
shadow.addColorStop(0,'rgba(24,20,15,'+strength+')');shadow.addColorStop(.6,'rgba(28,25,21,'+strength*.52+')');shadow.addColorStop(1,'rgba(28,25,21,0)')
c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore()}
const contactBase=document.createElement('canvas');contactBase.width=contactBase.height=1024
function bakeContact(){
let c=contactBase.getContext('2d'),k=1024/SIZE
c.setTransform(k,0,0,k,512,512);c.clearRect(-72,-72,144,144)
for(let tr of forest)if(!tr.fallen)shadePosition(c,tr.x,tr.z,tr.h*.42,tr.h*.42,0,.55)
for(let v of hamlet)if(!v.down)shadePosition(c,v.x,v.z,2.57,3.25,0,.67)
for(let b of teams)shadePosition(c,b.x,b.z,10,7,0,.64)
for(let x of crossings)shadePosition(c,x,river(x),4,6,0,.59)
}
bakeContact()
function contacts(c){
c.save();c.resetTransform();c.drawImage(contactBase,0,0);c.restore()
for(let w of wrecks)shadePosition(c,w.x,w.z,2.9,1.9,w.a,.8)
}
let focusUnit=null,focusClock=0,following=false,climate=0
let climateNames=['Daylight','Sunset','Snow']
const winter={value:0}
let snowGeo=new T.BufferGeometry(),flakes=Float32Array.from({length:5400},()=>fxRand())
snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
let snowfall=new T.Points(snowGeo,new T.ShaderMaterial({
transparent:true,depthWrite:false,uniforms:{time:weatherTime},
vertexShader:`uniform float time;
void main(){
vec3 p=position;
p.x=mod(p.x*116.+time*1.34,116.)-58.+sin(p.z*10.+time)*.7;
p.y=mod(p.y*26.-time*(2.1+position.x*.8),26.)-.4;
p.z=p.z*92.-50.;
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
gl_PointSize=1.3+2.*position.y;
}`,fragmentShader:`void main(){gl_FragColor=vec4(1.,1.,1.,.73*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`}))
snowfall.frustumCulled=false;snowfall.visible=false
scene.add(snowfall)
const frostTrees=[]
for(let t of forest)if(t.y<4&&t.h>1.85)for(let p of t.parts)if(p.k==='fir'&&p.y>t.y+t.h*.48)frostTrees.push(p)
function season(i){
climate=i
winter.value=i===2?1:0;snowfall.visible=i===2
$('weather').textContent=climateNames[i]
sun.color.set([0xffedc9,0xffac66,0xfff3e3][i])
sun.intensity=[2.38,2.74,1.95][i];hemi.intensity=[1.61,1.32,1.86][i]
hemi.color.set([0xe4f5ff,0xbdcafa,0xd1e5ff][i]);hemi.groundColor.set([0xb99376,0x946363,0xadbed4][i])
sun.position.set(-54,[67,32,54][i],-32);scene.fog.color.set([0xe8dfce,0xf2b88b,0xdde7ef][i])
scene.fog.near=[133,124,121][i]
for(let p of frostTrees)groups.firs.setColorAt(p.i,cc.set(i===2?0xcddedf:p.c))
groups.firs.instanceColor.needsUpdate=true
water.material.color.set([0xffffff,0xffce9f,0xb3dcf5][i])
}
$('weather').onclick=()=>season((climate+1)%3)
function follow(on){
following=on;focusUnit=null;focusClock=0
$('watch').classList.toggle('on',on);$('watch').setAttribute('aria-pressed',String(on))
if(!on)return
notice('Field camera • V or pan to exit')
}
function track(dt){
if(!following)return
focusClock-=dt
if(!focusUnit||focusUnit.hp<=0||focusClock<0){
focusClock=8
let best=-999,chosen
for(let a of units){
let rating=(a.last?6:0)+(a.s===0?3:0)+(a.walking?1:0)+(a.k===1?.5:0)-(a===focusUnit?4:0)-.05*abs(a.z)
if(rating>best){chosen=a;best=rating}}
focusUnit=chosen}
if(!focusUnit)return
let a=focusUnit,b=a.last&&a.last.hp>0?a.last:a
let f=1-exp(-dt*2.55)
camX=mix(camX,mix(a.x,b.x,.33),f);camZ=mix(camZ,mix(a.z,b.z,.33)-2.1,f)
tilt=mix(tilt,.46,f);zoom=mix(zoom,W>H?4.32:2.85,f)}
$('watch').onclick=()=>{if(following)$('home').click();else follow(true)}


const additive=new T.MeshBasicMaterial({color:0xffde80,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
const glareTex=tex(96,96,c=>{let grad=c.createRadialGradient(48,48,1,48,48,47);grad.addColorStop(0,'#ffffff');grad.addColorStop(.25,'#ffe4a0dd');grad.addColorStop(1,'#ed692000');c.fillStyle=grad;c.fillRect(0,0,96,96)})
let halos=[],flareIndex=0
function flare(x,y,z,size){let o=halos[flareIndex++];if(!o){o=new T.Sprite(new T.SpriteMaterial({map:glareTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(o);halos.push(o)}
o.position.set(x,y,z);o.scale.setScalar(size);o.visible=true}
function explosion(x,z,size,heavy){
sound('blast',x);shake=max(shake,size*.35)
let y=floorY(x,z)
for(let i=0;i<(heavy?9:5);i++){
let d=i*2.4,v=fxRand(.64,4)
plume(x+cos(d)*.32,y+.31,z+sin(d)*.32,fxRand(1.15,2.35)*size,'blast',cos(d)*v,sin(d)*v)}
for(let j=0;j<14;j++){
let a=fxRand(0,TAU),s=fxRand(1,6)*size,t=fxRand(.21,.69)
particles.push({x,y:y+.55,z,dx:s*cos(a),dz:s*sin(a),dy:fxRand(2,6)*size,t,l:t,size:fxRand(.65,1.25)*size,f:true,angle:a})}
if(y<=0)return
craters.push({x,z,r:size*rand(.77,1.46)});if(craters.length>96)craters.shift()}
function effects(dt){
for(let p of particles){
p.t-=dt;if(p.t<0)continue
let u=1-p.t/p.l
p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=p.dy*dt
if(p.f){p.dy-=17*dt;let s=.19*p.size*(1-u);dyn('chip',0xf28b32,p.x,p.y,p.z,s*2,s,s,p.angle,u*8);if(u<.47)flare(p.x,p.y,p.z,p.size*1.34)}
else{p.dx=mix(p.dx,1.5,dt*3);p.dz*=1-dt*4;p.dy=mix(p.dy,.94,dt*4)
let s=p.size*(.68+u*2.85)*min(1,(1-u)*1.26)
dyn('r',u<.09?0xffba52:u<.23?0x5f5044:u<.49?0x706960:0x958e82,p.x,p.y,p.z,s,s*1.08,s,p.angle,u*3)}}
particles=particles.filter(p=>p.t>0).slice(-680)
for(let p of shells){if(p.t>p.dur)continue;let u=1-p.t/p.dur,x=mix(p.startX,p.x,u),z=mix(p.startZ,p.z,u),y=mix(floorY(p.startX,p.startZ)+1.34,floorY(p.x,p.z)+.34,u)+sin(PI*u)*(p.k===2?8:p.k===3?15:.48)
if(p.k===3)y+=12*(1-u)
let angle=atan2(p.z-p.startZ,p.x-p.startX)
dyn('b',0xffda87,x,y,z,p.k?1.14:.65,.086,.09,-angle,0,p.k>=2?Math.cos(u*PI)*.88:0);flare(x,y,z,p.k?1.14:.56)}
for(let t of teams)if((!t.alive||t.hp<t.max*.45)&&dt&&clock>(t.smoke||0)){
t.smoke=clock+.13;plume(t.x+sin(clock*7),height(t.x,t.z)+1.52,t.z+cos(clock*7),2.4,'soot')}}
function drawUnit(a,dt){
vehicleFX(a,dt)
let {x,z,k,dir}=a,t=teams[a.s],base=a.model?models[a.model].color:fatigues[a.s],light=insignia[a.s],h=floorY(x,z),cs=cos(dir),sn=sin(dir),ca=cos(a.tur),sa=sin(a.tur)
let kick=a.flash*1.7
let rise=k?clamp((floorY(x+cs,z+sn)-floorY(x-cs,z-sn))*.5,-.24,.24):0
let bank=k?clamp((floorY(x-sn,z+cs)-floorY(x+sn,z-cs))*.5,-.21,.21):0
let suspension=a.walking?.043*sin(a.step*2.8):0
if(k===1){h+=suspension;x-=kick*ca*.25;z-=kick*sa*.25}
function part(key,c,dx,dy,dz,w,ht,d,rot=0,pitch=0,roll=0){
dyn(key,c,x+cs*dx-sn*dz,h+dy+dx*rise+dz*bank,z+sn*dx+cs*dz,w,ht,d,-dir+rot,pitch-bank,roll+rise)}
if(k===1){
for(let j of [-1,1]){
if(scale>19){
for(let m=0;m<22;m++){
let dx=((m+(a===pilot&&drive.v<0?-1:1)*a.step*1.9%22+22)%22)*.147-1.55
part('b',0x44433b,dx,.104,j*.88,.123,.114,.53)}
for(let m=-2;m<=2;m++){
part('b',0x444536,m*.59,.75,j*1.201,.48,.062,.035)
part('b',iron,m*.59,.965,j*1.2,.14,.053,.033)}
part('b',light,.014,.84,j*1.205,.32,.25,.03)}
part('b',coal,0,.48,j*.8,3.22,.75,.54)
part('b',base,0,.91,j*.86,3.48,.17,.57)
for(let l=-2;l<=2;l++){
let r=a.step*.86
part('wheel',slate,l*.64,.44,j*1.076,.636,.12,.636,0,PI/2,r)
part('wheel',iron,l*.64,.44,j*1.15,.372,.09,.372,0,PI/2)
if(zoom>1.18)part('b',coal,l*.64,.44,j*1.2,.29,.08,.045,0,0,r)}
for(let i=0;i<6;i++)part('b',iron,-1.41+i*.56,.81,j*1.08,.066,.18,.14)
part('b',light,1.61,1,j*.58,.17,.18,.24)
part('b',slate,-1.58,1.17,j*.52,.26,.26,.73)}
for(let j of [-1,1]){
part('b',coal,-1.46,.62,j*.64,.29,.24,.35)
part('b',0xeec06e,1.69,1.02,j*.6,.15,.11,.18)
for(let i=0;i<5;i++)part('b',base,i*.6-1.15,.81,j*1.134,.54,.46,.11)}
part('b',base,0,.97,0,3.12,.55,1.71)
part('b',base,1.48,.92,0,.63,.54,1.72,0,0,-.48)
for(let i=0;i<4;i++)part('b',coal,-1.38+i*.113,1.26,0,.061,.04,1.15)
part('c',coal,0,1.31,0,1.57,.2,1.57)
function turret(key,c,dx,dy,dz,w,ht,d,rot=0){dyn(key,c,x+ca*dx-sa*dz,h+dy,z+sa*dx+ca*dz,w,ht,d,-a.tur,0,rot)}
turret('turret',base,-.09,1.64,0,a.model===1?1.78:2.12,a.model===2?.83:.66,a.model===1?1.55:1.94)
if(a.model>=2)for(let j of [-1,1]){
 turret('b',base,.26,1.68,j*.76,1.15,.43,.42)
 for(let n=-2;n<=2;n++)part('b',base,n*.58,.72,j*1.22,.55,.48,.14)}
if(a.model===3){
 turret('b',slate,-.68,2.18,0,.49,.3,.72)
 turret('b',0x92d3ca,-.42,2.19,0,.03,.18,.5)
 turret('b',light,-.92,1.99,0,.15,.07,1.3)}
if(a.model===1)turret('c',coal,-.72,2.48,-.28,.04,1.55,.04,-.12)
turret('c',slate,-.31,2,.16,.73,.11,.73);turret('c',base,-.31,2.08,.16,.55,.08,.55)
if(scale>17){
for(let j of [-1,1]){
turret('b',base,-.63,1.68,j*.77,.85,.38,.35)
for(let m=0;m<4;m++)turret('c',slate,.19+m*.13,1.79,j*.81,.088,.28,.088,-.59)
turret('b',iron,-.73,1.89,j*.75,.055,.044,.36)}
turret('b',base,-.99,1.65,0,.42,.45,1.36)
turret('b',coal,-.21,2.21,-.47,.48,.152,.12)
turret('c',coal,.37,2.24,-.47,.054,.82,.054,PI/2)
turret('c',coal,3.17-kick*1.7,1.69,0,.202,.015,.202,PI/2)}
turret('b',light,.37,1.992,0,.185,.04,1.28)
turret('b',slate,-.37,2.14,-.47,.82,.15,.21)
turret('c',coal,-.76,2.34,.28,.04,1.26,.04,.09)
turret('b',iron,.88,1.66,0,.58,.42,.46)
turret('c',slate,1.92-kick*1.7,1.69,0,a.model===2?.31:.21,2.24,.21,PI/2)
turret('c',iron,2.94-kick*1.7,1.69,0,.29,.44,.29,PI/2)
if(kick>0&&clock>(a.lastSmoke||0)){a.lastSmoke=clock+.31;plume(x+ca*3,h+1.65,z+sa*3,1.08,'blast',ca*2,sa*2)}
if(kick>0)flare(x+ca*3.3,h+1.69,z+sa*3.3,3.5)
}else{
if(k===2){
for(let j of [-1,1]){part('wheel',coal,0,.48,j*.74,.95,.29,.95,0,PI/2);part('wheel',iron,0,.48,j*.91,.6,.07,.6,0,PI/2)
part('b',iron,-.73,.36,j*.52,1.95,.16,.14,0,0,.28)}
part('b',base,0,.77,0,1.34,.32,1.37);part('b',base,.58,1.13,0,.13,.92,1.56)
if(a.role==='Salvo')for(let j of [-1,1])dyn('c',iron,x+ca*.56-sa*j*.48,h+1.46,z+sa*.56+ca*j*.48,.34,2.28,.34,-a.tur,0,-.62)
dyn('c',slate,x+ca*.56,h+1.46,z+sa*.56,.53,2.45,.53,-a.tur,0,-.62)
dyn('c',iron,x+ca*1.17,h+2.33,z+sa*1.17,.64,.27,.64,-a.tur,0,-.62)
if(kick)flare(x+ca*1.25,h+2.57,z+sa*1.25,2.5)}
infantry(a,dt)}}
function banner(f,i){
let h=floorY(f.x,f.z),c=f.owner<0?ivory:teams[f.owner].c
let x=f.x-2.5
dyn('b',slate,x,h+.31,f.z,.85,.65,.85)
dyn('c',coal,x,h+2.52,f.z,.112,5,.112)
for(let n=0;n<7;n++)dyn('b',c,x+.13+n*.265,h+4.19+.061*sin(n-clock*5),f.z+.18*sin(clock*4-n*.76),.29,1.12,.099,cos(clock*4-n*.76)*.52)
}
let territoryTime=0
const gridW=105,gridH=69,coarse=new Float32Array(gridW*gridH*3),tints=[[23,147,78],[222,57,36],[247,167,35]],glows=[[81,255,165],[255,99,70],[255,218,93]]
const mapPixels=paint.createImageData(832,544),rgba=mapPixels.data
let zoneCache=new Uint8Array(832*544)
function territory(){
let c=paint,k=1024/SIZE
let influence=teams.map((t,s)=>[...units.filter(u=>u.s===s).map(u=>[u.x,u.z,1]),...flags.filter(f=>f.owner===s).map(f=>[f.x,f.z,.65]),[t.x,t.z,.55]])
for(let j=0;j<gridH;j++)for(let i=0;i<gridW;i++){
let x=(i*8-416)/k,z=(j*8-272)/k
for(let s=0;s<3;s++){let best=20000
if(teams[s].alive)for(let p of influence[s]){let d=((x-p[0])**2+(z-p[1])**2)*p[2];if(d<best)best=d}
coarse[(j*gridW+i)*3+s]=sqrt(best)}}
let line=new Float32Array(3)
for(let j=0;j<544;j++)for(let i=0;i<832;i++){
let idx=((j>>3)*gridW+(i>>3))*3,dx=(i%8)/8,dz=(j%8)/8,ii=j*832+i,id=ii*4
for(let s=0;s<3;s++,idx++){
let q=idx+gridW*3;line[s]=mix(mix(coarse[idx],coarse[idx+3],dx),mix(coarse[q],coarse[q+3],dx),dz)}
let a=line[0]<line[1]?0:1;if(line[2]<line[a])a=2
let diff=min(line[(a+1)%3],line[(a+2)%3])-line[a],edge=exp(-diff*diff*2.3),fade=clamp(min(i,j,831-i,543-j)*.015,0,1)
let l=tints[a],m=glows[a];zoneCache[ii]=a
rgba[id]=mix(l[0],m[0],edge);rgba[id+1]=mix(l[1],m[1],edge);rgba[id+2]=mix(l[2],m[2],edge);rgba[id+3]=(pilot||following||hide?0:26+169*edge)*fade}
c.putImageData(mapPixels,96,240)
c.setTransform(k,0,0,k,512,512);contacts(c)
for(let a of craters){
let grad=c.createRadialGradient(a.x,a.z,0,a.x,a.z,a.r);grad.addColorStop(0,'#231e17d4');grad.addColorStop(.62,'#513f3299');grad.addColorStop(1,'#44372a00');c.fillStyle=grad;c.fillRect(a.x-a.r,a.z-a.r,a.r*2,a.r*2)}
for(let mark of tracks){c.fillStyle='#45331a45';c.save();c.translate(mark.x,mark.z);c.rotate(mark.a);for(let s of [-1,1])c.fillRect(-.31,s*.8-.2,.61,.41);c.restore()}
stain.needsUpdate=true}
const tracks=[]
function inTerritory(x,z){return zoneCache[round(z*1024/SIZE+272)*832+round(x*1024/SIZE+416)]===0}


// All timers use match time so pause and half speed also apply to the cannon.
const gun={ammo:6,next:0,reload:0,chain:0,best:0,hits:0,shots:0,bonus:false,held:null,marks:[],rally:0}
function hotFlag(){return flags[[1,2,0][Math.floor(elapsed/24)%3]]}
function rally(){
 if(!playing||finished||elapsed<gun.rally)return
 const f=hotFlag(),party=units.filter(a=>!a.s&&a.hp>0&&a!==pilot).sort((a,b)=>dist(a,f)-dist(b,f)).slice(0,3)
 if(!party.length)return notice('Deploy a squad first')
 party.forEach((a,i)=>{assign(a,{x:f.x+(i-1)*1.44,z:f.z+(a.k===2?6:1)});a.armor=max(a.armor,5)})
 gun.rally=elapsed+15;orderMark={...f,t:clock+2};sound('flag',f.x)
 notice(party.length+' to '+f.name+'  •  5s armor boost')
}
function fireGun(p){
 if(!playing||paused||finished||mode!==6||elapsed<gun.next||!gun.ammo||abs(p.x)>41||abs(p.z)>23)return
 const charged=gun.bonus
 gun.bonus=false;gun.shots++;gun.ammo--;gun.next=elapsed+.38
 if(!gun.ammo)gun.reload=elapsed+5
 let t=.31
 shells.push({s:0,k:charged?2:1,power:charged?107:47,x:p.x,z:p.z,startX:0,startZ:18,t,dur:t,gun:true})
 sound('tank',0)
}
function gunHit(p,hit){
 gun.chain=hit?gun.chain+1:0
 if(hit){gun.hits++;gun.best=max(gun.best,gun.chain);sound('place',p.x)}
 let reward=hit&&gun.chain%3===0
 if(reward){gun.bonus=true;teams[0].budget+=6;sound('flag',p.x)}
 gun.marks.push({x:p.x,z:p.z,t:elapsed,text:reward?'POWER SHELL  +6 SUPPLY':hit?'HIT  ×'+gun.chain:'MISS',color:reward?'#ffcf66':hit?'#a7ffd8':'#ffd1c4'})
}
function fieldTick(){
 if(!gun.ammo&&elapsed>=gun.reload){gun.ammo=6;sound('place')}
 if(gun.held&&mode===6)fireGun(groundAt(gun.held.x,gun.held.y))
 gun.marks=gun.marks.filter(m=>elapsed-m.t<1.04)
}
function fieldHUD(){
garageBadge()
 $('command').hidden=hide||finished
 $('cannon').hidden=$('objective').hidden=$('rally').hidden=!playing||!!pilot
 $('mission').hidden=playing
 $('backup').hidden=!pilot
 if(pilot)$('backup').textContent='B Armor · 28\n'+floor(teams[0].budget)+'  +'+flow().toFixed(1)+'/s'
 $('pauseDrive').textContent=paused?'Resume':'Pause'
 $('cockpit').hidden=!pilot||hide||finished
 if(!playing)return
 let remaining=Math.ceil(24-elapsed%24)
 $('objective').textContent=hotFlag().name+(mission===3?' ×3 · ':' ×2 · ')+remaining+'s'
 $('rally').textContent=gun.rally>elapsed?'Rally '+Math.ceil(gun.rally-elapsed)+'s':'Q  Rally'
 $('rally').disabled=gun.rally>elapsed
 $('cannon').classList.toggle('on',mode===6)
 $('rounds').textContent=gun.ammo?(gun.bonus?'POWER ': ' ')+gun.ammo+'/6':'Load '+Math.ceil(gun.reload-elapsed)+'s'
}
function fieldOverlay(){
 if(!playing)return
 ring(hotFlag(),5.65,'#ffd370')
 for(let m of gun.marks){
 let p=screen(m.x,floorY(m.x,m.z)+2.3,m.z)
 p.y-=38*(elapsed-m.t);label(p,m.text,m.color)}
 if(mode===6&&mouse){
 const c=!gun.ammo?'#ff9983':gun.bonus?'#ffd05a':'#fff6cc'
 ring(mouse,gun.bonus?4.1:2.65,c,true)
 let p=screen(mouse.x,mouse.y,mouse.z)
 g.fillStyle=c;g.fillRect(p.x-6,p.y-1,12,2);g.fillRect(p.x-1,p.y-6,2,12)
 for(let i=0;i<6;i++){g.fillStyle=i<gun.ammo?c:'#202722';g.fillRect(p.x-17+6*i,p.y+16,4,8)}
 }
}
$('cannon').onclick=()=>{if(playing)chooseTool(mode===6?3:6)}
$('rally').onclick=rally
addEventListener('blur',()=>gun.held=null)


const mapCam=cam,chase=new T.PerspectiveCamera(57,1,.12,200)
let pilot=null,drive={},motor=null
function stopInput(){
 gun.held=null;drag=null;pointers.clear()
 for(const k in keys)keys[k]=false
 drive.trigger=false;drive.tap=0;drive.stick=null;drive.joy=null
}
function motorSound(){
 if(!pilot||muted||paused||finished||!audio){if(motor){motor.g.gain.cancelScheduledValues(audio.currentTime);motor.g.gain.value=0}return}
 if(!motor){
 let osc=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter()
 osc.type='sawtooth';f.frequency.value=132;osc.connect(f);f.connect(g);g.connect(audio.destination);osc.start()
 motor={osc,g}}
 let rpm=abs(drive.v)/6
 motor.osc.frequency.setTargetAtTime(29+rpm*29+2*sin(clock*17),audio.currentTime,.08)
 motor.g.gain.setTargetAtTime(.026+rpm*.035,audio.currentTime,.05)
}
function leaveTank(msg){
 if(!pilot)return
 stopInput()
 pilot.path=[];pilot.manual=pilot.goal=pilot.last=null;pilot.lock=0
 pilot=null;motorSound();cam=mapCam;scene.fog.near=drive.fog;scene.fog.far=188
 camX=drive.x;camZ=drive.z;zoom=drive.zoom;tilt=drive.tilt;camera()
 $('cockpit').hidden=true;$('drive').textContent='T  Drive tank'
 $('bottom').hidden=$('side').hidden=hide
 mode=3;toolbar();if(msg)notice(msg)
}
function boardTank(){
 if(finished||$('modal').open)return
 if(pilot)return leaveTank('AI resumed command')
 let tanks=units.filter(a=>!a.s&&a.k===1&&a.hp>0).sort((a,b)=>b.hp-a.hp||abs(a.x)-abs(b.x))
 let a=tanks.includes(selected)?selected:tanks[0]
 if(!a)return notice('Deploy Armor on friendly ground, then press T')
 if(!playing)action();if(!playing)return
 follow(false);stopInput();pilot=a;selected=null;mode=7
 drive={x:camX,z:camZ,zoom,tilt,fog:scene.fog.near,v:0,yaw:a.dir,turn:0,aim:null,over:false,flash:0,hit:0,damage:0,oldHP:a.hp,focus:false,shots:0}
 a.path=[];a.goal=a.manual=a.last=null
 $('drive').textContent='T  Exit tank';$('bottom').hidden=$('side').hidden=true
 $('cockpit').hidden=hide;fieldHUD();driverCamera(0)
 notice(matchMedia('(pointer:coarse)').matches?'Left stick to drive · Hold on a target to fire':'W/S drive · A/D steer · Aim and hold fire · C view · T exit')
}
function driverCamera(dt){
 let a=pilot
 drive.yaw=turn(drive.yaw,a.dir,1-exp(-dt*10))
 let c=cos(drive.yaw),s=sin(drive.yaw),y=floorY(a.x,a.z)
 camX=a.x;camZ=a.z
 cam=chase;cam.aspect=W/H
 let high=drive.over,back=high?6.5:7.3,up=high?22:5.7
 for(let b of [...teams,...hamlet]){
 let l=(a.x-b.x)*c+(a.z-b.z)*s
 if(l>0&&l<9&&abs((a.x-b.x)*s-(a.z-b.z)*c)<(b.base?6:2.4)&&!b.down)up=max(up,b.base?11:8)}
 let kick=a.flash*1.6+shake*.045
 cam.position.set(a.x-c*(back+kick),y+up+kick*.35+.035*sin(a.step*2),a.z-s*(back+kick))
 cam.lookAt(a.x+c*(high?4:6),y+.65,a.z+s*(high?4:6))
 cam.fov=drive.focus?39:W<H?75:57
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 scene.fog.near=29;scene.fog.far=85;scale=36;zoom=2.4
}
function sight(){
 const a=pilot,p=drive.aim||{x:W/2,y:H*.46}
 cameraRay.setFromCamera({x:p.x/W*2-1,y:1-p.y/H*2},chase)
 let ray=cameraRay.ray,q=V(),best=Infinity,target=null
 for(let b of [...units,...teams]){
 if(!b.s||b.hp<=0||dist(a,b)>39)continue
 let v=V(b.x,floorY(b.x,b.z)+(b.base?1.9:.9),b.z)
 let r=b.base?3.2:b.k===1?1.64:1.35
 let d=ray.distanceToPoint(v)/r
 if(d<1&&d<best){best=d;target=b}}
 if(target)return target
 for(let i=.5;i<=65;i+=.28){ray.at(i,q);if(q.y<=floorY(q.x,q.z))break}
 return q
}
function passable(x,z,a){
 if(abs(x)>39||abs(z)>22)return false
 if(abs(z-river(x))<2.55&&!crossings.some(c=>abs(x-c)<1.67))return false
 if(teams.some(b=>abs(x-b.x)<7&&abs(z-b.z)<4.95))return false
 if(hamlet.some(b=>!b.down&&abs(x-b.x)<2.15&&abs(z-b.z)<2.42))return false
 return !units.some(b=>b!==a&&b.k===1&&b.hp>0&&hypot(x-b.x,z-b.z)<2.35&&hypot(x-b.x,z-b.z)<dist(a,b))
}
function tankMove(a,dt){
 const held=(k,j)=>Number(!!(keys[k]||keys[j]))
 let throttle=drive.stick?.y??(held('KeyW','ArrowUp')-held('KeyS','ArrowDown'))
 let steering=drive.stick?.x??(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'))
 let speed=drive.v
 drive.turn=mix(drive.turn,steering*(1.83-abs(speed)*.105),1-exp(-dt*9))
 a.dir+=drive.turn*dt
 let c=cos(a.dir),s=sin(a.dir),h=floorY(a.x,a.z)
 let slope=clamp(floorY(a.x+c,a.z+s)-h,-.35,.35)
 let wanted=throttle*(throttle<0?a.speed*1.09:a.speed*2)*(1-.24*abs(steering))*(1-slope*Math.sign(throttle))
 let accel=dt*(throttle===0?7:throttle*speed<0?10:4.6)
 speed+=clamp(wanted-speed,-accel,accel)
 let x=a.x+speed*c*dt,z=a.z+speed*s*dt
 if(!passable(x,z,a)){
 if(abs(speed)>.02)drive.blocked=elapsed+.36
 speed=0
 }else{a.x=x;a.z=z}
 drive.v=speed;a.walking=abs(speed)>.05;a.step+=abs(speed)*dt*4.9
 if(a.walking&&(!a.track||dist(a,a.track)>.5)){
 a.track={x,z,a:a.dir};tracks.push(a.track);if(tracks.length>780)tracks.shift()}
 let b=sight(),angle=atan2(b.z-a.z,b.x-a.x),diff=atan2(sin(angle-a.tur),cos(angle-a.tur))
 a.tur+=clamp(diff,-dt*2.45,dt*2.45)
 drive.range=clamp(dist(a,b),2,36)
 drive.aligned=abs(diff)<.085
 if((drive.trigger||keys.KeyE||drive.tap>elapsed)&&a.cd<=0&&drive.aligned){
 drive.tap=0;drive.shots++;crewStats.shots++;a.cd=a.reload*.9**perks[1];a.flash=.16
 let dir=a.tur+fxRand(-1,1)*(.003+.0022*abs(speed)),dx=cos(dir),dz=sin(dir)
 let r=drive.range,goalY=floorY(a.x+dx*r,a.z+dz*r)+.6
 for(let j=1;j<r;j+=.24){
 let X=a.x+j*dx,Z=a.z+j*dz
 if(floorY(X,Z)>mix(h+1.68,goalY,j/r)+.2||hamlet.some(o=>!o.down&&hypot(X-o.x,Z-o.z)<1.55)||units.some(o=>o.s&&o.k===1&&hypot(X-o.x,Z-o.z)<1.05)){r=j;break}}
 let dur=max(.075,r/52)
 shells.push({s:0,k:1,driver:true,from:a,startX:a.x+dx*min(3,r),startZ:a.z+dz*min(3,r),x:a.x+r*dx,z:a.z+r*dz,t:dur,dur,power:a.driverPower})
 sound('tank',a.x);shake=max(shake,.5);drive.v-=.32*cos(dir-a.dir)
 }
}

function driverOverlay(){
 let a=pilot
 if(a.hp<drive.oldHP){drive.damage=elapsed+.42;drive.oldHP=a.hp}
 if(drive.damage>elapsed){g.strokeStyle='#ff503b99';g.lineWidth=18;g.strokeRect(0,0,W,H)}
 for(let b of [...units,...teams,...flags]){
 if(b===a||b.hp<=0)continue
 let v=V(b.x,floorY(b.x,b.z)+(b.base?5:b.s==null?5.6:2.7),b.z).project(cam)
 if(abs(v.z)>1||abs(v.x)>1||abs(v.y)>1)continue
 let x=(v.x+1)*W/2,y=(1-v.y)*H/2
 if(b.s==null||b.base)label({x,y},(b===hotFlag()?'★ ':'')+b.name,b===hotFlag()?'#ffd677':'#fff',true)
 else{g.fillStyle='#121c21';g.fillRect(x-17,y,34,5);g.fillStyle=teams[b.s].accent;g.fillRect(x-16,y+1,32*b.hp/b.max,3)}
 }
 let p=drive.aim||{x:W/2,y:H*.46}
 g.lineWidth=2;g.strokeStyle=a.cd>0?'#ffcb70':drive.aligned?'#acffc2':'white'
 g.beginPath();g.arc(p.x,p.y,16,-PI/2,TAU*(1-clamp(a.cd/(a.reload*.9**perks[1]),0,1))-PI/2);g.stroke()
 for(let i=0;i<4;i++){let x=cos(i*PI/2),y=sin(i*PI/2);g.beginPath();g.moveTo(p.x+x*9,p.y+y*9);g.lineTo(p.x+x*21,p.y+y*21);g.stroke()}
 if(drive.hit>elapsed)label({x:p.x,y:p.y-36},drive.result,'#ffdf83')
 let state=drive.blocked>elapsed?'BLOCKED':a.stun>0?'STUNNED':a.cd>0?'LOAD '+a.cd.toFixed(1):drive.aligned?'READY':'TRAVERSING'
 $('readout').textContent=models[a.model].name+' · Hull '+Math.ceil(100*a.hp/a.max)+'%   ·   '+(drive.v<0?'R ':'')+Math.round(abs(drive.v)*5.4)+' km/h   ·   '+state
 // rotating local radar
 let r=Math.min(63,W*.098),x=W-r-18,y=H-r-24
 g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle='#0b181edb';g.fill();g.clip()
 g.rotate(-drive.yaw-PI/2);g.scale(r/34,r/34);g.translate(-a.x,-a.z)
 g.strokeStyle='#486475';g.lineWidth=4;g.beginPath();for(let i=-45;i<46;i++)g.lineTo(i,river(i));g.stroke()
 g.fillStyle='#ada290';for(let c of crossings)g.fillRect(c-1.5,river(c)-4,3,8)
 for(let b of [...flags,...teams,...units]){
 let size=b.base?3:b.s==null?2.4:b===a?2:1.24
 g.fillStyle=b===a?'white':b.s==null?(b===hotFlag()?'#ffd647':'#aaa'):teams[b.s].accent
 g.fillRect(b.x-size,b.z-size,size*2,size*2)}
 g.strokeStyle='white';g.lineWidth=.75;g.beginPath();g.moveTo(a.x,a.z);g.lineTo(a.x+cos(a.tur)*9,a.z+sin(a.tur)*9);g.stroke();g.restore()
}
$('drive').onclick=boardTank
$('angle').onclick=()=>drive.over=!drive.over
$('pauseDrive').onclick=()=>action()
$('stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);drive.joy=e.pointerId;steerPad(e)}
function steerPad(e){
 if(drive.joy!==e.pointerId)return
 let b=e.currentTarget.getBoundingClientRect()
 const axis=v=>Math.sign(v)*clamp((Math.abs(v)-.1)/.9,0,1)
 drive.stick={x:axis((e.clientX-b.left)/b.width*2-1),y:axis(1-(e.clientY-b.top)/b.height*2)}
}
$('stick').onpointermove=steerPad
$('stick').onpointercancel=$('stick').onpointerup=$('stick').onlostpointercapture=e=>{if(e.pointerId===drive.joy){drive.stick=null;drive.joy=null}}
addEventListener('blur',stopInput)

function requestArmor(){
 if(!pilot||finished)return
 let t=teams[0]
 if(t.budget<28)return notice('Need '+Math.ceil(28-t.budget)+' more supply')
 if(units.filter(u=>!u.s).length>=22)return notice('22 formations in the field')
 for(let x of [...bridges,-10,10,-15,15,0,-25,25].sort((x,y)=>abs(x-pilot.x)-abs(y-pilot.x))){
 for(let z of [10,7,13]){
 if(!canPlace(x,z))continue
 let a=make(0,1,x,z);t.budget-=28
 assign(a,{x:pilot.x-3*cos(pilot.dir),z:pilot.z-3*sin(pilot.dir)})
 sound('flag',x);notice('Armor moving to your position');return}}
 notice('No clear deployment lane')
}
$('backup').onclick=requestArmor

let preview=0
const dollars=n=>'$'+n.toLocaleString('en-US')
function garageBadge(){
 $('garageBtn').hidden=playing
 $('wallet').textContent=dollars(fleet.credits)+(storageOK?'':' • unsaved')
}
function garageOpen(){
 if(playing&&!finished)return
 if(storageOK)readFleet()
 preview=fleet.active
 garageDraw()
 $('garage').showModal()
}
function profile(i){
 const paint='#'+models[i].color.toString(16),h=[39,30,48,41][i]
 return `<svg viewBox="0 0 400 148" aria-hidden="true">
 <defs><linearGradient id="steel" x2="0" y2="1"><stop stop-color="${paint}"/><stop offset="1" stop-color="#202b29"/></linearGradient></defs>
 <ellipse cx="185" cy="137" rx="159" ry="7" fill="#070f11"/>
 <path d="M41 98H324L294 132H70Z" stroke="#64706a" stroke-width="9" stroke-linejoin="round" fill="#0d1519"/>
 ${Array.from({length:7},(_,j)=>'<circle cx="'+(78+j*34)+'" cy="114" r="17" fill="#293339" stroke="#111" stroke-width="3"/><circle cx="'+(78+j*34)+'" cy="114" r="9" fill="'+paint+'" stroke="#182423" stroke-width="3"/>').join('')}
 <path d="M32 76H262L332 95 326 102H33Z" fill="url(#steel)" stroke="${paint}" stroke-width="3"/>
 <path d="M91 75V${79-h}L143 ${69-h}H204L250 61V72Z" fill="url(#steel)" stroke="${paint}" stroke-width="3"/>
 <path d="M112 42L107 6M123 42V18" stroke="#899084" stroke-width="2"/>
 <path d="M230 54L388 46" stroke="#68726d" stroke-width="${i===2?12:7}"/>
 <path d="M237 54L272 52M367 47L391 46" stroke="${paint}" stroke-width="${i===2?18:12}"/>
 <path d="M170 39V69" stroke="#63d4a5" stroke-width="8"/>
 ${Array.from({length:6},(_,j)=>'<rect x="'+(47+41*j)+'" y="81" width="38" height="'+(i===2?28:18)+'" fill="'+paint+'" stroke="#2b3432"/>').join('')}
 </svg>`
}
function garageDraw(note=''){
 const m=stats(preview),equipped=fleet.active===preview,owned=fleet.owned.includes(preview)
 $('balance').textContent=dollars(fleet.credits)
 $('collection').innerHTML=models.map((v,i)=>`<button class="${i===preview?'on':''}" data-preview="${i}">${v.name}<small>${i===fleet.active?'Equipped':fleet.owned.includes(i)?'Owned':dollars(v.price)}</small></button>`).join('')
 $('specs').innerHTML=`<small>${m.role}</small><h2>${m.name}</h2>${profile(preview)}<div class="specGrid">${[['Damage',m.damage],['Hull',m.hp],['Reload',m.load.toFixed(2)+'s'],['Speed',Math.round(m.speed*5.4)+' km/h']].map(([k,v])=>'<div><small>'+k+'</small>'+v+'</div>').join('')}</div>
 <button class="primary" data-buy="tank" ${equipped||!owned&&m.price>fleet.credits?'disabled':''}>${equipped?'Equipped':owned?'Equip':fleet.credits<m.price?'Earn '+dollars(m.price-fleet.credits)+' more':'Buy & equip · '+dollars(m.price)}</button>`
 $('upgrades').innerHTML=mods.map((name,i)=>{
 let rank=fleet.rank[i],price=prices[rank],next=fleet.rank.slice();next[i]++
 let v=stats(preview,next),values=o=>[o.damage,o.hp,o.load.toFixed(2)+'s'][i]
 return `<div class="upgrade"><div><b>${name}</b> · ${rank}/5<small>${values(m)}${price?' → '+values(v):''}</small></div><button data-mod="${i}" ${!price||price>fleet.credits?'disabled':''}>${price?dollars(price):'Max'}</button></div>`
 }).join('')
 $('garageNote').textContent=storageOK?(note||'Finish battles to earn cash, even on a loss. Saved in this browser.'):'Storage unavailable. Changes will only last until reload.'
 garageBadge()
}
$('garage').onclick=e=>{
 let b=e.target.closest('button');if(!b)return
 if(b.id==='garageDone'){$('garage').close();return}
 if(b.dataset.preview!==undefined){preview=+b.dataset.preview;garageDraw();return}
 let isTank=b.dataset.buy==='tank',i=isTank?preview:+b.dataset.mod
 if(!buyItem(isTank?'tank':'mod',i))return garageDraw('Check your balance.')
 if(!finished)units.forEach(fitTank)
 sound('flag')
 garageDraw(isTank?models[i].name+' equipped for your next battle.':mods[i]+' improved across your fleet.')
}
$('garageBtn').onclick=garageOpen

let audio,noiseBuf,muted=false,lastSound=-100
function audioStart(){if(audio||!window.AudioContext)return;audio=new AudioContext();noiseBuf=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);let a=noiseBuf.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1}
addEventListener('pointerdown',audioStart)
function sound(kind,x=0){
if(!audio||muted||document.hidden)return
let t=audio.currentTime
if(kind==='rifle'&&t-lastSound<.094)return
if(kind==='rifle')lastSound=t
let [freq,len,vol]=({tank:[305,.36,.17],rifle:[1450,.106,.06],blast:[190,.75,.24],flag:[710,.29,.045],place:[340,.12,.048]})[kind]
let g=audio.createGain(),p=audio.createStereoPanner(),f=audio.createBiquadFilter()
p.pan.value=clamp((x-camX)/40,-1,1);p.connect(audio.destination);g.connect(p);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
if(kind==='place'||kind==='flag'){let osc=audio.createOscillator();osc.frequency.value=freq;osc.connect(g);osc.start();osc.stop(t+len);return}
let a=audio.createBufferSource();a.buffer=noiseBuf;f.frequency.setValueAtTime(freq*2,t);f.frequency.exponentialRampToValueAtTime(freq*.29,t+len*.6);a.connect(f);f.connect(g);a.start();a.stop(t+len)
}
let noticeUntil=0
function notice(t){$('message').hidden=false;$('message').textContent=t;noticeUntil=performance.now()+2300}
function dialog(title,details,ok='Continue',fn=()=>{},cancel=false){
let el=$('modal'),before=paused;paused=true
$('title').textContent=title;$('details').innerHTML=details;$('confirm').textContent=ok;$('cancel').hidden=!cancel
function close(){el.close();paused=before}
$('confirm').onclick=()=>{close();fn()};$('cancel').onclick=close;el.oncancel=e=>{e.preventDefault();if(!finished)close()};el.showModal()}
function endBattle(t){if(finished)return;payBattle(t?.s===0);if(pilot)leaveTank();finished=true;award(t?.s===0)
let victory=t?.s===0,record='copper-valley-three-1',wins=0
try{wins=(+localStorage.getItem(record)||0)+Number(victory);localStorage.setItem(record,wins)}catch{}
dialog(victory?(stage%6===0?'Campaign secured':'Sector secured'):'Regroup at level '+stage,'<strong>'+(t?.name||'No faction')+'</strong> holds the valley after '+format(elapsed)+'.\n\nYour score   '+floor(teams[0].score)+' / 180\nEnemy formations destroyed   '+kills+'\nYour formations lost   '+losses+'\nTank kills   '+crewStats.kills+'    Shots fired   '+crewStats.shots+'\nCannon hits   '+gun.hits+' / '+gun.shots+'    Best streak   '+gun.best+'\nCampaign victories   '+wins+'    Best level   '+campaign.best+'<br><br><strong>Battle pay  +'+dollars(receipt.earned)+'</strong><br>Service '+dollars(receipt.service)+' · Combat '+dollars(receipt.combat)+' · Win '+dollars(receipt.bonus)+'<br>Difficulty ×'+[1,1.15,1.35][level]+' · Balance '+dollars(fleet.credits)+(storageOK?'':' · Not saved')+'<button id="payout">Visit garage</button>',victory?'Level '+(stage+1):'Retry level '+stage,()=>location.reload());$('payout').onclick=garageOpen}
$('helpBtn').onclick=()=>dialog('Command the valley',`<strong>Garage</strong>\nEarn cash by finishing battles, scoring points and destroying enemies. Win for a $300 bonus before difficulty multipliers. Open the garage before deployment or after a battle to buy and equip tanks or upgrade the entire fleet. Supply is separate.\n\n<strong>Drive a tank</strong>\nT takes over your healthiest tank or the one selected with Orders. W/S drive and reverse. A/D steer. Aim with the pointer and hold to fire, or press E. Right-click to zoom. C changes view. B calls another tank for 28 supply. T hands back control. Use bridges and protect your rear.\n\n<strong>Rival specialists</strong>\nScouts rush flags. Medics heal nearby infantry. Hunters target tanks. Prowlers race down the flanks, Bulwarks soak up damage, and Lancers shoot from range. Salvos fire three rounds. Howitzers outrange standard mortars.\n\n<strong>Campaign</strong>\nA win advances one level. Pick an upgrade between battles. Campaign bonuses reset after six wins. Garage purchases and cash are permanent in this browser. Harder difficulties increase the supply rate and its growth.\n\n<strong>Win the three-way battle</strong>\nEach uncontested flag scores every second. The gold flag scores double and rotates every 24 seconds. Q sends your nearest three squads to it with 5 seconds of armor.\n\n<strong>Gunner</strong>\nPress G or tap Cannon. Hold on enemies to fire. Lead moving targets. Six shells, five seconds to reload. Three consecutive hits on formations earn a power shell and 6 supply. HQ hits do little damage and break the streak. Reach 180 points, destroy both rival bases, or lead after four minutes. Protect your own base.\n\n<strong>Deploy</strong>\nUse the starting formation or Clear it and drag units on southern green ground. Regular switches difficulty before battle. Infantry can wade. Tanks and mortars need a bridge. Mortars cannot shoot up close. Supplies replenish during combat.\n\n<strong>Command</strong>\nSquads advance automatically. Choose Orders, click a green squad and click a destination. Its orders last 12 seconds. Use artillery on a cluster or repair friendly units. Each needs a full support meter.\n\n<strong>Camera and time</strong>\nScroll or use + and − to zoom. Drag with the right button or use WASD to pan. C changes angle. V follows the action. N changes daylight, sunset or snow. Space starts or pauses, and you can command while paused. H hides the interface. F saves a battlefield photo.`)
$('reset').onclick=()=>dialog('Restart battle?','This will clear your current battle.','Restart',()=>location.reload(),true)
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Muted':'Sound on';sound('place')}
$('level').onclick=()=>{if(playing)return;level=(level+1)%3;campaign.level=level;saveRun();$('level').textContent=['Rookie','Regular','Veteran'][level];units=units.filter(a=>!a.s);let allies=units;units=[];startEnemies();units.push(...allies);territory();notice('Rival strength changed. Your formation is unchanged.')}
$('quality').onclick=()=>{high=!high;renderer.shadowMap.enabled=high;$('quality').textContent=high?'High':'Lite';scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});size()}
$('speed').onclick=()=>{tempo=tempo===1?2:tempo===2?.5:1;$('speed').textContent=tempo+'×'}
$('plus').onclick=()=>zoom=min(5.5,zoom*1.24);$('minus').onclick=()=>zoom=max(.86,zoom/1.24)
$('home').onclick=()=>{follow(false);zoom=1;camX=camZ=0;tilt=.84}
$('view').onclick=()=>{follow(false);tilt=tilt===.84?1.34:tilt===1.34?.51:.84}
const icons=['M2 14h6l5-4h15v4h9v3H22l-2 8h-4l-1-8-12 5zm12-6h9V6h-9z','M5 14h25l5 5-3 5H6l-4-5zm6-7h12l4 4h11v2H8z','M6 21h26v3H6zM13 19l9-15 5 3-9 13zm4-3 11 3v2H16z','M6 3l26 13-11 2-4 10z','M2 21l9-3-6-9 10 4L19 1l4 12 10-6-5 11 8 3-12 2-5 6-4-6z','M15 2h9v8h9v9h-9v9h-9v-9H6v-9h9z']
function toolbar(){
let items=types.map(u=>[u.name,u.cost+' supply'])
if(playing)items.push(['Orders','Move'],['Strike','Support'],['Repair','Support'])
else items.push(['Undo','Last squad'],['Clear','All squads'],['Preset','Mixed force'])
$('tools').innerHTML='<div id="supply"></div>'+items.map(([name,cost],i)=>'<button data-tool="'+i+'" class="'+(mode===i?'on':'')+'">'+(playing||i<3?'<svg viewBox="0 0 40 30"><path d="'+icons[i]+'"/></svg>':'')+'<div>'+name+'<span>'+cost+'</span></div></button>').join('')+'<button id="action">'+(!playing?'Fight  ▶':paused?'Resume':'Pause')+'</button>'
for(let b of $('tools').querySelectorAll('[data-tool]'))b.onclick=()=>chooseTool(+b.dataset.tool)
$('action').onclick=action;hint();hud()
}
function chooseTool(i){if(pilot)leaveTank();
if(!playing&&i===5){preset();territory();toolbar();return}
if(!playing&&i>=3){while(units.at(-1)?.s===0){teams[0].budget+=units.pop().cost;if(i===3)break}territory();toolbar();return}
gun.held=null;mode=i;selected=null;toolbar()}
function action(){
if(finished||$('modal').open)return
if(!playing){if(campaign.pick)return notice('Choose a campaign upgrade first');if(!units.some(a=>a.s===0))return notice('Place at least one green squad before starting.')
playing=true;$('level').hidden=true;mode=6;notice('Hold on enemy squads to fire  •  Gold flag scores double')}
else {paused=!paused;stopInput();motorSound()}
toolbar()}
function hint(){$('hint').textContent=!playing?(units.some(a=>!a.s)?'Level '+stage+'  •  '+sector+'  •  Space to command  •  T to drive':'Drag to deploy troops on green ground  •  Preset restores the starting force'):mode===6?'Hold to fire  •  3 hits in a row earn a power shell  •  Q rallies to gold':mode<3?'Deploy behind your line or near an outpost you control.':mode===3?(selected?'Choose a destination for '+selected.name+'.':'Select a green squad to direct it. Unassigned squads advance automatically.'):mode===4?'Strike an enemy position • No friendly damage':'Repair and protect nearby friendly squads'}
function format(n){return floor(n/60)+':'+String(floor(n%60)).padStart(2,'0')}
function hud(){
fieldHUD()
let t=teams[0],head=teams.map(a=>'<span style="color:'+a.accent+'"><b>'+a.name+'</b>'+(a.alive?floor(a.score):'OUT')+'</span>').join('')+'<span id="time"><b>'+(playing?(paused?'PAUSED':'TO 180'):'DEPLOY')+'</b>'+format(240-elapsed)+'</span>'
if(head!==$('score').innerHTML)$('score').innerHTML=head
$('supply').innerHTML=floor(t.budget)+'<b>+'+flow().toFixed(1)+'/s</b>'
if(playing)for(let el of $('tools').querySelectorAll('[data-tool="4"] span,[data-tool="5"] span'))el.textContent=support>=100?'Ready':floor(support)+'%'
}
function clickAt(p,down){
let {x,z}=p
if(mode<3){let t=teams[0],cost=types[mode].cost
if(units.filter(a=>!a.s).length>=22){if(down)notice('22 formations in the field.');return}
if(t.budget<cost){if(down)notice(playing?'Waiting for supplies.':'Not enough supply. Undo or start the battle.');return}
if(!canPlace(x,z)){if(down)notice('Choose open ground south of the river.');return}
make(0,mode,x,z);t.budget-=cost;sound('place',x);if(!playing){territory();hint()}hud();return}
if(!down||mode===6)return
if(mode===3){
let a=units.filter(q=>!q.s&&dist(q,p)<2.45).sort((a,b)=>dist(a,p)-dist(b,p))[0]
if(a){selected=a;hint();return}
if(!selected)return notice('Select one of your green squads first.')
if(abs(x)>39||abs(z)>22||blocked[idAt(x,z)]===2)return notice('Choose open ground.')
assign(selected,p);orderMark={x,z,t:clock+2};sound('place',x);selected=null;hint();return}
if(support<100)return notice('Support ready in '+Math.ceil((100-support)/supportRate())+' seconds.')
if(abs(x)>41||abs(z)>22)return
if(mode===4){
for(let j=0;j<5;j++){let d=1.3+j*.32
shells.push({s:0,k:3,x:x+2.5*sin(j*5),z:z+2.5*cos(j*5),startX:x-7,startZ:z+15,power:48,dur:1.22,t:d})}
notice('Barrage inbound')}
else{
let group=units.filter(a=>a.s===0&&dist(a,p)<7)
if(!group.length)return notice('Aim at your own squads.')
for(let a of group){a.hp=min(a.max,a.hp+120);a.armor=8}
notice('Repaired '+group.length+' formations. Armor boosted for 8 seconds.')}
support=0;sound('flag');chooseTool(3)}
const keys={},pointers=new Map()
let drag=null,hide=false
function cursor(e){return {x:e.clientX,y:e.clientY}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
if(pilot){canvas.setPointerCapture(e.pointerId);if(e.button===2)drive.focus=!drive.focus
else if(!paused){drive.aim=cursor(e);drive.trigger=true;drive.tap=elapsed+.88}
return}
if(following)follow(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,cursor(e));let p=groundAt(e.clientX,e.clientY)
drag={pan:e.button!==0||e.shiftKey||pointers.size>1,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',p}
if(drag.pan)gun.held=null
else if(mode===6){mouse=p;if(!paused){gun.held=cursor(e);fireGun(p)}}
else if(!drag.touch)clickAt(p,true)}
canvas.onpointermove=e=>{if(pilot){drive.aim=cursor(e);return}
mouse=groundAt(e.clientX,e.clientY);if(!drag||!pointers.has(e.pointerId))return
if(gun.held)gun.held=cursor(e);let prev=[...pointers.values()];pointers.set(e.pointerId,cursor(e))
if(pointers.size===2){let q=[...pointers.values()],d=(a,b)=>hypot(a.x-b.x,a.y-b.y);zoom=clamp(zoom*d(...q)/max(1,d(...prev)),.86,5.5)}
if(drag.pan){camX-=(e.clientX-drag.x)/scale;camZ-=(e.clientY-drag.y)/scale/sin(tilt)}
else if(mode<3){let n=Math.ceil(dist(mouse,drag.p));for(let i=1;i<=n;i++)clickAt({x:mix(drag.p.x,mouse.x,i/n),z:mix(drag.p.z,mouse.z,i/n)},false)}
Object.assign(drag,{x:e.clientX,y:e.clientY,p:mouse})}
canvas.onpointerup=e=>{if(pilot){drive.trigger=false;return}gun.held=null;if(drag?.touch&&!drag.pan&&mode>=3)clickAt(drag.p,true);else if(drag?.touch&&!drag.pan&&mode<3)clickAt(drag.p,false);pointers.delete(e.pointerId);drag=null}
canvas.onpointercancel=()=>{drive.tap=0;drive.trigger=false;gun.held=null;drag=null;pointers.clear()};canvas.onpointerleave=()=>mouse=null
canvas.onwheel=e=>{if(pilot){drive.focus=e.deltaY<0;return}if(following)follow(false);e.preventDefault();let p=groundAt(e.clientX,e.clientY),old=zoom;zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.86,5.5);camX+=(p.x-camX)*(1-old/zoom);camZ+=(p.z-camZ)*(1-old/zoom)}
addEventListener('keydown',e=>{if($('modal').open||$('garage').open)return;keys[e.code]=true;if(e.repeat)return
if(e.code==='Space'){e.preventDefault();action()}
if(e.code==='KeyT'){boardTank();return}
if(pilot){
 if(e.code==='KeyB')requestArmor()
 if(e.code==='Escape')leaveTank()
 if(e.code==='KeyC')drive.over=!drive.over
 if(e.code==='KeyH')hide=!hide
 if(e.code==='KeyN')$('weather').click()
 if(e.code==='KeyE'&&!paused)drive.tap=elapsed+.88
 if(e.code.startsWith('Arrow'))e.preventDefault()
 return}
if(playing&&e.code==='KeyG')$('cannon').click()
if(playing&&e.code==='KeyQ')rally()
if(e.code==='KeyC')$('view').click()
if(e.code==='KeyV')$('watch').click();if(e.code==='KeyN')$('weather').click();if(e.code==='KeyF')savePhoto();if(e.code==='KeyH'){hide=!hide;for(let el of document.querySelectorAll('header,footer,#side'))el.hidden=hide}
if(e.code==='Escape'){selected=null;chooseTool(playing?3:0)}
if(e.code.match(/^Digit[123]$/))chooseTool(+e.code.at(-1)-1)})
addEventListener('keyup',e=>keys[e.code]=false)
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(let k in keys)keys[k]=false;if(playing&&!paused&&!finished)action()}})
function label(p,t,c,small=false){
g.font='bold '+(small?10:12)+'px Segoe UI';let w=g.measureText(t).width+16
g.beginPath();g.roundRect(p.x-w/2,p.y-10,w,20,5);g.fillStyle='#111e1ce8';g.fill();g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(t,p.x,p.y)}
function ring(a,r,c,fill=false){let p=screen(a.x,floorY(a.x,a.z)+.24,a.z)
g.beginPath();g.ellipse(p.x,p.y,r*scale,r*scale*sin(tilt),0,0,TAU);g.lineWidth=2;g.strokeStyle=c;g.stroke();if(fill){g.fillStyle=c+'29';g.fill()}}
function overlay(){
g.clearRect(0,0,W,H);if(hide||following)return;if(pilot)return driverOverlay()
for(let b of teams){let p=screen(b.x,height(b.x,b.z)+6.48,b.z)
label(p,b.alive?b.name+'  '+Math.ceil(b.hp/b.max*100)+'%':'RUINS',b.accent,W<860)}
for(let f of flags){
let c=f.owner<0?'#ffe8ac':teams[f.owner].accent
let p=screen(f.x,floorY(f.x,f.z)+5.4,f.z)
label(p,(playing&&f===hotFlag()?(mission===3?'×3  ':'×2  '):'')+(f.contested?'⚔  ':'◆  ')+f.name,c,true)
if(f.pressure>0){g.fillStyle=teams[f.claim].accent;g.fillRect(p.x-23,p.y+9,46*f.pressure,3)}}
let labels=flags.map(f=>screen(f.x,floorY(f.x,f.z)+5.4,f.z));for(let a of units){
let p=screen(a.x,floorY(a.x,a.z)+2.69,a.z),c=teams[a.s].accent
let w=clamp(2*scale,16,43)
g.fillStyle='#16251fe6';g.fillRect(p.x-w/2-1,p.y-2,w+2,5);g.fillStyle=c;g.fillRect(p.x-w/2,p.y-1,w*a.hp/a.max,3)
if(a.healed>elapsed)ring(a,1.7,'#91ffba')
if((zoom>1.44||a.role)&&!labels.some(q=>abs(q.x-p.x)<61&&abs(q.y-p.y)<27)){labels.push(p);label({x:p.x,y:p.y-14},a.role|| (a.k===0?Math.ceil(a.hp/a.max*12)+' INF':a.k===1?'ARMOR':'MORTAR'),c,true)}
if(a.armor>0)ring(a,1.9,'#5ddaff')}
if(selected){
ring(selected,2.2,'#afface',true);ring(selected,selected.range,'#c5f1be')
if(mouse){let a=screen(selected.x,floorY(selected.x,selected.z),selected.z),b=screen(mouse.x,mouse.y,mouse.z);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.setLineDash([6,6]);g.strokeStyle='#fff';g.stroke();g.setLineDash([])}}
if(orderMark?.t>clock)ring(orderMark,1.2,'#aeffc6')
fieldOverlay()
if(mouse&&mode!==3&&mode!==6)ring(mouse,mode===4?6:mode===5?7:1.66,mode===4||mode<3&&!canPlace(mouse.x,mouse.z)?'#ff9a75':'#b4ffca',true)
}
let lastFrame=0,statsTime=0
function savePhoto(){
renderer.render(scene,cam)
canvas.toBlob(blob=>{
if(!blob){notice('Photo unavailable');return}
let a=document.createElement('a'),url=URL.createObjectURL(blob)
a.href=url;a.download='Copper Valley - '+Math.floor(elapsed)+'s.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
},'image/jpeg',.96)}
$('photo').onclick=savePhoto
let territoryHidden=false
function frame(ms){
let dt=min(.09,(ms-lastFrame)*.001);lastFrame=ms
if(!pilot){if(following&&(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD))follow(false);track(dt);camX=clamp(camX+((keys.KeyD?1:0)-(keys.KeyA?1:0))*dt*27/zoom,-36,36);camZ=clamp(camZ+((keys.KeyS?1:0)-(keys.KeyW?1:0))*dt*26/zoom,-21,21)}
if(ms>noticeUntil)$('message').hidden=true
let step=paused?0:finished?dt:dt*(playing?tempo:1)
clock+=step;shake*=.86
if(playing&&!finished){let left=step;while(left>0&&!finished){let t=min(left,.033);sim(t);left-=t}}
if(playing&&clock>territoryTime){territoryTime=clock+.32;territory()}
if(ms>statsTime){statsTime=ms+210;hud()}
if(pilot)driverCamera(dt);else camera();motorSound();for(let k in groups)if(k.endsWith('m'))groups[k].count=0
for(let p of halos)p.visible=false;flareIndex=0
waterTex.offset.x=-clock*.037
for(let a of units)drawUnit(a,finished?0:step)
flags.forEach(banner);effects(step);physicsFX(step);atmosphere(step);refresh()
if(territoryHidden!==(!!pilot||following||hide)){territoryHidden=!!pilot||following||hide;territory()}
renderer.render(scene,cam);overlay();$('loader').hidden=true;requestAnimationFrame(frame)}
brief();preset();toolbar();territory();requestAnimationFrame(frame)

