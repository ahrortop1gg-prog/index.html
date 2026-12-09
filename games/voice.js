/* Голосовой чат для игр (WebRTC через PeerJS). Подключение:
   <script src="../voice.js"></script>
   <script>YMVoice.init({prefix:'ludo', getRoom:()=>window.NET&&NET.code||''});</script>
   Код голосовой комнаты берётся из getRoom(), из ?vroom=… или вводится вручную. */
(function(){
  const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'},{urls:'stun:stun.relay.metered.ca:80'},{urls:'turn:global.relay.metered.ca:80',username:'6997cbd6f865526b8a15ef28',credential:'WypZZRfimoUSqpyL'},{urls:'turn:global.relay.metered.ca:80?transport=tcp',username:'6997cbd6f865526b8a15ef28',credential:'WypZZRfimoUSqpyL'},{urls:'turn:global.relay.metered.ca:443',username:'6997cbd6f865526b8a15ef28',credential:'WypZZRfimoUSqpyL'},{urls:'turns:global.relay.metered.ca:443?transport=tcp',username:'6997cbd6f865526b8a15ef28',credential:'WypZZRfimoUSqpyL'}]};
  let cfg={}, peer=null, stream=null, isHost=false, roomId='', micOn=true, ui={};
  const calls={}, conns={}, members={};
  let actx=null;

  function loadPeer(){
    return new Promise((res,rej)=>{
      if(window.Peer) return res();
      const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
      s.onload=res; s.onerror=()=>rej(new Error('peerjs'));
      document.head.appendChild(s);
    });
  }
  const myName=()=>{
    try{
      const q=new URLSearchParams(location.search).get('name'); if(q) return q.slice(0,20);
      const n=JSON.parse(localStorage.getItem('hub_name')||'""'); if(n) return String(n).slice(0,20);
    }catch(e){}
    return 'Игрок'+Math.floor(Math.random()*900+100);
  };
  const hostId=r=>'ymv1-'+(cfg.prefix||'g')+'-'+r.toLowerCase().replace(/[^a-z0-9]/g,'_')+'-host';
  const say=t=>{ if(ui.st) ui.st.textContent=t; };

  function css(){
    const st=document.createElement('style');
    st.textContent=`
#ymv-btn{position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:99999;width:48px;height:48px;border-radius:50%;border:0;background:#7c5cff;color:#fff;font-size:22px;box-shadow:0 2px 10px #0008;cursor:pointer}
#ymv-btn.on{background:#3ddc97;color:#06231a}
#ymv-pan{position:fixed;left:10px;bottom:calc(66px + env(safe-area-inset-bottom));z-index:99999;width:min(300px,calc(100vw - 20px));background:#1a1f36;color:#eef0ff;border:1px solid #2d3560;border-radius:16px;padding:12px;font:14px system-ui,sans-serif;display:none;box-shadow:0 6px 24px #000a}
#ymv-pan input{width:100%;box-sizing:border-box;background:#12162b;color:#eef0ff;border:1px solid #2d3560;border-radius:10px;padding:9px 10px;font:inherit;margin-bottom:8px}
#ymv-pan button{background:#232a4a;color:#eef0ff;border:0;border-radius:10px;padding:9px 12px;font:inherit;cursor:pointer;margin-right:6px}
#ymv-pan button.pri{background:linear-gradient(90deg,#ff5d73,#7c5cff);font-weight:600}
#ymv-pan .st{font-size:12px;color:#8b92b8;margin:6px 0}
#ymv-pan .m{display:inline-flex;align-items:center;gap:6px;background:#232a4a;border:2px solid transparent;border-radius:999px;padding:5px 10px;margin:3px 4px 0 0;font-size:13px}
#ymv-pan .m.talk{border-color:#3ddc97}`;
    document.head.appendChild(st);
  }
  function build(){
    css();
    const b=document.createElement('button'); b.id='ymv-btn'; b.textContent='🎙'; b.title='Голосовой чат';
    const p=document.createElement('div'); p.id='ymv-pan';
    p.innerHTML=`<div><b>🎙 Голосовой чат</b></div>
      <input id="ymv-room" placeholder="Код голосовой комнаты" maxlength="24">
      <div><button class="pri" id="ymv-join">Войти</button><button id="ymv-mute" style="display:none">🎤 Вкл</button><button id="ymv-leave" style="display:none">Выйти</button></div>
      <div class="st" id="ymv-st">Все, кто введёт тот же код, будут слышать друг друга.</div>
      <div id="ymv-mem"></div>
      <div style="margin-top:8px"><button id="ymv-diag" style="font-size:12px;padding:6px 10px">Проверить связь</button></div><div class="st" id="ymv-dres"></div>`;
    document.body.appendChild(b); document.body.appendChild(p);
    ui={btn:b,pan:p,room:p.querySelector('#ymv-room'),join:p.querySelector('#ymv-join'),mute:p.querySelector('#ymv-mute'),leave:p.querySelector('#ymv-leave'),st:p.querySelector('#ymv-st'),mem:p.querySelector('#ymv-mem')};
    b.onclick=()=>{
      const show=ui.pan.style.display!=='block'; ui.pan.style.display=show?'block':'none';
      if(show&&!peer){ let h=''; try{h=(cfg.getRoom&&cfg.getRoom())||''}catch(e){} h=h||new URLSearchParams(location.search).get('vroom')||''; if(h&&!ui.room.value) ui.room.value=h; }
    };
    ui.join.onclick=join; ui.leave.onclick=leave; p.querySelector('#ymv-diag').onclick=diag;
    ui.mute.onclick=()=>{ micOn=!micOn; if(stream) stream.getAudioTracks().forEach(t=>t.enabled=micOn); ui.mute.textContent=micOn?'🎤 Вкл':'🔇 Выкл'; };
  }
  const names={}, iceSt={};
  function render(){
    ui.mem.innerHTML='';
    const all=[{id:'me',name:myName()+' (ты)'}].concat(Object.entries(members).map(([id,m])=>{ const st=iceSt[id]; const tag=(st==='failed'||st==='disconnected')?' · нет связи':((st==='new'||st==='checking')?' · соединение…':''); return {id,name:(names[id]||m.name)+tag}; }));
    all.forEach(m=>{const d=document.createElement('span'); d.className='m'; d.dataset.id=m.id; d.textContent='● '+m.name; ui.mem.appendChild(d);});
  }
  function watch(id,s){
    try{
      actx=actx||new (window.AudioContext||window.webkitAudioContext)();
      const src=actx.createMediaStreamSource(s), an=actx.createAnalyser(); an.fftSize=512; src.connect(an);
      const buf=new Uint8Array(an.frequencyBinCount);
      (function tick(){
        if(id==='me'?!stream:!members[id]) return;
        an.getByteTimeDomainData(buf); let sum=0; for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128; sum+=v*v;}
        const talk=Math.sqrt(sum/buf.length)>0.05&&!(id==='me'&&!micOn);
        const el=ui.mem.querySelector('[data-id="'+id+'"]'); if(el) el.classList.toggle('talk',talk);
        ui.btn.classList.toggle('on',!!peer);
        setTimeout(tick,150);
      })();
    }catch(e){}
  }
  function attach(call){
    const id=call.peer; calls[id]=call;
    call.on('stream',remote=>{
      if(members[id]) return;
      const a=document.createElement('audio'); a.autoplay=true; a.playsInline=true; a.srcObject=remote; document.body.appendChild(a); a.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      members[id]={name:(call.metadata&&call.metadata.name)||'Игрок',audio:a}; render(); watch(id,remote); tryPlay(a);
      const pc=call.peerConnection;
      if(pc){ const mark=()=>{ iceSt[id]=pc.iceConnectionState; render(); if(pc.iceConnectionState==='failed') say('Нет прямого соединения с «'+(names[id]||members[id]&&members[id].name||'игроком')+'». Скорее всего, нужен ретранслятор (TURN) — нажми «Проверить связь».'); }; pc.addEventListener('iceconnectionstatechange',mark); mark(); }
    });
    const drop=()=>{ const m=members[id]; if(m&&m.audio) m.audio.remove(); delete members[id]; delete calls[id]; render(); };
    call.on('close',drop); call.on('error',drop);
  }
  function callPeer(id){ if(!peer||calls[id]||id===peer.id) return; const c=peer.call(id,stream,{metadata:{name:myName()}}); if(c) attach(c); }
  function data(c){
    conns[c.peer]=c;
    c.on('open',()=>{ c.send({t:'hello',name:myName()}); if(isHost) c.send({t:'peers',list:Object.keys(conns).filter(x=>x!==c.peer)}); });
    c.on('data',d=>{ if(d&&d.t==='peers') d.list.forEach(callPeer); else if(d&&d.t==='hello'){ names[c.peer]=String(d.name||'Игрок').slice(0,20); render(); } });
    c.on('close',()=>{ delete conns[c.peer]; });
  }
  function wire(p){
    p.on('call',c=>{ c.answer(stream); attach(c); });
    p.on('connection',data);
    p.on('disconnected',()=>{ try{p.reconnect()}catch(e){} });
  }
  function mk(id){ return new Promise((res,rej)=>{ const p=new Peer(id||undefined,{config:ICE}); p.on('open',()=>res(p)); p.on('error',e=>{ if(!p.open) rej(e); }); }); }

  function banner(show){
    let b=document.getElementById('ymv-snd');
    if(!b&&show){
      b=document.createElement('button'); b.id='ymv-snd'; b.textContent='🔊 Нажми, чтобы включить звук';
      b.style.cssText='position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:100000;background:#ff5d73;color:#fff;border:0;border-radius:14px;padding:12px 18px;font:600 15px system-ui,sans-serif;box-shadow:0 4px 20px #0009';
      b.onclick=()=>{ playAll(); };
      document.body.appendChild(b);
    }
    if(b) b.style.display=show?'':'none';
  }
  function tryPlay(a){ const r=a.play(); if(r&&r.catch) r.then(()=>{ if(actx&&actx.state==='suspended') actx.resume(); banner(false); }).catch(()=>banner(true)); }
  function playAll(){ try{ if(actx&&actx.state==='suspended') actx.resume(); }catch(e){} Object.values(members).forEach(m=>{ if(m.audio) tryPlay(m.audio); }); }
  document.addEventListener('pointerdown',()=>{ if(Object.keys(members).length) playAll(); },true);
  async function diag(){
    const out=p=>{ const e=document.getElementById('ymv-dres'); if(e) e.innerHTML=p; };
    const L=[];
    L.push('Микрофон в браузере: '+((navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)?'доступен':'НЕТ (открой ссылку в Safari/Chrome, не в Telegram)'));
    out(L.join('<br>')+'<br>Проверяю серверы…');
    const test=async(servers,policy)=>{
      try{
        const pc=new RTCPeerConnection({iceServers:servers,iceTransportPolicy:policy});
        pc.createDataChannel('x'); const t=new Set();
        pc.onicecandidate=e=>{ if(e.candidate){ const m=/ typ (\w+)/.exec(e.candidate.candidate); if(m) t.add(m[1]); } };
        await pc.setLocalDescription(await pc.createOffer());
        await new Promise(r=>setTimeout(r,5000)); pc.close(); return [...t];
      }catch(e){ return []; }
    };
    const stun=await test(ICE.iceServers.filter(s=>String(s.urls).startsWith('stun')),'all');
    L.push('Поиск пути (STUN): '+(stun.includes('srflx')?'работает':'не отвечает'));
    const turn=await test(ICE.iceServers.filter(s=>s.username),'relay');
    L.push('Ретранслятор (TURN): '+(turn.includes('relay')?'работает':'НЕ ОТВЕЧАЕТ — голос через мобильную сеть работать не будет'));
    out(L.join('<br>'));
  }
  function micErr(e){
    if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)) return 'Этот браузер не даёт доступ к микрофону (так бывает внутри Telegram и других приложений). Открой ссылку в Safari или Chrome.';
    const n=e&&e.name;
    if(n==='NotAllowedError'||n==='SecurityError') return 'Доступ к микрофону запрещён. На iPhone: значок «аА» в адресной строке → Настройки веб-сайта → Микрофон → Разрешить, затем обнови страницу. На Android: значок замка рядом с адресом → Разрешения → Микрофон.';
    if(n==='NotFoundError') return 'Микрофон не найден на устройстве.';
    if(n==='NotReadableError'||n==='AbortError') return 'Микрофон занят другим приложением или звонком. Закрой его и попробуй снова.';
    return 'Не удалось включить микрофон ('+(n||e)+').';
  }
  async function join(){
    if(peer) return;
    roomId=(ui.room.value||'').trim();
    if(!roomId){ say('Введи код комнаты.'); return; }
    try{ say('Запрашиваю микрофон…'); stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}); }
    catch(e){ say(micErr(e)); return; }
    try{
      await loadPeer();
      actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume();
      ui.join.style.display='none'; ui.mute.style.display=''; ui.leave.style.display=''; ui.room.disabled=true;
      render(); watch('me',stream);
      const hid=hostId(roomId);
      try{ peer=await mk(hid); isHost=true; wire(peer); say('Комната «'+roomId+'» создана. Ждём остальных…'); }
      catch(e){
        if(e&&e.type==='unavailable-id'){ peer=await mk(); isHost=false; wire(peer); const c=peer.connect(hid,{reliable:true}); data(c); callPeer(hid); say('Ты в голосовой комнате «'+roomId+'».'); }
        else throw e;
      }
      ui.btn.classList.add('on');
    }catch(e){ say('Не удалось подключиться: '+((e&&e.type)||e)); leave(); }
  }
  function leave(){
    try{Object.values(calls).forEach(c=>c.close())}catch(e){}
    try{peer&&peer.destroy()}catch(e){}
    try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}
    peer=null; stream=null; isHost=false; micOn=true;
    Object.keys(members).forEach(id=>{members[id].audio&&members[id].audio.remove(); delete members[id];});
    Object.keys(calls).forEach(k=>delete calls[k]); Object.keys(conns).forEach(k=>delete conns[k]);
    if(ui.join){ ui.join.style.display=''; ui.mute.style.display='none'; ui.leave.style.display='none'; ui.room.disabled=false; ui.mute.textContent='🎤 Вкл'; ui.mem.innerHTML=''; ui.btn.classList.remove('on'); say('Ты вышел из голосовой комнаты.'); }
  }
  window.addEventListener('beforeunload',()=>{ try{peer&&peer.destroy()}catch(e){} });

  window.YMVoice={ init(c){ cfg=c||{}; if(document.body) build(); else document.addEventListener('DOMContentLoaded',build); } };
})();
