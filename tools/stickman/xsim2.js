function xgKit(C){
  const {P,S,r,steer,kill,pushRect}=C,K={};
  K.mo=o=>Object.assign({speed:7,acc:20,fric:12,lunge:12,dashCd:1.4,dashDur:0.25,supported:()=>true},o||{});
  K.sp=o=>Object.assign({speed:7,acc:20,fric:12,sprint:true,dashCd:2.2,dashDur:0.5,jump:9.5,supported:()=>true},o||{});
  K.corners=d=>P.forEach((p,i)=>{const sx=i%2?d:-d,sz=i<2?-d:d;p.x=sx;p.z=sz;p.rot=Math.atan2(-sx,-sz);});
  K.box=(p,a)=>{a=a||XA;p.x=clamp(p.x,-a,a);p.z=clamp(p.z,-a,a);};
  K.walls=(p,W)=>{for(let it=0;it<2;it++)for(const w of W){const qx=clamp(p.x,w[0],w[2]),qz=clamp(p.z,w[1],w[3]);let dx=p.x-qx,dz=p.z-qz;const d=Math.hypot(dx,dz);if(d>=0.5)continue;
      if(d<1e-4){const a=p.x-w[0],b=w[2]-p.x,c=p.z-w[1],e=w[3]-p.z,m=Math.min(a,b,c,e);if(m===a){p.x=w[0]-0.5;if(p.vx>0)p.vx=0;}else if(m===b){p.x=w[2]+0.5;if(p.vx<0)p.vx=0;}else if(m===c){p.z=w[1]-0.5;if(p.vz>0)p.vz=0;}else{p.z=w[3]+0.5;if(p.vz<0)p.vz=0;}continue;}
      const nx=dx/d,nz=dz/d;p.x=qx+nx*0.5;p.z=qz+nz*0.5;const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=vn*nx;p.vz-=vn*nz;}}};
  K.pts=()=>P.slice().sort((a,b)=>b.pts-a.pts||a.i-b.i).map(p=>p.i);
  K.sc=ic=>{S.e.sc=P.map(p=>Math.floor(p.pts));S.e.ic=ic;};
  K.lives=n=>P.forEach(p=>{p.coins=n;});
  K.lsc=ic=>{S.e.sc=P.map(p=>Math.max(0,p.coins));S.e.ic=ic||'❤️';};
  K.tick=dt=>{for(const p of P)p.tag=Math.max(0,p.tag-dt);};
  K.rd=v=>+v.toFixed(2);
  K.ev=(k,x,z,o)=>S.ev.push(Object.assign({k,x:K.rd(x),z:K.rd(z)},o||{}));
  K.hurt=(p,kx,kz,f)=>{if(!p.alive||p.tag>0)return false;p.coins--;p.tag=1.4;p.stun=0.5;p.vx+=kx*(f||9);p.vz+=kz*(f||9);S.ev.push({k:'hurt',i:p.i,x:K.rd(p.x),z:K.rd(p.z)});if(p.coins<=0)kill(p,'out');return true;};
  K.near=(p,f)=>{let b=null,bd=1e9;for(const q of P){if(q===p||!q.alive||(f&&!f(q)))continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q;}}return [b,bd];};
  K.wander=(p,a)=>{if(p.wx===undefined||r()<0.06||Math.hypot(p.wx-p.x,p.wz-p.z)<1){p.wx=(r()*2-1)*(a||8);p.wz=(r()*2-1)*(a||8);}steer(p,p.wx,p.wz);};
  K.fire=p=>p.alive&&p.inA&&!p.pA&&p.dashCd<=0&&p.stun<=0&&!p.done;
  K.inRect=(x,z,W,pad)=>{for(const w of W)if(x>w[0]-pad&&x<w[2]+pad&&z>w[1]-pad&&z<w[3]+pad)return w;return null;};
  K.free=(W,a)=>{for(let k=0;k<40;k++){const x=(r()*2-1)*a,z=(r()*2-1)*a;if(!K.inRect(x,z,W,0.9))return [x,z];}return [0,0];};
  K.id=()=>(S.nid=(S.nid||0)+1);
  K.shoot=(B,p,sp,o)=>{const dx=Math.sin(p.rot),dz=Math.cos(p.rot);B.push(Object.assign({id:K.id(),x:p.x+dx*0.9,z:p.z+dz*0.9,vx:dx*sp,vz:dz*sp,o:p.i,t:3,bn:0,age:0},o||{}));};
  K.bul=(B,dt,W,a,hit)=>{for(let k=B.length-1;k>=0;k--){const b=B[k];b.t-=dt;b.age+=dt;const ox=b.x,oz=b.z;b.x+=b.vx*dt;b.z+=b.vz*dt;let dead=b.t<=0;
    const w=K.inRect(b.x,b.z,W,0.15),out=Math.abs(b.x)>a||Math.abs(b.z)>a;
    if(w||out){if(b.bn>0){b.bn--;const hx=out?Math.abs(b.x)>a:!(ox>w[0]-0.15&&ox<w[2]+0.15);if(hx)b.vx=-b.vx;else b.vz=-b.vz;b.x=ox;b.z=oz;}else dead=true;}
    if(!dead)for(const p of P){if(!p.alive||(p.i===b.o&&b.age<0.3)||p.y>1.6)continue;if(Math.hypot(p.x-b.x,p.z-b.z)<0.8){if(hit(p,b)!==false)dead=true;break;}}
    if(dead)B.splice(k,1);}};
  K.los=(ax,az,bx,bz,W)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/0.5);for(let i=1;i<n;i++){const t=i/n;if(K.inRect(ax+(bx-ax)*t,az+(bz-az)*t,W,0.1))return false;}return true;};
  K.face=(p,q)=>{p.rot=lerpAng(p.rot,Math.atan2(q.x-p.x,q.z-p.z),0.6);};
  return K;
}
const XG={};
XG.tanks=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim,L}=C,K=xgKit(C),B=[];K.lives(3);
  return {init(){K.corners(8.3);},
    update(dt){K.tick(dt);const mo=K.mo({speed:4.6,acc:9,fric:9,lunge:0,dashCd:0.9,dashDur:0.01});
      for(const p of P){const f=K.fire(p);if(p.alive){move(p,dt,mo);K.walls(p,L.walls);K.box(p);}if(f){K.shoot(B,p,13,{bn:1,t:2.6});K.ev('hit',p.x+Math.sin(p.rot),p.z+Math.cos(p.rot));}}
      collide({rest:0.3});
      K.bul(B,dt,L.walls,XA+0.2,(p,b)=>{K.hurt(p,b.vx/13,b.vz/13,6);K.ev('meteor',b.x,b.z);});
      S.e.o=B.map(b=>['b',b.id,K.rd(b.x),K.rd(b.z),b.o,0.24]);K.lsc();if(alive().length<=1||S.t>=90)finish();},
    bot(p){p.inA=false;p.inJ=false;const [en,d]=K.near(p);if(en&&d<11&&K.los(p.x,p.z,en.x,en.z,L.walls)){if(d>4.5)steer(p,en.x,en.z);else steer(p,p.x+(en.z-p.z),p.z-(en.x-p.x));const a=Math.atan2(en.x-p.x,en.z-p.z);if(Math.abs(((a-p.rot+9.42)%6.28)-3.14)<0.3&&r()<0.5)p.inA=true;}else K.wander(p,8.5);},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.snow=C=>{const {P,S,r,move,collide,steer,finish,L}=C,K=xgKit(C),B=[];
  return {init(){K.corners(8);},
    update(dt){K.tick(dt);const mo=K.mo({lunge:0,dashCd:0.7,dashDur:0.01});
      for(const p of P){const f=K.fire(p);move(p,dt,mo);K.walls(p,L.walls);K.box(p);if(f)K.shoot(B,p,15,{t:1.5});}
      collide({rest:0.5});
      K.bul(B,dt,L.walls,XA,(p,b)=>{if(p.tag>0)return false;p.stun=0.9;p.tag=1.5;P[b.o].pts++;K.ev('hit',p.x,p.z);});
      S.e.o=B.map(b=>['b',b.id,K.rd(b.x),K.rd(b.z),4,0.3]);K.sc('❄️');if(S.t>=50)finish();},
    bot(p){p.inA=false;const [en,d]=K.near(p);if(en&&d<9&&K.los(p.x,p.z,en.x,en.z,L.walls)){steer(p,en.x+(p.i-1.5)*2,en.z);K.face(p,en);if(r()<0.35){p.inX=(en.x-p.x)/d*0.4;p.inZ=(en.z-p.z)/d*0.4;p.inA=true;}}else K.wander(p,8);},
    rank(){return K.pts();}};};
XG.range=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),B=[],T=[];let sp=0.5;
  return {init(){K.corners(3);},
    update(dt){const mo=K.mo({lunge:0,dashCd:0.45,dashDur:0.01});
      for(const p of P){const f=K.fire(p);move(p,dt,mo);K.box(p,6.5);if(f)K.shoot(B,p,20,{t:1});}
      collide({rest:0.5});sp-=dt;
      if(sp<=0&&T.length<4){sp=0.9;const a=r()*6.283,rr=8.6;T.push({id:K.id(),x:Math.cos(a)*rr,z:Math.sin(a)*rr,t:5,g:r()<0.15});}
      for(let k=T.length-1;k>=0;k--){T[k].t-=dt;if(T[k].t<=0)T.splice(k,1);}
      K.bul(B,dt,[],10.5,()=>false);
      for(let k=B.length-1;k>=0;k--){const b=B[k];for(let j=T.length-1;j>=0;j--){const t=T[j];if(Math.hypot(b.x-t.x,b.z-t.z)<1.05){P[b.o].pts+=t.g?3:1;K.ev('deliver',t.x,t.z);T.splice(j,1);B.splice(k,1);break;}}}
      S.e.o=B.map(b=>['b',b.id,K.rd(b.x),K.rd(b.z),b.o,0.2]).concat(T.map(t=>['t',t.id,K.rd(t.x),K.rd(t.z),t.g?1:0,0]));K.sc('🎯');if(S.t>=45)finish();},
    bot(p){p.inA=false;if(p.tg===undefined||!T.find(t=>t.id===p.tg)){const c=T.filter(t=>r()<0.7);p.tg=c.length?c[Math.floor(r()*c.length)].id:undefined;}
      const t=T.find(q=>q.id===p.tg);if(!t){K.wander(p,5);return;}const d=Math.hypot(t.x-p.x,t.z-p.z);p.inX=(t.x-p.x)/d*0.5;p.inZ=(t.z-p.z)/d*0.5;const a=Math.atan2(t.x-p.x,t.z-p.z);if(Math.abs(((a-p.rot+9.42)%6.28)-3.14)<0.12&&r()<0.5*p.sk)p.inA=true;},
    rank(){return K.pts();}};};
XG.rocket=C=>{const {P,S,r,move,collide,steer,finish,alive,pushCircle,rankElim,L}=C,K=xgKit(C),R=[];let sp=1.5;K.lives(3);
  return {init(){K.corners(7.5);},
    update(dt){K.tick(dt);const mo=K.sp();
      for(const p of P)if(p.alive){move(p,dt,mo);for(const c of L.pil)pushCircle(p,c[0],c[1],c[2]);K.box(p);}
      collide({rest:0.7});sp-=dt;
      if(sp<=0){sp=Math.max(1.1,2.6-S.t*0.025);const a=r()*6.283;R.push({id:K.id(),x:Math.cos(a)*12,z:Math.sin(a)*12,a:a+Math.PI,t:7,v:6.2+Math.min(3,S.t*0.04)});}
      for(let k=R.length-1;k>=0;k--){const o=R[k];o.t-=dt;let tg=null,bd=1e9;for(const p of P){if(!p.alive)continue;const d=Math.hypot(p.x-o.x,p.z-o.z);if(d<bd){bd=d;tg=p;}}
        if(tg){const want=Math.atan2(tg.z-o.z,tg.x-o.x);o.a=lerpAng(o.a,want,Math.min(1,dt*1.9));}
        o.x+=Math.cos(o.a)*o.v*dt;o.z+=Math.sin(o.a)*o.v*dt;let ex=o.t<=0;
        for(const c of L.pil)if(Math.hypot(o.x-c[0],o.z-c[1])<c[2]+0.3)ex=true;
        for(const q of R)if(q!==o&&Math.hypot(q.x-o.x,q.z-o.z)<0.6){ex=true;q.t=0;}
        if(tg&&bd<0.8&&tg.y<1.3){ex=true;K.hurt(tg,Math.cos(o.a),Math.sin(o.a));}
        if(ex){K.ev('meteor',o.x,o.z);R.splice(k,1);}}
      S.e.o=R.map(o=>['r',o.id,K.rd(o.x),K.rd(o.z),K.rd(Math.PI/2-o.a),0]);K.lsc();if(alive().length<=1||S.t>=70)finish();},
    bot(p){p.inA=false;p.inJ=false;let o=null,bd=1e9;for(const q of R){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;o=q;}}
      if(o&&bd<7){let c=L.pil[0],cd=1e9;for(const q of L.pil){const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<cd){cd=d;c=q;}}const ax=c[0]-o.x,az=c[1]-o.z,l=Math.hypot(ax,az)||1;steer(p,c[0]+ax/l*(c[2]+1),c[1]+az/l*(c[2]+1));if(bd<2.5)p.inA=true;}else K.wander(p,7);},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.dodge=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim}=C,K=xgKit(C),B=[];K.lives(3);
  return {init(){K.corners(7.5);for(let k=0;k<2;k++)B.push({id:k+1,x:k?2.5:-2.5,z:0,vx:0,vz:0,h:-1,o:-1,hot:0});},
    update(dt){K.tick(dt);const mo=K.mo({lunge:0,dashCd:0.5,dashDur:0.01});
      for(const p of P){const f=K.fire(p);if(p.alive){move(p,dt,mo);K.box(p);}
        if(f){const b=B.find(q=>q.h===p.i);if(b){b.h=-1;b.o=p.i;b.hot=1.3;b.vx=Math.sin(p.rot)*17;b.vz=Math.cos(p.rot)*17;b.x=p.x+Math.sin(p.rot);b.z=p.z+Math.cos(p.rot);p.carry=0;}}}
      collide({rest:0.6});
      for(const b of B){if(b.h>=0){const p=P[b.h];if(!p.alive){b.h=-1;continue;}b.x=p.x;b.z=p.z;continue;}
        b.x+=b.vx*dt;b.z+=b.vz*dt;b.hot=Math.max(0,b.hot-dt);const f=Math.exp(-dt*(b.hot>0?0.3:2.2));b.vx*=f;b.vz*=f;
        if(Math.abs(b.x)>XA){b.x=Math.sign(b.x)*XA;b.vx*=-0.8;}if(Math.abs(b.z)>XA){b.z=Math.sign(b.z)*XA;b.vz*=-0.8;}
        for(const p of P){if(!p.alive||Math.hypot(p.x-b.x,p.z-b.z)>0.95)continue;const v=Math.hypot(b.vx,b.vz);
          if(b.hot>0&&v>7){if(p.i!==b.o&&K.hurt(p,b.vx/v,b.vz/v)){b.vx*=-0.4;b.vz*=-0.4;b.hot=0;}}
          else if(!p.carry&&p.stun<=0){b.h=p.i;p.carry=1;b.vx=b.vz=0;K.ev('grab',p.x,p.z);}break;}}
      for(const p of P)if(!B.some(b=>b.h===p.i))p.carry=0;
      S.e.o=B.map(b=>['B',b.id,K.rd(b.x),K.rd(b.z),0.45,b.hot>0?5:4,b.h>=0?1.7:0.45]);K.lsc();if(alive().length<=1||S.t>=80)finish();},
    bot(p){p.inA=false;const mine=B.find(b=>b.h===p.i);
      if(mine){const [en,d]=K.near(p);if(en){steer(p,en.x,en.z);if(d<6&&r()<0.12)p.inA=true;}return;}
      let b=null,bd=1e9;for(const q of B){if(q.h>=0)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(q.hot>0&&q.o!==p.i){if(d<4){steer(p,p.x-q.vz,p.z+q.vx);return;}continue;}if(d<bd){bd=d;b=q;}}
      if(b)steer(p,b.x,b.z);else{const [en,d]=K.near(p,q=>q.carry);if(en&&d<8)steer(p,p.x*2-en.x,p.z*2-en.z);else K.wander(p,8);}},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.soccer=C=>{const {P,S,r,move,collide,steer,finish}=C,K=xgKit(C),b={x:0,z:0,vx:0,vz:0},G=[0,0];let fr=0;const tm=i=>i<2?0:1;
  const reset=()=>{b.x=0;b.z=0;b.vx=0;b.vz=0;P.forEach((p,i)=>{p.x=tm(i)?6:-6;p.z=i%2?3:-3;p.vx=p.vz=0;p.rot=tm(i)?-1.57:1.57;});fr=1.2;};
  return {init(){reset();fr=0;},
    update(dt){fr=Math.max(0,fr-dt);const mo=K.mo({speed:7.4,lunge:11,dashCd:1.1});
      for(const p of P){if(fr>0){p.vx=p.vz=0;continue;}move(p,dt,mo);p.x=clamp(p.x,-10.6,10.6);p.z=clamp(p.z,-7.2,7.2);
        const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);if(d<1.15&&d>0.01){const nx=dx/d,nz=dz/d,pw=(p.dashT>0?17:0)+Math.max(0,p.vx*nx+p.vz*nz)*1.25+2.5;b.vx=nx*pw+p.vx*0.2;b.vz=nz*pw+p.vz*0.2;b.x=p.x+nx*1.16;b.z=p.z+nz*1.16;if(p.dashT>0)K.ev('hit',b.x,b.z);}}
      collide({rest:0.6});
      if(fr<=0){b.x+=b.vx*dt;b.z+=b.vz*dt;const f=Math.exp(-dt*0.9);b.vx*=f;b.vz*=f;
        if(Math.abs(b.z)>7.3){b.z=Math.sign(b.z)*7.3;b.vz*=-0.85;}
        if(Math.abs(b.x)>10.7){if(Math.abs(b.z)<2.6){const t=b.x>0?0:1;G[t]++;K.ev('meteor',b.x,b.z);S.ev.push({k:'say',m:'ГОЛ! '+G[0]+' : '+G[1]});reset();}else{b.x=Math.sign(b.x)*10.7;b.vx*=-0.85;}}}
      P.forEach((p,i)=>{p.pts=G[tm(i)];});
      S.e.o=[['B',1,K.rd(b.x),K.rd(b.z),0.55,4,0.55]];K.sc('⚽');if(S.t>=60)finish();},
    bot(p){p.inA=false;const t=tm(p.i),gx=t?-10.7:10.7,ox=t?10.7:-10.7,back=p.i%2===1;
      const ax=b.x-gx,az=b.z,l=Math.hypot(ax,az)||1,tx=b.x+ax/l*1.0,tz=b.z+az/l*1.0,d=Math.hypot(b.x-p.x,b.z-p.z);
      if(back&&Math.abs(b.x-ox)>9){steer(p,ox+(t?-3:3),b.z*0.5);return;}
      const behind=(p.x-b.x)*(gx-b.x)<0;if(behind||d>2.2)steer(p,tx,tz);else steer(p,b.x,b.z);if(d<1.6&&behind&&r()<0.5)p.inA=true;},
    rank(){const w=G[0]>=G[1]?0:1;return P.slice().sort((a,c)=>(tm(a.i)===w?0:1)-(tm(c.i)===w?0:1)||a.i-c.i).map(p=>p.i);}};};
XG.pong=C=>{const {P,S,r,move,finish,alive,rankElim}=C,K=xgKit(C),B=[];K.lives(3);const SD=[[0,-1],[1,0],[0,1],[-1,0]];let add=8;
  const nb=()=>{const a=r()*6.283;B.push({id:K.id(),x:0,z:0,vx:Math.cos(a)*6.5,vz:Math.sin(a)*6.5,w:1});};
  return {init(){P.forEach((p,i)=>{p.x=SD[i][0]*8.6;p.z=SD[i][1]*8.6;p.rot=Math.atan2(-p.x,-p.z);});nb();},
    update(dt){K.tick(dt);const mo=K.sp({speed:8.5,acc:30,fric:18,jump:0.01});
      P.forEach((p,i)=>{if(!p.alive)return;move(p,dt,mo);if(SD[i][0]){p.x=SD[i][0]*8.6;p.z=clamp(p.z,-7.6,7.6);}else{p.z=SD[i][1]*8.6;p.x=clamp(p.x,-7.6,7.6);}p.rot=Math.atan2(-SD[i][0],-SD[i][1]);});
      add-=dt;if(add<=0&&B.length<3){add=14;nb();}
      for(const b of B){if(b.w>0){b.w-=dt;continue;}b.x+=b.vx*dt;b.z+=b.vz*dt;
        for(let i=0;i<4;i++){const p=P[i],sx=SD[i][0],sz=SD[i][1],pos=sx?b.x*sx:b.z*sz,lat=sx?b.z:b.x,pl=sx?p.z:p.x,v=sx?b.vx*sx:b.vz*sz;
          if(v<=0||pos<8.0)continue;
          if(p.alive&&pos<9.2&&Math.abs(lat-pl)<1.55){const k=1.05,off=(lat-pl)*2.2;if(sx){b.vx=-b.vx*k;b.vz+=off;}else{b.vz=-b.vz*k;b.vx+=off;}K.ev('hit',b.x,b.z);}
          else if(pos>=9.9){if(p.alive){p.tag=0;K.hurt(p,0,0);b.x=0;b.z=0;const a=r()*6.283;b.vx=Math.cos(a)*6.5;b.vz=Math.sin(a)*6.5;b.w=1;}else{if(sx)b.vx=-b.vx;else b.vz=-b.vz;}}}
        const sp=Math.hypot(b.vx,b.vz);if(sp>15){b.vx*=15/sp;b.vz*=15/sp;}}
      S.e.o=B.map(b=>['B',b.id,K.rd(b.x),K.rd(b.z),0.45,4,0.45]);K.lsc();if(alive().length<=1||S.t>=90)finish();},
    bot(p){p.inA=false;const i=p.i,sx=SD[i][0],sz=SD[i][1];let bb=null,bt=1e9;for(const b of B){const v=sx?b.vx*sx:b.vz*sz,pos=sx?b.x*sx:b.z*sz;if(v<=0)continue;const t=(8.6-pos)/v;if(t<bt){bt=t;bb=b;}}
      const want=bb?(sx?bb.z+bb.vz*bt:bb.x+bb.vx*bt)+(p.sk-0.9)*5:0;const cur=sx?p.z:p.x,d=clamp(want,-7,7)-cur;const m=Math.abs(d)<0.3?0:Math.sign(d);if(sx){p.inX=0;p.inZ=m;}else{p.inZ=0;p.inX=m;}},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
XG.pinball=C=>{const {P,S,r,move,collide,steer,finish,alive,rankElim}=C,K=xgKit(C),B=[];let add=0;K.lives(3);
  return {init(){K.corners(7);},
    update(dt){K.tick(dt);const mo=K.sp();for(const p of P)if(p.alive){move(p,dt,mo);K.box(p);}collide({rest:0.7});
      add-=dt;if(add<=0&&B.length<5){add=11;const a=r()*6.283;B.push({id:K.id(),x:0,z:0,vx:Math.cos(a)*5,vz:Math.sin(a)*5,w:1.5});}
      for(const b of B){if(b.w>0){b.w-=dt;continue;}const k=1+dt*0.02;b.vx*=k;b.vz*=k;b.x+=b.vx*dt;b.z+=b.vz*dt;
        if(Math.abs(b.x)>9.4){b.x=Math.sign(b.x)*9.4;b.vx=-b.vx;}if(Math.abs(b.z)>9.4){b.z=Math.sign(b.z)*9.4;b.vz=-b.vz;}
        for(const p of P)if(p.alive&&p.y<1.5&&Math.hypot(p.x-b.x,p.z-b.z)<1.35){const v=Math.hypot(b.vx,b.vz)||1;K.hurt(p,b.vx/v,b.vz/v,11);}}
      S.e.o=B.map(b=>['B',b.id,K.rd(b.x),K.rd(b.z),0.95,b.w>0?7:5,0.95]);K.lsc();if(alive().length<=1||S.t>=70)finish();},
    bot(p){p.inA=false;p.inJ=false;let fx=0,fz=0;for(const b of B){const d=Math.hypot(b.x-p.x,b.z-p.z);if(d<5){fx+=(p.x-b.x)/d/d;fz+=(p.z-b.z)/d/d;if(d<1.9&&r()<0.6*p.sk)p.inJ=true;}}
      fx-=p.x*0.01;fz-=p.z*0.01;const l=Math.hypot(fx,fz);if(l>0.05){p.inX=fx/l;p.inZ=fz/l;}else K.wander(p,6);},
    rank(){return rankElim((a,b)=>b.coins-a.coins||a.i-b.i);}};};
