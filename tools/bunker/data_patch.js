// Дополнение колоды «Бункера»: жёсткие профессии, тяжёлые болезни и личные сюжетные угрозы.
// patchData(текст Data.gs или блока контента в index.html) -> новый текст. Повторный запуск ничего не меняет.
function patchData(s) {
  if (s.indexOf('const STORIES') >= 0) return s;
  var profs = "\n // жёсткие профессии: пятый столбец — ключ личной сюжетной угрозы (STORIES)\n"
    + " ['{Эскортник|Эскортница}','psy morale','boa choker redlips','👠','escort'],['{Стриптизёр|Стриптизёрша}','morale','glitter choker','🪩','escort'],\n"
    + " ['Наркодилер','chem','hood goldchain','💊','dealer'],['Наёмный убийца','combat','leather gloves sunglasses','🔫','killer'],\n"
    + " ['{Вор|Воровка}-домушни{к|ца}','tech','flatcap gloves','🗝️','thief'],['Чёрный трансплантолог','med','surgcap mask apron','🫀','organs'],\n"
    + " ['Сутенёр','lead','fedora goldchain cigar','💰'],['Лидер секты','lead psy','robe','📿','sect'],\n"
    + " ['Наёмник ЧВК','combat survive','balaclava','🪖','merc'],['Бегл{ый|ая} заключённ{ый|ая}','survive combat','prison tattoo','⛓️','convict'],\n"
    + " ['Торговец оружием','combat tech','leather goldchain','🧨','merc'],['Коллектор','combat','leather','🏏','convict'],\n"
    + " ['Патологоанатом','med sci','coat mask','🧠'],['Могильщик','build','flatcap','⚰️'],['Контрабандист','survive','bandana','🚬'],\n"
    + " ['Хакер-мошенник','it','hood','💳','thief'],['Самогонщик','chem food','apron','🥃','booze'],['Крупье','morale','bowtie','🎲'],\n"
    + " ['Бармен','morale food','bowtie apron','🍸','booze'],['Тюремный надзиратель','combat lead','police','🔑'],\n"
    + " ['Вышибала','combat','leather sunglasses earpiece',''],['{Экстрасенс|Гадалка}','psy','bandana goldchain','🔮'],\n"
    + " ['Мясник','food','apron','🔪'],['Тату-мастер','morale','tattoo','🖋️'],['Браконьер','combat animals food','huntcap','🪤'],\n"
    + " ['Вебкам-модель','morale it','choker redlips headset','🎥']";
  var health = ",\n // тяжёлые болезни: st — личная сюжетная угроза, minAge — с какого возраста\n"
    + " {n:'ВИЧ',st:'inf'},{n:'Туберкулёз, открытая форма',vis:'pale eyebags',st:'inf'},{n:'Гепатит C',vis:'jaundice',st:'inf'},\n"
    + " {n:'Сифилис',vis:'sores',st:'inf'},{n:'Проказа',vis:'sores bandage',st:'inf'},{n:'Рак лёгких, 4 стадия',vis:'pale bald oxygen',st:'dying'},\n"
    + " {n:'Лейкемия',vis:'pale bald',st:'dying'},{n:'Опухоль мозга',vis:'bandage pale',st:'dying'},{n:'Цирроз печени',sev:1,vis:'jaundice',st:'dying'},\n"
    + " {n:'Лучевая болезнь',sev:1,vis:'bald pale sores',st:'dying'},{n:'Почки отказали, нужен диализ',vis:'pale drip',st:'meds'},\n"
    + " {n:'Диабет, без инсулина не выживет',vis:'drip',st:'meds'},{n:'Порок сердца',sev:1,vis:'pale',st:'heart'},{n:'Гемофилия',vis:'pale',st:'bleed'},\n"
    + " {n:'Героиновая зависимость',vis:'eyebags pale',st:'addict'},{n:'Алкоголизм',sev:1,vis:'rednose eyebags',st:'drunk'},\n"
    + " {n:'Шизофрения',sev:1,st:'psycho'},{n:'Биполярное расстройство',sev:1,st:'psycho'},{n:'Клептомания',st:'klepto'},\n"
    + " {n:'Болезнь Альцгеймера',minAge:55,st:'dementia'},{n:'Болезнь Паркинсона',minAge:50,vis:'cane'},{n:'Последствия инсульта',minAge:40,vis:'tilt cane'},\n"
    + " {n:'Рассеянный склероз',sev:1,vis:'cane'},{n:'Нарколепсия',vis:'eyebags'},{n:'Ожоги 60% тела',vis:'burns bandage'},{n:'Нет обеих ног',vis:'wheelchair'},\n"
    + " {n:'Беременность, 8 месяц',g:'Ж',maxAge:44,vis:'pregnant',st:'birth'}";
  var stories = "\n\n// Личные сюжетные угрозы: появляются в финале, если в бункер попал человек с такой картой.\n"
    + "// {name} — имя игрока, {card} — его карта; {м|ж} и {а} подставляются по полу. Сам виновник помочь не может.\n"
    + "const STORIES = {\n"
    + " inf:{e:'🦠',t:'Зараза внутри',d:'{name} скрывал{а} диагноз: {card}. Теперь с температурой лежат ещё двое.',c:'med clean',fear:'sick'},\n"
    + " dying:{e:'⚰️',t:'Смерть в бункере',d:'{name} угасает на глазах: {card}. Без врача бункер потеряет человека, а остальные — веру.',c:'med psy'},\n"
    + " meds:{e:'💉',t:'Лекарства закончились',d:'{name} не проживёт без лекарств ({card}). Нужен тот, кто сделает их из того, что есть.',c:'med chem'},\n"
    + " heart:{e:'💔',t:'Сердечный приступ',d:'{name} упал{а} посреди смены: {card}. Счёт идёт на минуты.',c:'med'},\n"
    + " bleed:{e:'🩸',t:'Кровь не останавливается',d:'{name} порезал{ся|ась} о консервную банку. {card} — кровь не сворачивается.',c:'med',fear:'blood'},\n"
    + " addict:{e:'💉',t:'Ломка',d:'У {name} ломка. Ночью вскрыта аптечка, пропали все обезболивающие.',c:'med psy combat'},\n"
    + " drunk:{e:'🍾',t:'Запой',d:'{name} добрал{ся|ась} до медицинского спирта. Дежурство у генератора сорвано.',c:'psy lead'},\n"
    + " psycho:{e:'🗯️',t:'Голоса',d:'У {name} обострение ({card}): {он|она} уверен{а}, что среди вас заражённый, и взял{а} нож.',c:'psy med'},\n"
    + " dementia:{e:'🚪',t:'Открытая дверь',d:'{name} забыл{а}, где находится, и ночью пытал{ся|ась} открыть гермодверь.',c:'psy med tech'},\n"
    + " klepto:{e:'🕳️',t:'Пропажи',d:'Со склада исчезают вещи и еда. Тайник нашли под матрасом, на котором спит {name}.',c:'psy lead'},\n"
    + " birth:{e:'👶',t:'Роды',d:'У {name} начались роды. Без помощи погибнут оба, с помощью — в бункере станет на одного больше.',c:'med',fear:'blood'},\n"
    + " escort:{e:'💋',t:'Ревность',d:'Двое выживших не поделили внимание, которое им оказывал{а} {name}. Дошло до ножей.',c:'psy lead'},\n"
    + " dealer:{e:'💊',t:'Тайник',d:'{name} прон{ёс|есла} в бункер товар. Половина выживших уже под кайфом, вторая требует долю.',c:'med lead psy'},\n"
    + " killer:{e:'🎯',t:'Последний заказ',d:'{name} узнал{а} в одном из выживших свою цель. Заказ был оплачен ещё до катастрофы.',c:'psy lead combat'},\n"
    + " thief:{e:'🗝️',t:'Вскрытый склад',d:'Ночью кто-то вскрыл замок склада. Все знают, кто здесь это умеет: {name}.',c:'lead tech psy'},\n"
    + " organs:{e:'🫀',t:'Пропавший',d:'Один из выживших исчез. В холодильнике, который занял{а} {name}, нашли свёрток.',c:'lead combat psy'},\n"
    + " sect:{e:'🕯️',t:'Секта',d:'{name} собрал{а} вокруг себя паству и требует жертву «ради спасения».',c:'psy lead'},\n"
    + " merc:{e:'🔫',t:'Переворот',d:'{name} раздал{а} оружие своим и объявил{а} в бункере военное положение.',c:'lead psy combat'},\n"
    + " convict:{e:'⛓️',t:'Старые счёты',d:'{name} узнал{а} среди выживших того, кто когда-то {его|её} сдал. Ночью в коридоре была драка.',c:'psy lead'},\n"
    + " booze:{e:'🥃',t:'Самогонный аппарат',d:'{name} собрал{а} аппарат из труб вентиляции. Сахар кончился, воздух — следом.',c:'tech lead'}\n"
    + "};\n";
  var a = s.indexOf("['Кладовщик','food','hivis','📦']");
  if (a < 0) throw new Error('PROFS: не найден конец списка');
  a += "['Кладовщик','food','hivis','📦']".length;
  s = s.slice(0, a) + ',' + profs + s.slice(a);
  var b = s.indexOf("{n:'Бородавка на носу',vis:'wart'}");
  if (b < 0) throw new Error('HEALTH: не найден конец списка');
  b += "{n:'Бородавка на носу',vis:'wart'}".length;
  s = s.slice(0, b) + health + s.slice(b);
  var c = s.indexOf('const CATASTROPHES = ['), d = s.indexOf('\n];', c);
  if (c < 0 || d < 0) throw new Error('CATASTROPHES не найдены');
  return s.slice(0, d + 3) + stories + s.slice(d + 3);
}
// Правки сервера (Code.gs): пол в названии профессии, возраст для болезней, личные угрозы в финале.
function patchCode(s) {
  if (s.indexOf('STORIES[') >= 0) return s;
  function rep(a, b) { if (s.indexOf(a) < 0) throw new Error('Code.gs: не найдено: ' + a.slice(0, 50)); s = s.replace(a, function () { return b; }); }
  rep("return {n: row[0], tags: row[1] ? row[1].split(' ') : [], acc: row[2], prop: row[3] || '',", "return {n: bG_(row[0], bio.g), st: row[4] || '', tags: row[1] ? row[1].split(' ') : [], acc: row[2], prop: row[3] || '',");
  rep("(!x.maxAge || bio.age <= x.maxAge)));", "(!x.maxAge || bio.age <= x.maxAge) && (!x.minAge || bio.age >= x.minAge)));");
  rep("return {n: h.n, good: !!h.good, vis: h.vis || '',", "return {n: h.n, st: h.st || '', good: !!h.good, vis: h.vis || '',");
  rep("    room.threats = pool.map(t => evalThreat_(room, t, surv));",
      "    // личные сюжетные угрозы: до половины карт угроз приходят из карт самих выживших\n"
    + "    const story = [];\n"
    + "    surv.forEach(p => [p.c.health, p.c.prof].forEach(c => { const st = c && c.st && STORIES[c.st]; if (st) story.push({p: p, c: c, s: st}); }));\n"
    + "    const free = []; pool.forEach((t, i) => { if (t !== room.cat.th) free.push(i); });\n"
    + "    if (!free.length && story.length) free.push(0);\n"
    + "    const maxS = Math.max(1, Math.floor(k / 2)), seen = {}; let nS = 0;\n"
    + "    bShuffle_(story).forEach(x => {\n"
    + "      if (!free.length || nS >= maxS || seen[x.s.t]) return;\n"
    + "      seen[x.s.t] = 1; nS++;\n"
    + "      const d = bG_(x.s.d.split('{name}').join('\\u0001').split('{card}').join('\\u0002'), x.p.c.bio.g).split('\\u0001').join(x.p.name).split('\\u0002').join(x.c.n);\n"
    + "      pool[free.pop()] = {e: x.s.e, t: x.s.t, d: d, c: x.s.c, fear: x.s.fear, by: x.p.id};\n"
    + "    });\n"
    + "    room.threats = pool.map(t => Object.assign(evalThreat_(room, t, t.by ? surv.filter(p => p.id !== t.by) : surv), t.by ? {by: t.by} : {}));");
  return s;
}
if (typeof module !== 'undefined') module.exports = { patchData: patchData, patchCode: patchCode };
