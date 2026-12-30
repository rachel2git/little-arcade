'use strict';
const $=id=>document.getElementById(id),rnd=n=>Math.floor(Math.random()*n),shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const catalog=[['memory','記憶翻翻牌','◆ ◆','翻開兩張，找到相同圖案。'],['solitaire','經典接龍','♠ ♥','紅黑交錯，從 A 排到 K。'],['minesweeper','踩地雷','💣 🚩','根據數字提示，找出所有地雷。'],['tetris','俄羅斯方塊','▟ ▚','旋轉、落下，消除整排方塊。'],['math','三位數加減','＋ −','兩個三位數，十題動動腦。'],['recall','過目不忘','● ▲','和上一張比，顏色與形狀一樣嗎？'],['snake','貪吃蛇','🐍','用方向鍵或螢幕按鈕移動。吃到食物得 1 分，碰到牆壁或蛇身就結束。']];
let active='',cleanup=()=>{},epoch=0;
const recordLabels={snake:r=>`${r.value} 分`,memory:r=>`${r.value} 次完成`,solitaire:r=>`${r.value} 次移動完成`,minesweeper:r=>`${r.value} 秒完成`,tetris:r=>`${r.value} 分`,math:r=>`${r.value} / 10`,recall:r=>`${r.value} / 20`};
const sharedRecords = {};
try { Object.assign(sharedRecords, JSON.parse(localStorage.getItem('little-arcade-records') || '{}')); } catch {}
function showRecord(id) {
  if (id !== active) return;
  const record = sharedRecords[id];
  $('record').textContent = record ? `本機最高紀錄：${recordLabels[id](record)}　${record.date}` : '本機最高紀錄：尚無紀錄';
}
function saveRecord(id, value, lower = false) {
  const old = sharedRecords[id];
  if (old && (lower ? value >= old.value : value <= old.value)) return false;
  sharedRecords[id] = { value, date: new Intl.DateTimeFormat('zh-TW').format(new Date()) };
  try { localStorage.setItem('little-arcade-records', JSON.stringify(sharedRecords)); } catch {}
  showRecord(id);
  return true;
}
$('games').innerHTML=catalog.map(([id,n,i,d])=>`<button class="game" data-game="${id}"><span class="icon" aria-hidden="true">${i}</span><strong>${n}</strong><small>${d}</small><span class="enter">開始玩 →</span></button>`).join('');
$('games').onclick=e=>{const b=e.target.closest('[data-game]');if(b)start(b.dataset.game)};
function home(){cleanup();epoch++;active='';$('home').hidden=false;$('play').hidden=true}function start(id){const c=catalog.find(x=>x[0]===id);if(!c)throw Error('未知遊戲');cleanup();cleanup=()=>{};epoch++;active=id;$('home').hidden=true;$('play').hidden=false;$('title').textContent=c[1];$('rules').textContent=c[3];$('board').innerHTML='';$('stats').textContent='';$('message').textContent='';showRecord(id);({memory,solitaire,minesweeper,tetris,math,recall,snake})[id]();window.scrollTo(0,0)}
$('back').onclick=home;$('restart').onclick=()=>start(active);document.querySelector('.brand').onclick=e=>{e.preventDefault();home()};
function memory(){const values=shuffle([...Array(8).keys()].flatMap(x=>[x,x])),icons=['🍎','🍋','🍇','🍉','🐶','🐱','🐼','🐰'];let shown=[],done=new Set(),moves=0,locked=false;const own=epoch;const render=()=>{$('stats').textContent=`已配對 ${done.size/2} / 8　翻牌 ${moves} 次`;$('board').innerHTML='<div class="memory">'+values.map((v,i)=>`<button class="tile ${done.has(i)?'matched':shown.includes(i)?'open':''}" data-i="${i}" aria-label="第 ${i+1} 張${done.has(i)?'，已配對':shown.includes(i)?'，'+icons[v]:'，未翻開'}" ${done.has(i)?'disabled':''}>${done.has(i)||shown.includes(i)?icons[v]:'✦'}</button>`).join('')+'</div>'};render();$('board').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||locked)return;const i=+b.dataset.i;if(done.has(i)||shown.includes(i))return;shown.push(i);if(shown.length===2){moves++;if(values[shown[0]]===values[shown[1]]){shown.forEach(x=>done.add(x));shown=[];if(done.size===16){const best=saveRecord('memory',moves,true);$('message').textContent=`全部找到了！用了 ${moves} 次配對。${best?' 新的最高紀錄！':''}`}}else{locked=true;setTimeout(()=>{if(epoch!==own)return;shown=[];locked=false;render()},850)}}render()};cleanup=()=>{$('board').onclick=null}}
function minesweeper(){
  const size=9,total=81,mineCount=10;let cells=Array.from({length:total},()=>({mine:false,open:false,flag:false,n:0})),started=false,over=false,flagMode=false,seconds=0,timer=null;
  $('rules').textContent='點格子翻開；切換「插旗模式」後可標記地雷。電腦也可按右鍵插旗。第一次點擊一定安全。';
  const neighbors=i=>{const r=Math.floor(i/size),c=i%size,out=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&rr<size&&cc>=0&&cc<size)out.push(rr*size+cc)}return out};
  function plant(safe){const blocked=new Set([safe,...neighbors(safe)]),choices=shuffle(Array.from({length:total},(_,i)=>i).filter(i=>!blocked.has(i)));choices.slice(0,mineCount).forEach(i=>cells[i].mine=true);cells.forEach((cell,i)=>cell.n=neighbors(i).filter(j=>cells[j].mine).length);started=true;timer=setInterval(()=>{seconds++;updateStats()},1000)}
  function updateStats(){const flags=cells.filter(c=>c.flag).length;$('stats').textContent=`地雷 ${mineCount} 顆　旗標 ${flags}　時間 ${seconds} 秒`}
  function reveal(i){const cell=cells[i];if(cell.open||cell.flag||over)return;if(!started)plant(i);cell.open=true;if(cell.mine){over=true;clearInterval(timer);cells.forEach(c=>{if(c.mine)c.open=true});$('message').textContent='踩到地雷了！按「重新開始」再挑戰。';render();return}if(cell.n===0)neighbors(i).forEach(reveal);if(cells.filter(c=>c.open&&!c.mine).length===total-mineCount){over=true;clearInterval(timer);cells.forEach(c=>{if(c.mine)c.flag=true});const result=Math.max(1,seconds),best=saveRecord('minesweeper',result,true);$('message').textContent=`成功找出所有地雷！用了 ${result} 秒。${best?' 新的全站最快紀錄！':''}`}render()}
  function toggleFlag(i){const cell=cells[i];if(cell.open||over)return;cell.flag=!cell.flag;render()}
  function render(){updateStats();$('board').innerHTML=`<div class="mine-controls"><button id="mine-mode" class="${flagMode?'primary':''}">${flagMode?'🚩 插旗模式':'👆 翻牌模式'}</button><span>${flagMode?'點格子可插旗':'點格子可翻開'}</span></div><div class="mine-grid" role="grid" aria-label="9 乘 9 踩地雷棋盤">${cells.map((c,i)=>`<button class="mine-cell ${c.open?'open':''} ${c.flag?'flagged':''} n${c.n}" data-mine-i="${i}" role="gridcell" aria-label="${c.open?(c.mine?'地雷':c.n?'周圍 '+c.n+' 顆地雷':'空白'):(c.flag?'已插旗':'未翻開')}" ${c.open?'disabled':''}>${c.open?(c.mine?'💣':c.n||''):(c.flag?'🚩':'')}</button>`).join('')}</div>`;$('mine-mode').onclick=()=>{flagMode=!flagMode;render()};$('board').querySelectorAll('[data-mine-i]').forEach(b=>{b.onclick=()=>flagMode?toggleFlag(+b.dataset.mineI):reveal(+b.dataset.mineI);b.oncontextmenu=e=>{e.preventDefault();toggleFlag(+b.dataset.mineI)}})}
  render();cleanup=()=>{clearInterval(timer);$('board').innerHTML=''}
}
function math(){let n=0,score=0,a,b,op,answered=false;function next(){if(n===10){const best=saveRecord('math',score);$('board').innerHTML=`<div class="quiz"><h2>挑戰完成</h2><div class="equation">${score} / 10</div><p>${best?'新的最高紀錄！':'再玩一次挑戰自己！'}</p></div>`;return}n++;a=100+rnd(900);b=100+rnd(900);op=rnd(2)?'+':'−';if(op==='−'&&b>a)[a,b]=[b,a];answered=false;$('stats').textContent=`第 ${n} / 10 題　答對 ${score} 題`;$('board').innerHTML=`<form class="quiz"><div class="equation">${a} ${op} ${b} = ?</div><label for="answer">你的答案</label><p><input id="answer" inputmode="numeric" autocomplete="off" type="number" required></p><button class="primary">確認答案</button></form>`;$('message').textContent='';$('answer').focus();$('board').querySelector('form').onsubmit=e=>{e.preventDefault();if(answered){next();return}if($('answer').value==='')return;answered=true;const correct=op==='+'?a+b:a-b,ok=+$('answer').value===correct;if(ok)score++;$('message').textContent=ok?'答對了！':`正確答案是 ${correct}。`;$('answer').disabled=true;const button=$('board').querySelector('button');button.textContent=n===10?'查看結果':'下一題';button.className='next-question';$('stats').textContent=`第 ${n} / 10 題　答對 ${score} 題`}}next()}
function recall(){$('rules').textContent='比較現在與上一張牌：顏色和形狀都相同選 Yes，任何一項不同選 No。';const shapes=['●','▲','■','◆'],colors=['#d53755','#2358d2','#198260','#914cb7'];let previous={s:rnd(4),c:rnd(4)},current,n=0,score=0;const show=x=>`<div class="shape" style="color:${colors[x.c]}" role="img" aria-label="${['紅','藍','綠','紫'][x.c]}色${['圓形','三角形','正方形','菱形'][x.s]}">${shapes[x.s]}</div>`;
function next(){if(n===20){const best=saveRecord('recall',score);$('board').innerHTML=`<div class="quiz"><h2>挑戰完成</h2><div class="equation">${score} / 20</div><p>${best?'新的最高紀錄！':'再玩一次挑戰自己！'}</p></div>`;return}n++;const kind=rnd(2)?3:rnd(3);current={s:kind&1?previous.s:(previous.s+1+rnd(3))%4,c:kind&2?previous.c:(previous.c+1+rnd(3))%4};$('stats').textContent=`第 ${n} / 20 題　答對 ${score} 題`;$('board').innerHTML=`<div class="quiz">${show(current)}<p>顏色和形狀都與上一張相同嗎？</p><div class="choices">${['No','Yes'].map((x,i)=>`<button data-choice="${i}">${x}</button>`).join('')}</div></div>`;$('board').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{const correct=Number(previous.s===current.s&&previous.c===current.c),ok=+b.dataset.choice===correct;if(ok)score++;$('message').textContent=ok?'答對了！':(correct?'正確答案是 Yes：顏色與形狀都相同。':'正確答案是 No：顏色或形狀不同。');previous=current;$('board').querySelector('.choices').innerHTML='<button id="next" class="next-question">記住這張，下一張</button>';$('next').onclick=()=>{$('message').textContent='';next()}})}$('board').innerHTML=`<div class="quiz"><p>先記住第一張的顏色與形狀</p>${show(previous)}<button id="ready" class="primary">記住了，開始</button></div>`;$('ready').onclick=next}
const pieces=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
let tetrisSpeed = '1';
function tetris(){let grid=Array.from({length:20},()=>Array(10).fill(0)),piece,x,y,color,next=rnd(7),bag=[],score=0,lines=0,paused=false,over=false,last=0;const palette=['','#44d0e8','#ffd05c','#b996fc','#67df9c','#f7779b','#678bff','#f9a86c'];$('rules').textContent='← → 移動，↑ 旋轉，↓ 加速，空白鍵落到底；P 暫停。手機可用右側按鈕。';$('board').innerHTML='<div class="tetris"><canvas id="canvas" width="300" height="600" tabindex="0" aria-label="俄羅斯方塊遊戲盤"></canvas><div class="side"><label class="game-speed tetris-speed">速度<select id="tetris-speed"><option value="1">快速</option><option value="1.4">中速</option><option value="1.8">慢速</option></select></label><div>下一塊</div><canvas id="nextpiece" width="120" height="90" style="width:120px"></canvas><button id="pause">暫停</button><div class="pad"><button data-act="left" aria-label="左移">←</button><button data-act="rotate" aria-label="旋轉">↻</button><button data-act="right" aria-label="右移">→</button><button data-act="down">↓</button><button data-act="drop" style="grid-column:span 2">落到底</button></div><p>填滿一整排就能消除。方塊疊到頂端即結束。</p></div></div>';const canvas=$('canvas'), ctx=canvas.getContext('2d');
const speed=$('tetris-speed');
speed.value=tetrisSpeed;
speed.onchange=()=>{
  tetrisSpeed=speed.value;
  last=Date.now();
  canvas.focus();
};
const fits=(p,xx,yy)=>p.every((row,j)=>row.every((v,i)=>!v||(xx+i>=0&&xx+i<10&&yy+j<20&&(yy+j<0||!grid[yy+j][xx+i]))));
function spawn(){const k=next;if(!bag.length)bag=shuffle([...Array(7).keys()]);next=bag.pop();piece=pieces[k].map(r=>r.slice());color=k+1;x=Math.floor((10-piece[0].length)/2);y=0;if(!fits(piece,x,y)){over=true;const best=saveRecord('tetris',score);$('message').textContent=`遊戲結束！得分 ${score}。${best?'新的最高紀錄！':'按「重新開始」再挑戰。'}`}const nc=$('nextpiece').getContext('2d');nc.clearRect(0,0,120,90);nc.fillStyle=palette[next+1];pieces[next].forEach((r,j)=>r.forEach((v,i)=>{if(v)nc.fillRect(i*24+10,j*24+16,22,22)}))}
function lock(){piece.forEach((r,j)=>r.forEach((v,i)=>{if(v&&y+j>=0)grid[y+j][x+i]=color}));const old=grid.length;grid=grid.filter(r=>r.some(v=>!v));const cleared=old-grid.length;while(grid.length<20)grid.unshift(Array(10).fill(0));score+=[0,100,300,500,800][cleared]*(1+Math.floor(lines/10));lines+=cleared;spawn()}
function down(){if(fits(piece,x,y+1))y++;else lock()}
function draw(){ctx.fillStyle='#15203a';ctx.fillRect(0,0,300,600);ctx.strokeStyle='#ffffff0b';for(let j=0;j<20;j++)for(let i=0;i<10;i++){ctx.strokeRect(i*30,j*30,30,30);if(grid[j][i]){ctx.fillStyle=palette[grid[j][i]];ctx.fillRect(i*30+1,j*30+1,28,28)}}ctx.fillStyle=palette[color];piece.forEach((r,j)=>r.forEach((v,i)=>{if(v)ctx.fillRect((x+i)*30+1,(y+j)*30+1,28,28)}));$('stats').textContent=`分數 ${score}　消除 ${lines} 排　等級 ${1+Math.floor(lines/10)}${paused?'　已暫停':''}`}
function action(a){if(a==='pause'){if(over)return;paused=!paused;$('pause').textContent=paused?'繼續':'暫停';draw();return}if(paused||over)return;if(a==='left'&&fits(piece,x-1,y))x--;if(a==='right'&&fits(piece,x+1,y))x++;if(a==='down')down();if(a==='drop'){while(fits(piece,x,y+1)){y++;score+=2}lock()}if(a==='rotate'){const p=piece[0].map((_,i)=>piece.map(r=>r[i]).reverse());for(const dx of [0,-1,1,-2,2])if(fits(p,x+dx,y)){piece=p;x+=dx;break}}draw()}
const key=e=>{if(e.target===speed)return;const a={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rotate',' ':'drop',p:'pause',P:'pause'}[e.key];if(a){e.preventDefault();action(a)}};document.addEventListener('keydown',key);$('pause').onclick=()=>action('pause');$('board').querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>action(b.dataset.act));const visibility=()=>{if(document.hidden&&!paused&&!over)action('pause')};document.addEventListener('visibilitychange',visibility);spawn();draw();last=Date.now();const timer=setInterval(()=>{if(paused||over)return;if(Date.now()-last>Math.max(100,800-lines*16)*Number(tetrisSpeed)){down();draw();last=Date.now()}},50);cleanup=()=>{clearInterval(timer);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility)}}
function solitaire(){const suits=['♠','♥','♣','♦'],red=c=>c.s%2===1,label=c=>(['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][c.r])+suits[c.s];let deck=shuffle(suits.flatMap((_,s)=>Array.from({length:13},(_,i)=>({s,r:i+1,up:false})))),cols=Array.from({length:7},()=>[]),found=[[],[],[],[]],stock,waste=[],selected=null,moves=0,history=[];for(let j=0;j<7;j++){for(let i=0;i<=j;i++)cols[j].push(deck.pop());cols[j].at(-1).up=true}stock=deck;
$('rules').textContent='點一下牌自動移動：優先收至上方，否則放到左起第一個合適欄位。點牌疊中的牌可整疊移動；可用「復原一步」撤回。下方紅黑交錯遞減，空欄只能放 K；上方同花色由 A 遞增到 K。牌堆每次翻一張，可重複翻牌。';
function snapshot(){history.push(JSON.stringify({cols,found,stock,waste,moves}));if(history.length>200)history.shift()}
const card=(c,src,i,extra='')=>`<button class="card ${!c.up?'down':red(c)?'red':''} ${selected?.src===src&&selected.i===i?'selected':''}" ${extra} data-src="${src}" data-i="${i}" aria-label="${c.up?label(c):'背面牌'}">${c.up?label(c):''}</button>`;
function render(){const count=found.reduce((n,a)=>n+a.length,0);$('stats').textContent=`已收集 ${count} / 52 張　移動 ${moves} 次`;$('board').innerHTML=`<div class="solactions"><button id="undo" ${history.length?'':'disabled'}>復原一步</button><button id="auto">可收的牌上移</button></div><div class="solitaire"><div class="soltop"><button class="pile" id="stock">${stock.length?'翻牌 '+stock.length:'重新翻牌'}</button><div>${waste.length?card(waste.at(-1),'w',waste.length-1):'<div class="pile">棄牌區</div>'}</div><div></div>${found.map((f,i)=>`<button class="pile ${f.length?'card '+(red(f.at(-1))?'red':''):''}" data-found="${i}">${f.length?label(f.at(-1)):suits[i]+' A'}</button>`).join('')}</div><div class="columns">${cols.map((c,j)=>`<div class="column" style="min-height:${Math.max(370,c.length*44+104)}px"><button class="pile" style="width:100%" data-col="${j}">K</button>${c.map((a,i)=>card(a,''+j,i,`style="top:${i*44}px"`)).join('')}</div>`).join('')}</div></div>`;if(count===52)$('message').textContent='恭喜！52 張牌全部完成接龍。';$('stock').onclick=()=>{snapshot();if(stock.length){const c=stock.pop();c.up=true;waste.push(c)}else{stock=waste.reverse().map(c=>({...c,up:false}));waste=[]}selected=null;moves++;render()};$('undo').onclick=()=>{if(!history.length)return;({cols,found,stock,waste,moves}=JSON.parse(history.pop()));selected=null;$('message').textContent='';render()};$('auto').onclick=()=>{let changed=false;for(const src of ['w','0','1','2','3','4','5','6']){const arr=src==='w'?waste:cols[+src],c=arr.at(-1);if(c?.up&&c.r===found[c.s].length+1){selected={src,i:arr.length-1};move('f',c.s);changed=true;break}}if(!changed)$('message').textContent='目前沒有可以上移的牌。'};$('board').querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{const src=b.dataset.src,i=+b.dataset.i,arr=src==='w'?waste:cols[+src];if(!arr[i].up)return;selected={src,i};const c=arr[i];if(i===arr.length-1&&c.r===found[c.s].length+1){move('f',c.s);return}for(let j=0;j<cols.length;j++){if(src===''+j)continue;const top=cols[j].at(-1);if(top?top.up&&red(top)!==red(c)&&top.r===c.r+1:c.r===13&&(src==='w'||i>0)){move('c',j);return}}selected=null;render();$('message').textContent='這張牌目前沒有可移動的位置。'});$('board').querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>move('c',+b.dataset.col));$('board').querySelectorAll('[data-found]').forEach(b=>b.onclick=()=>{if(selected)move('f',+b.dataset.found)})}
function move(type,dest){if(!selected)return false;const src=selected.src,arr=src==='w'?waste:cols[+src],moving=arr.slice(selected.i),c=moving[0];let valid=false;if(type==='f')valid=moving.length===1&&c.s===dest&&c.r===found[dest].length+1;else{const top=cols[dest].at(-1);valid=src!==''+dest&&(!top?c.r===13:top.up&&red(top)!==red(c)&&top.r===c.r+1)}if(!valid){$('message').textContent='這裡不能放這張牌，請選其他位置。';return false}snapshot();arr.splice(selected.i);(type==='f'?found[dest]:cols[dest]).push(...moving);if(src!=='w'&&arr.length)arr.at(-1).up=true;selected=null;moves++;$('message').textContent='';render();return true}render()}
// The later declaration intentionally replaces the original compact solitaire implementation.
function solitaire(){
  const suits=['♠','♥','♣','♦'], red=c=>c.s%2===1;
  const ranks=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const label=c=>ranks[c.r]+suits[c.s];
  let deck=shuffle(suits.flatMap((_,s)=>Array.from({length:13},(_,i)=>({s,r:i+1,up:false}))));
  let cols=Array.from({length:7},()=>[]),found=[[],[],[],[]],stock,waste=[],selected=null,moves=0,history=[],autoFinishing=false;
  const own=epoch;
  for(let j=0;j<7;j++){for(let i=0;i<=j;i++)cols[j].push(deck.pop());cols[j].at(-1).up=true}stock=deck;
  $('rules').textContent='';
  const snapshot=()=>{history.push(JSON.stringify({cols,found,stock,waste,moves}));if(history.length>200)history.shift()};
  const card=(c,src,i,top)=>`<button class="card ${!c.up?'down':red(c)?'red':''}" data-src="${src}" data-i="${i}" style="top:${top}px" aria-label="${c.up?label(c):'背面牌'}">${c.up?`<span class="card-corner"><span>${ranks[c.r]}</span><span>${suits[c.s]}</span></span>`:''}</button>`;
  const canTableau=(c,col)=>{const top=col.at(-1);return top?top.up&&red(top)!==red(c)&&top.r===c.r+1:c.r===13};
  function move(type,dest){if(!selected)return false;const src=selected.src,arr=src==='w'?waste:cols[+src],moving=arr.slice(selected.i),c=moving[0];const valid=type==='f'?moving.length===1&&c.s===dest&&c.r===found[dest].length+1:src!==''+dest&&canTableau(c,cols[dest]);if(!valid){$('message').textContent='這裡不能放這張牌。';return false}snapshot();arr.splice(selected.i);(type==='f'?found[dest]:cols[dest]).push(...moving);if(src!=='w'&&arr.length)arr.at(-1).up=true;selected=null;moves++;$('message').textContent='';render();return true}
  function render(){
    const count=found.reduce((n,a)=>n+a.length,0), topAt=(c,i)=>c.slice(0,i).reduce((n,a)=>n+(a.up?32:18),0);
    $('stats').textContent=`已收集 ${count} / 52 張　移動 ${moves} 次`;
    $('board').innerHTML=`<div class="solactions"><button id="undo" ${history.length?'':'disabled'}>復原一步</button><button id="auto">可收的牌上移</button></div><div class="solitaire"><div class="soltop"><button class="pile" id="stock">${stock.length?'翻牌 '+stock.length:'重新翻牌'}</button><div>${waste.length?card(waste.at(-1),'w',waste.length-1,0):'<div class="pile">棄牌區</div>'}</div><div></div>${found.map((f,i)=>`<button class="pile ${f.length?'card '+(red(f.at(-1))?'red':''):''}" data-found="${i}">${f.length?label(f.at(-1)):suits[i]+' A'}</button>`).join('')}</div><div class="columns">${cols.map((c,j)=>`<div class="column" style="min-height:${Math.max(290,(c.length?topAt(c,c.length-1):0)+116)}px"><button class="pile" data-col="${j}">K</button>${c.map((a,i)=>card(a,''+j,i,topAt(c,i))).join('')}</div>`).join('')}</div></div>`;
    if(count===52){const best=saveRecord('solitaire',moves,true);$('message').textContent=`恭喜完成接龍！${best?'新的最高紀錄！':''}`}
    $('stock').onclick=()=>{snapshot();if(stock.length){const c=stock.pop();c.up=true;waste.push(c)}else{stock=waste.reverse().map(c=>({...c,up:false}));waste=[]}selected=null;moves++;render()};
    $('undo').onclick=()=>{if(!history.length)return;({cols,found,stock,waste,moves}=JSON.parse(history.pop()));selected=null;$('message').textContent='';render()};
    $('auto').onclick=()=>{for(const src of ['w','0','1','2','3','4','5','6']){const arr=src==='w'?waste:cols[+src],c=arr.at(-1);if(c?.up&&c.r===found[c.s].length+1){selected={src,i:arr.length-1};move('f',c.s);return}}$('message').textContent='目前沒有可以上移的牌。'};
    $('board').querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{const src=b.dataset.src,i=+b.dataset.i,arr=src==='w'?waste:cols[+src],c=arr[i];if(!c.up)return;selected={src,i};if(i===arr.length-1&&c.r===found[c.s].length+1){move('f',c.s);return}const dest=cols.findIndex((col,j)=>src!==''+j&&canTableau(c,col));if(dest>=0){move('c',dest);return}selected=null;$('message').textContent='這張牌目前沒有可移動的位置。'});
    $('board').querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>move('c',+b.dataset.col));
    $('board').querySelectorAll('[data-found]').forEach(b=>b.onclick=()=>{const i=+b.dataset.found;if(selected){move('f',i);return}const c=found[i].at(-1);if(!c)return;const dest=cols.findIndex(col=>canTableau(c,col));if(dest<0){$('message').textContent='這張完成牌目前沒有可放回的位置。';return}snapshot();found[i].pop();cols[dest].push(c);moves++;$('message').textContent='已把完成牌放回下方牌列。';render()});
    if(count<52&&!autoFinishing&&cols.every(col=>col.every(c=>c.up))){
      autoFinishing=true;$('message').textContent='下方牌已全部翻開，正在自動完成接龍…';
      setTimeout(()=>{if(epoch!==own)return;found=suits.map((_,s)=>Array.from({length:13},(_,i)=>({s,r:i+1,up:true})));stock=[];waste=[];cols=Array.from({length:7},()=>[]);moves++;render()},650);
    }
  }
  render();
}
if(document.modelContext?.registerTool){try{Promise.resolve(document.modelContext.registerTool({name:'start_game',description:'開始指定遊戲，會重新開始該遊戲。',inputSchema:{type:'object',properties:{game:{type:'string',enum:catalog.map(x=>x[0])}},required:['game'],additionalProperties:false},execute:({game})=>{start(game);return {game,title:$('title').textContent}}})).catch(()=>{})}catch{}}

let snakeSpeed = '220';

function snake() {
  const size = 20;
  const cell = 16;
  const directions = {
    ArrowUp: [0, -1], ArrowDown: [0, 1],
    ArrowLeft: [-1, 0], ArrowRight: [1, 0]
  };
  const body = [[10, 10], [9, 10], [8, 10]];
  let direction = directions.ArrowRight;
  const turns = [];
  let score = 0;
  let timer;
  let finished = false;
  let started = false;
  let hasMoved = false;
  const restart = $('restart');
  const restartLabel = restart.textContent;
  restart.textContent = '再來一局';

  $('board').innerHTML = `<div class="snake">
    <div class="snake-field">
      <canvas id="snake-board" width="320" height="320" tabindex="0" aria-label="貪吃蛇遊戲盤"></canvas>
      <div id="snake-effects" aria-hidden="true"></div>
    </div>
    <div class="snake-controls">
      <label class="game-speed">速度
        <select id="snake-speed">
          <option value="155">快速</option>
          <option value="220">中速</option>
          <option value="320">慢速</option>
          <option value="480">極慢速</option>
        </select>
      </label>
      <button id="snake-toggle" class="primary">開始</button>
      <div class="snake-pad" aria-label="方向控制">
        <button data-key="ArrowUp" aria-label="上">↑</button>
        <button data-key="ArrowLeft" aria-label="左">←</button>
        <button data-key="ArrowDown" aria-label="下">↓</button>
        <button data-key="ArrowRight" aria-label="右">→</button>
      </div>
    </div>
  </div>`;
  const canvas = $('snake-board');
  const effects = $('snake-effects');
  const ctx = canvas.getContext('2d');
  const toggle = $('snake-toggle');
  const speed = $('snake-speed');
  speed.value = snakeSpeed;
  const occupies = (x, y, segments) => segments.some(([sx, sy]) => sx === x && sy === y);

  function placeFood() {
    const empty = [];
    const margin = score < 10 ? 1 : 0;
    for (let y = margin; y < size - margin; y++) {
      for (let x = margin; x < size - margin; x++) {
        if (!occupies(x, y, body)) empty.push([x, y]);
      }
    }
    return empty[rnd(empty.length)];
  }

  let food = placeFood();
  function draw() {
    ctx.fillStyle = '#142d2a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#ffffff12';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) ctx.strokeRect(x * cell, y * cell, cell, cell);
    }
    if (food) {
      ctx.fillStyle = '#ff9484';
      ctx.beginPath();
      ctx.arc((food[0] + 0.5) * cell, (food[1] + 0.5) * cell, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    body.forEach(([x, y], index) => {
      ctx.fillStyle = index === 0 ? '#c0f77e' : '#56d6a0';
      ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
    });
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function finish(reason) {
    stop();
    finished = true;
    toggle.disabled = true;
    saveRecord('snake', score);
    $('message').textContent = `${reason}得分 ${score} 分。按「再來一局」再試一次。`;
    $('restart').focus();
  }

  function step() {
    direction = turns.shift() ?? direction;
    const x = body[0][0] + direction[0];
    const y = body[0][1] + direction[1];
    const eating = x === food[0] && y === food[1];
    const obstacles = eating ? body : body.slice(0, -1);
    if (x < 0 || x >= size || y < 0 || y >= size || occupies(x, y, obstacles)) {
      finish('遊戲結束！');
      return;
    }

    hasMoved = true;
    body.unshift([x, y]);
    if (eating) {
      score++;
      const flash = document.createElement('span');
      flash.className = 'snake-food-flash';
      flash.style.left = ((x + 0.5) / size * 100) + '%';
      flash.style.top = ((y + 0.5) / size * 100) + '%';
      effects.replaceChildren(flash);
      $('stats').textContent = `得分 ${score}`;
      food = placeFood();
    } else {
      body.pop();
    }
    draw();
    if (!food) finish('恭喜填滿棋盤！');
  }

  function pause() {
    stop();
    toggle.textContent = '繼續';
    $('message').textContent = '已暫停。';
  }

  function steer(next) {
    if (finished || (started && timer === undefined)) return;
    if (!started) resume();
    if (!hasMoved && !turns.length) {
      const tailStep = next === directions.ArrowLeft ? 1 : -1;
      body[1][0] = body[0][0] + tailStep;
      body[2][0] = body[0][0] + 2 * tailStep;
      if (occupies(...food, body)) food = placeFood();
      turns.push(next);
      draw();
      return;
    }
    const previous = turns.at(-1) ?? direction;
    if (turns.length >= 2 || previous === next) return;
    if (next[0] + previous[0] === 0 && next[1] + previous[1] === 0) return;
    turns.push(next);
  }

  function keydown(event) {
    if (!Object.hasOwn(directions, event.key) || finished || event.target === speed) return;
    event.preventDefault();
    if (!event.repeat) steer(directions[event.key]);
  }

  function onVisibilityChange() {
    if (document.hidden && timer !== undefined) pause();
  }

  speed.onchange = () => {
    snakeSpeed = speed.value;
    canvas.focus();
    if (timer === undefined) return;
    stop();
    timer = setInterval(step, Number(snakeSpeed));
  };

  function resume() {
    started = true;
    timer = setInterval(step, Number(snakeSpeed));
    toggle.textContent = '暫停';
    $('message').textContent = '';
    canvas.focus();
  }

  toggle.onclick = () => {
    if (timer === undefined) resume();
    else pause();
  };
  $('board').querySelectorAll('[data-key]').forEach(button => {
    button.onclick = () => steer(directions[button.dataset.key]);
  });
  document.addEventListener('keydown', keydown);
  document.addEventListener('visibilitychange', onVisibilityChange);
  cleanup = () => {
    stop();
    restart.textContent = restartLabel;
    document.removeEventListener('keydown', keydown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
  $('stats').textContent = '得分 0';
  draw();
}
