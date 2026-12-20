D='/home/claude/mind_tools/'
css=open('/tmp/ng/base.css',encoding='utf-8').read(); net=open('/tmp/ng/net.js',encoding='utf-8').read()
logic=open(D+'logic.js',encoding='utf-8').read().split("if(typeof module!=='undefined')")[0]; client=open(D+'client.js',encoding='utf-8').read()
html='''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Игры разума</title>
<style>
:root{--bg:#0d1028;--tx:#f4f6ff;--mut:#a3accf;--line:rgba(255,255,255,.15);--pri:linear-gradient(135deg,#8f5cff,#4da3ff);--box:#161b42}
body::before{content:"";position:fixed;inset:0;background:radial-gradient(700px 500px at 15% 0%,#8f5cff33,transparent),radial-gradient(700px 500px at 90% 100%,#36e0a033,transparent);pointer-events:none}
'''+css+'''
.dot{width:14px;height:14px;border-radius:50%;flex:0 0 auto}
.sc{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.pc{flex:1 1 30%;min-width:96px;padding:6px 10px;border-radius:12px;background:rgba(255,255,255,.06);border:2px solid transparent;border-left:6px solid var(--c);font-size:13px;display:flex;flex-direction:column;gap:2px}
.pc b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pc span{color:var(--mut);font-weight:700;font-size:12px}
.pc.tn{border-color:var(--c);background:rgba(255,255,255,.13);box-shadow:0 0 14px -2px var(--c)}.pc.dead{opacity:.35;text-decoration:line-through}
#log{text-align:center;color:var(--mut);font-size:13px;min-height:18px;font-weight:600}
#bd{width:100%;max-width:640px;margin:4px auto 0}#bd svg{width:100%;height:auto;max-height:64vh;display:block;touch-action:manipulation}
.hx{cursor:pointer}.hx path{stroke:rgba(0,0,0,.4);stroke-width:1.2;stroke-linejoin:round}
.hx.em .tp{fill:#39416f;stroke:rgba(255,255,255,.22)}.hx.em.can .tp{fill:#3a4274;stroke:#fff;stroke-width:1.6;stroke-dasharray:5 4}
.hx.em.go .tp{fill:#2f7a5c;stroke:#7dffc4;stroke-width:2.4;stroke-dasharray:6 4}
.hx text{font:900 19px Inter,system-ui,sans-serif;fill:#10131f;text-anchor:middle;pointer-events:none}
.hx.sel .tp{stroke:#fff;stroke-width:4}.hx.tg .tp{stroke:#ff2a4a;stroke-width:4;stroke-dasharray:6 4}
@keyframes pop{0%{transform:translateY(14px)}60%{transform:translateY(-5px)}100%{transform:translateY(0)}}
@keyframes shk{0%,100%{transform:translate(0,0)}25%{transform:translate(-3px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,-2px)}}
.hx{transform-box:fill-box;transform-origin:center}.hx.fx-put,.hx.fx-cap{animation:pop .35s}.hx.fx-hit{animation:shk .35s}
#hint{text-align:center;color:var(--mut);font-size:12px;margin-top:8px}
.modal .box{text-align:left;max-height:86vh;overflow:auto}.modal .box li{margin:6px 0;font-size:14px;line-height:1.35}
</style>
<script>if(self!==top)document.documentElement.classList.add('fr')</script>
</head>
<body>
<div id="app">
 <div id="lobby">
  <div><h1>🧠 Игры разума</h1><div class="sub" style="text-align:center;margin-top:4px">Захвати всё поле · 2–6 игроков · боты · голосовой чат</div></div>
  <div class="glass" id="home">
   <div class="lbl">Твоё имя</div><input id="nm" maxlength="16" placeholder="Как тебя зовут?">
   <div class="row" style="margin-top:12px"><button class="pri" id="bCreate">Создать комнату</button></div>
   <div class="sub" style="text-align:center;margin:12px 0 8px">или войти по коду</div>
   <div class="row"><input id="cin" maxlength="4" placeholder="КОД" style="text-transform:uppercase;text-align:center;letter-spacing:.2em;font-weight:800"><button id="bJoin">Войти</button></div>
   <div class="sub" id="lerr" style="color:#ff9bb0;margin-top:10px;text-align:center"></div>
  </div>
  <div class="glass" id="room" style="display:none">
   <div class="lbl" style="text-align:center">Код комнаты</div><div class="code" id="lcode">----</div>
   <div class="row" style="margin:8px 0 12px"><button id="bShare">Скопировать ссылку</button></div>
   <div class="lbl">Игроки (<span id="pc">1</span>/6)</div><div id="plist"></div>
   <div class="row" id="bots" style="margin-top:8px"><button id="bBotAdd">+ Бот</button><button id="bBotDel">− Бот</button></div>
   <div class="lbl" style="margin-top:14px">Поле</div><div class="row" id="maps" style="gap:6px"></div>
   <div class="row" style="margin-top:14px"><button class="ok" id="bStart">Начать игру</button><button id="bLeave">Выйти</button></div>
   <div class="sub" id="lwait" style="text-align:center;margin-top:10px"></div>
  </div>
  <button id="bRules">Правила игры</button>
 </div>
 <div id="game">
  <div class="top"><span class="badge" id="gcode"></span><span class="badge" id="gmode"></span><span class="sp"></span><button id="bLobby" style="padding:6px 12px;font-size:13px;display:none">В лобби</button></div>
  <div class="sc" id="sc"></div>
  <div class="msg" id="msg"></div><div id="log"></div>
  <div id="bd"></div>
  <div class="row" style="margin-top:10px" id="acts"></div>
  <div id="hint">Своя клетка дважды — усилить · выбрал свою (2+) и нажал пустую рядом — шаг вперёд · своя, потом чужая — напасть</div>
 </div>
</div>
<div class="modal" id="rules"><div class="box"><h2 style="margin:0 0 8px">Правила</h2><ul style="padding-left:18px;margin:0">
<li>Поле — соты, каждый раз разной формы. Сначала все по очереди ставят по 3 стартовые клетки с зарядом 1.</li>
<li>В свой ход ты получаешь столько зарядов, сколько у тебя клеток. Заряд можно потратить на усиление своей клетки (+1, максимум 8) или на захват пустой клетки рядом со своей.</li>
<li>Клеткой с зарядом 2 и больше можно шагать на пустые клетки: в старой остаётся 1, остальное идёт дальше. Клетка с 5 зарядами пройдёт 4 клетки и оставит цепочку из единиц. По своим клеткам ходить нельзя.</li>
<li>Нападать можно клеткой с зарядом 2 и больше на соседнюю клетку соперника. После атаки в твоей клетке остаётся 1.</li>
<li>Твой заряд больше — клетка твоя, в ней остаётся разница (8 на 5 → твоя клетка с 3).</li>
<li>Твой заряд меньше — клетка соперника слабеет на твой заряд (5 на 8 → у него 3).</li>
<li>Заряды равны — 50 на 50: либо ты забираешь клетку с зарядом 1, либо она остаётся у соперника с зарядом 1.</li>
<li>Остался без клеток — выбыл. Побеждает тот, кто останется на поле один.</li></ul>
<div class="sub" style="text-align:center;margin-top:12px">Нажми, чтобы закрыть</div></div></div>
<div id="toast"></div>
<script src="../mq.js"></script>
<script>
'''+logic+net+client+'''
</script>
<script src="../voice.js"></script>
<script>YMVoice.init({prefix:'mind',getRoom:function(){return (typeof V!=='undefined'&&V&&V.code)||''}});</script>
</body>
</html>
'''
import os
os.makedirs('/home/claude/index.html/games/mind',exist_ok=True)
open('/home/claude/index.html/games/mind/index.html','w',encoding='utf-8').write(html); print(len(html))
