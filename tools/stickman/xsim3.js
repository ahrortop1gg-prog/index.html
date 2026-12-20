function xgRace(C,K,key){const {P,S}=C;return ()=>S.fin.concat(P.filter(p=>!S.fin.includes(p.i)).sort((a,b)=>key(b)-key(a)||a.i-b.i).map(p=>p.i));}
function xgDone(C,K,p){const {S}=C;if(p.done)return;p.done=true;S.fin.push(p.i);S.ev.push({k:'fin',i:p.i,x:K.rd(p.x),z:K.rd(p.z)});if(S.endAt===null)S.endAt=S.t+12;}
function xgEnd(C,dur){const {P,S,finish}=C;if(S.fin.length>=3||P.every(p=>p.done||!p.alive)||S.t>=dur||(S.endAt!==null&&S.t>=S.endAt))finish();}
XG.maze=C=>{const {P,S,r,move,collide,steer,L}=C,K=xgKit(C),M=L.mz,goal=40,ST=L.st;
  const dist=p=>-Math.hypot(p.x,p.z);
  return {init(){P.forEach((p,i)=>{const c=M.ctr(ST[i]);p.x=c[0];p.z=c[1];});},
    update(dt){const mo=K.sp({speed:6});for(const p of P){move(p,dt,mo);K.walls(p,L.walls);if(!p.done&&Math.hypot(p.x,p.z)<0.9)xgDone(C,K,p);}
      collide({rest:0.4});S.e.o=[['f',1,0,0,4,0]];xgEnd(C,70);},
    bot(p){p.inA=false;if(p.done){p.inX=p.inZ=0;return;}const c=M.cell(p.x,p.z);if(p.lost===undefined)p.lost=0;if(r()<0.05*(1.1-p.sk))p.lost=1.2;p.lost-=0.15;
      const n=p.lost>0?M.E[c][Math.floor(r()*M.E[c].length)]:M.next(c,goal),t=M.ctr(n===c?goal:n),m=M.ctr(c);
      if(n!==c&&Math.hypot(p.x-m[0],p.z-m[1])>0.75&&Math.abs((t[0]-m[0])*(p.z-m[1])-(t[1]-m[1])*(p.x-m[0]))>1.2)steer(p,m[0],m[1]);else steer(p,t[0],t[1]);},
    rank:xgRace(C,K,dist)};};
XG.pac=C=>{const {P,S,r,move,collide,steer,finish,L}=C,K=xgKit(C),M=L.mz,ST=[0,8,72,80],D=[],Gh=[],NC=81,MID=40;
  const fill=()=>{for(let c=0;c<NC;c++)D[c]=c!==MID?1:0;};
  return {init(){P.forEach((p,i)=>{const c=M.ctr(ST[i]);p.x=c[0];p.z=c[1];});fill();for(let k=0;k<2;k++)Gh.push({id:90+k,x:0,z:0,c:MID,n:MID,col:k?5:6});},
    update(dt){K.tick(dt);const mo=K.sp({speed:6.4});
      for(const p of P){move(p,dt,mo);K.walls(p,L.walls);const c=M.cell(p.x,p.z),m=M.ctr(c);if(D[c]&&Math.hypot(p.x-m[0],p.z-m[1])<0.9){D[c]=0;p.pts++;K.ev('coin',m[0],m[1],{i:p.i,v:1});}}
      collide({rest:0.4});if(!D.some(v=>v))fill();
      for(const g of Gh){const t=M.ctr(g.n),d=Math.hypot(t[0]-g.x,t[1]-g.z),sp=3.3+S.t*0.02;
        if(d<0.1){g.c=g.n;let tg=null,bd=1e9;for(const p of P){if(p.tag>0)continue;const dd=Math.hypot(p.x-g.x,p.z-g.z)+(g.id%2?p.i:3-p.i);if(dd<bd){bd=dd;tg=p;}}
          g.n=tg&&r()<0.8?M.next(g.c,M.cell(tg.x,tg.z)):M.E[g.c][Math.floor(r()*M.E[g.c].length)];}
        else{g.x+=(t[0]-g.x)/d*sp*dt;g.z+=(t[1]-g.z)/d*sp*dt;}
        for(const p of P)if(p.tag<=0&&Math.hypot(p.x-g.x,p.z-g.z)<1){p.pts=Math.max(0,p.pts-4);p.tag=2;p.stun=1;S.ev.push({k:'hurt',i:p.i,x:K.rd(p.x),z:K.rd(p.z)});}}
      S.e.gr=D.map(v=>v?'d':'.').join('');S.e.o=Gh.map(g=>['g',g.id,K.rd(g.x),K.rd(g.z),g.col,0]);K.sc('🟡');if(S.t>=55)finish();},
    bot(p){p.inA=false;const c=M.cell(p.x,p.z);let run=null;for(const g of Gh)if(Math.hypot(g.x-p.x,g.z-p.z)<3.6)run=g;
      let n=c;if(run){let bd=-1;for(const d of M.E[c]){const m=M.ctr(d),dd=Math.hypot(m[0]-run.x,m[1]-run.z);if(dd>bd){bd=dd;n=d;}}}
      else{if(p.tc===undefined||!D[p.tc]||r()<0.03){let bd=1e9;p.tc=c;for(let k=0;k<NC;k++){if(!D[k])continue;const m=M.ctr(k),dd=Math.hypot(m[0]-p.x,m[1]-p.z)+r()*4;if(dd<bd){bd=dd;p.tc=k;}}}n=M.next(c,p.tc);}
      const t=M.ctr(n),m=M.ctr(c);if(n!==c&&Math.hypot(p.x-m[0],p.z-m[1])>0.75&&Math.abs((t[0]-m[0])*(p.z-m[1])-(t[1]-m[1])*(p.x-m[0]))>1.2)steer(p,m[0],m[1]);else steer(p,t[0],t[1]);},
    rank(){return K.pts();}};};
function xgGrid(L){const g=L.grid,ox=-g.n*g.cs/2,oz=-g.m*g.cs/2;return {n:g.n,m:g.m,cs:g.cs,ox,oz,at:(x,z)=>{const cx=Math.floor((x-ox)/g.cs),cz=Math.floor((z-oz)/g.cs);return cx<0||cz<0||cx>=g.n||cz>=g.m?-1:cx+cz*g.n;},ctr:c=>[ox+(c%g.n+0.5)*g.cs,oz+(((c/g.n)|0)+0.5)*g.cs]};}
XG.paint=C=>{const {P,S,r,move,collide,steer,finish,L}=C,K=xgKit(C),Gd=xgGrid(L),g=new Array(169).fill('.');
  return {init(){K.corners(8.5);},
    update(dt){const mo=K.mo();for(const p of P){move(p,dt,mo);K.box(p,10.1);const c=Gd.at(p.x,p.z);if(c>=0&&p.y<0.4)g[c]=''+p.i;}
      collide({rest:0.8,hit:(a,b,dx,dz)=>{b.vx+=dx*10;b.vz+=dz*10;b.stun=0.6;a.dashT=0;K.ev('hit',b.x,b.z);}});
      P.forEach(p=>{p.pts=0;});for(const v of g)if(v!=='.')P[+v].pts++;S.e.gr=g.join('');K.sc('🎨');if(S.t>=40)finish();},
    bot(p){p.inA=false;if(p.tc===undefined||g[p.tc]===''+p.i||r()<0.04){let bd=1e9;for(let k=0;k<169;k++){if(g[k]===''+p.i)continue;const m=Gd.ctr(k),d=Math.hypot(m[0]-p.x,m[1]-p.z)+r()*3;if(d<bd){bd=d;p.tc=k;}}}
      const m=Gd.ctr(p.tc||0);steer(p,m[0],m[1]);},
    rank(){return K.pts();}};};
XG.tron=C=>{const {P,S,r,finish,alive,kill,rankElim,L}=C,K=xgKit(C),Gd=xgGrid(L),n=27,g=new Array(n*n).fill('.'),DR=[[1,0],[0,1],[-1,0],[0,-1]];
  const free=(cx,cz)=>cx>=0&&cz>=0&&cx<n&&cz<n&&g[cx+cz*n]==='.';
  return {fast:true,init(){const s=[[3,13,0],[23,13,2],[13,3,1],[13,23,3]];P.forEach((p,i)=>{p.cx=s[i][0];p.cz=s[i][1];p.dr=s[i][2];p.fr=0;const m=Gd.ctr(p.cx+p.cz*n);p.x=m[0];p.z=m[1];g[p.cx+p.cz*n]=''+i;});},
    update(dt){const sp=(6.5+Math.min(3,S.t*0.05))/Gd.cs;
      for(const p of P){if(!p.alive)continue;
        if(Math.hypot(p.inX,p.inZ)>0.4){const w=Math.abs(p.inX)>Math.abs(p.inZ)?(p.inX>0?0:2):(p.inZ>0?1:3);if((w+2)%4!==p.dr)p.nd=w;}
        p.fr+=sp*dt;
        while(p.fr>=1&&p.alive){p.fr-=1;if(p.nd!==undefined){p.dr=p.nd;p.nd=undefined;}const nx=p.cx+DR[p.dr][0],nz=p.cz+DR[p.dr][1];
          if(!free(nx,nz)){const m=Gd.ctr(p.cx+p.cz*n);p.x=m[0];p.z=m[1];K.ev('meteor',p.x,p.z);kill(p,'out');break;}p.cx=nx;p.cz=nz;g[nx+nz*n]=''+p.i;}
        if(p.alive){const m=Gd.ctr(p.cx+p.cz*n);p.x=m[0]+DR[p.dr][0]*(p.fr-0.5)*Gd.cs;p.z=m[1]+DR[p.dr][1]*(p.fr-0.5)*Gd.cs;p.rot=Math.atan2(DR[p.dr][0],DR[p.dr][1]);p.vx=DR[p.dr][0]*sp*Gd.cs;p.vz=DR[p.dr][1]*sp*Gd.cs;p.y=0;p.grounded=true;}}
      S.e.gr=g.join('');if(alive().length<=1||S.t>=70)finish();},
    bot(p){const run=d=>{let k=0,x=p.cx,z=p.cz;while(k<9){x+=DR[d][0];z+=DR[d][1];if(!free(x,z))break;k++;}return k;};
      const f=run(p.dr);if(f>=3&&r()>0.02)return;const a=(p.dr+1)%4,b=(p.dr+3)%4,ra=run(a),rb=run(b);const best=ra>=rb?a:b;if(Math.max(ra,rb)>f){p.inX=DR[best][0];p.inZ=DR[best][1];}else{p.inX=DR[p.dr][0];p.inZ=DR[p.dr][1];}},
    rank(){return rankElim((a,b)=>a.i-b.i);}};};
XG.bomber=C=>{const {P,S,r,move,collide,steer,finish,alive,pushRect,rankElim,L}=C,K=xgKit(C),Gd=xgGrid(L),n=11,g=[],Bm=[],Fi=[];K.lives(2);
  const ST=[0,10,110,120],DR=[[1,0],[0,1],[-1,0],[0,-1]];
  for(let c=0;c<121;c++){const x=c%n,z=(c/n)|0,nearC=(x<2||x>8)&&(z<2||z>8);g.push(x%2&&z%2?'#':(!nearC&&r()<0.6?'x':'.'));}
  const blk=c=>g[c]==='#'||g[c]==='x';
  const danger=(c,ex)=>{if(Fi.some(f=>f.c===c))return true;const x=c%n,z=(c/n)|0;for(const b of (ex!==undefined?Bm.concat([{c:ex}]):Bm)){const bx=b.c%n,bz=(b.c/n)|0;if(bx===x&&Math.abs(bz-z)<=2){let ok=true;for(let q=Math.min(z,bz)+1;q<Math.max(z,bz);q++)if(blk(x+q*n))ok=false;if(ok)return true;}if(bz===z&&Math.abs(bx-x)<=2){let ok=true;for(let q=Math.min(x,bx)+1;q<Math.max(x,bx);q++)if(blk(q+z*n))ok=false;if(ok)return true;}}return false;};
  const nb=c=>{const x=c%n,z=(c/n)|0,o=[];for(const d of DR){const X=x+d[0],Z=z+d[1];if(X>=0&&Z>=0&&X<n&&Z<n&&!blk(X+Z*n))o.push(X+Z*n);}return o;};
  const path=(c,ok,dep)=>{const pr={},q=[c];pr[c]=c;const dp={};dp[c]=0;for(let i=0;i<q.length;i++){const u=q[i];if(u!==c&&ok(u)){let v=u;while(pr[v]!==c)v=pr[v];return v;}if(dp[u]>=dep)continue;for(const v of nb(u))if(pr[v]===undefined){pr[v]=u;dp[v]=dp[u]+1;q.push(v);}}return -1;};
  return {init(){P.forEach((p,i)=>{const m=Gd.ctr(ST[i]);p.x=m[0];p.z=m[1];});},
    update(dt){K.tick(dt);const mo=K.mo({speed:5.6,lunge:0,dashCd:1.6,dashDur:0.01}),h=Gd.cs/2;
      for(const p of P){const f=K.fire(p);if(!p.alive)continue;move(p,dt,mo);K.box(p,n*h-0.45);const c=Gd.at(p.x,p.z);
        if(c>=0){const x=c%n,z=(c/n)|0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=n||Z>=n||!blk(X+Z*n))continue;const m=Gd.ctr(X+Z*n);pushRect(p,m[0]-h,m[1]-h,m[0]+h,m[1]+h);}
          if(f&&!Bm.some(b=>b.c===c)&&Bm.filter(b=>b.o===p.i).length<2){Bm.push({c,t:2.3,o:p.i});K.ev('grab',p.x,p.z);}
          if(Fi.some(q=>q.c===c)&&p.y<1)K.hurt(p,0,0);}}
      collide({rest:0.3});
      for(let k=Bm.length-1;k>=0;k--){const b=Bm[k];b.t-=dt;if(b.t>0&&!Fi.some(f=>f.c===b.c))continue;Bm.splice(k,1);const m=Gd.ctr(b.c);K.ev('meteor',m[0],m[1]);Fi.push({c:b.c,t:0.55});
        const x=b.c%n,z=(b.c/n)|0;for(const d of DR)for(let s=1;s<=2;s++){const X=x+d[0]*s,Z=z+d[1]*s;if(X<0||Z<0||X>=n||Z>=n)break;const c=X+Z*n;if(g[c]==='#')break;Fi.push({c,t:0.55});if(g[c]==='x'){g[c]='.';break;}}}
      for(let k=Fi.length-1;k>=0;k--){Fi[k].t-=dt;if(Fi[k].t<=0)Fi.splice(k,1);}
      const s=g.slice();for(const b of Bm)s[b.c]='o';for(const f of Fi)s[f.c]='*';S.e.gr=s.join('');K.lsc();if(alive().length<=1||S.t>=90)finish();},
    bot(p){p.inA=false;const c=Gd.at(p.x,p.z);if(c<0)return;let n2=-1;
      if(danger(c)){n2=path(c,u=>!danger(u),5);}
      else{const adj=u=>{const x=u%n,z=(u/n)|0;for(const d of DR){const X=x+d[0],Z=z+d[1];if(X>=0&&Z>=0&&X<n&&Z<n&&g[X+Z*n]==='x')return true;}return P.some(q=>q!==p&&q.alive&&Gd.at(q.x,q.z)===u);};
        const [en,ed]=K.near(p);
        if((adj(c)||(en&&ed<3.2))&&r()<0.5&&!Bm.some(b=>b.o===p.i)&&path(c,u=>!danger(u,c),4)>=0){p.inA=true;return;}
        n2=path(c,u=>adj(u)&&!danger(u),9);if(n2>=0&&danger(n2))n2=-1;}
      if(n2>=0){const m=Gd.ctr(n2);steer(p,m[0],m[1]);}else{const m=Gd.ctr(c);steer(p,m[0],m[1]);}},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.glass=C=>{const {P,S,r,move,collide,steer,L}=C,K=xgKit(C),g=new Array(18).fill('.'),bad=[];for(let c=0;c<9;c++)bad.push(r()<0.5?0:1);const br=[];
  const cell=(x,z)=>{if(x<-9||x>=9||Math.abs(z)>=2)return -1;return Math.floor((x+9)/2)+(z<0?0:1)*9;};
  const sup=p=>{if(p.x<-9)return p.x>-12.5&&Math.abs(p.z)<4;if(p.x>=9)return p.x<12.5&&Math.abs(p.z)<4;const c=cell(p.x,p.z);return c>=0&&g[c]!=='x';};
  return {init(){P.forEach((p,i)=>{p.x=-11;p.z=-2.4+i*1.6;p.rot=1.57;});},
    update(dt){const mo=K.sp({speed:5.8,jump:0.01,supported:sup,onFall:p=>{p.x=-11;p.z=-2.4+p.i*1.6;p.y=0;p.vx=p.vz=p.vy=0;p.stun=0.7;K.ev('respawn',p.x,p.z,{i:p.i});}});
      for(const p of P){move(p,dt,mo);if(p.grounded&&!p.done){const c=cell(p.x,p.z);if(c>=0&&g[c]==='.'){const col=c%9,row=(c/9)|0;if(bad[col]===row){if(!br.some(b=>b.c===c))br.push({c,t:0.12});}else g[c]='s';}}if(p.x>9.6)xgDone(C,K,p);}
      for(let k=br.length-1;k>=0;k--){br[k].t-=dt;if(br[k].t<=0){g[br[k].c]='x';const col=br[k].c%9;g[col+(1-bad[col])*9]='s';K.ev('fall',-8+col*2,bad[col]?1:-1);br.splice(k,1);}}
      S.e.gr=g.join('');xgEnd(C,80);},
    bot(p){p.inA=false;if(p.done){steer(p,11,0);return;}if(!p.gu)p.gu=[];const col=clamp(Math.floor((p.x+9+0.9)/2),0,8);if(p.x>=8.2){steer(p,11,p.z);return;}
      let row=g[col]==='s'?0:g[col+9]==='s'?1:g[col]==='x'?1:g[col+9]==='x'?0:-1;
      if(row<0){if(p.x>-9.2&&p.i!==Math.floor(S.t/3)%4&&r()<0.9){p.inX=0;p.inZ=0;return;}if(p.gu[col]===undefined)p.gu[col]=r()<0.5?0:1;row=p.gu[col];}
      const tx=-8+col*2,tz=row?1:-1;if(Math.abs(p.z-tz)>0.5&&p.x<tx-1.2)steer(p,p.x,tz);else steer(p,tx+0.6,tz);},
    rank:xgRace(C,K,p=>p.x)};};
XG.mines=C=>{const {P,S,r,move,collide,steer,L}=C,K=xgKit(C),Gd=xgGrid(L),g=new Array(81).fill('.'),M=new Set();
  for(let x=1;x<8;x++){const rows=[0,1,2,3,4,5,6,7,8];for(let k=0;k<4;k++){const j=Math.floor(r()*rows.length);M.add(x+rows[j]*9);rows.splice(j,1);}}
  const home=p=>{p.x=-9.8;p.z=-6+p.i*4;p.vx=p.vz=0;};
  return {init(){P.forEach(p=>{home(p);p.rot=1.57;});},
    update(dt){const mo=K.sp({speed:6}),blink=(S.t%6)>5.1;
      for(const p of P){move(p,dt,mo);K.box(p);if(p.done)continue;const c=Gd.at(p.x,p.z);
        if(c>=0&&M.has(c)&&p.y<0.5){const m=Gd.ctr(c);if(Math.hypot(p.x-m[0],p.z-m[1])<0.8){M.delete(c);g[c]='x';K.ev('meteor',m[0],m[1]);home(p);p.stun=0.8;S.ev.push({k:'hurt',i:p.i,x:K.rd(m[0]),z:K.rd(m[1])});}}
        if(p.x>9.4)xgDone(C,K,p);}
      collide({rest:0.5});const s=g.slice();if(blink)for(const c of M)s[c]='*';S.e.gr=s.join('');S.e.bn=blink?'💣 Мины видно!':'';
      if(blink)for(const p of P)if(p.bot){if(!p.mem)p.mem=new Set();for(const c of M)if(r()<0.02*p.sk)p.mem.add(c);}
      xgEnd(C,60);},
    bot(p){p.inA=false;if(p.done){p.inX=p.inZ=0;return;}if(!p.mem)p.mem=new Set();const c=Gd.at(p.x,p.z),col=c<0?(p.x<0?-1:9):c%9,row=clamp(Math.floor((p.z+9)/2),0,8);
      if(col>=8){steer(p,10.2,p.z);return;}let best=row,bd=99;for(let q=0;q<9;q++){const cc=col+1+q*9;if(p.mem.has(cc)&&M.has(cc))continue;const d=Math.abs(q-row);if(d<bd){bd=d;best=q;}}
      const tz=-8+best*2;if(Math.abs(p.z-tz)>0.5)steer(p,p.x,tz);else steer(p,-8+(col+1)*2+0.3,tz);},
    rank:xgRace(C,K,p=>p.x)};};
