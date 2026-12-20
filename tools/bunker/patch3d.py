# Встраивает 3D-персонажей в index.html «Бункера». Запуск: python3 patch3d.py <src> <dst>
import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
D='/home/claude/bunker_tools/'
def rep(a,b,cnt=1):
    global s
    assert s.count(a)>=1, a[:80]
    s=s.replace(a,b,cnt)
fig=open(D+'figmod.js',encoding='utf-8').read(); ch=open(D+'bchar.js',encoding='utf-8').read()
rep("// ===== 3D-стол (Three.js): комната бункера, круглый стол, персонажи-фигурки =====", fig+"\n"+ch+"\n// ===== 3D-стол (Three.js): комната бункера, круглый стол, персонажи-фигурки =====")
# стулья ближе к столу — руки 3D-фигур лежат на столешнице
rep("RT = 1.05 + .05*Math.max(4, n); RF = RT + .38; RS = RT + .6;","RT = 1.05 + .05*Math.max(4, n); RF = RT + .38; RS = RT + .44;")
rep("while(S.seatGroup.children.length){","S.seats.forEach(st => { if(st.f3){ S.figGroup.remove(st.f3.root); st.f3.dispose(); st.f3 = null; } });\n    while(S.seatGroup.children.length){")
rep("      st.badge = textSprite(96, 96, () => {});","      st.propCt = canvasTex(128, 128);\n      st.prop = new T.Sprite(new T.SpriteMaterial({map:st.propCt.t, transparent:true})); st.prop.scale.set(.15, .15, 1);\n      { const q = at(RT - .1, a + .3/RT, TY + .09); st.prop.position.copy(q); } st.prop.visible = false; S.seatGroup.add(st.prop);\n      st.hit = new T.Mesh(new T.CylinderGeometry(.3, .3, 1.2, 8), new T.MeshBasicMaterial({visible:false})); st.hit.position.copy(at(RS - .05, a, 1.0)); st.hit.userData.pick = i; S.seatGroup.add(st.hit);\n      st.badge = textSprite(96, 96, () => {});")
rep("      if(st.sig.fig !== figSig){ st.sig.fig = figSig; const f = figureSVG(p); st.L = f.L; svgInto(st.figCt, f.svg); }",
"""      if(st.sig.fig !== figSig){ st.sig.fig = figSig; const f = figureSVG(p); st.L = f.L; svgInto(st.figCt, f.svg);
        if(st.f3){ S.figGroup.remove(st.f3.root); st.f3.dispose(); st.f3 = null; }
        if(S.use3d){ try{ const f3 = BChar.make(T, p, st.L); f3.root.position.copy(at(RS, st.a, 0)); f3.root.lookAt(0, 0, 0); f3.sc = st.L.scale || 1; f3.ph = Math.random()*6; S.figGroup.add(f3.root); st.f3 = f3; }catch(e){ console.warn('3D-персонаж не собрался', e); S.use3d = false; } }
        const pr = st.f3 && st.L.prop ? st.L.prop : '';
        st.prop.visible = false; st.hasProp = !!pr;
        if(pr) svgInto(st.propCt, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 80 80" width="128" height="128">${pr.startsWith('svg:') ? '<g transform="translate(0 12) scale(2)">' + propSVG(pr) + '</g>' : itemSVG(pr, 50)}</svg>`); }""")
rep("      st.fig.visible = showFig && !mine; st.card.visible = !mine;","      st.show = showFig && !mine; st.fig.visible = st.show && !st.f3; if(st.f3) st.f3.root.visible = st.show; st.prop.visible = !!st.hasProp && st.show && p.alive; st.card.visible = !mine;")
rep("const objs = []; S.seats.forEach(st => { if(st.fig.visible) objs.push(st.fig); objs.push(st.card); });","const objs = []; S.seats.forEach(st => { if(st.fig.visible) objs.push(st.fig); if(st.show && st.f3) objs.push(st.hit); objs.push(st.card); });")
rep("      f.scale.set(sc, sc, 1); f.position.set(st.base.x, st.base.y + dy + (sc - 1)*VB.h*K*.4, st.base.z);",
"""      f.scale.set(sc, sc, 1); f.position.set(st.base.x, st.base.y + dy + (sc - 1)*VB.h*K*.4, st.base.z);
      const f3 = st.f3;
      if(f3){ const k = f3.sc*sc*(an.exile && op < 1 ? Math.max(.02, op) : 1); f3.root.scale.setScalar(k); f3.root.position.y = dy*1.6;
        const br = Math.sin(tt*1.5 + f3.ph); f3.up.rotation.x = .15 + br*.008 + (lvl > .035 ? Math.sin(tt*9)*.012 : 0);
        f3.head.rotation.y = Math.sin(tt*.37 + f3.ph)*.16; f3.head.rotation.x = -.2 + Math.sin(tt*.53 + f3.ph*2)*.04 + (lvl > .035 ? Math.sin(tt*11)*.03 : 0);
        if(fl > 1.02){ if(!f3.fl){ f3.fl = 1; f3.mats.forEach(m => { if(m.emissive){ m.userData.e0 = m.emissive.getHex(); } }); } f3.mats.forEach(m => { if(m.emissive) m.emissive.setScalar((fl - 1)*.16); }); }
        else if(f3.fl){ f3.fl = 0; f3.mats.forEach(m => { if(m.emissive) m.emissive.setHex(m.userData.e0 || 0); }); } }""")
rep("st.halo.visible = f.visible || (talk && i !== S.meIdx);","st.halo.visible = !!st.show || (talk && i !== S.meIdx);")
rep("st.label.visible = !!st.hasLabel && f.visible && !!(st.p && st.p.alive);","st.label.visible = !!st.hasLabel && !!st.show && !!(st.p && st.p.alive);")
rep("        const top = AY + (-st.L.top)*K*st.L.scale + .05;\n        st.label.position.copy(at(RF, st.a, top));",
    "        const top = st.f3 ? (1.36 + (st.L.a.chef || st.L.v.horns || st.L.a.partyhat ? .2 : st.L.hat ? .1 : 0))*(st.L.scale || 1) : AY + (-st.L.top)*K*st.L.scale + .05;\n        st.label.position.copy(at(st.f3 ? RS - .06 : RF, st.a, top));")
# группа для фигур
m=re.search(r"S\.seatGroup = new T\.Group\(\);[^\n]*", s); assert m, 'seatGroup'
s=s[:m.end()]+" S.figGroup = new T.Group(); scene.add(S.figGroup); S.use3d = !/[?&]flat\\b/.test(location.search);"+s[m.end():]
open(dst,'w',encoding='utf-8').write(s); print('ok',len(s))
