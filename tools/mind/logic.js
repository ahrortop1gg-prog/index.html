/* ===== «Игры разума»: правила (исполняет хозяин комнаты) ===== */
const TOPIC='ymmind1',MAXP=6,MAXCH=8,START=3;
const COLS=['#ff5d6c','#4da3ff','#ffd23f','#36e0a0','#c77dff','#ff9a3c'];
const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const MAPS={rand:'Случайное',isles:'Острова и мосты',rooms:'Комнаты и коридоры',wheel:'Колесо',snake:'Змейка',holes:'С дырами',hex:'Сплошное'};
const BOTN=['Бот Альфа','Бот Бета','Бот Гамма','Бот Дельта','Бот Омега'];
function genMap(kind,n){
  const R=n<=2?3:n<=4?4:5,S=new Set(),K=(q,r)=>q+','+r,hx=(cq,cr,rad)=>{for(let q=-rad;q<=rad;q++)for(let r=-rad;r<=rad;r++)if(Math.abs(q+r)<=rad)S.add(K(q+cq,r+cr));};
  const rnd=k=>Math.floor(Math.random()*k),dist=(a,b)=>(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[0]+a[1]-b[0]-b[1]))/2;
  const line=(a,b)=>{const N=dist(a,b);for(let i=0;i<=N;i++){const t=N?i/N:0,q=a[0]+(b[0]-a[0])*t+1e-6,r=a[1]+(b[1]-a[1])*t+2e-6,z=-q-r;let rq=Math.round(q),rr=Math.round(r),rz=Math.round(z);const dq=Math.abs(rq-q),dr=Math.abs(rr-r),dz=Math.abs(rz-z);if(dq>dr&&dq>dz)rq=-rr-rz;else if(dr>dz)rr=-rq-rz;S.add(K(rq,rr));}};
  if(kind==='rand'){const ks=['isles','isles','rooms','rooms','wheel','snake','holes'];kind=ks[rnd(ks.length)];}
  const B=R+2; // радиус области
  const nodes=[];const place=(cnt,minD)=>{let tr=0;while(nodes.length<cnt&&tr++<900){const q=rnd(B*2+1)-B,r=rnd(B*2+1)-B;if(Math.abs(q+r)>B)continue;if(nodes.every(o=>dist(o,[q,r])>=minD))nodes.push([q,r]);}};
  const link=()=>{const inT=[0],ed=[];while(inT.length<nodes.length){let bi=-1,bj=-1,bd=1e9;for(const i of inT)for(let j=0;j<nodes.length;j++){if(inT.includes(j))continue;const d=dist(nodes[i],nodes[j]);if(d<bd){bd=d;bi=i;bj=j;}}inT.push(bj);ed.push([bi,bj]);}
    for(let k=0;k<Math.ceil(nodes.length/3);k++){const i=rnd(nodes.length);let bj=-1,bd=1e9;for(let j=0;j<nodes.length;j++){if(j===i||ed.some(e=>(e[0]===i&&e[1]===j)||(e[0]===j&&e[1]===i)))continue;const d=dist(nodes[i],nodes[j]);if(d<bd){bd=d;bj=j;}}if(bj>=0)ed.push([i,bj]);}
    for(const e of ed)line(nodes[e[0]],nodes[e[1]]);};
  if(kind==='isles'){place(n<=2?4:n<=4?6:8,4);link();nodes.forEach((c,i)=>hx(c[0],c[1],i%3===2?2:1));}
  else if(kind==='rooms'){place(n<=2?6:n<=4?9:12,3);link();nodes.forEach((c,i)=>{if(i%4===0)hx(c[0],c[1],2);else if(i%2)hx(c[0],c[1],1);});}
  else if(kind==='wheel'){const D=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],rad=R;D.forEach(d=>nodes.push([d[0]*rad,d[1]*rad]));for(let i=0;i<6;i++){line(nodes[i],nodes[(i+1)%6]);if(i%2===0||n>2)line(nodes[i],[0,0]);}nodes.forEach((c,i)=>hx(c[0],c[1],i%2?1:2));hx(0,0,n>4?2:1);}
  else if(kind==='snake'){const w=R+1;let dir=1;for(let row=-R;row<=R;row+=2){const a=[-w-Math.floor(row/2),row],b=[w-Math.floor(row/2),row];line(a,b);if(row+2<=R){const e=dir>0?b:a,f=[e[0]-1+(dir>0?0:0),row+2];line(e,[dir>0?w-Math.floor((row+2)/2):-w-Math.floor((row+2)/2),row+2]);}dir=-dir;hx(rnd(w*2-2)-w+1-Math.floor(row/2),row,1);if(n>2)hx(rnd(w*2-2)-w+1-Math.floor(row/2),row,1);}}
  else{hx(0,0,R);if(kind==='holes'){const all=[...S];let k=Math.floor(all.length*0.22);while(k-->0)S.delete(all[rnd(all.length)]);}}
  // оставляем самый большой связный кусок
  let best=[];const seen=new Set();
  for(const s of S){if(seen.has(s))continue;const comp=[s];seen.add(s);for(let i=0;i<comp.length;i++){const [q,r]=comp[i].split(',').map(Number);for(const d of DIRS){const k=K(q+d[0],r+d[1]);if(S.has(k)&&!seen.has(k)){seen.add(k);comp.push(k);}}}if(comp.length>best.length)best=comp;}
  const cells=best.map(s=>s.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  if(cells.length<n*8&&kind!=='hex')return genMap(kind==='holes'?'hex':kind,n);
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
  if(m.t==='mov'){const a=m.a|0,b=m.b|0;if(G.own[a]!==i)return 'Выбери свою клетку.';if(G.own[b]!==-1)return 'Шагать можно только на пустую клетку.';
    if(!NB[a].includes(b))return 'Клетки должны быть соседними.';if(G.ch[a]<2)return 'Чтобы шагнуть, нужно хотя бы 2 заряда.';
    G.own[b]=i;G.ch[b]=G.ch[a]-1;G.ch[a]=1;G.fx={c:[b],k:'put'};return;}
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
  // шаг сильной клеткой на пустую: в сторону, где больше свободного места
  {let bm=null,ms=-1e9;for(let a=0;a<N;a++){if(G.own[a]!==i||G.ch[a]<2)continue;if(NB[a].some(x=>G.own[x]!==i&&G.own[x]!==-1))continue;for(const b of NB[a]){if(G.own[b]!==-1)continue;let s=G.ch[a]+Math.random();for(const x of NB[b]){if(G.own[x]===-1)s+=1;else if(G.own[x]!==i)s+=G.ch[a]-1>G.ch[x]?2:-2;}if(s>ms){ms=s;bm={t:'mov',a,b};}}}if(bm)return bm;}
  if(G.pts>0){ // 2) расширение и усиление границы
    let best=-1,sc=-1e9;for(let c=0;c<N;c++){let s=-1e9;
      if(G.own[c]===-1&&NB[c].some(x=>G.own[x]===i)){s=2.5+Math.random()*2;for(const x of NB[c])if(G.own[x]===-1)s+=0.6;else if(G.own[x]!==i)s-=G.ch[x]*0.5;}
      else if(G.own[c]===i&&G.ch[c]<MAXCH){let thr=0,mx=0;for(const x of NB[c])if(G.own[x]!==i&&G.own[x]!==-1){thr++;mx=Math.max(mx,G.ch[x]);}if(thr){s=3+mx-G.ch[c]*0.6+thr*0.4+Math.random();}else{let em=0;for(const x of NB[c])if(G.own[x]===-1)em++;s=em?2+em*0.5-G.ch[c]*0.3+Math.random()*2:-5+Math.random();}}
      if(s>sc){sc=s;best=c;}}
    if(best>=0&&sc>-1e8)return {t:'put',c:best};}
  return {t:'end'};
}
if(typeof module!=='undefined')module.exports={newGame,startGame,act,botMove,genMap,buildNb,MAPS,cnt,setG:g=>{G=g;}};
