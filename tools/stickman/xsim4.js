const XBASE=[[-8.3,-8.3],[8.3,-8.3],[-8.3,8.3],[8.3,8.3]];
XG.flag=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),F={x:0,z:0,h:-1,cd:0};
  return {init(){K.corners(8.3);},
    update(dt){F.cd=Math.max(0,F.cd-dt);const mo=K.mo();
      for(const p of P){p.spm=p.carry?0.86:1;move(p,dt,mo);K.box(p);
        if(F.h<0&&F.cd<=0&&p.stun<=0&&Math.hypot(p.x-F.x,p.z-F.z)<1.1){F.h=p.i;p.carry=1;K.ev('grab',p.x,p.z);}
        if(F.h===p.i){F.x=p.x;F.z=p.z;const b=XBASE[p.i];if(Math.hypot(p.x-b[0],p.z-b[1])<1.9){p.pts++;p.carry=0;F.h=-1;F.x=0;F.z=0;F.cd=1;K.ev('deliver',p.x,p.z);}}}
      collide({rest:0.8,hit:(a,b,dx,dz)=>{b.vx+=dx*10;b.vz+=dz*10;b.stun=0.5;a.dashT=0;K.ev('hit',b.x,b.z);if(F.h===b.i){F.h=-1;b.carry=0;F.cd=0.5;}}});
      const O=[['f',1,K.rd(F.x),K.rd(F.z),4,F.h>=0?2.6:0]];XBASE.forEach((b,i)=>O.push(['z',10+i,b[0],b[1],1.9,i]));S.e.o=O;K.sc('🚩');
      if(S.t>=60||P.some(p=>p.pts>=3))finish();},
    bot(p){p.inA=false;if(F.h===p.i){steer(p,XBASE[p.i][0],XBASE[p.i][1]);return;}steer(p,F.x,F.z);if(F.h>=0&&Math.hypot(F.x-p.x,F.z-p.z)<2.6&&p.dashCd<=0&&r()<0.7)p.inA=true;},
    rank(){return K.pts();}};};
XG.fruit=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),F=[];let sp=0.5;
  return {init(){K.corners(6);},
    update(dt){const mo=K.sp();for(const p of P){move(p,dt,mo);K.box(p);}collide({rest:0.7});
      sp-=dt;if(sp<=0){sp=Math.max(0.45,1.0-S.t*0.012);const q=r();F.push({id:K.id(),x:(r()*2-1)*9,z:(r()*2-1)*9,t:1.9,k:q<0.22?3:q<0.32?1:2});}
      for(let k=F.length-1;k>=0;k--){const f=F[k];f.t-=dt;if(f.t>0)continue;F.splice(k,1);
        if(f.k===3){K.ev('meteor',f.x,f.z);for(const p of P)if(Math.hypot(p.x-f.x,p.z-f.z)<1.6){p.pts=Math.max(0,p.pts-2);p.stun=0.9;}}
        else{let b=null,bd=1.25;for(const p of P){const d=Math.hypot(p.x-f.x,p.z-f.z);if(d<bd&&p.stun<=0){bd=d;b=p;}}if(b){b.pts+=f.k===1?3:1;K.ev('coin',f.x,f.z,{i:b.i,v:f.k===1?3:1});}}}
      const O=[];for(const f of F){O.push(['z',f.id,K.rd(f.x),K.rd(f.z),1.15,f.k===3?5:f.k===1?4:6]);O.push(['c',f.id+5000,K.rd(f.x),K.rd(f.z),f.k,K.rd(f.t*7)]);}
      S.e.o=O;K.sc('🍎');if(S.t>=45)finish();},
    bot(p){p.inA=false;let b=null,bs=-1e9;for(const f of F){const d=Math.hypot(f.x-p.x,f.z-p.z);if(f.k===3){if(d<2.2){steer(p,p.x*2-f.x,p.z*2-f.z);return;}continue;}if(d>f.t*7*p.sk+1)continue;const s=(f.k===1?6:0)-d;if(s>bs){bs=s;b=f;}}
      if(b)steer(p,b.x,b.z);else K.wander(p,6);},
    rank(){return K.pts();}};};
XG.deliver=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),J=[];
  const mk=i=>{const a=[(r()*2-1)*9,(r()*2-1)*9];let b;do{b=[(r()*2-1)*9,(r()*2-1)*9];}while(Math.hypot(a[0]-b[0],a[1]-b[1])<9);J[i]={a,b};};
  return {init(){K.corners(3);for(let i=0;i<4;i++)mk(i);},
    update(dt){const mo=K.sp();
      for(const p of P){move(p,dt,mo);K.box(p);const j=J[p.i],t=p.carry?j.b:j.a;if(Math.hypot(p.x-t[0],p.z-t[1])<1.2&&p.stun<=0){if(p.carry){p.carry=0;p.pts++;K.ev('deliver',p.x,p.z);mk(p.i);}else{p.carry=1;K.ev('grab',p.x,p.z);}}}
      collide({rest:0.7});const O=[];P.forEach((p,i)=>{const j=J[i];if(p.carry)O.push(['z',10+i,K.rd(j.b[0]),K.rd(j.b[1]),1.2,i]);else O.push(['x',20+i,K.rd(j.a[0]),K.rd(j.a[1]),0.7,i]);});
      S.e.o=O;K.sc('📦');if(S.t>=50)finish();},
    bot(p){p.inA=false;const j=J[p.i],t=p.carry?j.b:j.a;steer(p,t[0],t[1]);if(Math.hypot(t[0]-p.x,t[1]-p.z)>6&&r()<0.2)p.inA=true;},
    rank(){return K.pts();}};};
XG.dig=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),T={x:0,z:0},H=[];const nt=()=>{T.x=(r()*2-1)*9;T.z=(r()*2-1)*9;};
  return {init(){K.corners(4);nt();},
    update(dt){const mo=K.mo({lunge:0,dashCd:0.9,dashDur:0.01});
      for(const p of P){const f=K.fire(p);move(p,dt,mo);K.box(p);if(f){if(Math.hypot(p.x-T.x,p.z-T.z)<1.5){p.pts++;K.ev('deliver',T.x,T.z);S.ev.push({k:'say',m:'Клад нашёл игрок '+(p.i+1)+'!'});nt();H.length=0;}else{p.stun=0.45;K.ev('hit',p.x,p.z);H.push({id:K.id(),x:p.x,z:p.z});if(H.length>14)H.shift();}}}
      collide({rest:0.7});S.e.bp=P.map(p=>{const d=Math.hypot(p.x-T.x,p.z-T.z);return d<1.5?'🔥 ГОРЯЧО! КОПАЙ!':d<3.5?'🌡️ Горячо':d<7?'🙂 Тепло':'🥶 Холодно';});
      S.e.o=H.map(h=>['c',h.id,K.rd(h.x),K.rd(h.z),5,0]);K.sc('💎');if(S.t>=55||P.some(p=>p.pts>=5))finish();},
    bot(p){p.inA=false;const d=Math.hypot(p.x-T.x,p.z-T.z);if(p.kn===undefined)p.kn=0;p.kn=Math.min(1,p.kn+0.012*p.sk);if(d<1.3){p.inX=p.inZ=0;if(r()<0.5)p.inA=true;return;}
      if(d<7*p.kn+2)steer(p,T.x+(r()-0.5)*(1-p.kn)*6,T.z+(r()-0.5)*(1-p.kn)*6);else K.wander(p,9);if(d>=1.3&&r()<0.01)p.inA=true;},
    rank(){return K.pts();}};};
XG.points=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),Z=[[-6,-4.5],[6,-4.5],[0,5.5]].map((q,k)=>({id:k+1,x:q[0],z:q[1],o:-1,pr:0,by:-1}));
  return {init(){K.corners(8.5);},
    update(dt){const mo=K.mo();for(const p of P){move(p,dt,mo);K.box(p);}
      collide({rest:0.8,hit:(a,b,dx,dz)=>{b.vx+=dx*11;b.vz+=dz*11;b.stun=0.5;a.dashT=0;K.ev('hit',b.x,b.z);}});
      for(const z of Z){const inn=P.filter(p=>Math.hypot(p.x-z.x,p.z-z.z)<2&&p.y<1);if(inn.length===1&&inn[0].i!==z.o){if(z.by!==inn[0].i){z.by=inn[0].i;z.pr=0;}z.pr+=dt;if(z.pr>=1.6){z.o=z.by;z.pr=0;K.ev('deliver',z.x,z.z);}}else if(!inn.length){z.pr=0;z.by=-1;}
        if(z.o>=0)P[z.o].pts+=dt*1.0;}
      S.e.o=Z.map(z=>['z',z.id,z.x,z.z,2,z.o>=0?z.o:7]);K.sc('⭐');if(S.t>=50)finish();},
    bot(p){p.inA=false;if(p.tz===undefined||r()<0.03||Z[p.tz].o===p.i){let bs=-1e9;Z.forEach((z,k)=>{if(z.o===p.i)return;const s=-Math.hypot(z.x-p.x,z.z-p.z)+r()*6;if(s>bs){bs=s;p.tz=k;}});}
      const z=Z[p.tz||0],[en,d]=K.near(p);if(en&&d<2.4&&p.dashCd<=0&&Math.hypot(en.x-z.x,en.z-z.z)<2.4&&r()<0.6){steer(p,en.x,en.z);p.inA=true;}else steer(p,z.x+Math.cos(p.i*2)*0.6,z.z+Math.sin(p.i*2)*0.6);},
    rank(){return K.pts();}};};
XG.whack=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),H=[],M=[];for(let k=0;k<9;k++)H.push([(k%3-1)*5.6,(((k/3)|0)-1)*5.6]);let sp=0.6;
  return {init(){K.corners(8.6);},
    update(dt){const mo=K.mo({lunge:13,dashCd:1});for(const p of P){move(p,dt,mo);K.box(p);}collide({rest:0.7});
      sp-=dt;if(sp<=0&&M.length<3){sp=0.7+r()*0.5;let h;do{h=Math.floor(r()*9);}while(M.some(m=>m.h===h));M.push({id:K.id(),h,t:2.4,g:r()<0.15});}
      for(let k=M.length-1;k>=0;k--){const m=M[k];m.t-=dt;let hit=null;for(const p of P)if(p.stun<=0&&Math.hypot(p.x-H[m.h][0],p.z-H[m.h][1])<1.15){hit=p;break;}
        if(hit){hit.pts+=m.g?3:1;K.ev('coin',H[m.h][0],H[m.h][1],{i:hit.i,v:m.g?3:1});K.ev('hit',H[m.h][0],H[m.h][1]);M.splice(k,1);}else if(m.t<=0)M.splice(k,1);}
      S.e.o=H.map((h,k)=>['c',100+k,h[0],h[1],5,0]).concat(M.map(m=>['t',m.id,H[m.h][0],H[m.h][1],m.g?1:0,1]));K.sc('🔨');if(S.t>=45)finish();},
    bot(p){p.inA=false;let b=null,bd=1e9;for(const m of M){const d=Math.hypot(H[m.h][0]-p.x,H[m.h][1]-p.z)-(m.g?3:0)+((m.id+p.i)%3);if(d<bd){bd=d;b=m;}}
      if(b){steer(p,H[b.h][0],H[b.h][1]);if(bd>3&&bd<6&&r()<0.3)p.inA=true;}else steer(p,(p.i%2?1:-1)*2.8,(p.i<2?-1:1)*2.8);},
    rank(){return K.pts();}};};
XG.saw=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim}=C,K=xgKit(C),W=[];let add=0;K.lives(3);
  return {init(){K.corners(6);},
    update(dt){K.tick(dt);const mo=K.sp();for(const p of P)if(p.alive){move(p,dt,mo);K.box(p);}collide({rest:0.7});
      add-=dt;if(add<=0&&W.length<7){add=8;W.push({id:K.id(),ax:W.length%2,c:(r()*2-1)*8.5,s:-9.5,v:4+r()*2.5+S.t*0.03});}
      for(const w of W){w.s+=w.v*dt;if(Math.abs(w.s)>9.5){w.s=Math.sign(w.s)*9.5;w.v=-w.v;if(r()<0.5)w.c=clamp(w.c+(r()*2-1)*4,-8.5,8.5);}
        const x=w.ax?w.c:w.s,z=w.ax?w.s:w.c;for(const p of P)if(p.alive&&p.y<0.9&&Math.hypot(p.x-x,p.z-z)<1.25)K.hurt(p,(p.x-x)||1,(p.z-z),6);}
      S.e.o=W.map(w=>['s',w.id,K.rd(w.ax?w.c:w.s),K.rd(w.ax?w.s:w.c),1,0]);K.lsc();if(alive().length<=1||S.t>=70)finish();},
    bot(p){p.inA=false;p.inJ=false;let fx=-p.x*0.012,fz=-p.z*0.012;for(const w of W){const x=w.ax?w.c:w.s,z=w.ax?w.s:w.c,d=Math.hypot(x-p.x,z-p.z);const lat=w.ax?p.x-w.c:p.z-w.c;
        if(Math.abs(lat)<2){const s=(lat>=0?1:-1)/(Math.abs(lat)+0.4);if(w.ax)fx+=s;else fz+=s;}if(d<2&&r()<0.5*p.sk)p.inJ=true;}
      const l=Math.hypot(fx,fz);if(l>0.08){p.inX=fx/l;p.inZ=fz/l;}else{p.inX=p.inZ=0;}},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.lava=C=>{const {P,S,r,move,collide,steer,finish,alive,kill,pushRect,rankElim,L}=C,K=xgKit(C),PL=L.pil;let lv=-0.8;
  const gh=p=>{let h=-1e9;for(const q of PL)if(Math.abs(p.x-q[0])<q[2]&&Math.abs(p.z-q[1])<q[2]&&p.y>=q[3]-0.35)h=Math.max(h,q[3]);return h;};
  const on=p=>{for(let k=0;k<PL.length;k++){const q=PL[k];if(Math.abs(p.x-q[0])<q[2]+0.1&&Math.abs(p.z-q[1])<q[2]+0.1&&Math.abs(p.y-q[3])<0.45)return k;}return -1;};
  return {fast:true,init(){P.forEach((p,i)=>{const q=PL[i];p.x=q[0];p.z=q[1];p.y=q[3];});},
    update(dt){if(S.t>3)lv+=dt*0.14;const mo=K.mo({speed:6.2,jump:9.5,lunge:9,ground:gh,onFall:p=>kill(p,'fall')});
      for(const p of P){if(!p.alive)continue;for(let u=0;u<3;u++){move(p,dt/3,mo);for(const q of PL)if(p.y<q[3]-0.35)pushRect(p,q[0]-q[2],q[1]-q[2],q[0]+q[2],q[1]+q[2]);}
        if(p.y<lv-0.1){K.ev('meteor',p.x,p.z);kill(p,'out');}p.pts=p.y;}
      collide({rest:0.6,hit:(a,b,dx,dz)=>{b.vx+=dx*9;b.vz+=dz*9;b.stun=0.3;a.dashT=0;K.ev('hit',b.x,b.z);}});S.e.lv=K.rd(lv);if(alive().length<=1||S.t>=75)finish();},
    bot(p){p.inA=false;p.inJ=false;const k=on(p);
      if(k<0){if(!p.grounded)return;let b=null,bd=1e9;for(const q of PL){const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(q[3]<=p.y+1.5&&d<bd){bd=d;b=q;}}if(b){steer(p,b[0],b[1]);p.inJ=true;}return;}
      const q=PL[k],t=PL[k+1];if(!t){const [en,d]=K.near(p);if(en&&d<1.8&&p.dashCd<=0&&r()<0.08){steer(p,en.x,en.z);p.inA=true;return;}}if(!t||q[3]-lv>2.2+p.i*0.35+(1-p.sk)*2){steer(p,q[0]+Math.cos(p.i*1.6)*0.5,q[1]+Math.sin(p.i*1.6)*0.5);return;}
      steer(p,t[0],t[1]);if(p.grounded&&Math.hypot(t[0]-p.x,t[1]-p.z)<3.6)p.inJ=true;},
    rank(){return rankElim((a,b)=>b.y-a.y||a.i-b.i);}};};
XG.holewall=C=>{const {P,S,r,move,collide,steer,finish,alive,pushRect,rankElim,L}=C,K=xgKit(C),A=L.plat;let W=null,wt=2,n=0;
  return {init(){K.corners(4);},
    update(dt){const mo=K.sp({jump:0.01,supported:p=>Math.abs(p.x)<=A&&Math.abs(p.z)<=A});
      if(!W){wt-=dt;if(wt<=0){const ax=n%2,dir=r()<0.5?1:-1;W={ax,dir,s:-dir*(A+3),g:(r()*2-1)*(A-2),gw:Math.max(1.35,2.6-n*0.12),v:6+n*0.7};n++;}}
      else{W.s+=W.dir*W.v*dt;if(Math.abs(W.s)>A+4){W=null;wt=1.1;}}
      for(const p of P){if(!p.alive)continue;move(p,dt,mo);
        if(W&&p.y>-0.5){const t=0.45,a=W.s-t,b=W.s+t,g1=W.g-W.gw/2,g2=W.g+W.gw/2;const seg=(u1,u2)=>{if(W.ax)pushRect(p,u1,a,u2,b);else pushRect(p,a,u1,b,u2);};
          const pre=W.ax?p.z:p.x;seg(-A-3,g1);seg(g2,A+3);const post=W.ax?p.z:p.x;if(post!==pre){if(W.ax)p.vz=W.dir*W.v;else p.vx=W.dir*W.v;}}}
      collide({rest:0.6});
      const O=[];if(W){const g1=W.g-W.gw/2,g2=W.g+W.gw/2,l1=g1+A+1,l2=A+1-g2,c1=(-A-1+g1)/2,c2=(g2+A+1)/2;
        if(W.ax){O.push(['w',1,K.rd(c1),K.rd(W.s),K.rd(l1),0.9],['w',2,K.rd(c2),K.rd(W.s),K.rd(l2),0.9]);}else{O.push(['w',1,K.rd(W.s),K.rd(c1),0.9,K.rd(l1)],['w',2,K.rd(W.s),K.rd(c2),0.9,K.rd(l2)]);}}
      S.e.o=O;S.e.sc=P.map(()=>n);S.e.ic='🧱';if(alive().length<=1||S.t>=75)finish();},
    bot(p){p.inA=false;if(!W){steer(p,(p.i%2?1:-1)*1.5,(p.i<2?-1:1)*1.5);return;}if(p.wn!==n){p.wn=n;p.er=(r()*2-1)*(1.25-p.sk)*W.gw*(1+n*0.12);}const g=W.g+p.er;if(W.ax)steer(p,g,clamp(p.z,-3,3)-W.dir*0.5);else steer(p,clamp(p.x,-3,3)-W.dir*0.5,g);
      const lat=W.ax?p.x:p.z;if(Math.abs(lat-g)>2)p.inA=true;},
    rank(){return rankElim((a,b)=>a.i-b.i);}};};
XG.light=C=>{const {P,S,r,move,collide,steer}=C,K=xgKit(C);let red=false,t=2.5,gr=0;const home=p=>{p.x=-9.6;p.vx=p.vz=0;};
  return {init(){P.forEach((p,i)=>{home(p);p.z=-6+i*4;p.rot=1.57;});},
    update(dt){t-=dt;if(t<=0){red=!red;t=red?1.4+r()*1.8:1.2+r()*2.6;gr=0.38;S.ev.push({k:red?'cdrop':'cshow'});}gr=Math.max(0,gr-dt);
      const mo=K.sp({speed:4.3,acc:30,fric:30,jump:0.01,dashCd:99,dashDur:0});
      for(const p of P){move(p,dt,mo);K.box(p);if(p.done)continue;if(red&&gr<=0&&Math.hypot(p.vx,p.vz)>1.3&&p.x>-9.3){K.ev('hit',p.x,p.z);home(p);p.stun=0.5;S.ev.push({k:'respawn',i:p.i,x:p.x,z:K.rd(p.z)});}if(p.x>9.4)xgDone(C,K,p);}
      collide({rest:0.3});S.e.bn=red?'🔴 СТОЙ!':'🟢 БЕГИ!';S.e.o=[['B',1,10.2,-9.2,1,red?5:6,3.2],['B',2,10.2,9.2,1,red?5:6,3.2]];xgEnd(C,60);},
    bot(p){p.inA=false;if(p.done){p.inX=p.inZ=0;return;}if(red){if(p.sl===undefined||p.sl<0)p.sl=r()<0.07*(1.15-p.sk)*4?0.5:0;if(gr>0.12*p.sk||p.sl>0){p.sl-=0.15;p.inX=1;p.inZ=0;}else{p.inX=0;p.inZ=0;}}else{p.sl=-1;p.inX=1;p.inZ=0;if(t<0.25&&r()<p.sk*0.7)p.inX=0;}},
    rank:xgRace(C,K,p=>p.x)};};
XG.chairs=C=>{const {P,S,r,move,collide,steer,finish,alive,kill,rankElim}=C,K=xgKit(C);let ph=0,t=3.5,Z=[];
  return {init(){K.corners(5);},
    update(dt){t-=dt;const al=alive();
      if(ph===0&&t<=0){ph=1;t=4.5;Z=[];for(let k=0;k<al.length-1;k++){let x,z,ok;do{x=(r()*2-1)*8.5;z=(r()*2-1)*8.5;ok=!Z.some(q=>Math.hypot(q.x-x,q.z-z)<3.2)&&!al.some(p=>Math.hypot(p.x-x,p.z-z)<3.5);}while(!ok&&r()<0.97);Z.push({id:K.id(),x,z,o:-1});}S.ev.push({k:'cdrop'});}
      else if(ph===1&&(t<=0||Z.every(z=>z.o>=0))){for(const p of al)if(!Z.some(z=>z.o===p.i)){K.ev('meteor',p.x,p.z);kill(p,'out');}ph=0;t=2.5+r()*3;Z=[];P.forEach(p=>{p.done=false;});S.ev.push({k:'cshow'});}
      const mo=K.mo();for(const p of P){if(!p.alive)continue;if(Z.some(z=>z.o===p.i)){p.vx=p.vz=0;continue;}move(p,dt,mo);K.box(p);
        if(ph===1)for(const z of Z)if(z.o<0&&p.stun<=0&&Math.hypot(p.x-z.x,p.z-z.z)<1.0){z.o=p.i;p.x=z.x;p.z=z.z;K.ev('deliver',z.x,z.z);break;}}
      collide({rest:0.8,hit:(a,b,dx,dz)=>{if(Z.some(z=>z.o===b.i))return;b.vx+=dx*11;b.vz+=dz*11;b.stun=0.55;a.dashT=0;K.ev('hit',b.x,b.z);}});
      S.e.o=Z.map(z=>['z',z.id,K.rd(z.x),K.rd(z.z),1.1,z.o>=0?z.o:4]);S.e.bn=ph===0?'🎵 Музыка играет…':'🪑 ЗАЙМИ МЕСТО!';if(alive().length<=1||S.t>=90)finish();},
    bot(p){p.inA=false;if(ph===0||Z.some(z=>z.o===p.i)){K.wander(p,7);return;}let b=null,bd=1e9;for(const z of Z){if(z.o>=0)continue;const d=Math.hypot(z.x-p.x,z.z-p.z)+((z.id+p.i)%2)*1.5;if(d<bd){bd=d;b=z;}}
      if(b){steer(p,b.x,b.z);if(bd>4&&r()<0.4)p.inA=true;}},
    rank(){return rankElim((a,b)=>a.i-b.i);}};};
XG.storm=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim,L}=C,K=xgKit(C),R=L.plat;let wa=r()*6.28,ta=wa,t=3,st=0;
  return {init(){K.corners(3.6);},
    update(dt){t-=dt;if(t<=0){t=2.6+r()*2;ta=wa+(r()<0.5?1:-1)*(1.2+r()*1.8);}wa=lerpAng(wa,ta,Math.min(1,dt*1.6));st=Math.min(15,2.5+S.t*0.2);
      const mo=K.mo({supported:p=>Math.hypot(p.x,p.z)<R});
      for(const p of P){if(!p.alive)continue;move(p,dt,mo);const wv=(1.5+S.t*0.1)*(p.grounded?1:1.3);p.x+=Math.cos(wa)*wv*dt;p.z+=Math.sin(wa)*wv*dt;}
      collide({rest:0.9,hit:(a,b,dx,dz)=>{b.vx+=dx*11;b.vz+=dz*11;b.stun=0.4;a.dashT=0;K.ev('hit',b.x,b.z);}});
      S.e.o=[['a',1,0,0,K.rd(wa),K.rd(st/15)]];if(alive().length<=1||S.t>=70)finish();},
    bot(p){p.inA=false;const tx=-Math.cos(wa)*3.5,tz=-Math.sin(wa)*3.5;const [en,d]=K.near(p);if(en&&d<2.3&&p.dashCd<=0&&Math.hypot(p.x,p.z)<R-3&&r()<0.5){steer(p,en.x,en.z);p.inA=true;}else steer(p,tx+Math.cos(p.i*1.57)*1.3,tz+Math.sin(p.i*1.57)*1.3);},
    rank(){return rankElim((a,b)=>a.i-b.i);}};};
XG.zone=C=>{const {P,S,r,move,collide,steer,finish,alive,kill,rankElim}=C,K=xgKit(C),Z={x:0,z:0,r:13,tx:(r()*2-1)*5,tz:(r()*2-1)*5};K.lives(100);
  return {init(){K.corners(8.5);},
    update(dt){Z.r=Math.max(0,13-S.t*0.2);Z.x+=(Z.tx-Z.x)*dt*0.12;Z.z+=(Z.tz-Z.z)*dt*0.12;if(r()<dt*0.07){Z.tx=(r()*2-1)*6;Z.tz=(r()*2-1)*6;}
      const mo=K.mo();for(const p of P){if(!p.alive)continue;move(p,dt,mo);K.box(p);if(Math.hypot(p.x-Z.x,p.z-Z.z)>Z.r){p.hp=(p.hp===undefined?100:p.hp)-dt*24;p.coins=Math.ceil(Math.max(0,p.hp));if(p.hp<=0)kill(p,'out');}else if(p.hp===undefined)p.hp=100;}
      collide({rest:0.9,hit:(a,b,dx,dz)=>{b.vx+=dx*15;b.vz+=dz*15;b.stun=0.5;a.dashT=0;K.ev('hit',b.x,b.z);}});
      S.e.o=[['z',1,K.rd(Z.x),K.rd(Z.z),K.rd(Z.r),5]];K.lsc('💚');if(alive().length<=1||S.t>=80)finish();},
    bot(p){p.inA=false;const d=Math.hypot(p.x-Z.x,p.z-Z.z);const [en,ed]=K.near(p);if(d>Z.r-1.2){steer(p,Z.x,Z.z);return;}
      if(en&&ed<2.6&&p.dashCd<=0&&r()<0.6){const eo=Math.hypot(en.x-Z.x,en.z-Z.z);if(eo>d-0.5){steer(p,en.x,en.z);p.inA=true;return;}}
      steer(p,Z.x+Math.cos(p.i*1.57+S.t*0.3)*Z.r*0.35,Z.z+Math.sin(p.i*1.57+S.t*0.3)*Z.r*0.35);},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
function xgCars(L,t){const O=[];L.lanes.forEach((l,k)=>{const span=28,n=Math.floor(span/l.gap);for(let j=0;j<n;j++){let x=((j*l.gap+l.ph+l.sp*t)%span+span)%span-span/2;O.push([x,l.z,l.sp>0?1:-1,k*10+j]);}});return O;}
XG.frog=C=>{const {P,S,r,move,collide,steer,finish,L}=C,K=xgKit(C);
  return {init(){P.forEach((p,i)=>{p.x=-6+i*4;p.z=9.4;p.dg=-1;p.rot=3.14;});},
    update(dt){const mo=K.sp({speed:6.6}),cars=xgCars(L,S.t);
      for(const p of P){move(p,dt,mo);K.box(p);if(p.y<1.2)for(const c of cars)if(Math.abs(p.z-c[1])<0.95&&Math.abs(p.x-c[0])<1.55){K.ev('hit',p.x,p.z);p.z=-p.dg*9.4;p.vx=p.vz=0;p.stun=0.6;S.ev.push({k:'hurt',i:p.i,x:K.rd(p.x),z:K.rd(p.z)});break;}
        if(p.z*p.dg>8.7){p.pts++;p.dg=-p.dg;K.ev('deliver',p.x,p.z);}}
      collide({rest:0.5});S.e.o=cars.map(c=>['k',c[3],K.rd(c[0]),c[1],c[2],c[3]%5]);K.sc('🏁');if(S.t>=50)finish();},
    bot(p){p.inA=false;p.inJ=false;const cars=xgCars(L,S.t+0.25),nz=p.z+p.dg*1.4;let danger=false,here=false;for(const c of cars){if(Math.abs(nz-c[1])<1.1&&Math.abs(p.x-(c[0]+c[2]*0.9))<2.6*(1.9-p.sk))danger=true;if(Math.abs(p.z-c[1])<1&&Math.abs(p.x-c[0])<2.4)here=true;}
      p.inX=0;p.inZ=danger&&!here?0:p.dg;if(Math.abs(p.x)>8)p.inX=-Math.sign(p.x)*0.5;},
    rank(){return P.slice().sort((a,b)=>b.pts-a.pts||b.z*b.dg-a.z*a.dg).map(p=>p.i);}};};
XG.balloons=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim}=C,K=xgKit(C);K.lives(3);
  return {init(){K.corners(7.5);},
    update(dt){K.tick(dt);const mo=K.mo({lunge:13,dashCd:1.2});for(const p of P)if(p.alive){move(p,dt,mo);K.box(p);}
      collide({rest:0.9,hit:(a,b,dx,dz)=>{a.dashT=0;if(K.hurt(b,dx,dz,11))K.ev('coin',b.x,b.z,{i:a.i,v:3});}});
      K.lsc('🎈');if(alive().length<=1||S.t>=75)finish();},
    bot(p){p.inA=false;const [en,d]=K.near(p,q=>q.tag<=0);const [th,td]=K.near(p,q=>q.dashT>0);if(th&&td<3&&p.tag<=0){steer(p,p.x+(th.vz),p.z-(th.vx));return;}
      if(en&&(p.i+Math.floor(S.t/4))%2){steer(p,en.x,en.z);if(d<2.4&&p.dashCd<=0&&r()<0.2)p.inA=true;}else K.wander(p,7);},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.tag=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C);let it=Math.floor(r()*4),cd=1.5;
  return {init(){K.corners(7.5);},
    update(dt){cd=Math.max(0,cd-dt);const mo=K.mo({lunge:10});P.forEach((p,i)=>{p.spm=i===it?1.12:1;move(p,dt,mo);K.box(p);});P[it].pts+=dt;
      collide({rest:0.6,touch:(a,b)=>{if(cd>0)return;if(a.i===it||b.i===it){const o=a.i===it?b:a;it=o.i;cd=1.3;o.stun=0.7;K.ev('pass',o.x,o.z);}}});
      S.e.h=it;S.e.hi='👹';S.e.sc=P.map(p=>Math.floor(p.pts));S.e.ic='⏱';if(S.t>=50)finish();},
    bot(p){p.inA=false;if(p.i===it){const [en,d]=K.near(p);if(en){steer(p,en.x+en.vx*0.25,en.z+en.vz*0.25);if(d<3.2&&d>1.2&&p.dashCd<=0&&cd<=0&&r()<0.5)p.inA=true;}return;}
      const q=P[it],d=Math.hypot(q.x-p.x,q.z-p.z);if(d<6.5){let ax=p.x-q.x,az=p.z-q.z;const l=Math.hypot(ax,az)||1;ax/=l;az/=l;ax-=p.x*0.07;az-=p.z*0.07;steer(p,p.x+ax*4,p.z+az*4);if(d<2.5&&p.dashCd<=0)p.inA=true;}else K.wander(p,8);},
    rank(){return P.slice().sort((a,b)=>a.pts-b.pts||a.i-b.i).map(p=>p.i);}};};
XG.tug=C=>{const {P,S,r,finish}=C,K=xgKit(C);let pos=0,v=0;const tm=i=>i<2?-1:1;
  return {fast:true,init(){},
    update(dt){for(const p of P){if(p.inA&&!p.pA){v+=tm(p.i)*1.25;S.ev.push({k:'dash',i:p.i});}p.pA=p.inA;}
      v*=Math.exp(-dt*5);pos+=v*dt;P.forEach((p,i)=>{p.x=pos+tm(i)*(2.2+(i%2)*1.6);p.z=0;p.y=0;p.grounded=true;p.rot=-tm(i)*1.57;p.vx=v;p.vz=0;});
      S.e.o=[['w',1,K.rd(pos),0,9,0.12,0.9],['f',2,K.rd(pos),0,5,0],['z',3,-6.5,0,0.8,0],['z',4,6.5,0,0.8,2]];S.e.bn='ЖМИ «ТЯНИ!» КАК МОЖНО ЧАЩЕ';
      if(Math.abs(pos)>=4.3||S.t>=30){P.forEach((p,i)=>{p.pts=(Math.sign(pos)===tm(i))?1:0;});finish();}},
    bot(p){p.inA=r()<0.36+p.sk*0.14?!p.inA:p.inA;},
    rank(){const w=pos<0?-1:1;return P.slice().sort((a,b)=>(tm(a.i)===w?0:1)-(tm(b.i)===w?0:1)||a.i-b.i).map(p=>p.i);}};};
XG.mash=C=>{const {P,S,r}=C,K=xgKit(C);
  return {fast:true,init(){P.forEach((p,i)=>{p.x=-9.6;p.z=-6+i*4;p.rot=1.57;p.mv=0;});},
    update(dt){for(const p of P){if(p.inA&&!p.pA&&!p.done){p.mv+=0.95;}p.pA=p.inA;p.mv*=Math.exp(-dt*2.2);p.x+=p.mv*dt;p.vx=p.mv;p.vz=0;p.y=0;p.grounded=true;if(p.x>=9.5&&!p.done){p.x=9.5;xgDone(C,K,p);p.mv=0;}}
      S.e.bn=S.t<4?'ЖМИ «ЖМИ!» — ТАК ТЫ БЕЖИШЬ':'';xgEnd(C,30);},
    bot(p){p.inA=r()<0.34+p.sk*0.14?!p.inA:p.inA;},
    rank:xgRace(C,K,p=>p.x)};};
const XKA=10.5,XKB=6;
XG.kart=C=>{const {P,S,r,move,collide,steer}=C,K=xgKit(C);const ang=p=>Math.atan2(p.z/XKB,p.x/XKA);
  return {init(){P.forEach((p,i)=>{p.x=-1.5-((i/2)|0)*1.6;p.z=XKB+(i%2?0.9:-0.9);p.rot=1.57;p.la=ang(p);p.pts=0;});},
    update(dt){const mo=K.sp({acc:3.2,fric:2.2,jump:0.01,dashCd:5,dashDur:1.3});
      for(const p of P){const on=Math.abs(Math.hypot(p.x/XKA,p.z/XKB)-1)*7.5<2.3;p.spm=on?1.5:0.75;move(p,dt,mo);p.x=clamp(p.x,-15.3,15.3);p.z=clamp(p.z,-10.3,10.3);
        const a=ang(p);let d=a-p.la;if(d>Math.PI)d-=6.283;if(d<-Math.PI)d+=6.283;p.la=a;p.pts+=-d/6.283;if(p.pts>=3&&!p.done)xgDone(C,K,p);}
      collide({rest:0.6});S.e.sc=P.map(p=>Math.min(3,Math.max(0,Math.floor(p.pts))+1));S.e.ic='🏁';xgEnd(C,80);},
    bot(p){p.inJ=false;if(p.done){p.inX=p.inZ=0;return;}const a=ang(p)-0.55,k=1+(p.i-1.5)*0.07;steer(p,Math.cos(a)*XKA*k,Math.sin(a)*XKB*k);p.inA=r()<0.03;},
    rank:xgRace(C,K,p=>p.pts)};};
XG.slalom=C=>{const {P,S,r,move,collide,L}=C,K=xgKit(C),Gt=L.gates;
  return {init(){P.forEach((p,i)=>{p.x=-14;p.z=-3+i*2;p.rot=1.57;p.gi=0;});},
    update(dt){const mo=K.sp({speed:9.5,acc:6,fric:6,jump:0.01});
      for(const p of P){if(!p.done&&p.stun<=0){p.inX=1;p.inZ=clamp(p.inZ,-1,1)*1.2;}move(p,dt,mo);p.z=clamp(p.z,-7,7);
        while(p.gi<Gt.length&&p.x>=Gt[p.gi][0]){if(Math.abs(p.z-Gt[p.gi][1])>1.75){p.stun=0.55;p.vx*=0.25;K.ev('hit',p.x,p.z);}else if(!p.bot||true)S.ev.push({k:'coin',x:K.rd(p.x),z:K.rd(p.z),i:p.i,v:1});p.gi++;}
        if(p.x>=58)xgDone(C,K,p);}
      collide({rest:0.4});xgEnd(C,60);},
    bot(p){p.inA=false;const g=Gt[Math.min(p.gi,Gt.length-1)],d=g[1]+(p.sk-0.89)*3*((p.gi+p.i)%2?1:-1)-p.z;p.inX=1;p.inZ=clamp(d*0.9,-1,1);},
    rank:xgRace(C,K,p=>p.x)};};
XG.egg=C=>{const {P,S,r,move,collide}=C,K=xgKit(C);
  return {init(){P.forEach((p,i)=>{p.x=-14;p.z=-3+i*2;p.rot=1.57;p.wb=0;});},
    update(dt){const mo=K.sp({speed:8.2,acc:9,fric:9,jump:0.01,dashCd:99,dashDur:0});
      for(const p of P){move(p,dt,mo);p.z=clamp(p.z,-6,6);const v=Math.hypot(p.vx,p.vz);p.wb=clamp(p.wb+(v>5.4?(v-5.4)*0.75:-0.9)*dt,0,1);
        if(p.wb>=1&&!p.done){p.wb=0;p.stun=1.3;p.vx=p.vz=0;K.ev('fall',p.x,p.z);S.ev.push({k:'hurt',i:p.i,x:K.rd(p.x),z:K.rd(p.z)});}
        if(p.x>=58)xgDone(C,K,p);}
      collide({rest:0.4});S.e.sc=P.map(p=>Math.round(p.wb*100));S.e.ic='🥚';xgEnd(C,60);},
    bot(p){p.inA=false;if(p.done){p.inX=0;return;}p.inZ=0;p.inX=p.wb>0.55+(p.sk-0.9)?0.5:(r()<0.985?0.86:1);},
    rank:xgRace(C,K,p=>p.x)};};
