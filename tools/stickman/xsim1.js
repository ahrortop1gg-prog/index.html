/* ===== X-игры: общий каркас для новых мини-игр (логика) ===== */
const XA=10.3;
const XINFO={
  tanks:{n:'Танки',d:'Катайся на танке по лабиринту и стреляй! Снаряды отскакивают от стен. У каждого 3 жизни.',dur:90,ab:'ОГОНЬ'},
  snow:{n:'Снежки',d:'Кидай снежки в соперников! Попал — очко, а соперник замёрз на секунду. Прячься за сугробами.',dur:50,ab:'БРОСОК'},
  range:{n:'Тир',d:'По арене появляются мишени. Повернись к мишени и стреляй — кто больше собьёт.',dur:45,ab:'ОГОНЬ'},
  rocket:{n:'Ракеты',d:'За тобой гонятся самонаводящиеся ракеты! Заманивай их в столбы. У каждого 3 жизни.',dur:70,ab:'УСКОР.'},
  dodge:{n:'Вышибалы',d:'Подбери мяч и брось в соперника. Попал — минус жизнь. У каждого 3 жизни.',dur:80,ab:'БРОСОК'},
  soccer:{n:'Футбол',d:'Двое на двое! Толкай мяч в чужие ворота. Рывок — сильный удар.',dur:60,ab:'УДАР'},
  pong:{n:'Понг на четверых',d:'Защищай свою стену! Пропустил мяч — минус жизнь. У каждого 3 жизни.',dur:90,ab:'УСКОР.'},
  pinball:{n:'Шары-убийцы',d:'По арене скачут тяжёлые шары и разгоняются. Задело — минус жизнь. Прыжок спасает!',dur:70,ab:'УСКОР.'},
  maze:{n:'Лабиринт',d:'Первым найди дорогу к золотому кубку в центре лабиринта!',dur:70,ab:'УСКОР.'},
  pac:{n:'Обжора',d:'Собирай точки в лабиринте и убегай от призраков! Поймал призрак — теряешь часть точек.',dur:55,ab:'УСКОР.'},
  paint:{n:'Маляры',d:'Крась пол в свой цвет, просто бегая по нему. Чужой цвет можно перекрасить. Чьих клеток больше — тот и победил.',dur:40,ab:'РЫВОК'},
  tron:{n:'Световой след',d:'За тобой остаётся стена света. Врезался в любой след или в край — выбыл. Остановиться нельзя!',dur:70,ab:'—'},
  bomber:{n:'Бомбер',d:'Ставь бомбы, взрывай ящики и соперников! Взрыв идёт крестом. У каждого 2 жизни.',dur:90,ab:'БОМБА'},
  glass:{n:'Стеклянный мост',d:'В каждой паре плиток одна хрупкая. Запоминай, где падали другие, и первым перейди мост!',dur:80,ab:'УСКОР.'},
  mines:{n:'Минное поле',d:'Перейди поле на ту сторону. Мины спрятаны и иногда мигают — запоминай! Подорвался — назад на старт.',dur:60,ab:'УСКОР.'},
  flag:{n:'Захват флага',d:'Хватай флаг в центре и неси на свою базу! Рывок выбивает флаг у соперника.',dur:60,ab:'РЫВОК'},
  fruit:{n:'Фруктопад',d:'Лови фрукты, которые падают с неба: встань в круг до приземления. Бомбы не лови!',dur:45,ab:'УСКОР.'},
  deliver:{n:'Курьер',d:'Возьми посылку своего цвета и отнеси по адресу — туда, где твой круг. Кто больше доставит?',dur:50,ab:'УСКОР.'},
  dig:{n:'Кладоискатели',d:'Клад зарыт где-то на арене. «Горячо» — он рядом! Нажми «КОПАТЬ», когда стоишь над ним.',dur:55,ab:'КОПАТЬ'},
  points:{n:'Захват точек',d:'Стой на точке, чтобы перекрасить её в свой цвет. Каждая твоя точка приносит очки каждую секунду.',dur:50,ab:'РЫВОК'},
  whack:{n:'Кроты',d:'Из нор вылезают кроты. Добеги и стукни первым! Золотой крот — 3 очка.',dur:45,ab:'РЫВОК'},
  saw:{n:'Пилы',d:'По арене ездят пилы. Уворачивайся и перепрыгивай! У каждого 3 жизни.',dur:70,ab:'УСКОР.'},
  lava:{n:'Лава поднимается',d:'Лава ползёт вверх! Запрыгивай на столбы повыше. Кто дольше продержится?',dur:75,ab:'УСКОР.'},
  holewall:{n:'Дыра в стене',d:'На тебя едет стена с проёмом. Успей встать напротив проёма, иначе столкнёт с платформы!',dur:75,ab:'УСКОР.'},
  light:{n:'Красный свет',d:'Беги к финишу на зелёный. На красный замри! Шевельнулся — возвращаешься на старт.',dur:60,ab:'УСКОР.'},
  chairs:{n:'Займи место',d:'Пока играет музыка — бегай. Музыка стихла — займи свободный круг. Кому не хватило — выбывает.',dur:90,ab:'РЫВОК'},
  storm:{n:'Ураган',d:'Ветер сдувает с платформы и всё время меняет направление. Удержись дольше всех!',dur:70,ab:'РЫВОК'},
  zone:{n:'Королевская битва',d:'Безопасная зона сжимается. Снаружи теряешь здоровье. Рывком выталкивай соперников!',dur:80,ab:'РЫВОК'},
  frog:{n:'Перебеги дорогу',d:'Перебегай шоссе туда и обратно. Сбила машина — начинай переход заново. Кто больше раз перейдёт?',dur:50,ab:'УСКОР.'},
  balloons:{n:'Шарики',d:'У каждого 3 шарика. Рывком лопай чужие! Остался без шариков — выбыл.',dur:75,ab:'РЫВОК'},
  tag:{n:'Салки',d:'Водящий догоняет остальных. Осалил — водит другой. Кто меньше всех водил, тот победил.',dur:50,ab:'РЫВОК'},
  tug:{n:'Перетягивание каната',d:'Двое на двое! Жми кнопку как можно чаще, чтобы перетянуть канат на свою сторону.',dur:30,ab:'ТЯНИ!'},
  mash:{n:'Спринт',d:'Жми кнопку как можно чаще — так ты бежишь! Первым добеги до финиша.',dur:30,ab:'ЖМИ!'},
  kart:{n:'Картинг',d:'Три круга по трассе! Руль — джойстик. По траве машина едет медленно.',dur:80,ab:'НИТРО'},
  slalom:{n:'Слалом',d:'Съезжай с горы между флажками. Промахнулся мимо ворот — тормозишь. Первым до финиша!',dur:60,ab:'УСКОР.'},
  egg:{n:'Яйцо на ложке',d:'Донеси яйцо до финиша! Бежишь слишком резко — яйцо падает, и ты теряешь время. Держи ровный темп.',dur:60,ab:'—'}
};
const XGAMES=Object.keys(XINFO);
const XSKY={tanks:[0x7a8a5a,0x55683a,0x6a7d48],snow:[0x9fd0ff,0xe8f2fa,0xdbe8f4],range:[0x3a2a55,0x4a3a2a,0x5a4632],rocket:[0x1a1e3a,0x2a3050,0x343c62],dodge:[0xffb36b,0xc9763a,0xd88848],
  soccer:[0x6ec6ff,0x2f9a44,0x38ac4e],pong:[0x12122a,0x1c1c3c,0x24244a],pinball:[0x3a1a55,0x5a2a80,0x6a3696],maze:[0x2f6a4a,0x3a7d58,0x44906a],pac:[0x0c0c24,0x161638,0x1c1c46],
  paint:[0xbfd8ff,0xe8e8e8,0xdcdcdc],tron:[0x05060f,0x0c1020,0x0c1020],bomber:[0x7ac0e8,0x4a9a4a,0x56aa56],glass:[0x0a0a1e,0x1a1a30,0x1a1a30],mines:[0xd8b070,0xb89050,0xc49c5c],
  flag:[0x6ec6ff,0x4aa84a,0x58b858],fruit:[0x8fd8ff,0x7ac860,0x88d46c],deliver:[0xffc890,0x8a8a92,0x96969e],dig:[0x70c8e8,0xe0c078,0xe8cc8a],points:[0x2a2a48,0x3a3a5a,0x44446a],
  whack:[0x8fd0ff,0x5aa84a,0x66b656],saw:[0x30343c,0x4a4e58,0x565a66],lava:[0x2a0c08,0x3a2a2a,0x463434],holewall:[0x4ab0e8,0xd8d8e0,0xc8c8d4],light:[0x8fd0ff,0x8a8a90,0x96969c],
  chairs:[0x6a3a8a,0x8a5a3a,0x9a6a48],storm:[0x5a6a7a,0x7a8a9a,0x8898a8],zone:[0x3a5a3a,0x4a7a4a,0x568a56],frog:[0x8fd0ff,0x3a3a40,0x44444a],balloons:[0xffb0d0,0xf0d0e0,0xf8dcea],
  tag:[0x7ad0a0,0xe0c060,0xecd070],tug:[0x8fd0ff,0x5aa84a,0x66b656],mash:[0x8fd0ff,0xc85a3a,0xd46848],kart:[0x8fd0ff,0x3a8a3a,0x3a8a3a],slalom:[0xbfe0ff,0xf4f8fc,0xe8f0f8],egg:[0x9fe0b0,0x6ab85a,0x78c468]};
// лабиринт: n×n клеток, стены убраны обходом в глубину; ex — сколько лишних проходов пробить
function xgMaze(r,n,cs,ex){
  const o=-n*cs/2,E=[],V=[];for(let i=0;i<n*n;i++){E.push([]);V.push(false);}
  const st=[0];V[0]=true;
  while(st.length){const c=st[st.length-1],cx=c%n,cz=(c/n)|0,nb=[];
    if(cx>0&&!V[c-1])nb.push(c-1);if(cx<n-1&&!V[c+1])nb.push(c+1);if(cz>0&&!V[c-n])nb.push(c-n);if(cz<n-1&&!V[c+n])nb.push(c+n);
    if(!nb.length){st.pop();continue;}const d=nb[Math.floor(r()*nb.length)];E[c].push(d);E[d].push(c);V[d]=true;st.push(d);}
  for(let k=0;k<ex;k++){const c=Math.floor(r()*n*n),cx=c%n,cz=(c/n)|0,d=r()<0.5?(cx<n-1?c+1:-1):(cz<n-1?c+n:-1);if(d>=0&&!E[c].includes(d)){E[c].push(d);E[d].push(c);}}
  const W=[],t=0.18;
  for(let c=0;c<n*n;c++){const cx=c%n,cz=(c/n)|0,x=o+cx*cs,z=o+cz*cs;
    if(cx<n-1&&!E[c].includes(c+1))W.push([x+cs-t,z-t,x+cs+t,z+cs+t]);
    if(cz<n-1&&!E[c].includes(c+n))W.push([x-t,z+cs-t,x+cs+t,z+cs+t]);}
  const h=n*cs/2;W.push([-h-0.4,-h-0.4,h+0.4,-h],[-h-0.4,h,h+0.4,h+0.4],[-h-0.4,-h,-h,h],[h,-h,h+0.4,h]);
  return {n,cs,o,E,W,ctr:c=>[o+(c%n+0.5)*cs,o+(((c/n)|0)+0.5)*cs],cell:(x,z)=>clamp(Math.floor((x-o)/cs),0,n-1)+clamp(Math.floor((z-o)/cs),0,n-1)*n,
    next(a,b){if(a===b)return a;const pr=new Int16Array(n*n).fill(-1),q=[b];pr[b]=b;for(let i=0;i<q.length;i++){const c=q[i];if(c===a)break;for(const d of E[c])if(pr[d]<0){pr[d]=c;q.push(d);}}return pr[a]<0?a:pr[a];}};
}
function xgLayout(game,seed){
  const r=rng((seed|0)*31+game.length*977+game.charCodeAt(0)*13);
  const L={walls:[],veh:null,grid:null,cam:{w:12.8,d:12.5},wallH:1.2,edge:true,pil:[]};
  const sym=(x,z,w,d)=>{L.walls.push([x-w,z-d,x+w,z+d],[-x-w,-z-d,-x+w,-z+d]);};
  if(game==='tanks'){L.veh='tank';sym(-5,-5,2,0.4);sym(-5,5,0.4,2);sym(0,-7,0.4,1.6);sym(-7.5,0,1.2,0.4);sym(-2.5,-2.2,0.4,1.4);if(r()<0.5)sym(-2.5,2.6,1.4,0.4);else sym(-3,6.5,1.6,0.4);L.walls.push([-0.9,-0.9,0.9,0.9]);}
  else if(game==='snow'){L.wallH=0.9;sym(-4.5,-3.5,1.5,0.5);sym(-4.5,3.5,0.5,1.5);sym(0,-6,1.6,0.5);L.walls.push([-1,-0.5,1,0.5]);}
  else if(game==='rocket'){L.pil=[[-5,-5,0.9],[5,-5,0.9],[-5,5,0.9],[5,5,0.9],[0,0,1.1]];}
  else if(game==='maze'){L.mz=xgMaze(r,9,2.3,2);L.walls=L.mz.W;{const M=L.mz,ds=new Int16Array(81).fill(-1),q=[40];ds[40]=0;for(let i=0;i<q.length;i++)for(const d of M.E[q[i]])if(ds[d]<0){ds[d]=ds[q[i]]+1;q.push(d);}
    let mx=0;for(let k=0;k<81;k++)mx=Math.max(mx,ds[k]);const D=Math.min(24,Math.round(mx*0.6));let cs=[];for(let tol=1;tol<12&&cs.length<4;tol++){cs=[];for(let k=0;k<81;k++)if(Math.abs(ds[k]-D)<=tol&&ds[k]>=6)cs.push(k);}
    L.st=[cs[0]];while(L.st.length<4){let b=-1,bs=-1;for(const c of cs){if(L.st.includes(c))continue;let m=1e9;for(const s of L.st){const A=M.ctr(c),B=M.ctr(s);m=Math.min(m,Math.hypot(A[0]-B[0],A[1]-B[1]));}if(m>bs){bs=m;b=c;}}L.st.push(b);}}L.edge=false;L.cam={w:11.6,d:11.4};}
  else if(game==='pac'){L.mz=xgMaze(r,9,2.3,26);L.walls=L.mz.W;L.edge=false;L.cam={w:11.6,d:11.4};L.grid={n:9,m:9,cs:2.3,dots:1};}
  else if(game==='paint'){L.grid={n:13,m:13,cs:1.58};}
  else if(game==='tron'){L.grid={n:27,m:27,cs:0.76};L.veh='bike';}
  else if(game==='bomber'){L.grid={n:11,m:11,cs:1.86};}
  else if(game==='glass'){L.grid={n:9,m:2,cs:2.0};L.edge=false;}
  else if(game==='mines'){L.grid={n:9,m:9,cs:2.0};}
  else if(game==='lava'){L.edge=false;const sp=[[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[0,4],[0,3],[0,2],[0,1],[1,1],[2,1],[3,1],[3,2],[3,3],[2,3],[1,3],[1,2],[2,2]];
    sp.forEach((c,k)=>L.pil.push([(c[0]-2)*4.1,(c[1]-2)*4.1,1.25,+(0.6+k*0.33).toFixed(2)]));}
  else if(game==='holewall'||game==='storm'){L.edge=false;L.plat=game==='storm'?8.6:8;}
  else if(game==='kart'){L.veh='kart';L.cam={w:15.5,d:11.5};L.edge=false;}
  else if(game==='slalom'){L.edge=false;L.veh='ski';L.cam={race:1,mn:-12,mx:56,w:12,d:8.5};L.gates=[];for(let x=-10;x<56;x+=5.5)L.gates.push([x,(r()*2-1)*4.6]);}
  else if(game==='egg'){L.edge=false;L.cam={race:1,mn:-12,mx:56,w:12,d:8.5};}
  else if(game==='frog'){L.lanes=[];for(let k=0;k<6;k++)L.lanes.push({z:-6.25+k*2.5,sp:(k%2?1:-1)*(3.2+r()*2.6),gap:6+r()*3,ph:r()*10});}
  else if(game==='tug'||game==='mash'){L.edge=false;}
  return L;
}
