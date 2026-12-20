/* ===== X-игры: общая арена и отрисовка объектов ===== */
const XCOL=[0,0,0,0,0xffe14a,0xff4a3a,0x4ade80,0x9aa0aa];
const xcol=i=>i<4?colorOf(i):(XCOL[i]||0xffffff);
const xhex=c=>'#'+c.toString(16).padStart(6,'0');
function aX(key,s,L){
  const g=new THREE.Group(),sk=XSKY[key]||[0x6ec6ff,0x4aa84a,0x58b858];setSky(sk[0],60,170);
  const dark=new THREE.Color(sk[1]).multiplyScalar(0.45).getHex(),race=!!L.cam.race;
  const out=new THREE.Mesh(new THREE.PlaneGeometry(400,400),stdMat(key==='lava'?0x1a0a06:dark));out.rotation.x=-Math.PI/2;out.position.y=key==='lava'?-1.2:-0.85;g.add(out);
  const FW=race?86:key==='kart'?32:key==='soccer'?22.6:21.4,FD=race?15:key==='kart'?22:key==='soccer'?15.8:21.4,FX=race?22:0;
  const noFloor=key==='glass'||key==='holewall'||key==='storm'||key==='lava';
  if(!noFloor){
    const t=tex(512,512,(c,w,h)=>{
      const n=race?1:8,q=w/8;for(let x=0;x<8;x++)for(let y=0;y<8;y++){c.fillStyle=xhex((x+y)%2?sk[1]:sk[2]);c.fillRect(x*q,y*q,q,q);}
      const U=v=>(v/FW+0.5)*w,V=v=>(v/FD+0.5)*h;c.lineWidth=5;c.strokeStyle='rgba(255,255,255,.85)';
      if(key==='soccer'){c.strokeRect(U(-10.9),V(-7.5),U(10.9)-U(-10.9),V(7.5)-V(-7.5));c.beginPath();c.moveTo(U(0),V(-7.5));c.lineTo(U(0),V(7.5));c.stroke();c.beginPath();c.arc(U(0),V(0),w*0.09,0,7);c.stroke();}
      if(key==='kart'){c.fillStyle=xhex(sk[1]);c.fillRect(0,0,w,h);c.strokeStyle='#4a4a52';c.lineWidth=U(4.6)-U(0);c.beginPath();c.ellipse(U(0),V(0),U(XKA)-U(0),V(XKB)-V(0),0,0,7);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([14,12]);c.beginPath();c.ellipse(U(0),V(0),U(XKA)-U(0),V(XKB)-V(0),0,0,7);c.stroke();c.setLineDash([]);c.fillStyle='#fff';for(let k=0;k<6;k++)c.fillRect(U(-0.25),V(XKB-2.3)+k*((V(4.6)-V(0))/6),U(0.5)-U(0),(V(4.6)-V(0))/12);}
      if(key==='frog'){c.fillStyle='#3a3a40';c.fillRect(0,V(-7.6),w,V(7.6)-V(-7.6));c.fillStyle='#6ab85a';c.fillRect(0,0,w,V(-7.6));c.fillRect(0,V(7.6),w,h);c.strokeStyle='#e8e8e8';c.lineWidth=3;c.setLineDash([18,16]);for(let k=1;k<6;k++){const z=-7.5+k*2.5;c.beginPath();c.moveTo(0,V(z));c.lineTo(w,V(z));c.stroke();}c.setLineDash([]);}
      if(key==='light'||key==='mash'||key==='mines'){c.fillStyle='rgba(255,255,255,.9)';for(let k=0;k<16;k++)if(k%2)c.fillRect(U(9.5),k*h/16,U(0.7)-U(0),h/16);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(U(-9.2),0,4,h);}
      if(key==='mash'){c.strokeStyle='rgba(255,255,255,.6)';for(let k=0;k<5;k++){c.beginPath();c.moveTo(0,V(-8+k*4));c.lineTo(w,V(-8+k*4));c.stroke();}}
      if(key==='pong'){c.strokeStyle='rgba(255,255,255,.35)';c.strokeRect(U(-8),V(-8),U(8)-U(-8),V(8)-V(-8));}
      if(key==='tug'){c.fillStyle='rgba(255,255,255,.8)';c.fillRect(U(-0.08),0,U(0.16)-U(0),h);c.fillStyle='rgba(255,80,60,.6)';c.fillRect(U(-4.4),0,6,h);c.fillRect(U(4.3),0,6,h);}
    },race?[10,2]:null);
    g.add(boxM(FW,0.8,FD,new THREE.MeshStandardMaterial({map:t,roughness:0.75}),FX,-0.4,0,false));
  }
  const wm=stdMat(new THREE.Color(sk[2]).offsetHSL(0,0.1,0.18).getHex(),{emissive:0x111111});
  if(L.edge&&!race&&key!=='soccer'&&key!=='kart')g.add(boxM(22.4,0.8,0.6,wm,0,0.4,-11),boxM(22.4,0.8,0.6,wm,0,0.4,11),boxM(0.6,0.8,22.4,wm,-11,0.4,0),boxM(0.6,0.8,22.4,wm,11,0.4,0));
  const wallM=stdMat(new THREE.Color(sk[1]).offsetHSL(0,-0.05,key==='pac'?0.3:key==='snow'?-0.22:-0.14).getHex(),{roughness:0.8});
  for(const w of L.walls){const m=boxM(w[2]-w[0],L.wallH,w[3]-w[1],wallM,(w[0]+w[2])/2,L.wallH/2,(w[1]+w[3])/2);g.add(m);}
  if(key==='rocket')for(const c of L.pil){const m=new THREE.Mesh(new THREE.CylinderGeometry(c[2],c[2]*1.1,2.2,16),stdMat(0x8a90a8,{metalness:0.4,roughness:0.4}));m.position.set(c[0],1.1,c[1]);m.castShadow=true;g.add(m);}
  let lavaM=null;
  if(key==='lava'){L.pil.forEach((c,k)=>{const col=new THREE.Color().setHSL(0.07,0.18,0.2+k*0.008).getHex();g.add(boxM(c[2]*2,c[3]+1.2,c[2]*2,stdMat(col,{roughness:0.9}),c[0],(c[3]-1.2)/2,c[1]));g.add(boxM(c[2]*2,0.08,c[2]*2,stdMat(k===24?0xffe14a:0x8a7a6e),c[0],c[3]-0.03,c[1],false));});
    lavaM=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:0.9}));lavaM.rotation.x=-Math.PI/2;g.add(lavaM);}
  if(key==='holewall')g.add(boxM(L.plat*2,1,L.plat*2,stdMat(sk[1]),0,-0.5,0,false));
  if(key==='storm'){const m=new THREE.Mesh(new THREE.CylinderGeometry(L.plat,L.plat*0.92,1,48),stdMat(sk[1]));m.position.y=-0.5;m.receiveShadow=true;g.add(m);}
  if(key==='glass'){const pm=stdMat(0x5a5a78);g.add(boxM(3.5,1,8,pm,-10.75,-0.5,0,false),boxM(3.5,1,8,stdMat(0xffd54a),10.75,-0.5,0,false));const rail=stdMat(0x8888aa,{metalness:0.6,roughness:0.3});for(const z of[-2.05,0,2.05])g.add(boxM(18,0.12,0.1,rail,0,-0.1,z));}
  if(key==='soccer'){const gm=stdMat(0xffffff);for(const sx of[-1,1]){g.add(boxM(0.2,1.6,0.2,gm,sx*10.9,0.8,-2.6),boxM(0.2,1.6,0.2,gm,sx*10.9,0.8,2.6),boxM(0.2,0.2,5.4,gm,sx*10.9,1.6,0));const net=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.5,5.2),new THREE.MeshBasicMaterial({color:sx<0?0xff6a5a:0x5a9aff,transparent:true,opacity:0.25}));net.position.set(sx*11.5,0.75,0);g.add(net);}
    g.add(boxM(22.6,0.5,0.3,wm,0,0.25,-7.8),boxM(22.6,0.5,0.3,wm,0,0.25,7.8));}
  if(L.gates){const pm=[stdMat(0xff4a3a),stdMat(0x3b8cff)];L.gates.forEach((q,k)=>{for(const sz of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,1.8,8),pm[k%2]);p.position.set(q[0],0.9,q[1]+sz*1.75);g.add(p);const f=boxM(0.05,0.4,0.6,pm[k%2],q[0],1.55,q[1]+sz*1.75-sz*0.3,false);g.add(f);}});}
  if(race){const fm=stdMat(0xffffff),fb=stdMat(0x111111);for(let k=0;k<14;k++)g.add(boxM(0.8,0.05,1,k%2?fm:fb,58.4,0.03,-6.5+k,false));g.add(boxM(0.25,3,0.25,fm,58.4,1.5,-7.3),boxM(0.25,3,0.25,fm,58.4,1.5,7.3),boxM(0.3,0.6,14.6,stdMat(0xff4a3a),58.4,3,0,false));}
  clouds(g,5,48,15);
  // сетка клеток (покраска, след, бомбер, мост, мины, точки)
  let IM=null,gprev='';const GR=L.grid,dm=new THREE.Object3D(),tc=new THREE.Color();
  const cellStyle=ch=>{ // [высота, цвет, доля ширины, подъём]
    if(key==='paint')return ch==='.'?[0.04,0xc8c8c8,0.94,0]:[0.07,colorOf(+ch),0.96,0];
    if(key==='tron')return ch==='.'?null:[0.85,colorOf(+ch),0.9,0];
    if(key==='bomber')return ch==='#'?[1.25,0x6a7080,1,0]:ch==='x'?[1.0,0xb07a3a,0.9,0]:ch==='o'?[0.7,0x151515,0.5,0]:ch==='*'?[0.9,0xff8a1a,0.92,0]:null;
    if(key==='glass')return ch==='x'?null:[0.12,ch==='s'?0x4ade80:0x9adcf0,0.9,-0.12];
    if(key==='mines')return ch==='*'?[0.35,0xff2a2a,0.4,0]:ch==='x'?[0.03,0x2a2018,0.7,0]:null;
    if(key==='pac')return ch==='d'?[0.28,0xffe14a,0.12,0.45]:null;
    return null;};
  if(GR){IM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:0.6}),GR.n*GR.m);IM.castShadow=key!=='paint';IM.receiveShadow=true;IM.frustumCulled=false;g.add(IM);
    if(key==='mines'||key==='paint'||key==='bomber'){const lm=new THREE.LineBasicMaterial({color:0x000000,transparent:true,opacity:0.18}),pts=[],hw=GR.n*GR.cs/2,hd=GR.m*GR.cs/2;for(let i=0;i<=GR.n;i++){pts.push(new THREE.Vector3(-hw+i*GR.cs,0.06,-hd),new THREE.Vector3(-hw+i*GR.cs,0.06,hd));}for(let i=0;i<=GR.m;i++){pts.push(new THREE.Vector3(-hw,0.06,-hd+i*GR.cs),new THREE.Vector3(hw,0.06,-hd+i*GR.cs));}g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),lm));}}
  const setGrid=str=>{if(!IM||str===gprev)return;gprev=str;const ox=-GR.n*GR.cs/2,oz=-GR.m*GR.cs/2;
    for(let c=0;c<GR.n*GR.m;c++){const st=cellStyle(str[c]||'.');if(!st){dm.position.set(0,-50,0);dm.scale.set(0.001,0.001,0.001);tc.setHex(0xffffff);IM.setColorAt(c,tc);}else{dm.position.set(ox+(c%GR.n+0.5)*GR.cs,st[3]+st[0]/2,oz+(((c/GR.n)|0)+0.5)*GR.cs);dm.scale.set(GR.cs*st[2],st[0],GR.cs*st[2]);tc.setHex(st[1]);IM.setColorAt(c,tc);}dm.updateMatrix();IM.setMatrixAt(c,dm.matrix);}
    IM.instanceMatrix.needsUpdate=true;if(IM.instanceColor)IM.instanceColor.needsUpdate=true;};
  if(GR){setGrid('.'.repeat(GR.n*GR.m));IM.material.needsUpdate=true;}
  // транспорт под игроками
  const VH=[],voff={tank:0.85,kart:0.3,bike:0.25,ski:0.06}[L.veh]||0;
  if(L.veh)for(let i=0;i<4;i++){const v=new THREE.Group(),m=stdMat(colorOf(i),{roughness:0.5}),dk=stdMat(0x22262a);
    if(L.veh==='tank'){v.add(boxM(1.25,0.5,1.7,m,0,0.55,0),boxM(0.32,0.45,1.9,dk,-0.72,0.3,0),boxM(0.32,0.45,1.9,dk,0.72,0.3,0),boxM(0.2,0.2,1.3,dk,0,0.75,1.0));}
    else if(L.veh==='kart'){v.add(boxM(0.95,0.28,1.7,m,0,0.3,0),boxM(1.2,0.1,0.3,dk,0,0.5,-0.8));for(const a of[[-0.55,0.55],[0.55,0.55],[-0.55,-0.55],[0.55,-0.55]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.2,12),dk);w.rotation.z=Math.PI/2;w.position.set(a[0],0.24,a[1]);v.add(w);}}
    else if(L.veh==='bike'){v.add(boxM(0.3,0.3,1.5,m,0,0.3,0));for(const z of[-0.6,0.6]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.12,12),dk);w.rotation.z=Math.PI/2;w.position.set(0,0.26,z);v.add(w);}}
    else{v.add(boxM(0.14,0.05,1.9,m,-0.16,0.03,0.2),boxM(0.14,0.05,1.9,m,0.16,0.03,0.2));}
    g.add(v);VH.push({v,m});}
  // динамические объекты
  const pool=new Map();
  const mk=o=>{const k=o[0];let m;
    if(k==='b'){m=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:xcol(o[4])}));}
    else if(k==='B'){m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),stdMat(xcol(o[5]),{roughness:0.35}));m.castShadow=true;}
    else if(k==='c'){if(o[4]===5){m=new THREE.Mesh(new THREE.CircleGeometry(0.85,20),new THREE.MeshBasicMaterial({color:0x2a1c10}));m.rotation.x=-Math.PI/2;}
      else if(o[4]===3){m=new THREE.Group();m.add(new THREE.Mesh(new THREE.SphereGeometry(0.45,14,10),stdMat(0x151515)));const f=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),new THREE.MeshBasicMaterial({color:0xff7a1a}));f.position.y=0.55;m.add(f);}
      else{m=new THREE.Mesh(new THREE.SphereGeometry(o[4]===0?0.22:0.42,12,10),stdMat(o[4]===2?0xff4a3a:0xffd21a,{roughness:0.3,emissive:o[4]===2?0x330000:0x332200}));}}
    else if(k==='x'){m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),stdMat(xcol(o[5]),{roughness:0.7}));m.castShadow=true;}
    else if(k==='z'){m=new THREE.Group();const c=xcol(o[5]);const r=ringMesh(0.9,1,c,0.95);r.position.y=0.06;m.add(r);const d=new THREE.Mesh(new THREE.CircleGeometry(0.9,32),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.22,depthWrite:false}));d.rotation.x=-Math.PI/2;d.position.y=0.04;m.add(d);m.userData.c=o[5];}
    else if(k==='f'){m=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,2.4,8),stdMat(0xeeeeee));p.position.y=1.2;m.add(p);m.add(boxM(1,0.6,0.05,stdMat(xcol(o[4]),{emissive:0x221100}),0.5,2.05,0,false));
      if(o[4]===4){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.2,0.6,12),stdMat(0xffd21a,{metalness:0.6,roughness:0.3}));c.position.y=0.5;m.add(c);}}
    else if(k==='s'){m=new THREE.Group();const d=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,0.1,24),stdMat(0xc8ced6,{metalness:0.8,roughness:0.25}));m.add(d);for(let i=0;i<12;i++){const t=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.34,4),stdMat(0xe8ecf0,{metalness:0.8,roughness:0.3}));const a=i/12*6.283;t.position.set(Math.cos(a)*1.2,0,Math.sin(a)*1.2);t.rotation.z=-Math.PI/2;t.rotation.y=-a;m.add(t);}m.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.14,10),stdMat(0xff4a3a)));}
    else if(k==='g'){m=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(0.62,16,12),stdMat(xcol(o[4]),{roughness:0.4,emissive:0x220000}));b.scale.y=1.25;b.position.y=0.9;m.add(b);for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.15,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));e.position.set(sx*0.24,1.15,0.5);m.add(e);}}
    else if(k==='t'){m=new THREE.Group();if(o[5]){const b=new THREE.Mesh(new THREE.SphereGeometry(0.55,14,10),stdMat(o[4]?0xffd21a:0x8a5a34,{roughness:0.7}));b.scale.y=1.2;b.position.y=0.5;m.add(b);const n=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),stdMat(0xff8aa0));n.position.set(0,0.6,0.52);m.add(n);}
      else{for(let i=0;i<3;i++){const d=new THREE.Mesh(new THREE.CylinderGeometry(0.95-i*0.3,0.95-i*0.3,0.08+i*0.02,24),stdMat(i%2?0xffffff:(o[4]?0xffd21a:0xff3a2a)));d.rotation.x=Math.PI/2;d.position.y=1.3;m.add(d);}const p=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,1.3,6),stdMat(0x6a4a2a));p.position.y=0.65;m.add(p);}}
    else if(k==='w'){m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),stdMat(key==='tug'?0xc8a060:0xff7a3a,{roughness:0.6}));m.castShadow=true;}
    else if(k==='k'){m=new THREE.Group();const c=[0xff4a3a,0x3b8cff,0xffc233,0x4ade80,0xe8e8e8][o[5]%5];m.add(boxM(2.6,0.6,1.3,stdMat(c,{roughness:0.4}),0,0.55,0),boxM(1.3,0.5,1.15,stdMat(0x9ad0e8,{roughness:0.2}),-0.1,1.05,0));for(const a of[[-0.8,0.6],[0.8,0.6],[-0.8,-0.6],[0.8,-0.6]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,0.2,10),stdMat(0x151515));w.rotation.x=Math.PI/2;w.position.set(a[0],0.3,a[1]);m.add(w);}}
    else if(k==='r'){m=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,1.1,10),stdMat(0xe8e8e8));b.rotation.x=Math.PI/2;m.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.45,10),stdMat(0xff3a2a));n.rotation.x=Math.PI/2;n.position.z=0.77;m.add(n);const f=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),new THREE.MeshBasicMaterial({color:0xffa01a}));f.position.z=-0.65;m.add(f);}
    else if(k==='a'){m=new THREE.Group();const mt=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.55,depthWrite:false});const sh=new THREE.Mesh(new THREE.PlaneGeometry(4.2,0.9),mt);sh.rotation.x=-Math.PI/2;sh.position.set(-0.4,0.07,0);m.add(sh);const hd=new THREE.Mesh(new THREE.CircleGeometry(1.3,3),mt);hd.rotation.x=-Math.PI/2;hd.position.set(2.3,0.07,0);m.add(hd);}
    else m=new THREE.Group();
    m.userData.k=k;m.userData.n=1;g.add(m);return m;};
  const place=(m,o,dt,time)=>{const k=o[0],x=o[2],z=o[3];let y=0;
    if(k==='b'){m.scale.setScalar(o[5]);y=1.1;}
    else if(k==='B'){m.scale.setScalar(o[4]);y=o[6]||o[4];m.material.color.setHex(xcol(o[5]));m.rotation.x+=dt*3;}
    else if(k==='c'){y=o[4]===5?0.05:0.7+(o[5]||0);if(o[4]!==5)m.rotation.y=time*3;}
    else if(k==='x'){m.scale.setScalar(o[4]);y=o[4]/2+0.15+Math.sin(time*4)*0.08;m.rotation.y=time;}
    else if(k==='z'){m.scale.set(o[4],1,o[4]);if(m.userData.c!==o[5]){m.userData.c=o[5];m.children.forEach(c=>c.material.color.setHex(xcol(o[5])));}}
    else if(k==='f'){y=o[5]||0;}
    else if(k==='s'){y=0.35;m.rotation.y=time*9;}
    else if(k==='g'){y=Math.sin(time*5)*0.1;m.rotation.y=Math.atan2(x-m.position.x,z-m.position.z)||m.rotation.y;}
    else if(k==='t'){if(o[5]){y=-0.1+Math.min(0.25,m.userData.n*0)+0.1;}else m.rotation.y=Math.atan2(-x,-z);}
    else if(k==='w'){const h=o[6]||1.6;m.scale.set(o[4],h,o[5]);y=key==='tug'?0.9:h/2;}
    else if(k==='k'){m.rotation.y=o[4]>0?0:Math.PI;}
    else if(k==='r'){y=0.9;m.rotation.y=o[4];}
    else if(k==='a'){m.rotation.y=-o[4];m.scale.setScalar(0.6+o[5]);m.children.forEach(c=>{c.material.opacity=0.3+0.4*o[5];});}
    if(m.userData.n||k==='w'||k==='k'){m.position.set(x,y,z);m.userData.n=0;}else{const q=Math.min(1,dt*22);m.position.x+=(x-m.position.x)*q;m.position.z+=(z-m.position.z)*q;m.position.y=y;}};
  return {g,upd(dt,s2,time){
    const e=s2.e||{};if(e.gr)setGrid(e.gr);
    const seen=new Set();
    if(e.o)for(const o of e.o){const id=o[0]+o[1];seen.add(id);let m=pool.get(id);if(!m){m=mk(o);pool.set(id,m);}place(m,o,dt,time);}
    for(const [id,m] of pool)if(!seen.has(id)){g.remove(m);disposeGroup(m);pool.delete(id);}
    if(lavaM&&e.lv!==undefined){lavaM.position.y=e.lv;lavaM.material.color.setHSL(0.05+0.02*Math.sin(time*3),1,0.5);}
  },post(dt,s2){
    for(let i=0;i<4;i++){const v=views[i];if(VH[i]){VH[i].v.visible=v.root.visible;VH[i].v.position.set(v.x,v.y,v.z);VH[i].v.rotation.y=v.rot;VH[i].m.color.setHex(colorOf(i));v.root.position.y=v.y+voff;}
      if(key==='lava'||key==='glass'){v.deco.position.y=Math.max(-0.4,v.y);v.deco.visible=v.root.visible&&!!(v.f&2);}}
  }};
}
