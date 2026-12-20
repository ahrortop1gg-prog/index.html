/* ===== «Игры разума»: правила (исполняет хозяин комнаты) ===== */
const TOPIC='ymmind1',MAXP=6,MAXCH=8,START=3;
const COLS=['#ff5d6c','#4da3ff','#ffd23f','#36e0a0','#c77dff','#ff9a3c'];
const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const MAPS={rand:'Случайное',hex:'Шестиугольник',ring:'Кольцо',rect:'Прямоугольник',tri:'Треугольник',two:'Два острова',holes:'С дырами',star:'Звезда'};
const BOTN=['Бот Альфа','Бот Бета','Бот Гамма','Бот Дельта','Бот Омега'];
function genMap(kind,n){
  const R=n<=2?3:n<=4?4:5,S=new Set(),K=(q,r)=>q+','+r,hx=(cq,cr,rad)=>{for(let q=-rad;q<=rad;q++)for(let r=-rad;r<=rad;r++)if(Math.abs(q+r)<=rad)S.add(K(q+cq,r+cr));};
  if(kind==='rand'){const ks=Object.keys(MAPS).filter(k=>k!=='rand');kind=ks[Math.floor(Math.random()*ks.length)];}
  if(kind==='ring'){hx(0,0,R+(n<=2?1:0));for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++)if(Math.abs(q+r)<=1)S.delete(K(q,r));}
  else if(kind==='rect'){const h=R,w=R;for(let r=-h;r<=h;r++)for(let c=-w;c<=w;c++)S.add(K(c-Math.floor(r/2),r));}
  else if(kind==='tri'){const N=R*2+3;for(let q=0;q<=N;q++)for(let r=0;r<=N-q;r++)S.add(K(q-Math.floor(N/3),r-Math.floor(N/3)));}
  else if(kind==='two'){hx(-R,0,R-1);hx(R,0,R-1);for(let q=-1;q<=1;q++){S.add(K(q,0));S.add(K(q,-1));S.add(K(q-1,1));}}
  else if(kind==='star'){hx(0,0,R-1);DIRS.forEach((d,i)=>{const e=DIRS[(i+2)%6];for(let a=1;a<=2;a++)for(let b=0;b<=2-a;b++)S.add(K(d[0]*(R-1+a)+e[0]*b,d[1]*(R-1+a)+e[1]*b));});}
  else{hx(0,0,R);if(kind==='holes'){const all=[...S];let k=Math.floor(all.length*0.16);while(k-->0)S.delete(all[Math.floor(Math.random()*all.length)]);}}
  // оставляем самый большой связный кусок
  let best=[];const seen=new Set();
  for(const s of S){if(seen.has(s))continue;const comp=[s];seen.add(s);for(let i=0;i<comp.length;i++){const [q,r]=comp[i].split(',').map(Number);for(const d of DIRS){const k=K(q+d[0],r+d[1]);if(S.has(k)&&!seen.has(k)){seen.add(k);comp.push(k);}}}if(comp.length>best.length)best=comp;}
  const cells=best.map(s=>s.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  if(cells.length<n*7&&kind!=='hex')return genMap('hex',n);
  return {kind,cells};
}
function buildNb(cells){const ix={};cells.forEach((c,i)=>{ix[c[0]+','+c[1]]=i;});return cells.map(c=>DIRS.map(d=>ix[(c[0]+d[0])+','+(c[1]+d[1])]).filter(v=>v!==undefined));}
function newGame(){return {players:[],phase:'lobby',cfg:{map:'rand'},cells:[],own:[],ch:[],turn:0,pts:0,left:[],out:[],msg:'',fx:null,win:-1,round:0};}
function hostJoin(id,name,bot){const used=G.players.map(p=>p.col);let c=0;while(used.includes(c))c++;G.players.push({id,name,col:c,bot:!!bot});}
let NB=[];
function cnt(G,i){let n=0;for(const o of G.own)if(o===i)n++;return n;}
function startGame(G){const n=G.players.length,m=genMap(G.cfg.map,n);G.cells=m.cells;G.kind=m.kind;NB=buildNb(G.cells);G.own=G.cells.map(()=>-1);G.ch=G.cells.map(()=>0);
  G.left=G.players.map(()=>START);G.out=G.players.map(()=>false);G.turn=Math.floor(Math.random()*n);G.phase='place';G.pts=0;G.win=-1;G.round=0;G.fx=null;G.msg='Расставьте по '+START+' стартовые клетки';}
function nextTurn(G){const n=G.players.length;
  if(G.phase==='place'){for(let k=1;k<=n;k++){const j=(G.turn+k)%n;if(G.left[j]>0){G.turn=j;return;}}G.phase='play';G.round=1;G.turn=(G.turn+1)%n;G.pts=cnt(G,G.turn);G.msg='Игра началась!';return;}
  for(let k=1;k<=n;k++){const j=(G.turn+k)%n;if(!G.out[j]){if(j<=G.turn)G.round++;G.turn=j;G.pts=cnt(G,j);return;}}}
function checkOut(G){G.players.forEach((p,i)=>{if(!G.out[i]&&cnt(G,i)===0){G.out[i]=true;G.msg=p.name+' выбывает!';}});
  const al=G.players.map((p,i)=>i).filter(i=>!G.out[i]);if(al.length===1){G.phase='end';G.win=al[0];G.msg='🏆 '+G.players[al[0]].name+' захватил всё поле!';return true;}return false;}
// действие игрока i: {t:'put',c} | {t:'atk',a,b} | {t:'end'}
function act(G,i,m){
  if(G.phase!=='place'&&G.phase!=='play')return 'Игра не идёт.';
  if(i!==G.turn)return 'Сейчас не твой ход.';
  const nm=G.players[i].name;NB=NB.length===G.cells.length?NB:buildNb(G.cells);
  if(G.phase==='place'){if(m.t!=='put')return 'Поставь стартовую клетку.';const c=m.c|0;if(G.own[c]!==-1||c<0||c>=G.cells.length)return 'Эта клетка занята.';
    G.own[c]=i;G.ch[c]=1;G.left[i]--;G.fx={c:[c],k:'put'};nextTurn(G);return;}
  if(m.t==='end'){nextTurn(G);G.fx=null;G.msg='';return;}
  if(m.t==='put'){const c=m.c|0;if(c<0||c>=G.cells.length)return 'Нет такой клетки.';if(G.pts<=0)return 'Заряды закончились — нажми «Конец хода».';
    if(G.own[c]===i){if(G.ch[c]>=MAXCH)return 'В клетке уже максимум — '+MAXCH+'.';G.ch[c]++;G.pts--;G.fx={c:[c],k:'put'};return;}
    if(G.own[c]!==-1)return 'Чужую клетку можно только атаковать.';
    if(!NB[c].some(x=>G.own[x]===i))return 'Новая клетка должна касаться твоих.';
    G.own[c]=i;G.ch[c]=1;G.pts--;G.fx={c:[c],k:'put'};return;}
  if(m.t==='atk'){const a=m.a|0,b=m.b|0;if(G.own[a]!==i)return 'Выбери свою клетку.';if(G.own[b]===i||G.own[b]===-1||G.own[b]===undefined)return 'Атаковать можно только клетку соперника.';
    if(!NB[a].includes(b))return 'Клетки должны быть соседними.';if(G.ch[a]<2)return 'Для атаки нужно хотя бы 2 заряда.';
    const A=G.ch[a],D=G.ch[b],d=G.own[b],dn=G.players[d].name;G.ch[a]=1;let k;
    if(A>D){G.own[b]=i;G.ch[b]=A-D;k='cap';G.msg=nm+': '+A+' на '+D+' — захват! Осталось '+(A-D)+'.';}
    else if(A<D){G.ch[b]=D-A;k='hit';G.msg=nm+': '+A+' на '+D+' — у «'+dn+'» осталось '+(D-A)+'.';}
    else if(Math.random()<0.5){G.own[b]=i;G.ch[b]=1;k='cap';G.msg=nm+': '+A+' на '+D+' — повезло, захват!';}
    else{G.ch[b]=1;k='hit';G.msg=nm+': '+A+' на '+D+' — клетка устояла с 1 зарядом.';}
    G.fx={c:[a,b],k};checkOut(G);return;}
  return 'Неизвестное действие.';
}
// ход бота: возвращает одно действие
function botMove(G,i){NB=NB.length===G.cells.length?NB:buildNb(G.cells);const N=G.cells.length;
  if(G.phase==='place'){let best=-1,bs=-1e9;for(let c=0;c<N;c++){if(G.own[c]!==-1)continue;let s=Math.random()*2+NB[c].length*0.5;for(const x of NB[c]){if(G.own[x]===i)s+=3;else if(G.own[x]!==-1)s-=2.5;}if(s>bs){bs=s;best=c;}}return {t:'put',c:best};}
  // 1) выгодные атаки
  let ba=null,bs=0;for(let a=0;a<N;a++){if(G.own[a]!==i||G.ch[a]<2)continue;for(const b of NB[a]){const o=G.own[b];if(o===i||o===-1)continue;const A=G.ch[a],D=G.ch[b];let s=A>D?10+D*2+(A-D):A===D?(A>=3?2:0):(G.pts===0&&A>=D-1&&A>=4?0.5:0);if(s>bs){bs=s;ba={t:'atk',a,b};}}}
  if(ba)return ba;
  if(G.pts>0){ // 2) расширение и усиление границы
    let best=-1,sc=-1e9;for(let c=0;c<N;c++){let s=-1e9;
      if(G.own[c]===-1&&NB[c].some(x=>G.own[x]===i)){s=5+Math.random()*2;for(const x of NB[c])if(G.own[x]===-1)s+=0.6;else if(G.own[x]!==i)s-=G.ch[x]*0.5;}
      else if(G.own[c]===i&&G.ch[c]<MAXCH){let thr=0,mx=0;for(const x of NB[c])if(G.own[x]!==i&&G.own[x]!==-1){thr++;mx=Math.max(mx,G.ch[x]);}if(thr){s=3+mx-G.ch[c]*0.6+thr*0.4+Math.random();}else s=-5+Math.random();}
      if(s>sc){sc=s;best=c;}}
    if(best>=0&&sc>-1e8)return {t:'put',c:best};}
  return {t:'end'};
}
if(typeof module!=='undefined')module.exports={newGame,startGame,act,botMove,genMap,buildNb,MAPS,cnt,setG:g=>{G=g;}};
