const $=id=>document.getElementById(id), today=new Date().toDateString();
const read=key=>{try{return JSON.parse(localStorage.getItem('mindmix:'+key))}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem('mindmix:'+key,JSON.stringify(value))}catch{}};
let difficulty=1,mode,index,score,deck,answers;
function shuffle(items,random){const array=[...items];for(let i=array.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[array[i],array[j]]=[array[j],array[i]]}return array}

const wordBank=[[["PLANET","It orbits a star"],["GARDEN","A place to grow flowers"],["POCKET","A pouch sewn into clothing"],["PENCIL","It leaves a graphite mark"]],[["COMPASS","It points north"],["LANTERN","A portable light"],["ORCHARD","A grove of fruit trees"],["HORIZON","Where sky and land seem to meet"]],[["LABYRINTH","A winding maze"],["KALEIDOSCOPE","A tube that makes changing patterns"],["SILHOUETTE","A dark outline against light"],["HOURGLASS","A timer that uses sand"]]];
wordBank[0].push(['KETTLE','It heats water'],['BASKET','A woven carrier'],['ROCKET','It can launch into space'],['BUTTON','It fastens a shirt']);
wordBank[1].push(['TADPOLE','A young frog'],['KEYHOLE','An opening for a lock'],['BICYCLE','A two-wheeled ride'],['GLACIER','A slow-moving mass of ice']);
wordBank[2].push(['AMPHITHEATER','An open venue with rising rows of seats'],['CONSTELLATION','A named pattern of stars'],['THERMOMETER','It measures temperature'],['CHAMELEON','A color-changing reptile']);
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
function variation(random,level,i,wordPuzzle,numberPuzzle,logicPuzzle){
 const pick=n=>Math.floor(random()*n);
 wordPuzzle.tip='The word starts with '+wordPuzzle.answer[0]+' and has '+wordPuzzle.answer.length+' letters.';
 numberPuzzle.tip=numberPuzzle.why;
 logicPuzzle.tip='Start with '+logicPuzzle.answer.split('|')[0]+', then follow the clues.';
 if(i===1){
  const unit=3+pick(7),before=3+pick(8),after=2+level+pick(6);
  const setup=[
   'There are '+before+' bags with '+unit+' marbles each. Add '+after+' loose marbles. How many are there?',
   before+' trays hold '+unit+' pastries each. '+after+' pastries are sold. How many remain?',
   'A box has '+before+' packs of '+unit+' cards. You add '+after+' identical packs, then give away '+unit+' cards. How many remain?'
  ][level];
  const result=[before*unit+after,before*unit-after,(before+after-1)*unit][level];
  numberPuzzle={type:'Number',title:'Work out the total',hint:setup,answer:String(result),tip:'First calculate '+before+' × '+unit+'.',why:['Multiply, then add the loose marbles.','Multiply, then subtract the pastries sold.','Count all the packs, multiply, then subtract the cards given away.'][level]+' The total is '+result+'.'};
  const colors=shuffle(['Amber','Jade','Ruby','Pearl'],random);
  const badges=shuffle(['Sun','Moon','Star','Wave'],random);
  const safe=colors[0],sign=badges[0];
  logicPuzzle={type:'Logic',title:'Open the safe box',hint:'Choose the box that matches all the clues.',selectOne:true,tiles:shuffle(colors,random),answer:safe,
   clues:shuffle(colors.map((color,j)=>color+' has the '+badges[j]+' symbol.').concat(level===2?['The safe box has neither the '+badges[1]+' nor the '+badges[2]+' symbol.','The '+badges[3]+' box is unsafe.']:['The safe box has the '+sign+' symbol.']),random),
   tip:'Identify the symbol on the safe box before matching it to a color.',why:safe+' is the only box with the '+sign+' symbol.'};
 }
 return [wordPuzzle,numberPuzzle,logicPuzzle];
}
function interactiveDeck(random,level){
 const nameSets=[['Ada','Ben','Cy'],['Ivy','Leo','Mia','Noa'],['Bea','Finn','Jules','Kai','Ren']];
 const pick=n=>Math.floor(random()*n);
 const words=shuffle(wordBank[level],random);
 const groups=[0,1].map(i=>{
  const [word,clue]=words[i];
  let letters=shuffle([...word],random);
  if(letters.join('')===word)letters.reverse();
  const a=2+pick(7),b=2+pick(5), c=2+pick(4);
  const sequence=Array.from({length:5},(_,n)=>level===0?a+b*n:level===1?a+b*n+c*n*(n-1)/2:a+b*(2**n-1));
  const missing=i===0?2:4;
  const order=shuffle(nameSets[level],random);
  const options=shuffle(order,random);
  if(options.join()===order.join())options.reverse();
  const clues=order.slice(0,-1).map((name,j)=>level===0?name+' finishes immediately before '+order[j+1]+'.':j%2?order[j+1]+' finishes after '+name+'.':name+' finishes before '+order[j+1]+'.');
  return variation(random,level,i,
   {type:'Word',title:'Unscramble the word',hint:clue,tiles:letters,answer:word,why:'The word is '+word+'.'},
   {type:'Number',title:'Fill the missing number',hint:'Look at how the gaps change from one number to the next.',sequence,missing,answer:String(sequence[missing]),why:level===0?'Add '+b+' each time.':level===1?'The gaps start at '+b+' and grow by '+c+' each time.':'The gaps start at '+b+' and double each time.'},
   {type:'Logic',title:'Put the racers in order',hint:'Tap the racers from first to last.',tiles:options,clues:shuffle(clues,random),answer:order.join('|'),why:'The finishing order is '+order.join(' → ')+'.'}
  );
 });
 return groups.flat();
}

let boardState={};
function miniGames(random,level){
 const size=6+level, letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 const vocabulary=[['MINT','PLUM','PEAR','KIWI','FIG','LIME'],['CORAL','TIDAL','WAVES','SHELL','OTTER','REEF'],['GALAXY','COMET','LUNAR','ORBIT','NEBULA','SOLAR']];
 const target=shuffle(vocabulary[level],random).slice(0,3);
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
  if(!pathsForWord.length)return miniGames(random,level);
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
 const pairs=['☀','☾','✦','♥','♣','◆','☁','⚑'].slice(0,4+level);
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
 if(p.game==='search'){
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

function categoryDeck(random,level){
 const miniIndex={search:0,sudoku:1,memory:2}[category];
 if(miniIndex!==undefined)return Array.from({length:6},()=>miniGames(random,level)[miniIndex]);
 const type={word:'Word',number:'Number',logic:'Logic'}[category];
 if(category==='word'){
  return shuffle(wordBank[level],random).slice(0,6).map(([answer,hint])=>{
   const decoys=shuffle([...new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ')].filter(c=>!answer.includes(c)),random).slice(0,2+level);
   return {type:'Word',title:'Hunt for the hidden word',hint,answer,slots:answer.length,tiles:shuffle([...answer,...decoys],random),tip:'Start with '+answer[0]+'. Some tiles are decoys.',why:'The hidden word is '+answer+'.'};
  });
 }
 const all=Array.from({length:3},()=>interactiveDeck(random,level)).flat();
 return type?all.filter(p=>p.type===type):all.slice(0,3).concat(miniGames(random,level));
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
 labels.forEach((label,i)=>pad.append(make(label,()=>{if(p.selectOne)draft=[];draft.push(p.type==='Number'?label:i);paintBoard(p,false)},p.type==='Number'?draft.length>=4:draft.includes(i))));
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

function start(nextMode){
 mode=nextMode;index=0;score=0;answers=[];draft=[];hinted=false;boardState={};
 let seed=[...today+difficulty].reduce((n,c)=>Math.imul(31,n)+c.charCodeAt(0)|0,17);
 const random=mode==='daily'?()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296):Math.random;
 deck=mode==='daily'?interactiveDeck(random,difficulty).slice(0,3).concat(miniGames(random,difficulty)):categoryDeck(random,difficulty);
 if(mode==='daily'){
  const state=read(today+":arcade:"+difficulty);
  if(state){index=state.index;score=state.score;answers=state.answers;hinted=!!state.hinted;draft=Array.isArray(state.draft)?state.draft:[];boardState=state.boardState||{};if(boardState.flipped?.length===2)boardState.flipped=[]}
 }
 $('daily').setAttribute('aria-pressed',mode==='daily');
 $('practice').setAttribute('aria-pressed',mode==='practice');
 render();
}
function persist(){if(mode==='daily')save(today+":arcade:"+difficulty,{index,score,answers,hinted,boardState,draft})}
function render(focus=false){
 document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',mode==='practice'&&b.dataset.category===category));
 const streakState=streak();
 $('streak').textContent=streakState.count+' day streak'+(streakState.todayDone?' · Today complete':' · Finish today’s Daily Mix');
 const done=index===deck.length, next=$('next'), feedback=$('feedback');
 $('best').textContent='Best mix · '+(read('best:arcade:'+difficulty)||0)+'/6';
 $('score').textContent=done?score+' of 6 correct':'Puzzle '+(index+1)+' of 6 · '+score+' correct';
 $('tag').textContent=done?'Results':deck[index].type;
 $('question').textContent=done?(score===6?'Perfect mix.':'Mix complete.'):deck[index].title;
 $('progress').innerHTML=deck.map((p,i)=>'<i class="'+(i<answers.length?(answers[i].correct?'hit':'miss'):i===index?'now':'')+'"></i>').join('');
 document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===difficulty));
 $('options').replaceChildren();feedback.textContent='';
 next.hidden=true;
 if(done){
  feedback.textContent=mode==='daily'?'A new mix arrives tomorrow. Quick Mix is open anytime.':'Try another mix and see if you can beat your score.';
  next.hidden=false;next.textContent='Play Quick Mix';next.onclick=()=>start('practice');
 }else{
  const p=deck[index], answered=answers.length>index;
  if(p.game){if(!answered)playMini(p)}else paintBoard(p,answered);
  if(answered){
   feedback.textContent=(answers[index].correct?'Solved! ':'Here’s the solution. ')+p.why;
   next.hidden=false;next.textContent=index===5?'See results':'Next puzzle';
   next.onclick=()=>{index++;draft=[];hinted=false;boardState={};if(index===deck.length&&mode==='daily')markComplete();if(index===deck.length&&score>(read('best:arcade:'+difficulty)||0))save('best:arcade:'+difficulty,score);persist();render(true)};
  }
 }
 if(focus)$('question').focus();
}
$('daily').onclick=()=>start('daily');$('practice').onclick=()=>start('practice');start('daily');

document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{difficulty=+b.dataset.level;start(mode)});


document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;start('practice')});


