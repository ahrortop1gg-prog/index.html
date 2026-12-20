/* ===== «Игры разума»: сеть и экран ===== */
function hostMsg(from,m,host){const i=gi(from);
  if(m.t==='cfg'){if(!host||G.phase!=='lobby')return false;if(MAPS[m.map])G.cfg.map=m.map;return;}
  if(m.t==='bot'){if(!host||G.phase!=='lobby')return false;if(m.add){if(G.players.length>=MAXP)return 'Комната заполнена.';const k=G.players.filter(p=>p.bot).length;hostJoin('bot'+Date.now()+k,BOTN[k%BOTN.length],true);}else{const j=G.players.map(p=>p.bot).lastIndexOf(true);if(j>=0)G.players.splice(j,1);}return;}
  if(m.t==='start'){if(!host)return false;if(G.players.length<2)return 'Нужно минимум 2 игрока — позови друга или добавь бота.';startGame(G);return;}
  if(m.t==='lobby'){if(!host)return false;G.phase='lobby';G.note='';return;}
  if(m.t==='again'){if(!host)return false;startGame(G);return;}
  return act(G,i,m);
}
function viewFor(pid){return {code,me:pid,hostId:myId,tok:G.tok,phase:G.phase,note:G.note||'',cfg:G.cfg,kind:G.kind,players:G.players.map(p=>({id:p.id,name:p.name,col:p.col,bot:p.bot})),cells:G.cells,own:G.own,ch:G.ch,turn:G.turn,pts:G.pts,left:G.left,out:G.out,msg:G.msg,fx:G.fx,win:G.win,round:G.round};}
// боты ходят у хозяина комнаты
setInterval(()=>{if(!isHost||!G||(G.phase!=='place'&&G.phase!=='play'))return;const p=G.players[G.turn];if(!p||!p.bot)return;const e=act(G,G.turn,botMove(G,G.turn));if(typeof e==='string')act(G,G.turn,{t:'end'});broadcast();},650);
let sel=-1,selNext=-1,lastTok=-1,vNb=[],vKey='';
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(v*k);return 'rgb('+f(n>>16)+','+f((n>>8)&255)+','+f(n&255)+')';};
function tap(c){if(!V)return;const me=V.players.findIndex(p=>p.id===V.me);if(V.turn!==me||(V.phase!=='place'&&V.phase!=='play')){toast('Сейчас ход другого игрока');return;}
  if(V.phase==='place'){if(V.own[c]!==-1)return toast('Эта клетка занята');send({t:'put',c});return;}
  const o=V.own[c];
  if(o===me){if(sel===c){send({t:'put',c});}else{sel=c;render();}return;}
  if(o===-1){if(sel>=0&&V.ch[sel]>=2&&vNb[sel].includes(c)){selNext=c;send({t:'mov',a:sel,b:c});}else send({t:'put',c});return;}
  if(sel>=0&&vNb[sel].includes(c)){send({t:'atk',a:sel,b:c});return;}
  const src=vNb[c].filter(x=>V.own[x]===me&&V.ch[x]>=2).sort((a,b)=>V.ch[b]-V.ch[a]);
  if(src.length===1){send({t:'atk',a:src[0],b:c});sel=src[0];}else if(src.length>1){sel=src[0];toast('Выбери, какой своей клеткой напасть, потом нажми на соперника');render();}else toast('Рядом нет твоей клетки с 2+ зарядами');}
function render(){
  const inRoom=!!V,play=inRoom&&V.phase!=='lobby';
  $('home').style.display=inRoom?'none':'';$('room').style.display=inRoom?'':'none';
  $('lobby').style.display=play?'none':'';$('game').style.display=play?'block':'none';
  if(!inRoom)return;
  const host=V.me===V.hostId,me=V.players.findIndex(p=>p.id===V.me),n=V.players.length;
  if(!play){
    $('lcode').textContent=V.code;$('pc').textContent=n;
    $('plist').innerHTML=V.players.map(p=>`<div class="pl"><span class="dot" style="background:${COLS[p.col]}"></span>${esc(p.name)}<span class="r">${p.id===V.hostId?'хозяин':p.bot?'бот':''}${p.id===V.me?' · ты':''}</span></div>`).join('');
    $('maps').innerHTML=Object.keys(MAPS).map(k=>`<button data-m="${k}" class="${V.cfg.map===k?'on':''}" ${host?'':'disabled'} style="flex:0 0 auto;padding:8px 12px;font-size:13px">${MAPS[k]}</button>`).join('');
    $('maps').querySelectorAll('button').forEach(b=>b.onclick=()=>send({t:'cfg',map:b.dataset.m}));
    $('bots').style.display=host?'':'none';$('bStart').style.display=host?'':'none';
    $('lwait').textContent=V.note||(host?(n<2?'Позови друга по коду или добавь бота.':'Можно начинать!'):'Ждём, пока хозяин начнёт игру…');return;}
  const key=V.cells.length+'|'+V.cells[0]+'|'+V.cells[V.cells.length-1]+'|'+V.kind;if(key!==vKey){vKey=key;vNb=buildNb(V.cells);sel=-1;}
  if(selNext>=0){if(V.own[selNext]===me)sel=selNext;selNext=-1;}
  if(sel>=0&&(V.own[sel]!==me||V.turn!==me||V.phase!=='play'))sel=-1;
  $('gcode').textContent='Комната '+V.code;$('gmode').textContent=V.phase==='place'?'Расстановка':V.phase==='end'?'Финал':'Раунд '+V.round;
  $('bLobby').style.display=host?'':'none';
  const cn=V.players.map((p,i)=>V.own.filter(o=>o===i).length),sm=V.players.map((p,i)=>V.ch.reduce((a,v,c)=>a+(V.own[c]===i?v:0),0));
  $('sc').innerHTML=V.players.map((p,i)=>`<div class="pc ${i===V.turn&&V.phase!=='end'?'tn':''} ${V.out[i]?'dead':''}" style="--c:${COLS[p.col]}"><b>${esc(p.name)}${i===me?' (ты)':''}</b><span>⬢ ${cn[i]} · ⚡ ${sm[i]}</span></div>`).join('');
  const my=V.turn===me,tn=V.players[V.turn]?V.players[V.turn].name:'';
  let msg='';
  if(V.phase==='end')msg=V.msg;
  else if(V.phase==='place')msg=my?'Твой ход: поставь стартовую клетку (осталось '+V.left[me]+')':'Ставит клетку: '+esc(tn);
  else msg=my?'Твой ход · зарядов: '+V.pts:'Ходит: '+esc(tn);
  $('msg').innerHTML=msg;$('log').textContent=V.phase==='end'?'':(V.msg||'');
  // поле: объёмные соты, высота столбика растёт с зарядом
  const S=30,W3=Math.sqrt(3),SQ=0.62,HT=c=>V.own[c]===-1?4:9+V.ch[c]*6.5;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const P=V.cells.map((c,i)=>{const x=S*W3*(c[0]+c[1]/2),y=S*1.5*c[1]*SQ;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y-HT(i));y1=Math.max(y1,y);return [x,y];});
  const R2=S-1.2,vx=k=>R2*Math.cos(Math.PI/180*(60*k-30)),vy=k=>R2*Math.sin(Math.PI/180*(60*k-30))*SQ;
  const fx=V.fx&&V.tok!==lastTok?V.fx:null;let h='';
  V.cells.forEach((c,i)=>{const o=V.own[i],[x,y]=P[i],H=HT(i),col=o>=0?COLS[V.players[o]?V.players[o].col:0]:'#39416f';
    let cls='hx';if(o===-1)cls+=' em';if(i===sel)cls+=' sel';
    if(my&&V.phase==='play'){if(o===-1&&sel>=0&&V.ch[sel]>=2&&vNb[sel].includes(i))cls+=' go';else if(o===-1&&V.pts>0&&vNb[i].some(x2=>V.own[x2]===me))cls+=' can';if(sel>=0&&o!==me&&o!==-1&&vNb[sel].includes(i)&&V.ch[sel]>=2)cls+=' tg';}
    if(my&&V.phase==='place'&&o===-1)cls+=' can';
    if(fx&&fx.c.includes(i))cls+=' fx-'+fx.k;
    const pt=(k,dy)=>(x+vx(k)).toFixed(1)+' '+(y+vy(k)+dy).toFixed(1);let top='';for(let k=0;k<6;k++)top+=(k?'L':'M')+pt(k,-H);top+='Z';
    const s1='M'+pt(1,-H)+'L'+pt(2,-H)+'L'+pt(2,0)+'L'+pt(1,0)+'Z',s2='M'+pt(2,-H)+'L'+pt(3,-H)+'L'+pt(3,0)+'L'+pt(2,0)+'Z';
    h+=`<g class="${cls}" data-c="${i}"><path class="sd" d="${s1}" fill="${shade(col,0.5)}"/><path class="sd" d="${s2}" fill="${shade(col,0.7)}"/><path class="tp" d="${top}" fill="${col}"/>${o>=0?`<text x="${x.toFixed(1)}" y="${(y-H+6.5).toFixed(1)}">${V.ch[i]}</text>`:''}</g>`;});
  const pad=S+6;$('bd').innerHTML=`<svg viewBox="${(x0-pad).toFixed(0)} ${(y0-pad).toFixed(0)} ${(x1-x0+pad*2).toFixed(0)} ${(y1-y0+pad*2).toFixed(0)}" xmlns="http://www.w3.org/2000/svg">${h}</svg>`;
  $('bd').querySelectorAll('g').forEach(g=>g.onclick=()=>tap(+g.dataset.c));
  lastTok=V.tok;
  const acts=$('acts');acts.innerHTML='';
  if(V.phase==='play'&&my){const b1=document.createElement('button');b1.textContent=sel>=0?'Усилить выбранную +1':'Выбери свою клетку';b1.disabled=sel<0||V.pts<=0||V.ch[sel]>=MAXCH;b1.onclick=()=>send({t:'put',c:sel});
    const b2=document.createElement('button');b2.className='ok';b2.textContent='Конец хода';b2.onclick=()=>{sel=-1;send({t:'end'});};acts.append(b1,b2);}
  if(V.phase==='end'&&host){const b=document.createElement('button');b.className='ok';b.textContent='Сыграть ещё раз';b.onclick=()=>send({t:'again'});acts.append(b);}
  $('hint').style.display=V.phase==='end'?'none':'';
}
$('bStart').onclick=()=>send({t:'start'});$('bLobby').onclick=()=>send({t:'lobby'});
$('bBotAdd').onclick=()=>send({t:'bot',add:1});$('bBotDel').onclick=()=>send({t:'bot'});
$('bRules').onclick=()=>{$('rules').style.display='grid'};$('rules').onclick=()=>{$('rules').style.display='none'};
render();
