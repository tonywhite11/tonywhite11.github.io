const $=id=>document.getElementById(id), today=new Date().toDateString();
const read=key=>{try{return JSON.parse(localStorage.getItem('mindmix:'+key))}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem('mindmix:'+key,JSON.stringify(value))}catch{}};
let difficulty=1,mode,index,score,deck,answers;
function shuffle(items,random){const array=[...items];for(let i=array.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[array[i],array[j]]=[array[j],array[i]]}return array}

let draft=[], hinted=false, category="mixed";
function calendarKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const dateKey=calendarKey(new Date());
function streak(){
 const dates=new Set(read('completed-days')||[]);
 const cursor=new Date();
 if(!dates.has(dateKey))cursor.setDate(cursor.getDate()-1);
 let count=0;
 while(dates.has(calendarKey(cursor))){count++;cursor.setDate(cursor.getDate()-1)}
 return {count,todayDone:dates.has(dateKey)};
}
function markComplete(){const dates=new Set(read('completed-days')||[]);dates.add(dateKey);save('completed-days',[...dates])}
const themes=`Birds:EAGLE ROBIN SWAN OWL FINCH HERON RAVEN HAWK
Ocean life:SHARK WHALE SEAL SQUID ORCA RAY OTTER EEL
On a farm:GOAT SHEEP DUCK HORSE PIG COW GOOSE HEN
Trees:OAK ELM PINE MAPLE BIRCH CEDAR PALM ASH
Fruit:PEAR PEACH PLUM LIME GRAPE APPLE MANGO FIG
Colors:RED BLUE GREEN GOLD PINK WHITE BLACK GRAY
In a band:DRUM HORN FLUTE BASS HARP PIANO CELLO TUBA
In the sky:RAIN CLOUD HAIL SNOW MIST STORM FOG WIND
Baked goods:BREAD CAKE ROLL PIE TART BUN LOAF SCONE
On your feet:BOOT SOCK SHOE CLOG HEEL SKATE
Tools:SAW DRILL FILE VISE AXE RAKE
By the sea:SAND WAVE TIDE REEF SHELL DUNE CLIFF COVE
In a castle:KING QUEEN MOAT TOWER WALL GATE CROWN DUKE
On a face:NOSE MOUTH CHIN BROW EYE LIP EAR CHEEK
Shapes:STAR OVAL CUBE CONE DISK RING LINE ARC
Drinks:MILK TEA SODA JUICE WATER LATTE COCOA SHAKE
At school:BOOK DESK PEN PAGE TEST CLASS CHALK QUIZ
Bugs:ANT BEE WASP MOTH FLY FLEA GNAT TICK
Wild cats:LION TIGER PUMA LYNX OCELOT JAGUAR
Sports:TENNIS GOLF SOCCER BOXING RUGBY HOCKEY KARATE POLO
In the garden:CARROT ONION RADISH CELERY SQUASH BEET PEA BEAN
Precious stones:RUBY OPAL TOPAZ AMBER GARNET JADE PEARL AGATE
Flowers:DAISY LILY TULIP IRIS ROSE POPPY LOTUS VIOLET
Sweet treats:CANDY COOKIE FUDGE DONUT TOFFEE HONEY SYRUP SUGAR
In space:PLANET COMET MOON SOLAR ORBIT VENUS MARS METEOR
Fabrics:SILK DENIM COTTON SATIN WOOL LINEN VELVET LACE
Metals:IRON STEEL BRASS COPPER SILVER ZINC TIN NICKEL
Things you ride:TRAIN BIKE TRAM BUS TAXI SCOOTER SUBWAY FERRY
At the movies:ACTOR CAMERA SCREEN FILM SCENE SCRIPT STUNT TICKET
Aboard ship:ANCHOR DECK MAST SAIL CABIN ROPE HELM BOW
Spices:PEPPER CUMIN CLOVE GINGER NUTMEG SALT ANISE CURRY
In the kitchen:SPOON FORK KNIFE BOWL PLATE PAN WHISK POT
Furniture:CHAIR TABLE SOFA BED STOOL BENCH SHELF COUCH
Parts of a house:DOOR WINDOW FLOOR ROOF ATTIC STAIR PORCH HALL
Ways to move:SKIP JUMP RUN WALK HOP SLIDE LEAP CRAWL
A game of cards:HEART CLUB SPADE DIAMOND JACK ACE JOKER DEAL
In the woods:BADGER FOX DEER WOLF MOOSE BEAR RABBIT SQUIRREL
At the circus:CLOWN ACROBAT JUGGLER TRAPEZE RINGMASTER MAGICIAN
Things that fly:ROCKET BALLOON GLIDER AIRPLANE KITE DRONE
Landforms:VALLEY ISLAND MOUNTAIN CANYON PLATEAU VOLCANO DESERT GLACIER
Underwater:LOBSTER DOLPHIN OCTOPUS JELLYFISH TURTLE SEAHORSE STINGRAY STARFISH
On a computer:KEYBOARD MONITOR BROWSER FOLDER PRINTER PASSWORD CURSOR SOFTWARE
At the hospital:DOCTOR SURGEON NURSE BANDAGE MEDICINE PATIENT SYRINGE THERMOMETER
At the airport:LUGGAGE PASSPORT PILOT RUNWAY TERMINAL SECURITY FLIGHT BOARDING
In a laboratory:SCIENCE BEAKER CHEMICAL MICROSCOPE ELEMENT FORMULA MAGNET PARTICLE
Fairy tales:PRINCESS DRAGON WIZARD UNICORN CASTLE KNIGHT MONSTER GOBLIN
Camping:TENT LANTERN BACKPACK COMPASS CAMPFIRE FLASHLIGHT HAMMOCK MATCHES
In the orchestra:VIOLIN CLARINET TRUMPET BASSOON TROMBONE PICCOLO CYMBAL SAXOPHONE
In the jungle:GORILLA PANTHER MONKEY PARROT TOUCAN ANACONDA ELEPHANT LEOPARD
At the bakery:CROISSANT MUFFIN CINNAMON BROWNIE BAGUETTE PRETZEL PASTRY CUPCAKE
In the workshop:HAMMER CHISEL SANDPAPER SCREWDRIVER WRENCH PLIERS LEVEL TOOLBOX
Playing baseball:PITCHER CATCHER OUTFIELD INNING BULLPEN STADIUM SHORTSTOP DUGOUT
On a map:COUNTRY BORDER CAPITAL CONTINENT DISTANCE EQUATOR LATITUDE LONGITUDE
In the theater:CURTAIN SPOTLIGHT COSTUME DIRECTOR AUDIENCE APPLAUSE REHEARSAL BACKSTAGE
Around the city:SKYSCRAPER SIDEWALK CROSSWALK BICYCLE TRAFFIC BUILDING FOUNTAIN LIBRARY
Clothing:SWEATER JACKET TROUSERS SANDALS SNEAKERS SCARF BUTTON POCKET
Breakfast:PANCAKE WAFFLE OATMEAL CEREAL SAUSAGE YOGURT GRANOLA OMELET
At a celebration:BIRTHDAY CONFETTI PRESENT SURPRISE INVITATION FIREWORKS STREAMER CANDLE
At the gym:EXERCISE DUMBBELL TREADMILL FITNESS WORKOUT MUSCLE STRETCH TRAINER
Weather:LIGHTNING HURRICANE TORNADO THUNDER BLIZZARD RAINBOW DOWNPOUR CYCLONE`.split('\n').map(line=>{let [name,list]=line.split(':');return [name,list.split(' ')]})
const lex=themes.flatMap(([name,words])=>words.map(w=>[w,name]))
let trailDecks=[],stage=0,stars=read('trail-stars')||[],recent=[],used=new Set()
const totalStars=()=>stars.reduce((s,x)=>s+(x||0),0)
function takeWords(pool,n,r){
 const list=shuffle(pool,r).sort((a,b)=>rank(a)-rank(b))
 function rank(x){return (used.has(x[0])?1000:0)+recent.indexOf(x[0])}
 const out=list.slice(0,n)
 for(let [w] of out){used.add(w);recent=recent.filter(x=>x!==w);recent.push(w)}
 return out
}
function word(r,l,k){
 let [answer,label]=takeWords(lex.filter(([w])=>w.length>=[3,5,7][l]&&w.length<=[5,8,12][l]),1,r)[0]
 const decoy=shuffle([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(x=>!answer.includes(x)),r).slice(0,k%3===0?0:l+1)
 let tiles=shuffle([...answer,...decoy],r)
 if(tiles.join('')===answer)tiles.reverse()
 return {type:'Word',title:decoy.length?'Dodge the decoys':'Scramble',hint:label+' • '+answer.length+' letters',tiles,slots:answer.length,answer,tip:'Starts with '+answer.slice(0,2),why:answer+' • '+label}
}
function math(r,l,k){
 let pick=n=>Math.floor(r()*n),a=3+pick(7+l*10),b=2+pick(6+l*3),d=2+pick(5),x=a+b
 let [title,hint,v,tip]=[
 ['Mystery machine',a+' → '+(a*b+d)+'   •   '+(a+2)+' → '+((a+2)*b+d)+'   •   '+(a+5)+' → ?', (a+5)*b+d,'Multiply by a fixed number, then add. Compare the output gaps.'],
 ['Two wallets','Together we have $'+(2*a+b)+'. I have $'+b+' more than you. How much do you have?',a,'Subtract the difference, then split evenly.'],
 ['Crack the code','A two-digit number has digits totaling '+(2*d)+'. The tens digit is two larger than the ones digit.',10*(d+1)+d-1,'Split the total evenly, then move one to the tens place.'],
 ['Leg count','A pen has '+x+' chickens and rabbits combined. Count '+(2*a+4*b)+' legs. How many rabbits?',b,'Start with two legs per animal. Each rabbit adds two more.'],
 ['Clock jump','It is '+(1+a%11)+':'+(50-d)+'. What minute of the hour will it be in '+(25+b)+' minutes?',15+b-d,'Count up to the next hour, then use the leftover minutes.'],
 ['Broken keypad','? × '+b+' − '+d+' = '+(a*b-d),a,'Add back '+d+' before dividing.'],
 ['Stepping stones',[0,1,2,3,4].map(t=>a+t*b+t*(t-1)/2).join('   ·   ')+'   ·   ?',a+5*b+10,'Each jump grows by one.'],
 ['The sale','A $'+(4*a)+' game is 25% off. How many dollars do you pay?',3*a,'Keep three of four equal parts.']
 ][k%8]
 return {type:'Number',title,hint,answer:String(v),tip,why:v+'. '+tip}
}
function logic(r,l,k){
 const sets=['Fox Owl Bee Cat Dog Elk','Pip Jay Mo Kai Bea Lin','Red Blue Gold Lime Gray Pink','Mars Luna Sol Io Sky Ray','Oak Elm Ash Fir Pine Yew','Ace King Jack Ten Nine Six']
 let order=shuffle(sets[Math.floor(r()*6)].split(' '),r).slice(0,3+l),[a,b,c,d,e]=order
 const tiles=shuffle(order,r)
 if(tiles.join()===order.join())tiles.reverse()
 let clues=[a+' comes before '+b+'.',c+' comes immediately after '+b+'.']
 if(l>0)clues.push(d+' is last.')
 if(l===2)clues=[a+' starts the row.',b+' is immediately before '+c+'.',e+' is last.',d+' comes after '+c+'.']
 if(k%6===3){
 let line=shuffle(order,r),pos=Math.floor(r()*line.length),steps=1+Math.floor(r()*(line.length-1))+l*line.length
 let answer=line[(pos+steps)%line.length]
 return {type:'Logic',title:'Pass the parcel',hint:line.join(' → ')+'. After the last player, go back to the first. '+line[pos]+' starts. Who holds it after '+steps+' passes?',tiles,selectOne:true,answer,tip:'A full lap takes '+line.length+' passes.',why:answer+' gets it after '+steps%line.length+' extra passes.'}
 }
 if(k%6===4){
 let weights=shuffle([2,3,4,5,6,7,8,9],r).slice(0,3),[u,v,w]=weights
 return {type:'Logic',title:'Balance the scales',hint:'Which of these three is heaviest?',tiles:tiles.filter(t=>[a,b,c].includes(t)),selectOne:true,clues:[a+' + '+b+' = '+(u+v),b+' + '+c+' = '+(v+w),a+' + '+c+' = '+(u+w)],answer:order[weights.indexOf(Math.max(...weights))],tip:'The heaviest one is missing from the lightest pair.',why:a+' weighs '+u+', '+b+' weighs '+v+' and '+c+' weighs '+w+'.'}
 }
 if(k%6===5){
 let code=shuffle([...'123456789'],r).slice(0,3+l)
 return {type:'Logic',title:'Mirror lock',hint:'Read '+code.join('')+' backwards, then swap the first two digits.',tiles:shuffle(code,r),answer:[code.at(-2),code.at(-1),...code.slice(0,-2).reverse()].join('|'),tip:'The second-to-last digit goes first.',why:'Reverse the order before swapping the first pair.'}
 }
 if(k%3===1){let ask=1+Math.floor(r()*(order.length-2));return {type:'Logic',title:'Shuffle the row',hint:'Start with '+order.join(' → ')+'. Swap the first and last, then reverse the whole row. Who is in position '+(ask+1)+'?',tiles,selectOne:true,answer:[a,...order.slice(1,-1).reverse(),order.at(-1)][ask],tip:'The two ends return to where they started.',why:'Only the middle reverses. '+[a,...order.slice(1,-1).reverse(),order.at(-1)].join(' → ')}}
 if(k%3===2){let chosen=order[Math.floor(r()*order.length)];return {type:'Logic',title:'Find the impostor',hint:'Only one suspect is lying. Who?',tiles,selectOne:true,clues:shuffle(order.map(n=>n+' says “'+(n===chosen?order[(order.indexOf(n)+1)%order.length]:chosen)+' is lying.”'),r),answer:chosen,tip:'Look for the name accused by everyone else.',why:chosen+' is the only one who disagrees.'}}
 return {type:'Logic',title:'Arrange the lineup',hint:'Tap in order, from first to last.',tiles,clues:shuffle(clues,r),answer:order.join('|'),tip:'Place '+a+' first.',why:order.join(' → ')}
}
const neighbors=i=>[i,i-1,i+1,i-3,i+3].filter(n=>n>=0&&n<9&&Math.abs(n%3-i%3)<=1)
function lights(r,l,k){let moves=shuffle([...Array(9).keys()],r).slice(0,2+2*l+k%2);return {game:'lights',type:'Logic',title:'Blackout',moves,why:'All nine lights are out.'}}
function groups(r,l){
 let packs=shuffle(themes,r).slice(0,2+l).map(([name,words])=>[name,takeWords(words.map(w=>[w]),3,r).map(x=>x[0])])
 return {game:'groups',type:'Word',title:'Find the trios',packs,tiles:shuffle(packs.flatMap(x=>x[1]),r),why:packs.map(x=>x[0]).join(' • ')}
}
function build(r,l){
 used=new Set();if(mode!=='trail')recent=mode==='practice'?read('recent')||[]:[]
 let seed=Math.floor(r()*240),types=['word','number','logic','search','sudoku','memory','lights','groups']
 let list=mode==='practice'&&category!=='mixed'?Array(6).fill(category):shuffle(['word','number','logic',...shuffle(types.slice(3),r).slice(0,3)],r)
 let puzzles=list.map((type,i)=>{
 const k=seed+i
 if(type==='word')return word(r,l,k)
 if(type==='number')return math(r,l,k)
 if(type==='logic')return logic(r,l,k)
 if(type==='groups')return groups(r,l)
 if(type==='lights')return lights(r,l,k)
 return miniGames(r,l,type)[['search','sudoku','memory'].indexOf(type)]
 })
 if(mode==='practice')save('recent',recent.slice(-150))
 return puzzles
}

let boardState={};
function miniGames(random,level,type){
 const size=6+level, letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 const target=type==='search'?takeWords(lex.filter(([w])=>w.length<=size&&w.length>=3+level),3+level,random).map(x=>x[0]):[];
 const grid=Array(size*size).fill('');
 const directions=level===0?[[1,0],[0,1]]:[[1,0],[0,1],[1,1],[-1,1],[-1,0],[0,-1],[1,-1],[-1,-1]];
 const paths={};
 for(const word of target){
  const pathsForWord=[];
  for(let start=0;start<grid.length;start++)for(const [dx,dy] of directions){
   const x=start%size,y=Math.floor(start/size);
   const endX=x+dx*(word.length-1),endY=y+dy*(word.length-1);
   if(endX<0||endX>=size||endY<0||endY>=size)continue;
   const cells=[...word].map((_,i)=>(y+dy*i)*size+x+dx*i);
   if(cells.every((cell,i)=>!grid[cell]||grid[cell]===word[i]))pathsForWord.push(cells);
  }
  if(!pathsForWord.length)return miniGames(random,level,type);
  paths[word]=pathsForWord[Math.floor(random()*pathsForWord.length)];
  paths[word].forEach((cell,i)=>grid[cell]=word[i]);
 }
 grid.forEach((c,i)=>{if(!c)grid[i]=letters[Math.floor(random()*26)]});
 const symbols=shuffle([1,2,3,4],random);
 const solution=Array.from({length:16},(_,i)=>symbols[(Math.floor(i/4)*2+Math.floor(i/8)+i%4)%4]);
 const givens=[...solution];
 function count(board){
  const at=board.indexOf(0);
  if(at<0)return 1;
  const r=Math.floor(at/4),c=at%4;
  let n=0;
  for(const digit of symbols){
   if(board.some((v,j)=>v===digit&&(Math.floor(j/4)===r||j%4===c||Math.floor(j/8)===Math.floor(r/2)&&Math.floor(j%4/2)===Math.floor(c/2))))continue;
   board[at]=digit;n+=count(board);board[at]=0;if(n>1)break;
  }
  return n;
 }
 for(const i of shuffle(Array.from({length:16},(_,i)=>i),random)){
  if(givens.filter(x=>!x).length>=6+2*level)break;
  givens[i]=0;if(count(givens)!==1)givens[i]=solution[i];
 }
 const pairs=shuffle([...'☀☾✦♥♣◆☁⚑♟♞♛⚓♫☎★▲●✿☂☕✈♠⚡✂'],random).slice(0,4+level);
 return [
  {game:'search',type:'Word',title:'Word Search',grid,size,target,paths,why:'You found every word.'},
  {game:'sudoku',type:'Number',title:'Mini Sudoku',givens,solution,why:'Each row, column, and 2 × 2 box contains 1 to 4.'},
  {game:'memory',type:'Logic',title:'Memory Match',tiles:shuffle([...pairs,...pairs],random),why:'You found every pair.'}
 ];
}
function playMini(p){
 const host=$('options');host.replaceChildren();
 const state=boardState;
 const text=(value,klass)=>{const el=document.createElement('p');el.className=klass;el.textContent=value;host.append(el);return el};
 const button=(label,action)=>{const el=document.createElement('button');el.textContent=label;el.onclick=action;return el};
 const complete=()=>{answers.push({correct:true});score++;persist();render();$('next').focus()};
 const commit=()=>{persist();playMini(p)};
 const board=document.createElement('div');board.className='mini-board '+p.game;
 if(p.game==='lights'){
 state.moves??=[...p.moves]
 text('Switch off every light. A tap flips the tile and its neighbors above, below and beside it.','clue')
 for(let i=0;i<9;i++){
 let on=neighbors(i).filter(n=>state.moves.includes(n)).length%2
 let el=button(on?'✦':'·',()=>{state.moves=state.moves.includes(i)?state.moves.filter(n=>n!==i):[...state.moves,i];if(!state.moves.length)complete();else commit()})
 if(on)el.className='lit';el.setAttribute('aria-label','Switch '+(i+1)+(on?' on':' off'));board.append(el)
 }
 host.append(board,button('Hint',()=>board.children[state.moves[0]].classList.add('chosen')),button('Reset',()=>{state.moves=[...p.moves];commit()}))
 }else if(p.game==='groups'){
 state.done??=[];state.picks??=[]
 text('Pick three words that belong together.','clue')
 state.done.forEach(i=>text('✓ '+p.packs[i][0]+' · '+p.packs[i][1].join(', '),'tip'))
 for(let w of p.tiles){
 let g=p.packs.findIndex(x=>x[1].includes(w));if(state.done.includes(g))continue
 let el=button(w,()=>{
 state.error=false;state.picks=state.picks.includes(w)?state.picks.filter(v=>v!==w):[...state.picks,w]
 if(state.picks.length===3){
 if(state.picks.every(v=>p.packs[g][1].includes(v)))state.done.push(g);else state.error=true
 state.picks=[]
 }
 if(state.done.length===p.packs.length)complete();else commit()
 });if(state.picks.includes(w))el.className='chosen';board.append(el)
 }
 host.append(board,button('Hint',()=>text('Look for '+p.packs.find((_,i)=>!state.done.includes(i))[0].toLowerCase()+'.','tip')))
 if(state.error)text('Try another trio.','tip')
 }else if(p.game==='search'){
  state.found??=[];
  text('Swipe in a straight line, or tap the first and last letters.','clue');
  text(p.target.map(word=>state.found.includes(word)?'✓ '+word:word).join('  ·  '),'word-list');
  board.style.setProperty('--cols',p.size);
  const highlighted=new Set(state.found.flatMap(word=>state.marks?.[word]||p.paths[word]));
  let start=null,anchor=null,drag=false;
  function line(a,b){
   const ax=a%p.size,ay=Math.floor(a/p.size),bx=b%p.size,by=Math.floor(b/p.size);
   const dx=bx-ax,dy=by-ay;
   if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [];
   return Array.from({length:1+Math.max(Math.abs(dx),Math.abs(dy))},(_,i)=>a+i*(Math.sign(dx)+p.size*Math.sign(dy)));
  }
  const preview=cells=>[...board.children].forEach((tile,i)=>tile.classList.toggle('trace',cells.includes(i)));
  function submit(cells){
   const str=cells.map(i=>p.grid[i]).join('');
   const word=p.target.find(w=>!state.found.includes(w)&&(w===str||w===[...str].reverse().join('')));
   if(!word){preview([]);return}
   state.found.push(word);(state.marks??={})[word]=cells;
   if(state.found.length===p.target.length)complete();else commit();
  }
  const cellAt=(x,y)=>{const hit=document.elementFromPoint(x,y)?.closest('[data-cell]');return hit&&board.contains(hit)?Number(hit.dataset.cell):null};
  p.grid.forEach((letter,i)=>{
   const el=button(letter,()=>{if(anchor===null){anchor=i;preview([i])}else{const a=anchor;anchor=null;submit(line(a,i))}});
   el.dataset.cell=i;el.classList.toggle('found',highlighted.has(i));el.setAttribute('aria-label',letter+', row '+(Math.floor(i/p.size)+1)+', column '+(i%p.size+1));board.append(el);
  });
  // Selection is handled by pointer events. Avoid a second click after the solved board disappears.
  board.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
  board.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;start=cellAt(e.clientX,e.clientY);drag=false;if(start!==null)board.setPointerCapture(e.pointerId)};
  board.onpointermove=e=>{if(start===null)return;const at=cellAt(e.clientX,e.clientY);if(at!==null&&at!==start)drag=true;if(drag&&at!==null)preview(line(start,at))};
  board.onpointerup=e=>{if(start===null)return;const at=cellAt(e.clientX,e.clientY),a=start;start=null;if(drag){anchor=null;submit(at===null?[]:line(a,at))}else if(anchor===null){anchor=a;preview([a])}else if(anchor===a){anchor=null;preview([])}else{const from=anchor;anchor=null;submit(line(from,a))}};
  board.onpointercancel=()=>{start=null;anchor=null;preview([])};
  board.addEventListener('click',e=>{if(e.detail)e.stopImmediatePropagation()},true);
  host.append(board);
  host.append(button('Hint',()=>{const word=p.target.find(w=>!state.found.includes(w));preview([p.paths[word][0]]);text('Look at the highlighted first letter of '+word+'.','tip')}));
 }else if(p.game==='sudoku'){
  state.values??=[...p.givens];
  text('Fill each row, column, and 2 × 2 box with the numbers 1–4.','clue');
  const selected=state.selected??p.givens.indexOf(0);
  state.values.forEach((value,i)=>{
   const el=button(value||'·',()=>{state.selected=i;playMini(p)});
   el.className=(p.givens[i]?'given ':'')+(selected===i?'chosen':'');el.disabled=!!p.givens[i];el.setAttribute('aria-label','Row '+(Math.floor(i/4)+1)+', column '+(i%4+1)+', '+(value||'empty'));board.append(el);
  });
  host.append(board);
  const pad=document.createElement('div');pad.className='pad';
  [1,2,3,4,0].forEach(d=>pad.append(button(d||'Erase',()=>{state.values[selected]=d;commit()})));host.append(pad);
  const controls=document.createElement('div');controls.className='pad';
  controls.append(button('Hint',()=>{const i=state.values.findIndex((v,j)=>v!==p.solution[j]);if(i>=0){state.selected=i;state.values[i]=p.solution[i];commit()}}),
   button('Check board',()=>{if(state.values.every((v,i)=>v===p.solution[i]))complete();else{const note=host.querySelector('.tip')||text('','tip');note.textContent=state.values.includes(0)?'There are still empty spaces.':'A number is out of place. Check the rows, columns, and boxes.'}}));host.append(controls);
 }else{
  state.matched??=[];state.flipped??=[];state.moves??=0;
  text(state.matched.length/2+' of '+p.tiles.length/2+' pairs · '+state.moves+(state.moves===1?' turn':' turns'),'clue');
  p.tiles.forEach((symbol,i)=>{
   const revealed=state.matched.includes(i)||state.flipped.includes(i);
   const el=button(revealed?symbol:'?',()=>{
    if(state.flipped.length===2)return;
    state.flipped.push(i);
    if(state.flipped.length===2){
     state.moves++;
     if(p.tiles[state.flipped[0]]===symbol){
      state.matched.push(...state.flipped);state.flipped=[];
      if(state.matched.length===p.tiles.length){complete();return}
     }else{
      setTimeout(()=>{if(boardState===state&&deck[index]===p){state.flipped=[];commit()}},750);
     }
    }
    commit();
   });
   el.disabled=revealed;el.className=revealed?'revealed':'';el.setAttribute('aria-label',revealed?'Card '+(i+1)+', '+symbol:'Flip card '+(i+1));board.append(el);
  });
  host.append(board);
  host.append(button('Hint',()=>{
   const first=state.flipped[0]??p.tiles.findIndex((_,i)=>!state.matched.includes(i));
   const second=p.tiles.findIndex((symbol,i)=>i!==first&&symbol===p.tiles[first]&&!state.matched.includes(i));
   if(second>=0&&state.flipped.length<2){
    board.children[first].classList.add('chosen');board.children[second].classList.add('chosen');
    const note=host.querySelector('.tip')||text('','tip');note.textContent='The highlighted cards are a pair.';
   }
  }));
 }
}

function currentAnswer(p){return p.type==='Number'?draft.join(''):draft.map(i=>p.tiles[i]).join(p.type==='Logic'?'|':'')}
function paintBoard(p,answered){
 if(!answered)persist();
 const board=$('options');board.replaceChildren();
 const make=(text,action,disabled=false)=>{const b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=action;return b};
 const clue=document.createElement('p');clue.className='clue';clue.textContent=p.hint;board.append(clue);
 if(p.clues){const list=document.createElement('ul');list.className='clues';p.clues.forEach(text=>{const li=document.createElement('li');li.textContent=text;list.append(li)});board.append(list)}
 const used=answered?answers[index].draft:draft;
 const result=document.createElement('div');result.className='slots';result.setAttribute('aria-label',p.type==='Number'?'Number sequence':p.type==='Word'?'Word slots':'Finishing order');
 if(p.type==='Number'){
   (p.sequence||[0]).forEach((value,i)=>{const item=document.createElement('span');item.textContent=i===(p.missing??0)?(used.join('')||'?'):value;if(i===(p.missing??0))item.className='blank';result.append(item)});
 }else{
   p.tiles.slice(0,p.selectOne?1:p.slots??p.tiles.length).forEach((_,i)=>{const b=make(used[i]===undefined?(p.type==='Logic'?String(i+1):'·'):p.tiles[used[i]],()=>{draft.splice(i,1);paintBoard(p,false)},answered||used[i]===undefined);b.setAttribute('aria-label',(p.type==='Logic'?'Position ':'Letter ')+(i+1)+(used[i]===undefined?', empty':', '+p.tiles[used[i]]+', remove'));result.append(b)});
 }
 board.append(result);
 if(answered)return;
 const pad=document.createElement('div');pad.className=p.type==='Number'?'pad numbers':p.type==='Logic'?'pad racers':'pad';
 const labels=p.tiles||'1234567890'.split('');
 labels.forEach((label,i)=>pad.append(make(label,()=>{if(p.selectOne)draft=[];draft.push(p.type==='Number'?label:i);paintBoard(p,false)},p.type==='Number'?draft.length>=4:draft.includes(i)||(!p.selectOne&&draft.length>=(p.slots??p.tiles.length)))));
 board.append(pad);
 const controls=document.createElement('div');controls.className='puzzle-controls';
 const hint=make(hinted?'Hint shown':'Hint',()=>{hinted=true;persist();paintBoard(p,false);board.querySelector('.tip').focus()},hinted);
 if(hinted){const tip=document.createElement('p');tip.className='tip';tip.tabIndex=-1;tip.textContent=p.tip;board.append(tip)}
 controls.append(hint,make('Undo',()=>{draft.pop();paintBoard(p,false)},!draft.length),
   make('Reset',()=>{draft=[];paintBoard(p,false)},!draft.length),
   make('Check answer',()=>{
     const correct=currentAnswer(p)===p.answer;
     answers.push({correct,draft:[...draft]});if(correct)score++;
     persist();render();$('next').focus();
   },p.type==='Number'?!draft.length:draft.length!==(p.selectOne?1:p.slots??p.tiles.length)));
 board.append(controls);
}

function showTrail(){
 const box=$('map');box.replaceChildren()
 for(let i=0;i<30;i++){
 const b=document.createElement('button');b.disabled=i>0&&!stars[i-1];b.textContent=(i+1)+' '+('★'.repeat(stars[i]||0)|| (b.disabled?'🔒':'▶'))
 b.onclick=()=>{stage=i;difficulty=Math.floor(i/10);$('journey').close();start('trail')};box.append(b)
 }
 $('journey').showModal()
}
$('trail').onclick=showTrail
function start(nextMode){
 mode=nextMode;index=0;score=0;answers=[];draft=[];hinted=false;boardState={};
 let seed=[...(mode==='trail'?'trail-'+stage:today+difficulty)].reduce((n,c)=>Math.imul(31,n)+c.charCodeAt(0)|0,17);
 const random=mode!=='practice'?()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296):Math.random;
 if(mode==='trail'){
 if(!trailDecks.length){
 recent=[]
 for(let n=0;n<30;n++){
 let x=87361+n*130719
 let pack=build(()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296),Math.floor(n/10))
 trailDecks.push(pack)
 }
 }
 deck=trailDecks[stage]
 }else deck=build(random,difficulty);
 if(mode==='daily'){
  const state=read(today+":v8:"+difficulty);
  if(state){index=state.index;score=state.score;answers=state.answers;hinted=!!state.hinted;draft=Array.isArray(state.draft)?state.draft:[];boardState=state.boardState||{};if(boardState.flipped?.length===2)boardState.flipped=[]}
 }
 $('daily').setAttribute('aria-pressed',mode==='daily');
 $('practice').setAttribute('aria-pressed',mode==='practice');
 render();
}
function persist(){if(mode==='daily')save(today+":v8:"+difficulty,{index,score,answers,hinted,boardState,draft})}
function render(focus=false){
 document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',mode==='practice'&&b.dataset.category===category));
 const streakState=streak();
 $('streak').textContent=streakState.count+' day streak'+(streakState.todayDone?' · Today complete':' · Finish today’s Daily Mix');
 const done=index===deck.length, next=$('next'), feedback=$('feedback');
 $('trail').textContent='Trail ★ '+totalStars()
 $('trail').setAttribute('aria-pressed',mode==='trail')
 $('best').textContent='Best mix · '+(read('best:arcade:'+difficulty)||0)+'/6';
 $('score').textContent=done?score+' of 6 correct':'Puzzle '+(index+1)+' of 6 · '+score+' correct';
 $('tag').textContent=(mode==='trail'?'Stage '+(stage+1)+' · ':'')+(done?'Results':deck[index].type);
 $('question').textContent=done?(score===6?'Perfect mix.':'Mix complete.'):deck[index].title;
 $('progress').innerHTML=deck.map((p,i)=>'<i class="'+(i<answers.length?(answers[i].correct?'hit':'miss'):i===index?'now':'')+'"></i>').join('');
 document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===difficulty));
 $('options').replaceChildren();feedback.textContent='';
 next.hidden=true;
 if(done){
  feedback.textContent=mode==='daily'?'A new mix arrives tomorrow. Quick Mix is open anytime.':'Try another mix and see if you can beat your score.';
  next.hidden=false;next.textContent='Play Quick Mix';next.onclick=()=>start('practice');
 if(mode==='trail'){
 feedback.textContent=score>=4?'Stage '+(stage+1)+' cleared! '+ '★'.repeat(score-3)+' • '+totalStars()+'/90 stars':'Solve four to unlock the next stage.'
 next.textContent=score<4?'Retry stage':stage===29?'View trail':'Next stage'
 next.onclick=()=>{if(score>=4){if(stage===29)return showTrail();stage++}difficulty=Math.floor(stage/10);start('trail')}
 }
 }else{
  const p=deck[index], answered=answers.length>index;
  if(p.game){if(!answered)playMini(p)}else paintBoard(p,answered);
  if(answered){
   feedback.textContent=(answers[index].correct?'Solved! ':'Here’s the solution. ')+p.why;
   next.hidden=false;next.textContent=index===5?'See results':'Next puzzle';
   next.onclick=()=>{index++;draft=[];hinted=false;boardState={};if(index===deck.length&&mode==='trail'&&score>=4){stars[stage]=Math.max(stars[stage]||0,score-3);save('trail-stars',stars)}if(index===deck.length&&mode==='daily')markComplete();if(index===deck.length&&score>(read('best:arcade:'+difficulty)||0))save('best:arcade:'+difficulty,score);persist();render(true)};
  }
 }
 if(focus)$('question').focus();
}
$('daily').onclick=()=>start('daily');$('practice').onclick=()=>start('practice');start('daily');

document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{difficulty=+b.dataset.level;start(mode==="trail"?"practice":mode)});


document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;start('practice');document.querySelector(".card").scrollIntoView({block:"start"})});
