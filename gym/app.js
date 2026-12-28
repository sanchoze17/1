(function(){
'use strict';
const DB = window.EX_DB;
const BY_ID = Object.fromEntries(DB.map(e => [e.id, e]));
function floorsOf(e){ return (e && S && S.floors && S.floors[e.id]) || (window.defaultFloors ? defaultFloors(e) : [1]); }
function floorTxt(e){ const f = floorsOf(e); return f.length ? f.join(' и ') + ' эт.' : 'этаж не указан'; }
// a program item can carry its own name ("Махи в сторону в кроссовере") that points to a free-weight base exercise
function itemFloors(it){ const e = BY_ID[it.ex]; if (!e) return [1];
  if (!(S.floors && S.floors[e.id]) && it.name && it.name !== e.n){ if (/смит/i.test(it.name)) return [1, 3]; if (/кроссовер|блок/i.test(it.name)) return [3]; if (/гантел|штанг|скамь|брусь/i.test(it.name)) return [1]; }
  return floorsOf(e); }
function itemFloorTxt(it){ const f = itemFloors(it); return f.length ? f.join(' и ') + ' эт.' : 'этаж не указан'; }
const KEY = 'gymapp.v1';
const APP_VER = '23';
const APP_DATE = '28.12.2026';

const GROUPS = {chest:'Грудь', back:'Спина', shoulders:'Плечи', traps:'Трапеции', biceps:'Бицепс', triceps:'Трицепс',
  quads:'Квадрицепс', hams:'Бицепс бедра', glutes:'Ягодицы', calves:'Икры', abs:'Пресс', lowback:'Поясница', forearms:'Предплечья', neck:'Шея', mobility:'Разминка'};
const EQ = {machine:'Тренажёр', cable:'Блок', smith:'Смит', barbell:'Штанга', dumbbell:'Гантели', body:'Свой вес', band:'Резинка', ball:'Мяч', plate:'Блин'};
const SUBS = {
  chest:{press:'Жимы', incline:'Жимы на наклонной', fly:'Сведения/разведения', dip:'Брусья', pushup:'Отжимания', pullover:'Пуловеры', row:'Тяги'},
  back:{vertical:'Вертикальные тяги', row:'Горизонтальные тяги', pullover:'Пуловеры'},
  shoulders:{press:'Жимы', lateral:'Махи в стороны', front:'Подъёмы перед собой', rear:'Задняя дельта', upright:'Тяга к подбородку', other:'Другое'},
  biceps:{curl:'Подъёмы', hammer:'Молотки', preacher:'Скотт и концентрированные', incline:'На наклонной'},
  triceps:{pushdown:'Разгибания на блоке', overhead:'Из-за головы', lying:'Лёжа (французский)', dip:'Брусья и отжимания', press:'Жимы узким хватом', kickback:'В наклоне'},
  quads:{squat:'Присед и жим ногами', lunge:'Выпады и зашагивания', ext:'Разгибания'},
  hams:{curl:'Сгибания ног', hinge:'Румынская тяга'},
  glutes:{bridge:'Мосты и отведения', abduct:'Разведения', adduct:'Сведения'},
  calves:{standing:'Стоя', seated:'Сидя'}
};
// related movement patterns for alternatives
const RELATED = {'hams/hinge':['lowback/main'],'lowback/main':['hams/hinge'],'chest/dip':['triceps/dip'],'triceps/dip':['chest/dip'],
  'back/pullover':['chest/pullover'],'chest/pullover':['back/pullover'],'chest/press':['chest/pushup'],'chest/pushup':['chest/press'],
  'shoulders/lateral':['shoulders/upright'],'triceps/lying':['triceps/overhead'],'triceps/overhead':['triceps/lying'],
  'biceps/curl':['biceps/incline','biceps/preacher'],'biceps/incline':['biceps/curl'],'biceps/preacher':['biceps/curl'],'glutes/bridge':['hams/hinge']};
const HEAVY_FREE = ['0122','0099','0138','0146','0160','0161','0151','0133','0139','0125','0101'];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- state ---------- */
function programFromDefault(){
  const p = window.DEFAULT_PROGRAM;
  return {id: uid(), name: p.name, weeks: p.weeks, days: p.days.map(d => ({id: uid(), title: d.title,
    items: d.items.map(r => ({uid: uid(), ex: r[0], name: r[1], mus: r[2], sets: r[3], rest: r[4], w: (r[5] || []).slice()}))}))};
}
let S;
function load(){
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch(e) { S = null; }
  if (!S || !Array.isArray(S.programs) || !S.programs.length){
    const p = programFromDefault();
    S = {programs:[p], active:p.id, day:0, gen:null};
  }
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) { toast('Не удалось сохранить'); } }
const prog = () => S.programs.find(p => p.id === S.active) || S.programs[0];

/* ---------- helpers ---------- */
function pic(e, cls){
  if (!e) return '';
  return `<div class="ani ${cls}${e.photo ? " ph" : ""}"><img class="a" loading="lazy" src="img/${e.img[0]}" alt=""><img class="b" loading="lazy" src="img/${e.img[1]}" alt="">${cls==='big' && (e.sim || e.schema) ? `<span class="sim">${e.schema ? 'схема тренажёра' : e.photo ? 'фото похожего тренажёра' : 'картинка похожего упражнения'}</span>` : ''}</div>`;
}
function exName(it){ return it.name || (BY_ID[it.ex] && BY_ID[it.ex].n) || '?'; }
function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1800); }
function alternatives(e){
  const key = e.g + '/' + e.s;
  const rel = RELATED[key] || [];
  const same = DB.filter(x => !x.hide && x.id !== e.id && x.g === e.g && x.s === e.s);
  const near = DB.filter(x => !x.hide && x.id !== e.id && !(x.g === e.g && x.s === e.s) && rel.includes(x.g + '/' + x.s));
  const score = x => (x.gen ? 0 : 10) + (x.e === e.e ? 1 : 0);
  same.sort((a,b) => score(a) - score(b)); near.sort((a,b) => score(a) - score(b));
  const other = DB.filter(x => !x.hide && x.id !== e.id && x.g === e.g && !same.includes(x) && !near.includes(x) && x.gen);
  return {same, near, other};
}
function restSeconds(r){
  const m = String(r || '').replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  if (!m) return 90;
  const v = parseFloat(m[1]);
  return /с(ек)?\b/.test(r) && !/мин/.test(r) ? Math.round(v) : Math.round(v * 60);
}

/* ---------- animation tick ---------- */
setInterval(() => document.body.classList.toggle('pb'), 1100);

/* ---------- router ---------- */
let tab = 'program';
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; genPick = null; render(); window.scrollTo(0,0); }));
function render(){
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#topActions').innerHTML = '';
  ({program: renderProgram, base: renderBase, gen: renderGen, nut: () => window.renderNutrition(), more: renderMore})[tab]();
}

/* ---------- PROGRAM ---------- */
function renderProgram(){
  const p = prog();
  if (S.day >= p.days.length) S.day = 0;
  $('#topTitle').textContent = p.name;
  $('#topActions').innerHTML = `<button class="icon-btn" id="progMenu" aria-label="Меню программы">⚙︎</button>`;
  $('#progMenu').onclick = openProgramMenu;
  const d = p.days[S.day];
  let h = `<div class="days">${p.days.map((x,i) => `<button class="chip ${i===S.day?'on':''}" data-day="${i}">${esc(x.title)}</button>`).join('')}
    <button class="chip" id="addDay">＋ день</button></div>`;
  if (!d){ h += `<div class="empty">В программе нет дней. Добавь день или сгенерируй программу.</div>`; $('#view').innerHTML = h; bindDays(); return; }
  if (d.items.length){
    const cnt = {}; d.items.forEach(it => { const f = itemFloors(it); const k = !f.length ? 'none' : f.length > 1 ? 'any' : f[0]; cnt[k] = (cnt[k] || 0) + 1; });
    const parts = [1,2,3].filter(f => cnt[f]).map(f => `${f} этаж - ${cnt[f]}`); if (cnt.any) parts.push(`где удобнее - ${cnt.any}`); if (cnt.none) parts.push(`без этажа - ${cnt.none}`);
    h += `<div class="floorsum">🏢 ${parts.join(' · ')}<button class="btn sm ghost" id="sortFloor">Упорядочить по этажам</button></div>`;
  }
  h += d.items.map((it, i) => {
    const e = BY_ID[it.ex];
    const weeks = Math.max(p.weeks || 4, (it.w || []).length);
    let w = '';
    for (let k = 0; k < weeks; k++) w += `<div class="wbox"><label>Нед ${k+1}</label><input inputmode="decimal" data-w="${it.uid}" data-k="${k}" value="${esc((it.w||[])[k]||'')}" placeholder="кг"></div>`;
    return `<div class="item">
      <div>${pic(e,'th')}<div class="num" style="margin:6px auto 0">${i+1}</div></div>
      <div class="item-main">
        <div class="item-name" data-open="${it.uid}">${esc(exName(it))}</div>
        <div class="item-mus">${esc(it.mus || (e ? GROUPS[e.g] : ''))}${e ? ` · <span class="floor">${itemFloorTxt(it)}</span>` : ''}</div>
        <div class="item-meta">
          <button class="pill" data-edit="${it.uid}">${esc(it.sets || '3×10')}</button>
          <button class="pill rest" data-rest="${esc(it.rest)}">⏱ ${esc(it.rest || '1,5 мин')}</button>
        </div>
        <div class="weights">${w}</div>
        <div class="item-acts">
          <button class="btn sm" data-open="${it.uid}">Техника</button>
          <button class="btn sm" data-swap="${it.uid}">⇄ Заменить</button>
          <button class="btn sm ghost" data-more="${it.uid}">⋯</button>
        </div>
      </div></div>`;
  }).join('');
  h += `<button class="btn block" id="addEx">＋ Добавить упражнение в этот день</button>`;
  $('#view').innerHTML = h;
  bindDays();
  $('#addEx').onclick = () => { tab = 'base'; pickTarget = {day: S.day}; render(); };
  const sf = $('#sortFloor'); if (sf) sf.onclick = () => {
    if (!confirm('Переставить упражнения этого дня так, чтобы сначала шёл один этаж, потом другой? Веса и подходы сохранятся.')) return;
    const fk = it => { const f = itemFloors(it); return f.length === 1 ? f[0] : 0; };
    const first = fk(d.items[0]) || 1; let cur = first;
    // keep current floor of the first exercise first, flexible ones stay with whatever floor is current at their position
    const key = it => { const k = fk(it); return k === 0 ? null : (k === first ? 0 : k); };
    const idx = d.items.map((it, i) => [it, i, key(it)]);
    let last = 0; idx.forEach(x => { if (x[2] === null) x[2] = last; else last = x[2]; });
    d.items = idx.sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(x => x[0]);
    save(); renderProgram(); toast('Готово: сначала ' + first + ' этаж');
  };
  const view = $('#view');
  view.querySelectorAll('[data-w]').forEach(inp => inp.addEventListener('change', () => {
    const it = findItem(inp.dataset.w); if (!it) return;
    it.w = it.w || []; it.w[+inp.dataset.k] = inp.value.trim().replace(',', '.'); save();
  }));
  view.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const it = findItem(b.dataset.open); openExercise(it.ex, {item: it.uid}); });
  view.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => { const it = findItem(b.dataset.swap); openExercise(it.ex, {item: it.uid, focusAlt: true}); });
  view.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => startTimer(restSeconds(b.dataset.rest)));
  view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editItem(b.dataset.edit));
  view.querySelectorAll('[data-more]').forEach(b => b.onclick = () => itemMenu(b.dataset.more));
}
function bindDays(){
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { S.day = +b.dataset.day; save(); renderProgram(); });
  const a = $('#addDay'); if (a) a.onclick = () => {
    const t = prompt('Название дня', 'Новый день'); if (!t) return;
    prog().days.push({id: uid(), title: t, items: []}); S.day = prog().days.length - 1; save(); renderProgram();
  };
}
function findItem(u){ for (const d of prog().days) for (const it of d.items) if (it.uid === u) return it; return null; }
function findDayOf(u){ return prog().days.find(d => d.items.some(it => it.uid === u)); }
function editItem(u){
  const it = findItem(u);
  openSheet(`<h3>${esc(exName(it))}</h3>
    <div class="field"><label>Название (как тебе удобно)</label><input id="eName" value="${esc(it.name || '')}" placeholder="${esc(BY_ID[it.ex]?.n || '')}"></div>
    <div class="field"><label>Подходы × повторы</label><input id="eSets" value="${esc(it.sets || '')}" placeholder="3×10–12"></div>
    <div class="field"><label>Отдых</label><input id="eRest" value="${esc(it.rest || '')}" placeholder="1,5 мин"></div>
    <div class="field"><label>Мышцы / заметка</label><input id="eMus" value="${esc(it.mus || '')}"></div>
    <button class="btn acc block" id="eSave">Сохранить</button>`);
  $('#eSave').onclick = () => {
    it.name = $('#eName').value.trim(); it.sets = $('#eSets').value.trim(); it.rest = $('#eRest').value.trim(); it.mus = $('#eMus').value.trim();
    save(); closeSheet(); renderProgram();
  };
}
function itemMenu(u){
  const d = findDayOf(u); const i = d.items.findIndex(x => x.uid === u); const it = d.items[i];
  const p = prog();
  openSheet(`<h3>${esc(exName(it))}</h3>
    <div class="row wrap" style="margin-top:10px">
      <button class="btn" id="mUp" ${i===0?'disabled':''}>↑ Выше</button>
      <button class="btn" id="mDown" ${i===d.items.length-1?'disabled':''}>↓ Ниже</button>
      <button class="btn" id="mEdit">✎ Подходы и отдых</button>
    </div>
    <div class="field"><label>Перенести в другой день</label><select id="mMove">${p.days.map((x,k) => `<option value="${k}" ${x===d?'selected':''}>${esc(x.title)}</option>`).join('')}</select></div>
    <button class="btn danger block" id="mDel" style="margin-top:10px">Удалить из программы</button>`);
  $('#mUp').onclick = () => { d.items.splice(i-1, 0, d.items.splice(i,1)[0]); save(); closeSheet(); renderProgram(); };
  $('#mDown').onclick = () => { d.items.splice(i+1, 0, d.items.splice(i,1)[0]); save(); closeSheet(); renderProgram(); };
  $('#mEdit').onclick = () => { closeSheet(); setTimeout(() => editItem(u), 260); };
  $('#mMove').onchange = e => { const to = p.days[+e.target.value]; if (to === d) return; d.items.splice(i,1); to.items.push(it); save(); closeSheet(); renderProgram(); toast('Перенесено'); };
  $('#mDel').onclick = () => { if (!confirm('Удалить упражнение из программы?')) return; d.items.splice(i,1); save(); closeSheet(); renderProgram(); };
}
function openProgramMenu(){
  const p = prog();
  const d = p.days[S.day];
  openSheet(`<h3>Программа</h3>
    <div class="field"><label>Активная программа</label><select id="pSel">${S.programs.map(x => `<option value="${x.id}" ${x.id===p.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Название программы</label><input id="pName" value="${esc(p.name)}"></div>
    ${d ? `<div class="field"><label>Название дня</label><input id="dName" value="${esc(d.title)}"></div>` : ''}
    <div class="row wrap">
      <button class="btn" id="pWeek">＋ Неделя для весов</button>
      <button class="btn" id="pDup">Копия программы</button>
      ${d ? '<button class="btn danger" id="dDel">Удалить день</button>' : ''}
    </div>
    <button class="btn acc block" id="pSave" style="margin-top:14px">Сохранить</button>
    ${S.programs.length > 1 ? '<button class="btn danger block" id="pDel" style="margin-top:8px">Удалить эту программу</button>' : ''}`);
  $('#pSel').onchange = e => { S.active = e.target.value; S.day = 0; save(); closeSheet(); renderProgram(); };
  $('#pSave').onclick = () => { p.name = $('#pName').value.trim() || p.name; if (d && $('#dName').value.trim()) d.title = $('#dName').value.trim(); save(); closeSheet(); renderProgram(); };
  $('#pWeek').onclick = () => { p.weeks = (p.weeks || 4) + 1; save(); closeSheet(); renderProgram(); toast('Добавлена неделя ' + p.weeks); };
  $('#pDup').onclick = () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name = p.name + ' (копия)'; c.days.forEach(x => { x.id = uid(); x.items.forEach(it => it.uid = uid()); }); S.programs.push(c); S.active = c.id; save(); closeSheet(); renderProgram(); toast('Копия создана'); };
  if (d) $('#dDel').onclick = () => { if (!confirm('Удалить день «' + d.title + '»?')) return; p.days.splice(S.day,1); S.day = 0; save(); closeSheet(); renderProgram(); };
  const del = $('#pDel'); if (del) del.onclick = () => { if (!confirm('Удалить программу «' + p.name + '»?')) return; S.programs = S.programs.filter(x => x !== p); S.active = S.programs[0].id; S.day = 0; save(); closeSheet(); renderProgram(); };
}

/* ---------- BASE ---------- */
let baseQ = '', baseG = '', baseE = '', baseF = 0, pickTarget = null, genPick = null;
function renderBase(){
  $('#topTitle').textContent = (pickTarget || genPick !== null) ? 'Выбери упражнение' : 'База упражнений';
  if (genPick !== null) { $('#topActions').innerHTML = `<button class="btn sm" id="cancelPick">Отмена</button>`; $('#cancelPick').onclick = () => { genPick = null; tab = 'gen'; render(); }; }
  if (pickTarget) { $('#topActions').innerHTML = `<button class="btn sm" id="cancelPick">Отмена</button>`; $('#cancelPick').onclick = () => { pickTarget = null; tab = 'program'; render(); }; }
  const gs = Object.keys(GROUPS);
  let h = `<input class="search" id="q" type="search" placeholder="Поиск: жим, бицепс, тренажёр…" value="${esc(baseQ)}">
    <div class="chips">${['',...gs].map(g => `<button class="chip ${g===baseG?'on':''}" data-g="${g}">${g ? GROUPS[g] : 'Все'}</button>`).join('')}</div>
    <div class="chips">${['',...Object.keys(EQ)].map(e => `<button class="chip ${e===baseE?'on':''}" data-e="${e}">${e ? EQ[e] : 'Любое оборудование'}</button>`).join('')}</div>
    <div class="chips">${[0,1,3].map(f => `<button class="chip ${f===baseF?'on':''}" data-f="${f}">${f ? f + ' этаж' : 'Любой этаж'}</button>`).join('')}</div>
    <div id="baseList"></div>`;
  $('#view').innerHTML = h;
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { baseF = +b.dataset.f; renderBase(); });
  $('#q').oninput = e => { baseQ = e.target.value; drawBaseList(); };
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { baseG = b.dataset.g; renderBase(); });
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { baseE = b.dataset.e; renderBase(); });
  drawBaseList();
}
const EQ_ORDER = ['machine','smith','cable','barbell','dumbbell','plate','band','body','ball'];
function subIdx(e){ const k = SUBS[e.g] ? Object.keys(SUBS[e.g]) : []; const i = k.indexOf(e.s); return i < 0 ? 99 : i; }
function drawBaseList(){
  const q = baseQ.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const order = Object.keys(GROUPS);
  const list = DB.filter(e => !e.hide && (!baseG || e.g === baseG) && (!baseE || e.e === baseE) && (!baseF || floorsOf(e).includes(baseF)) &&
    words.every(w => (e.n + ' ' + e.en + ' ' + GROUPS[e.g] + ' ' + EQ[e.e]).toLowerCase().includes(w)))
    .sort((a,b) => order.indexOf(a.g) - order.indexOf(b.g) || subIdx(a) - subIdx(b) || EQ_ORDER.indexOf(a.e) - EQ_ORDER.indexOf(b.e) || (a.photo === b.photo ? 0 : a.photo ? -1 : 1) || a.n.localeCompare(b.n, 'ru'));
  let h = `<div class="muted small" style="margin:2px 2px 8px">Найдено: ${list.length} · версия ${APP_VER}</div>`;
  let lastG = null, lastS = null;
  for (const e of list){
    if (!baseG && e.g !== lastG && !q){ h += `<div class="list-sep">${GROUPS[e.g]}</div>`; lastG = e.g; }
    const sk = e.g + '/' + e.s;
    if (baseG && !q && SUBS[e.g] && SUBS[e.g][e.s] && sk !== lastS){ h += `<div class="list-sep">${SUBS[e.g][e.s]}</div>`; lastS = sk; }
    h += `<div class="ex" data-id="${e.id}">${pic(e,'th')}<div class="ex-main"><div class="ex-name">${esc(e.n)}</div>
      <div class="ex-sub">${GROUPS[e.g]} · ${EQ[e.e]} · <span class="floor">${floorTxt(e)}</span>${e.m==='compound' ? ' · базовое' : ''}${e.vars ? ' · вариантов: ' + (e.vars.length + 1) : ''}</div></div>
      <button class="icon-btn add" data-add="${e.id}" aria-label="Добавить">＋</button></div>`;
  }
  if (!list.length) h += `<div class="empty">Ничего не нашлось. Попробуй другое слово.</div>`;
  const el = $('#baseList'); el.innerHTML = h;
  el.querySelectorAll('.ex').forEach(r => r.onclick = ev => { if (ev.target.closest('[data-add]')) return; openExercise(r.dataset.id, {}); });
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => addToProgram(b.dataset.add));
}
function addToProgram(id){
  if (genPick !== null && S.gen && S.gen.days[genPick]){
    const d = S.gen.days[genPick], e = BY_ID[id]; const sc = schemeFor(S.genForm, e, false);
    d.items.push({uid: uid(), ex: id, name:'', mus: GROUPS[e.g], sets: sc[0], rest: sc[1], w: [], slot: [e.g, e.s]});
    genPick = null; save(); tab = 'gen'; render(); toast('Добавлено в ' + d.title); return;
  }
  const p = prog();
  if (pickTarget && p.days[pickTarget.day]){
    pushItem(p.days[pickTarget.day], id); const t = p.days[pickTarget.day].title;
    pickTarget = null; save(); tab = 'program'; render(); toast('Добавлено: ' + t); return;
  }
  if (!p.days.length){ p.days.push({id: uid(), title: 'День 1', items: []}); }
  openSheet(`<h3>Добавить в день</h3><p class="muted small">${esc(BY_ID[id].n)}</p>
    ${p.days.map((d,i) => `<button class="btn block" style="margin:6px 0" data-to="${i}">${esc(d.title)}</button>`).join('')}`);
  document.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { pushItem(p.days[+b.dataset.to], id); save(); closeSheet(); toast('Добавлено: ' + p.days[+b.dataset.to].title); });
}
function pushItem(day, id){
  const e = BY_ID[id];
  day.items.push({uid: uid(), ex: id, name: '', mus: GROUPS[e.g], sets: e.m === 'compound' ? '3×8–10' : '3×10–12', rest: e.m === 'compound' ? '2 мин' : '1–1,5 мин', w: []});
}

/* ---------- EXERCISE SHEET ---------- */
function openExercise(id, ctx){
  const e = BY_ID[id]; if (!e) return;
  const it = ctx.item ? findItem(ctx.item) : null;
  const alt = alternatives(e);
  const myF = floorsOf(e), sameF = x => floorsOf(x).some(f => myF.includes(f)) ? 0 : 1;
  ['same','near','other'].forEach(k => { if (alt[k]) alt[k] = alt[k].map((x, i) => [x, i]).sort((a, b) => sameF(a[0]) - sameF(b[0]) || a[1] - b[1]).map(x => x[0]); });
  const altRow = x => `<div class="ex" data-alt="${x.id}">${pic(x,'th')}<div class="ex-main"><div class="ex-name">${esc(x.n)}</div>
      <div class="ex-sub">${EQ[x.e]} · <span class="floor">${floorTxt(x)}</span>${x.g !== e.g ? ' · ' + GROUPS[x.g] : ''}</div></div>
      ${it ? `<button class="btn sm acc" data-use="${x.id}">Заменить</button>` : `<button class="icon-btn" data-add="${x.id}">＋</button>`}</div>`;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent((it && it.name ? it.name : e.n) + ' техника выполнения');
  let h = `${pic(e,'big')}
    <h3>${esc(it && it.name ? it.name : e.n)}</h3>
    <div class="en">${it && it.name && it.name !== e.n ? 'В базе: ' + esc(e.n) + ' · ' : ''}${esc(e.en)}</div>
    <div style="margin-top:8px"><span class="tag acc">${GROUPS[e.g]}</span><span class="tag blue">${EQ[e.e]}</span><span class="tag">${e.m==='compound'?'Базовое':'Изолирующее'}</span>${SUBS[e.g] && SUBS[e.g][e.s] ? `<span class="tag">${SUBS[e.g][e.s]}</span>` : ''}</div>
    <div class="floorpick">🏢 Этаж в твоём зале: ${[1,2,3].map(f => `<button class="chip ${myF.includes(f)?'on':''}" data-fl="${f}">${f}</button>`).join('')}${S.floors && S.floors[e.id] ? `<button class="btn sm ghost" id="flReset">как было</button>` : ''}</div>
    <div class="cue">${esc(e.c)}</div>
    ${e.vars ? `<p class="note" style="margin:6px 0">Варианты: ${e.vars.map(esc).join(', ')}. Это то же упражнение, меняется только хват или постановка.</p>` : ''}
    ${e.hide && e.of && BY_ID[e.of] ? `<p class="note" style="margin:6px 0">Это вариант упражнения «${esc(BY_ID[e.of].n)}».</p>` : ''}
    <details ${e.ru ? 'open' : ''}><summary>${e.ru ? 'Техника по шагам' : 'Подробная техника (англ., из базы)'}</summary><ol>${e.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>
    <div class="row wrap" style="margin:10px 0">
      <a class="btn" href="${yt}" target="_blank" rel="noopener" style="text-decoration:none">▶ Видео на YouTube</a>
      <a class="btn" href="${'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(e.en + (['machine','smith'].includes(e.e) ? ' gym machine' : ' exercise'))}" target="_blank" rel="noopener" style="text-decoration:none">📷 ${['machine','smith','cable'].includes(e.e) ? 'Как выглядит тренажёр' : 'Фото упражнения'}</a>
      ${it ? '' : `<button class="btn acc" id="xAdd">＋ В программу</button>`}
    </div>
    <div class="h2" id="altHead">Чем заменить${it ? '' : ''}</div>
    <p class="note" style="margin:0 2px 8px">Нет тренажёра или занят - бери любое из этого списка, мышцы те же.${it ? ' Подходы, отдых и записанные веса сохранятся.' : ''}</p>
    ${alt.same.length ? alt.same.map(altRow).join('') : '<div class="muted small">Точных замен нет, смотри ниже.</div>'}
    ${alt.near.length ? `<div class="list-sep">Похожее движение</div>${alt.near.slice(0,12).map(altRow).join('')}` : ''}
    ${alt.other.length ? `<details><summary>Другие на ${GROUPS[e.g].toLowerCase()} (${alt.other.length})</summary><div style="margin-top:8px">${alt.other.map(altRow).join('')}</div></details>` : ''}`;
  openSheet(h);
  const body = $('#sheetBody');
  if (ctx.focusAlt) setTimeout(() => $('#altHead').scrollIntoView({behavior:'smooth', block:'start'}), 280);
  body.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => {
    const f = +b.dataset.fl; let cur = floorsOf(e).slice();
    cur = cur.includes(f) ? cur.filter(x => x !== f) : [...cur, f].sort();
    S.floors = S.floors || {}; S.floors[e.id] = cur; save(); openExercise(id, ctx); if (tab === 'program') renderProgram(); else if (tab === 'base') drawBaseList();
  });
  const fr = $('#flReset'); if (fr) fr.onclick = () => { delete S.floors[e.id]; save(); openExercise(id, ctx); if (tab === 'program') renderProgram(); else if (tab === 'base') drawBaseList(); };
  const xa = $('#xAdd'); if (xa) xa.onclick = () => { closeSheet(); setTimeout(() => addToProgram(id), 260); };
  body.querySelectorAll('[data-use]').forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    const n = BY_ID[b.dataset.use];
    it.ex = n.id; it.name = ''; it.mus = GROUPS[n.g] + (it.mus ? '' : '');
    save(); closeSheet(); renderProgram(); toast('Заменено на «' + n.n + '»');
  });
  body.querySelectorAll('[data-add]').forEach(b => b.onclick = ev => { ev.stopPropagation(); closeSheet(); setTimeout(() => addToProgram(b.dataset.add), 260); });
  body.querySelectorAll('[data-alt]').forEach(r => r.onclick = ev => { if (ev.target.closest('button')) return; openExercise(r.dataset.alt, ctx.item ? {item: ctx.item} : {}); });
}

/* ---------- sheet ---------- */
function openSheet(html){
  $('#sheetBody').innerHTML = html; $('#sheetBody').scrollTop = 0;
  $('#sheet').classList.add('on'); $('#sheetBack').classList.add('on');
}
function closeSheet(){ $('#sheet').classList.remove('on'); $('#sheetBack').classList.remove('on'); }
$('#sheetBack').onclick = closeSheet; $('#sheetClose').onclick = closeSheet;

/* ---------- timer ---------- */
let tLeft = 0, tInt = null, actx = null;
function beep(){
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach(t => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(.25, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + t + .3); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .3); });
  } catch(e) {}
  if (navigator.vibrate) navigator.vibrate([300,150,300]);
}
function drawTimer(){ const m = Math.floor(Math.max(tLeft,0)/60), s = Math.max(tLeft,0)%60; $('#timerTime').textContent = m + ':' + String(s).padStart(2,'0'); }
function startTimer(sec){
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch(e) {}
  tLeft = sec; const el = $('#timer'); el.hidden = false; el.classList.remove('done'); drawTimer();
  clearInterval(tInt); const end = Date.now() + sec * 1000;
  tInt = setInterval(() => { tLeft = Math.round((end + extra - Date.now())/1000); drawTimer(); if (tLeft <= 0){ clearInterval(tInt); el.classList.add('done'); beep(); setTimeout(() => el.hidden = true, 4000); } }, 250);
  extra = 0;
}
let extra = 0;
$('#timerPlus').onclick = () => { extra += 15000; tLeft += 15; drawTimer(); };
$('#timerMinus').onclick = () => { extra -= 15000; tLeft -= 15; drawTimer(); };
$('#timerStop').onclick = () => { clearInterval(tInt); $('#timer').hidden = true; };

/* ---------- GENERATOR ---------- */
const T = {
  chestTri: {t:'Грудь + трицепс', slots:[['chest','press',1],['chest','incline',1],['chest','press'],['chest','fly'],['triceps','dip'],['triceps','pushdown'],['triceps','lying'],['triceps','overhead']]},
  backBi:   {t:'Спина + бицепс', slots:[['back','vertical',1],['back','row',1],['back','row'],['back','vertical'],['back','pullover'],['biceps','curl'],['biceps','preacher'],['biceps','hammer']]},
  legs:     {t:'Ноги', slots:[['quads','squat',1],['quads','squat'],['quads','ext'],['hams','hinge'],['hams','curl'],['glutes','bridge'],['calves','standing'],['calves','seated'],['quads','lunge']]},
  shArms:   {t:'Плечи + руки', slots:[['shoulders','press',1],['shoulders','press'],['shoulders','lateral'],['shoulders','rear'],['traps','*'],['biceps','incline'],['triceps','overhead'],['shoulders','upright']]},
  chest:    {t:'Грудь', slots:[['chest','press',1],['chest','incline',1],['chest','press'],['chest','fly'],['chest','dip'],['chest','incline'],['chest','pullover']]},
  back:     {t:'Спина', slots:[['back','vertical',1],['back','row',1],['back','row'],['back','vertical'],['back','pullover'],['lowback','*'],['traps','*']]},
  shoulders:{t:'Плечи', slots:[['shoulders','press',1],['shoulders','lateral'],['shoulders','press'],['shoulders','rear'],['shoulders','front'],['traps','*'],['shoulders','upright']]},
  arms:     {t:'Руки', slots:[['biceps','curl',1],['triceps','press',1],['biceps','incline'],['triceps','pushdown'],['biceps','hammer'],['triceps','overhead'],['biceps','preacher'],['triceps','lying']]},
  push:     {t:'Жимовой (грудь, плечи, трицепс)', slots:[['chest','press',1],['shoulders','press',1],['chest','incline'],['shoulders','lateral'],['chest','fly'],['triceps','pushdown'],['triceps','overhead']]},
  pull:     {t:'Тяговый (спина, бицепс, задняя дельта)', slots:[['back','vertical',1],['back','row',1],['back','row'],['shoulders','rear'],['back','pullover'],['biceps','curl'],['biceps','hammer']]},
  upper:    {t:'Верх тела', slots:[['chest','press',1],['back','vertical',1],['shoulders','press'],['back','row'],['chest','incline'],['shoulders','lateral'],['biceps','curl'],['triceps','pushdown']]},
  lower:    {t:'Низ тела', slots:[['quads','squat',1],['hams','hinge',1],['quads','squat'],['hams','curl'],['quads','ext'],['glutes','bridge'],['calves','standing'],['calves','seated']]},
  fullA:    {t:'Всё тело A', slots:[['quads','squat',1],['chest','press',1],['back','row',1],['shoulders','press'],['hams','curl'],['biceps','curl'],['triceps','pushdown'],['calves','standing']]},
  fullB:    {t:'Всё тело B', slots:[['hams','hinge',1],['back','vertical',1],['chest','incline',1],['shoulders','lateral'],['quads','ext'],['biceps','hammer'],['triceps','overhead'],['calves','seated']]}
};
const SPLITS = {
  2: [{k:'ul', n:'Верх / низ', d:['upper','lower']}, {k:'fb', n:'Всё тело', d:['fullA','fullB']}],
  3: [{k:'ppl', n:'Жим / тяга / ноги', d:['push','pull','legs']}, {k:'fb', n:'Всё тело', d:['fullA','fullB','fullA']}, {k:'ul', n:'Верх / низ / верх', d:['upper','lower','upper']}],
  4: [{k:'mine', n:'Как у меня (Гр+Три, Сп+Би, Ноги, Пл+Руки)', d:['chestTri','backBi','legs','shArms']}, {k:'ul', n:'Верх / низ ×2', d:['upper','lower','upper','lower']}],
  5: [{k:'bro', n:'Одна группа в день', d:['chest','back','legs','shoulders','arms']}, {k:'pplul', n:'Жим / тяга / ноги / верх / низ', d:['push','pull','legs','upper','lower']}],
  6: [{k:'ppl2', n:'Жим / тяга / ноги ×2', d:['push','pull','legs','push','pull','legs']}]
};
for (const n of Object.keys(SPLITS)) SPLITS[n].unshift({k:'custom', n:'Своя: группы на каждый день выбираю сам', d:[]});
// what to pick for each muscle group on a custom day (main lifts first)
const GROUP_SLOTS = {
  chest:    [['chest','press',1],['chest','incline',1],['chest','fly'],['chest','press'],['chest','dip']],
  back:     [['back','vertical',1],['back','row',1],['back','row'],['back','vertical'],['back','pullover']],
  shoulders:[['shoulders','press',1],['shoulders','lateral'],['shoulders','rear'],['shoulders','press'],['shoulders','front']],
  traps:    [['traps','*'],['traps','*']],
  biceps:   [['biceps','curl'],['biceps','hammer'],['biceps','preacher'],['biceps','incline']],
  triceps:  [['triceps','pushdown'],['triceps','overhead'],['triceps','lying'],['triceps','dip']],
  quads:    [['quads','squat',1],['quads','squat'],['quads','ext'],['quads','lunge']],
  hams:     [['hams','hinge',1],['hams','curl'],['hams','curl']],
  glutes:   [['glutes','bridge',1],['glutes','abduct'],['glutes','bridge']],
  calves:   [['calves','standing'],['calves','seated']],
  abs:      [['abs','*'],['abs','*'],['abs','*']],
  lowback:  [['lowback','*'],['lowback','*']],
  forearms: [['forearms','*'],['forearms','*']]
};
const CUSTOM_GROUPS = Object.keys(GROUP_SLOTS);
const CUSTOM_DEFAULT = [['chest','triceps'],['back','biceps'],['quads','hams','calves'],['shoulders','biceps','triceps'],['back','shoulders'],['quads','glutes']];
function groupTitle(gr){ return gr.map((x, i) => i ? GROUPS[x].toLowerCase() : GROUPS[x]).join(' + '); }
function customSlots(groups, count){
  // big groups first, then take slots round-robin so each chosen group gets its share
  const order = CUSTOM_GROUPS.filter(g => groups.includes(g));
  const lists = order.map(g => GROUP_SLOTS[g].slice()); const out = [];
  while (lists.some(l => l.length)) for (const l of lists){ if (l.length) out.push(l.shift()); }
  return out;
}
const GOALS = {
  mass:  {n:'Масса', main:['4×6–8','2–3 мин'], comp:['3×8–10','2 мин'], iso:['3×10–12','1–1,5 мин'], calf:['4×12–15','1 мин']},
  power: {n:'Сила', main:['5×4–6','3 мин'], comp:['4×6–8','2–3 мин'], iso:['3×8–10','1,5 мин'], calf:['4×10–12','1,5 мин']},
  tone:  {n:'Рельеф', main:['4×10–12','1,5 мин'], comp:['3×12','1 мин'], iso:['3×15','45 с'], calf:['3×15–20','45 с']}
};
function genDefaults(){ return {name:'Новая программа', days:4, split:'mine', count:7, goal:'mass', eq:['machine','cable','smith','barbell','dumbbell','body'], noHeavy:true, abs:false}; }
function renderGen(){
  $('#topTitle').textContent = 'Генератор программ';
  const g = S.genForm = S.genForm || genDefaults();
  if (!Array.isArray(g.custom)) g.custom = CUSTOM_DEFAULT.map(x => x.slice());
  while (g.custom.length < g.days) g.custom.push(CUSTOM_DEFAULT[g.custom.length % CUSTOM_DEFAULT.length].slice());
  const splits = SPLITS[g.days]; if (!splits.some(s => s.k === g.split)) g.split = splits[0].k;
  let h = `<div class="card">
    <div class="field"><label>Название</label><input id="gName" value="${esc(g.name)}"></div>
    <div class="field"><label>Тренировок в неделю</label><div class="seg" id="gDays">${[2,3,4,5,6].map(n => `<button data-v="${n}" class="${n===g.days?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="field"><label>Схема</label><select id="gSplit">${splits.map(s => `<option value="${s.k}" ${s.k===g.split?'selected':''}>${esc(s.n)}</option>`).join('')}</select></div>
    ${g.split === 'custom' ? `<div class="field"><label>Группы мышц на каждый день</label>${Array.from({length: g.days}, (_, i) => `<div class="card" style="margin:6px 0;padding:10px">
      <div class="small" style="margin-bottom:6px"><b>День ${i+1}</b>${(g.custom[i] || []).length ? ' - ' + esc(groupTitle(g.custom[i])) : ' - выбери группы'}</div>
      <div class="chips" style="flex-wrap:wrap">${CUSTOM_GROUPS.map(k => `<button class="chip ${(g.custom[i] || []).includes(k)?'on':''}" data-cday="${i}" data-cg="${k}">${GROUPS[k]}</button>`).join('')}</div></div>`).join('')}
    <p class="note" style="margin:4px 2px">Нажимай на группы, можно выбрать сколько угодно. Упражнения делятся между выбранными группами поровну, базовые идут первыми.</p></div>` : ''}
  <div class="field"><label>Упражнений за тренировку</label><div class="row" style="gap:8px;align-items:center">
    <button class="btn" id="gCntMinus" style="min-width:48px">−</button>
    <input id="gCnt" inputmode="numeric" value="${g.count}" style="width:70px;text-align:center;font-size:18px">
    <button class="btn" id="gCntPlus" style="min-width:48px">＋</button>
    <span class="muted small">без лимита, ещё можно добавить в предпросмотре и в программе</span></div></div>
    <div class="field"><label>Цель</label><div class="seg" id="gGoal">${Object.entries(GOALS).map(([k,v]) => `<button data-v="${k}" class="${k===g.goal?'on':''}">${v.n}</button>`).join('')}</div></div>
    <div class="field"><label>Что есть в зале</label><div class="chips wrap" style="flex-wrap:wrap">${Object.keys(EQ).filter(k => k!=='plate').map(k => `<button class="chip ${g.eq.includes(k)?'on':''}" data-geq="${k}">${EQ[k]}</button>`).join('')}</div></div>
    <label class="row small" style="margin:6px 0"><input type="checkbox" id="gHeavy" ${g.noHeavy?'checked':''}> Без приседа со штангой и становой (заменять тренажёрами)</label>
    <label class="row small" style="margin:6px 0"><input type="checkbox" id="gAbs" ${g.abs?'checked':''}> Добавлять упражнение на пресс</label>
    <button class="btn acc block" id="gGo" style="margin-top:10px">⚡ Сгенерировать</button>
  </div><div id="gOut"></div>`;
  $('#view').innerHTML = h;
  $('#gName').onchange = e => { g.name = e.target.value; save(); };
  document.querySelectorAll('#gDays button').forEach(b => b.onclick = () => { g.days = +b.dataset.v; save(); renderGen(); });
  const setCnt = n => { g.count = Math.max(1, Math.min(40, Math.round(+n || 1))); save(); $('#gCnt').value = g.count; };
  $('#gCntMinus').onclick = () => setCnt(g.count - 1); $('#gCntPlus').onclick = () => setCnt(g.count + 1);
  $('#gCnt').onchange = e => setCnt(e.target.value);
  document.querySelectorAll('#gGoal button').forEach(b => b.onclick = () => { g.goal = b.dataset.v; save(); renderGen(); });
  $('#gSplit').onchange = e => { g.split = e.target.value; save(); renderGen(); };
  document.querySelectorAll('[data-cg]').forEach(b => b.onclick = () => { const i = +b.dataset.cday, k = b.dataset.cg; const d = g.custom[i] = g.custom[i] || [];
    const j = d.indexOf(k); if (j >= 0) d.splice(j, 1); else d.push(k); save(); renderGen(); });
  document.querySelectorAll('[data-geq]').forEach(b => b.onclick = () => { const k = b.dataset.geq; g.eq = g.eq.includes(k) ? g.eq.filter(x => x!==k) : g.eq.concat(k); save(); renderGen(); });
  $('#gHeavy').onchange = e => { g.noHeavy = e.target.checked; save(); };
  $('#gAbs').onchange = e => { g.abs = e.target.checked; save(); };
  $('#gGo').onclick = () => { S.gen = generate(g); save(); drawGen(); setTimeout(() => $('#gOut').scrollIntoView({behavior:'smooth'}), 50); };
  if (S.gen) drawGen();
}
function candidates(g, group, sub, used){
  return DB.filter(e => e.gen && e.g === group && (sub === '*' || e.s === sub) && g.eq.includes(e.e) && !used.has(e.id) && !(g.noHeavy && HEAVY_FREE.includes(e.id)));
}
function pickFor(g, slot, used){
  const [group, sub, main] = slot;
  let c = candidates(g, group, sub, used);
  if (!c.length) c = candidates(g, group, '*', used);
  if (!c.length) return null;
  if (main){ const comp = c.filter(e => e.m === 'compound'); if (comp.length) c = comp; }
  // prefer machines/cables/dumbbells a bit for safety and variety
  const w = c.map(e => (['machine','cable','dumbbell','smith'].includes(e.e) ? 3 : 2) * (e.sim ? 0.5 : 1));
  let r = Math.random() * w.reduce((a,b) => a+b, 0);
  for (let i = 0; i < c.length; i++){ r -= w[i]; if (r <= 0) return c[i]; }
  return c[c.length-1];
}
function schemeFor(g, e, isMain){
  const G = GOALS[g.goal];
  if (e.g === 'calves') return G.calf;
  if (isMain) return G.main;
  return e.m === 'compound' ? G.comp : G.iso;
}
function generate(g){
  const split = SPLITS[g.days].find(s => s.k === g.split) || SPLITS[g.days][0];
  const plan = split.k === 'custom'
    ? g.custom.slice(0, g.days).map(gr => ({t: gr.length ? groupTitle(gr) : 'Свободный день', slots: customSlots(gr)}))
    : split.d.map(tk => T[tk]);
  const days = plan.map((tpl, di) => { const used = new Set(); const items = [];
    for (let round = 0; items.length < g.count && round < 8; round++){
      let added = 0;
      for (const slot0 of tpl.slots){
        if (items.length >= g.count) break;
        const slot = round ? [slot0[0], slot0[1]] : slot0;   // only the first round has the main lifts
        const e = pickFor(g, slot, used); if (!e) continue;
        used.add(e.id); added++; const sc = schemeFor(g, e, !!slot[2]);
        items.push({uid: uid(), ex: e.id, name:'', mus: GROUPS[e.g], sets: sc[0], rest: sc[1], w: [], slot});
      }
      if (!added) break;
    }
    if (g.abs){ const a = pickFor(g, ['abs','*'], used); if (a) items.push({uid: uid(), ex: a.id, name:'', mus:'Пресс', sets:'3×12–15', rest:'1 мин', w:[], slot:['abs','*']}); }
    return {id: uid(), title: `День ${di+1} - ${tpl.t}`, items, slots: tpl.slots.map(x => [x[0], x[1]])};
  });
  return {id: uid(), name: g.name || 'Новая программа', weeks: 4, days};
}
function drawGen(){
  const P = S.gen; if (!P) return;
  let h = `<div class="h2">Предпросмотр</div>`;
  P.days.forEach((d, di) => {
    h += `<div class="list-sep">${esc(d.title)}</div>`;
    d.items.forEach((it, ii) => { const e = BY_ID[it.ex];
      h += `<div class="ex">${pic(e,'th')}<div class="ex-main" data-gopen="${it.ex}"><div class="ex-name">${esc(e.n)}</div><div class="ex-sub">${esc(it.sets)} · ⏱ ${esc(it.rest)} · ${EQ[e.e]} · <span class="floor">${floorTxt(e)}</span></div></div>
        <button class="icon-btn" data-reroll="${di}:${ii}" aria-label="Другое упражнение">🔄</button><button class="icon-btn" data-gdel="${di}:${ii}" aria-label="Убрать">✕</button></div>`; });
    if (!d.items.length) h += `<div class="muted small">Под выбранное оборудование ничего не нашлось.</div>`;
    h += `<div class="row" style="margin:6px 0 4px"><button class="btn sm" data-gadd="${di}">＋ Ещё упражнение</button><button class="btn sm" data-gpick="${di}">＋ Выбрать из базы</button></div>`;
  });
  h += `<div class="row" style="margin-top:12px"><button class="btn block" id="gAgain">🔄 Всё заново</button><button class="btn acc block" id="gSave">Сохранить программу</button></div>
    <p class="note">Сохранённая программа станет активной. Твоя программа из таблицы останется - переключиться можно в ⚙︎ на вкладке «Программа».</p>`;
  $('#gOut').innerHTML = h;
  document.querySelectorAll('[data-reroll]').forEach(b => b.onclick = () => {
    const [di, ii] = b.dataset.reroll.split(':').map(Number); const d = P.days[di]; const it = d.items[ii];
    const used = new Set(d.items.map(x => x.ex));
    const e = pickFor(S.genForm, it.slot || [BY_ID[it.ex].g, BY_ID[it.ex].s], used);
    if (!e){ toast('Больше вариантов нет'); return; }
    it.ex = e.id; const sc = schemeFor(S.genForm, e, !!(it.slot && it.slot[2])); it.sets = sc[0]; it.rest = sc[1]; it.mus = GROUPS[e.g];
    save(); drawGen();
  });
  document.querySelectorAll('[data-gdel]').forEach(b => b.onclick = () => { const [di, ii] = b.dataset.gdel.split(':').map(Number); P.days[di].items.splice(ii, 1); save(); drawGen(); });
  document.querySelectorAll('[data-gadd]').forEach(b => b.onclick = () => {
    const d = P.days[+b.dataset.gadd]; const used = new Set(d.items.map(x => x.ex));
    const slots = (d.slots && d.slots.length ? d.slots : d.items.map(x => x.slot || [BY_ID[x.ex].g, BY_ID[x.ex].s]));
    const start = d.items.length % Math.max(1, slots.length); let e = null, slot = null;
    for (let k = 0; k < slots.length && !e; k++){ slot = slots[(start + k) % slots.length]; e = pickFor(S.genForm, slot, used); }
    if (!e){ toast('Под эти группы больше ничего не нашлось'); return; }
    const sc = schemeFor(S.genForm, e, false); d.items.push({uid: uid(), ex: e.id, name:'', mus: GROUPS[e.g], sets: sc[0], rest: sc[1], w: [], slot}); save(); drawGen();
  });
  document.querySelectorAll('[data-gpick]').forEach(b => b.onclick = () => { genPick = +b.dataset.gpick; tab = 'base'; render(); window.scrollTo(0,0); });
  document.querySelectorAll('[data-gopen]').forEach(b => b.onclick = () => openExercise(b.dataset.gopen, {}));
  $('#gAgain').onclick = () => { S.gen = generate(S.genForm); save(); drawGen(); };
  $('#gSave').onclick = () => {
    const P2 = JSON.parse(JSON.stringify(P)); P2.days.forEach(d => { delete d.slots; d.items.forEach(it => delete it.slot); }); P2.id = uid();
    S.programs.push(P2); S.active = P2.id; S.day = 0; S.gen = null; save(); tab = 'program'; render(); toast('Программа сохранена');
  };
}

/* ---------- MORE ---------- */
function renderMore(){
  $('#topTitle').textContent = 'Ещё';
  $('#view').innerHTML = `
  <div class="h2" style="margin-top:4px">Мои программы</div>
  <div class="card">${S.programs.map(p => `<div class="row" style="justify-content:space-between;padding:6px 0"><span>${p.id===S.active?'✅ ':''}${esc(p.name)}</span>
      ${p.id===S.active ? '<span class="muted small">активна</span>' : `<button class="btn sm" data-act="${p.id}">Сделать активной</button>`}</div>`).join('')}
    <button class="btn block" id="restore" style="margin-top:8px">Вернуть программу из таблицы</button></div>
  <div class="h2">Резервная копия</div>
  <div class="card"><p class="note">Всё хранится на этом телефоне. Скопируй копию себе в заметки, чтобы не потерять при смене телефона.</p>
    <div class="row"><button class="btn block" id="exp">Скопировать копию</button><button class="btn block" id="imp">Восстановить</button></div></div>
  <div class="h2">Как поставить на экран «Домой»</div>
  <div class="card"><p class="note">Открой в Safari → кнопка «Поделиться» → «На экран „Домой“». Приложение откроется на весь экран, без адресной строки.</p></div>
  <div class="h2">Версия приложения</div>
  <div class="card"><p class="note" style="margin-top:0">Версия <b>${APP_VER}</b> от ${APP_DATE}. Если видишь номер меньше или старые упражнения, нажми кнопку ниже. Твои программы, веса и питание сохранятся.</p>
    <button class="btn block" id="hardUpd">Обновить приложение</button></div>
  <div class="h2">О базе упражнений</div>
  <div class="card"><p class="note">${DB.length} упражнений. Рисунки и описания - проект Everkinetic (everkinetic.com, автор Greg Priday, открытые данные на GitHub: everkinetic/data), лицензия CC BY-SA 4.0. Русские названия и подсказки по технике - перевод и сокращение для этого приложения. Где у упражнения нет своего рисунка, стоит рисунок похожего движения с пометкой. Фото тренажёров и упражнений - Free Exercise DB (github.com/yuhonas/free-exercise-db), общественное достояние. Схемы тренажёров с пометкой «схема» нарисованы для этого приложения.</p><p class="note">Калорийность продуктов - средние значения по справочникам (USDA и таблицы калорийности), для готовых блюд и оценок ИИ - примерно.</p></div>`;
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { S.active = b.dataset.act; S.day = 0; save(); renderMore(); toast('Программа активна'); });
  $('#hardUpd').onclick = async () => {
    toast('Обновляю…');
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch(e) {}
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch(e) {}
    location.replace(location.pathname + '?r=' + Date.now());
  };
  $('#restore').onclick = () => { const p = programFromDefault(); S.programs.push(p); S.active = p.id; S.day = 0; save(); toast('Программа из таблицы добавлена'); renderMore(); };
  $('#exp').onclick = async () => {
    const txt = JSON.stringify(S);
    try { await navigator.clipboard.writeText(txt); toast('Копия скопирована'); }
    catch(e) { openSheet(`<h3>Резервная копия</h3><p class="note">Выдели и скопируй текст:</p><textarea style="width:100%;height:240px" readonly>${esc(txt)}</textarea>`); }
  };
  $('#imp').onclick = () => {
    openSheet(`<h3>Восстановить из копии</h3><div class="field"><label>Вставь сюда скопированный текст</label><textarea id="impTxt" style="height:200px"></textarea></div>
      <button class="btn acc block" id="impGo">Восстановить</button><p class="note">Текущие данные заменятся копией.</p>`);
    $('#impGo').onclick = () => {
      try { const o = JSON.parse($('#impTxt').value); if (!o.programs) throw 0; S = o; save(); closeSheet(); tab = 'program'; render(); toast('Восстановлено'); }
      catch(e) { toast('Текст не похож на копию'); }
    };
  };
}

/* ---------- start ---------- */
window.GymApp = { get S(){ return S; }, save, toast, esc, uid, openSheet, closeSheet, render, setTab: t => { tab = t; render(); window.scrollTo(0,0); } };
load(); render();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => r.update()).catch(() => {}));
})();
