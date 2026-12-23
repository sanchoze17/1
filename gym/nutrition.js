(function(){
'use strict';
const G = () => window.GymApp;
const $ = s => document.querySelector(s);
const esc = s => G().esc(s);
const FOODS = window.FOODS_RAW.map(r => ({id:r[0], n:r[1], kcal:r[2], p:r[3], f:r[4], c:r[5], cat:r[6], al:(r[7]||'').split('|').filter(Boolean), unit:r[8]||0}));
const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));
const BASIC = new Set(window.BASIC_PANTRY);
const RECIPES = window.RECIPES_RAW.map(r => ({id:r[0], n:r[1], type:r[2], serv:r[3], ing:r[4], steps:r[5], min:r[6], main:r[7]}));
// примерный вес готового блюда: крупы и бобовые набирают воду, мясо и рыба ужариваются
const DRY = new Set(['rice','buckwheat','pasta','bulgur','millet','barley','lentils','chickpeas']);
const yieldOf = id => { const f = FOOD[id]; if (!f) return 1; if (DRY.has(id)) return 2.6; if (f.cat === 'meat' || f.cat === 'fish') return 0.75; if (f.cat === 'veg') return 0.9; return 1; };
RECIPES.forEach(r => { const t = macrosOf(r.ing); r.total = t; r.ps = scale(t, 1/r.serv); r.grams = r.ing.reduce((a,[id,g]) => a + g * yieldOf(id), 0); });
const TYPE = {breakfast:'Завтрак', main:'Основное', snack:'Перекус', side:'Гарнир'};
const MEAL = {breakfast:'Завтрак', lunch:'Обед', dinner:'Ужин', snack:'Перекус'};
const GOALS = {
  mass:  {n:'Максимум массы', d:500, p:2.0, f:1.0},
  lean:  {n:'Чистая масса', d:300, p:1.8, f:1.0},
  shape: {n:'Форма (поддержание)', d:0, p:1.6, f:0.9},
  cut:   {n:'Похудение', d:-400, p:2.0, f:0.8}
};
const ACT = [[1.2,'Почти без движения'],[1.375,'Тренировки 1–3 раза в неделю'],[1.55,'Тренировки 3–5 раз в неделю'],[1.725,'Тренировки 6–7 раз или тяжёлая работа']];
const MODELS = [['claude-opus-5-6','Claude Opus 5.6 (по умолчанию)'],['claude-sonnet-5-6','Claude Sonnet 5.6'],['claude-haiku-5-5','Claude Haiku 5.5']];

function macrosOf(ing){ const t = {kcal:0,p:0,f:0,c:0}; for (const [id,g] of ing){ const f = FOOD[id]; if (!f) continue; t.kcal += f.kcal*g/100; t.p += f.p*g/100; t.f += f.f*g/100; t.c += f.c*g/100; } return t; }
function scale(m, k){ return {kcal:m.kcal*k, p:m.p*k, f:m.f*k, c:m.c*k}; }
function add(a, b){ return {kcal:a.kcal+b.kcal, p:a.p+b.p, f:a.f+b.f, c:a.c+b.c}; }
const Z = () => ({kcal:0,p:0,f:0,c:0});
const r0 = x => Math.round(x);
const fmtP = k => (Math.round(k*4)/4).toString().replace('.', ',');
const today = () => new Date().toLocaleDateString('sv');
const mtxt = m => `${r0(m.kcal)} ккал · Б ${r0(m.p)} · Ж ${r0(m.f)} · У ${r0(m.c)}`;

/* ---------- state ---------- */
function N(){
  const S = G().S;
  if (!S.nut){
    const d = new Date(); d.setMonth(d.getMonth() + 6);
    S.nut = {profile:{sex:'m', age:'', height:170, weight:56, goalWeight:75, goalDate:d.toLocaleDateString('sv'), act:1.55, goal:'mass'},
      pantry:[], batches:[], log:{}, plan:null, planOpts:{meals:4, mode:'any'}, weights:[], myRecipes:[], chat:[], ai:{provider:'gemini', gmodel:'gemini-2.5-flash', model:'claude-opus-5-6'}, sub:'today'};
  }
  return S.nut;
}
const save = () => G().save();
function allRecipes(){ return RECIPES.concat((N().myRecipes || []).map(r => ({...r, my:true}))); }
function recipeById(id){ if (typeof id === 'string' && id.startsWith('raw:')) return rawRecipe(id.slice(4)); return allRecipes().find(r => r.id === id); }
// цель по весу к дате: сколько ккал в день нужно и реален ли темп (1 кг веса ~ 7700 ккал)
const fmtD = d => d.toLocaleDateString('ru', {day:'numeric', month:'long', year:'numeric'});
const fmtKg = x => (Math.round(x*100)/100).toString().replace('.', ',');
function goalCalc(p, bmr, maint){
  const w = parseFloat(p.weight), gw = parseFloat(p.goalWeight); const d = p.goalDate ? new Date(p.goalDate + 'T12:00') : null;
  if (!w || !gw) return null;
  const delta = gw - w;
  const maxRate = delta > 0 ? 0.5 : -Math.min(1, w * 0.01);                    // безопасный темп: набор до 0,5 кг/нед, сброс до 1% веса/нед
  const floor = Math.max(p.sex === 'f' ? 1300 : 1600, Math.round(bmr / 10) * 10);
  const round10 = x => Math.round(x / 10) * 10;
  if (Math.abs(delta) < 0.5) return {delta, rate: 0, kcal: maint, need: maint, maintain: true, floor};
  const realWeeks = Math.abs(delta / maxRate); const realDate = new Date(Date.now() + realWeeks * 7 * 864e5);
  const days = d && !isNaN(d) ? (d - Date.now()) / 864e5 : 0;
  if (days < 7) { const kcal = Math.max(floor, round10(maint + maxRate * 1100)); return {delta, noDate: true, maxRate, realDate, realWeeks, kcal, need: kcal, floor}; }
  const weeks = days / 7, rate = delta / weeks;
  const fast = delta > 0 ? rate > maxRate + 1e-9 : rate < maxRate - 1e-9;
  const need = round10(maint + rate * 1100);                                     // 7700 ккал / 7 дней = 1100 ккал на 1 кг в неделю
  const kcal = Math.max(floor, round10(maint + (fast ? maxRate : rate) * 1100));
  return {delta, weeks, rate, fast, maxRate, need, kcal, realDate, realWeeks, date: d, floor};
}
function targets(){
  const p = N().profile; const g = GOALS[p.goal] || GOALS.mass;
  const age = parseFloat(p.age), h = parseFloat(p.height), w = parseFloat(p.weight);
  if (!age || !h || !w) return null;
  const bmr = 10*w + 6.25*h - 5*age + (p.sex === 'f' ? -161 : 5);
  const maint = Math.round(bmr * (p.act || 1.55) / 10) * 10;
  const gc = goalCalc(p, bmr, maint);
  const rec = gc ? gc.kcal : Math.round((maint + g.d) / 10) * 10;                  // рекомендованная норма
  const floor = gc ? gc.floor : 1500;
  const custom = parseFloat(p.kcalCustom) || 0;
  const kcal = custom ? Math.max(floor, custom) : rec;
  const pr = Math.round(w * g.p), fat = Math.round(w * g.f);
  const carbs = Math.max(0, Math.round((kcal - pr*4 - fat*9) / 4));
  return {kcal, p:pr, f:fat, c:carbs, maint, rec, custom: !!custom, gc, floor};
}
// текст про цель и темп
function goalText(t){
  const g = t && t.gc; if (!g) return '';
  if (g.maintain) return `Ты уже у цели, держим вес: около ${t.maint} ккал в день.`;
  const sign = g.delta > 0 ? '+' : '-'; const dir = g.delta > 0 ? 'набрать' : 'сбросить';
  if (g.noDate) return `Чтобы ${dir} ${fmtKg(Math.abs(g.delta))} кг в безопасном темпе (${sign}${fmtKg(Math.abs(g.maxRate))} кг в неделю), нужно около ${g.kcal} ккал в день. Цель будет примерно к ${fmtD(g.realDate)}.`;
  let s = `Цель: ${dir} ${fmtKg(Math.abs(g.delta))} кг к ${fmtD(g.date)} (${Math.round(g.weeks)} нед). Это ${sign}${fmtKg(Math.abs(g.rate))} кг в неделю. `;
  if (g.fast) s += g.delta > 0
    ? `Это быстрее, чем набирается в основном мышцами (обычно до 0,5 кг в неделю), лишнее уйдёт в жир. Для этого понадобилось бы ${g.need} ккал в день. Реальная дата при +0,5 кг в неделю - ${fmtD(g.realDate)}, под этот темп и считаю: <b>${g.kcal} ккал</b>.`
    : `Это слишком быстро: безопаснее терять до ${fmtKg(Math.abs(g.maxRate))} кг в неделю, иначе уходят мышцы. Реальная дата - ${fmtD(g.realDate)}, под этот темп и считаю: <b>${g.kcal} ккал</b>.`;
  else s += `Темп нормальный, для этого нужно <b>${g.kcal} ккал</b> в день (поддержание - около ${t.maint}).`;
  if (g.kcal > g.need && g.delta < 0) s += ` Ниже ${g.floor} ккал опускаться не стоит.`;
  return s;
}
// своя норма: шаги ±100/200 от расчёта
function kcalStepper(t, idp){
  return `<div class="row" style="align-items:center;gap:6px;margin:6px 0">
    <button class="btn sm" data-kc="-200">−200</button><button class="btn sm" data-kc="-100">−100</button>
    <div style="flex:1;text-align:center"><input data-kcin="1" inputmode="numeric" value="${t.kcal}" aria-label="Калории в день" style="width:100%;max-width:110px;text-align:center;font-size:20px;font-weight:700;padding:6px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text)"><div class="muted small">ккал в день${t.custom ? ` · ${t.kcal - t.rec > 0 ? '+' : ''}${t.kcal - t.rec} к расчёту` : ' · по расчёту'}</div></div>
    <button class="btn sm" data-kc="100">+100</button><button class="btn sm" data-kc="200">+200</button></div>
    ${t.custom ? `<button class="btn sm ghost block" data-kc="reset">Вернуть расчёт (${t.rec} ккал)</button>` : ''}`;
}
function bindStepper(root, after){
  const inp = root.querySelector('[data-kcin]');
  if (inp){ const apply = () => { const v = parseFloat(String(inp.value).replace(/\s/g, '').replace(',', '.')); const t = targets(); if (!t || !v || v === t.kcal) return; setKcal(v - t.kcal, after); };
    inp.onchange = apply; inp.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); inp.blur(); } }; }
  root.querySelectorAll('[data-kc]').forEach(b => b.onclick = () => setKcal(b.dataset.kc, after));
}
function setKcal(step, after){
  { const p = N().profile; const t = targets(); if (!t) return;
    if (step === 'reset') delete p.kcalCustom;
    else { let v = Math.round((t.kcal + (+step)) / 10) * 10;
      if (v < t.floor){ v = t.floor; G().toast(`Ниже ${t.floor} ккал не ставлю, это слишком мало`); }
      if (v > t.maint + 1200){ v = t.maint + 1200; G().toast('Больше уже перебор для набора'); }
      p.kcalCustom = v === t.rec ? undefined : v; if (p.kcalCustom === undefined) delete p.kcalCustom; }
    if (N().plan) N().plan = null;
    save(); after(); }
}
// сколько приёмов удобно при такой норме
const mealsFor = kcal => kcal >= 3200 ? 5 : kcal >= 2400 ? 4 : 3;
function coverage(r){
  if (!r.ing) return {k:0, missing:[]};
  const pan = new Map(N().pantry.map(x => [x.food, x.g]));
  let need = 0, have = 0; const missing = [];
  for (const [id, g] of r.ing){ if (BASIC.has(id)) continue; need += g; if (pan.has(id) || (id.startsWith('cottage') && [...pan.keys()].some(k => k.startsWith('cottage')))) have += g; else missing.push(id); }
  return {k: need ? have/need : 1, missing};
}

/* ---------- render ---------- */
const SUBS = [['today','Дневник'],['plan','План'],['pantry','Продукты'],['recipes','Рецепты'],['weight','Вес'],['chat','ИИ-чат']];
window.renderNutrition = function(){
  const n = N();
  $('#topTitle').textContent = 'Питание';
  $('#topActions').innerHTML = `<button class="icon-btn" id="nutProfile" aria-label="Профиль и цели">⚙︎</button>`;
  $('#nutProfile').onclick = openProfile;
  let h = `<div class="chips">${SUBS.map(([k,t]) => `<button class="chip ${k===n.sub?'on':''}" data-sub="${k}">${t}</button>`).join('')}</div><div id="nutView"></div>`;
  $('#view').innerHTML = h;
  document.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { n.sub = b.dataset.sub; save(); window.renderNutrition(); });
  ({today: vToday, plan: vPlan, pantry: vPantry, recipes: vRecipes, weight: vWeight, chat: vChat})[n.sub]();
};
const NV = () => $('#nutView');
function rerender(){ if (document.querySelector('#nutView')) window.renderNutrition(); }

function bar(label, v, t){
  const pct = t ? Math.min(100, v / t * 100) : 0; const over = t && v > t * 1.1;
  return `<div style="margin:6px 0"><div class="row small" style="justify-content:space-between"><span>${label}</span><span class="muted">${r0(v)}${t ? ' / ' + r0(t) : ''}</span></div>
    <div style="height:8px;background:var(--card2);border-radius:6px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${over ? 'var(--acc2)' : 'var(--acc)'}"></div></div></div>`;
}
function needProfileCard(){
  return `<div class="card" style="margin-bottom:10px"><b>Заполни профиль</b><p class="note">Нужен возраст, чтобы посчитать твою норму калорий и белка. Рост 170 см и вес 56 кг уже стоят, их можно поменять.</p>
    <button class="btn acc" id="npOpen">Открыть профиль</button></div>`;
}

/* ---------- TODAY / LOG ---------- */
let logDate = null;
function vToday(){
  const n = N(); logDate = logDate || today();
  const list = n.log[logDate] || [];
  const sum = list.reduce((a, e) => add(a, e), Z());
  const t = targets();
  let h = '';
  if (!t) h += needProfileCard();
  h += `<div class="card"><div class="row" style="justify-content:space-between"><b>${logDate === today() ? 'Сегодня' : esc(logDate)}</b>
      <div class="row"><button class="icon-btn" id="dPrev">‹</button><button class="icon-btn" id="dNext">›</button></div></div>
    ${bar('Калории', sum.kcal, t && t.kcal)}${bar('Белки, г', sum.p, t && t.p)}${bar('Жиры, г', sum.f, t && t.f)}${bar('Углеводы, г', sum.c, t && t.c)}
    ${t ? `<p class="note" style="margin:6px 0 0">Осталось: ${r0(Math.max(0,t.kcal-sum.kcal))} ккал и ${r0(Math.max(0,t.p-sum.p))} г белка.</p>` : ''}</div>
    <div class="row" style="margin:12px 0"><button class="btn acc block" id="logAdd">＋ Записать еду</button><button class="btn block" id="logPhoto">📷 По фото</button></div>`;
  for (const m of dayMeals(logDate)){
    const items = list.filter(e => e.meal === m); if (!items.length) continue;
    const ms = items.reduce((a, e) => add(a, e), Z());
    const tm = items[0].t ? ' · ' + new Date(items[0].t).toLocaleTimeString('ru', {hour:'2-digit', minute:'2-digit'}) : '';
    h += `<div class="list-sep" style="display:flex;justify-content:space-between;align-items:center"><span>${esc(mealLabel(logDate, m))}${tm} · ${r0(ms.kcal)} ккал</span><button class="icon-btn" data-mren="${esc(m)}" aria-label="Переименовать" style="width:30px;height:30px">✎</button></div>`;
    h += items.map(e => `<div class="ex"><div class="ex-main" data-edit="${e.id}"><div class="ex-name">${esc(e.name)}${e.g ? ` <span class="muted small">${r0(e.g)} г</span>` : ''}</div>
      <div class="ex-sub">${mtxt(e)}${e.ai ? ' · оценка ИИ' : ''}</div></div><button class="icon-btn" data-edit="${e.id}" aria-label="Изменить">✎</button><button class="icon-btn" data-del="${e.id}" aria-label="Удалить">✕</button></div>`).join('');
  }
  if (!list.length) h += `<div class="empty">Пока ничего не записано за этот день.</div>`;
  NV().innerHTML = h;
  const np = $('#npOpen'); if (np) np.onclick = openProfile;
  $('#dPrev').onclick = () => { const d = new Date(logDate); d.setDate(d.getDate()-1); logDate = d.toLocaleDateString('sv'); vToday(); };
  $('#dNext').onclick = () => { const d = new Date(logDate); d.setDate(d.getDate()+1); logDate = d.toLocaleDateString('sv'); vToday(); };
  $('#logAdd').onclick = () => openAddFood();
  $('#logPhoto').onclick = () => openAddFood('photo');
  NV().querySelectorAll('[data-del]').forEach(b => b.onclick = () => { n.log[logDate] = list.filter(e => e.id !== b.dataset.del); save(); vToday(); });
  NV().querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editEntry(logDate, b.dataset.edit));
  NV().querySelectorAll('[data-mren]').forEach(b => b.onclick = () => renameMeal(logDate, b.dataset.mren));
}
// приёмы пищи в дневнике: «Приём 1, 2, 3…» по порядку, любое количество, можно переименовать
const MEAL_OLD = {breakfast:'Завтрак', lunch:'Обед', dinner:'Ужин', snack:'Перекус'};
function mealLabel(d, key){ const nm = (N().mealNames || {})[d] || {}; return nm[key] || (/^m\d+$/.test(key) ? 'Приём ' + key.slice(1) : MEAL_OLD[key] || key); }
function dayMeals(d){ const keys = []; for (const e of (N().log[d] || [])) if (!keys.includes(e.meal)) keys.push(e.meal); return keys; }
function nextMealKey(d){ let mx = 0; for (const k of dayMeals(d)) if (/^m\d+$/.test(k)) mx = Math.max(mx, +k.slice(1)); else mx++; let i = mx + 1; while (dayMeals(d).includes('m' + i)) i++; return 'm' + i; }
function defaultMeal(d){ d = d || logDate || today(); const list = N().log[d] || []; const last = list[list.length - 1];
  if (last && last.t && Date.now() - last.t < 45 * 60000) return last.meal;   // записываешь в течение 45 минут - тот же приём
  return nextMealKey(d); }
function pushLog(items, meal){
  const n = N(); const d = logDate || today();
  n.log[d] = n.log[d] || [];
  const m = meal || defaultMeal(d);
  for (const it of items) n.log[d].push({id: G().uid(), meal: m, t: Date.now(), ...it});
  save();
}
function mealSelect(id){ const d = logDate || today(); const def = defaultMeal(d); const keys = dayMeals(d); const nk = nextMealKey(d);
  return `<select id="${id}">${keys.map(k => `<option value="${k}" ${k===def?'selected':''}>${esc(mealLabel(d, k))}</option>`).join('')}<option value="${nk}" ${nk===def?'selected':''}>${keys.length ? 'Новый приём (' + mealLabel(d, nk) + ')' : mealLabel(d, nk)}</option></select>`; }
function renameMeal(d, key){
  G().openSheet(`<h3>Название приёма</h3><div class="field"><label>Например: обед, после тренировки, поздний ужин</label><input id="mnI" value="${esc(mealLabel(d, key))}"></div>
    <div class="row"><button class="btn acc block" id="mnS">Сохранить</button><button class="btn block" id="mnR">Сбросить</button></div>`);
  const n = N(); n.mealNames = n.mealNames || {};
  $('#mnS').onclick = () => { const v = $('#mnI').value.trim(); n.mealNames[d] = n.mealNames[d] || {}; if (v) n.mealNames[d][key] = v; else delete n.mealNames[d][key]; save(); G().closeSheet(); vToday(); };
  $('#mnR').onclick = () => { if (n.mealNames[d]) delete n.mealNames[d][key]; save(); G().closeSheet(); vToday(); };
}
// правка записи в дневнике: название, граммы (КБЖУ пересчитываются), приём
function editEntry(d, id){
  const n = N(); const e = (n.log[d] || []).find(x => x.id === id); if (!e) return;
  const keys = dayMeals(d); const nk = nextMealKey(d);
  G().openSheet(`<h3>Изменить запись</h3>
    <div class="field"><label>Название</label><input id="eeN" value="${esc(e.name)}"></div>
    ${e.g ? `<div class="field"><label>Граммы (КБЖУ пересчитаются)</label><input id="eeG" inputmode="decimal" value="${r0(e.g)}"></div>` : ''}
    <div class="row"><div class="field" style="flex:1"><label>Ккал</label><input id="eeK" inputmode="decimal" value="${r0(e.kcal)}"></div><div class="field" style="flex:1"><label>Б</label><input id="eeP" inputmode="decimal" value="${r0(e.p)}"></div>
      <div class="field" style="flex:1"><label>Ж</label><input id="eeF" inputmode="decimal" value="${r0(e.f)}"></div><div class="field" style="flex:1"><label>У</label><input id="eeC" inputmode="decimal" value="${r0(e.c)}"></div></div>
    <div class="field"><label>Приём пищи</label><select id="eeM">${keys.map(k => `<option value="${k}" ${k===e.meal?'selected':''}>${esc(mealLabel(d, k))}</option>`).join('')}<option value="${nk}">Новый приём (${esc(mealLabel(d, nk))})</option></select></div>
    <button class="btn acc block" id="eeS">Сохранить</button>`);
  const num = id => parseFloat(String($(id).value).replace(',', '.')) || 0;
  const g = $('#eeG'); if (g) g.oninput = () => { const ng = num('#eeG'); if (!e.g || !ng) return; const k = ng / e.g;
    $('#eeK').value = r0(e.kcal * k); $('#eeP').value = r0(e.p * k); $('#eeF').value = r0(e.f * k); $('#eeC').value = r0(e.c * k); };
  $('#eeS').onclick = () => { Object.assign(e, {name: $('#eeN').value.trim() || e.name, kcal: num('#eeK'), p: num('#eeP'), f: num('#eeF'), c: num('#eeC'), meal: $('#eeM').value});
    if (g) e.g = num('#eeG'); save(); G().closeSheet(); vToday(); G().toast('Сохранено'); };
}

function openAddFood(start){
  let mode = start || 'search';
  const draw = () => {
    G().openSheet(`<h3>Записать еду</h3>
      <div class="seg" style="margin:8px 0">${[['search','Продукт'],['recipe','Блюдо'],['text','Текстом'],['photo','Фото']].map(([k,t]) => `<button data-m="${k}" class="${k===mode?'on':''}">${t}</button>`).join('')}</div>
      <div class="field"><label>Приём пищи</label>${mealSelect('afMeal')}</div>
      <div id="afBody"></div>`);
    document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    ({search: afSearch, recipe: afRecipe, text: afText, photo: afPhoto})[mode]();
  };
  draw();
}
const afMeal = () => $('#afMeal').value;
function foodSearch(q){
  q = q.trim().toLowerCase(); if (!q) return FOODS.slice(0, 30);
  return FOODS.filter(f => f.n.toLowerCase().includes(q) || f.al.some(a => a.includes(q) || q.includes(a))).slice(0, 40);
}
function afSearch(){
  const body = $('#afBody');
  body.innerHTML = `<input class="search" id="afQ" placeholder="Курица, рис, творог…"><div id="afList"></div>`;
  const draw = () => {
    $('#afList').innerHTML = foodSearch($('#afQ').value).map(f => `<div class="ex" data-f="${f.id}"><div class="ex-main"><div class="ex-name">${esc(f.n)}</div>
      <div class="ex-sub">на 100 г: ${mtxt(f)}</div></div><button class="icon-btn">＋</button></div>`).join('') || '<div class="empty">Не нашёл. Попробуй «Текстом» или добавь вручную ниже.</div>';
    document.querySelectorAll('#afList [data-f]').forEach(r => r.onclick = () => askGrams(FOOD[r.dataset.f]));
  };
  $('#afQ').oninput = draw; draw();
  body.insertAdjacentHTML('beforeend', `<details><summary>Ввести КБЖУ вручную</summary>
    <div class="field"><label>Название</label><input id="mN"></div>
    <div class="row"><div class="field" style="flex:1"><label>Ккал</label><input id="mK" inputmode="decimal"></div><div class="field" style="flex:1"><label>Белки</label><input id="mP" inputmode="decimal"></div></div>
    <div class="row"><div class="field" style="flex:1"><label>Жиры</label><input id="mF" inputmode="decimal"></div><div class="field" style="flex:1"><label>Углеводы</label><input id="mC" inputmode="decimal"></div></div>
    <button class="btn acc block" id="mAdd">Записать</button></details>`);
  $('#mAdd').onclick = () => { const v = id => parseFloat(($(id).value || '0').replace(',', '.')) || 0;
    if (!$('#mN').value.trim()) { G().toast('Напиши название'); return; }
    pushLog([{name: $('#mN').value.trim(), g: 0, kcal: v('#mK'), p: v('#mP'), f: v('#mF'), c: v('#mC')}], afMeal()); G().closeSheet(); rerender(); G().toast('Записано'); };
}
function askGrams(f){
  const meal = afMeal();
  G().openSheet(`<h3>${esc(f.n)}</h3><p class="muted small">на 100 г: ${mtxt(f)}</p>
    <div class="field"><label>Сколько грамм</label><input id="gG" inputmode="decimal" value="${f.unit || 100}"></div>
    ${f.unit ? `<div class="row wrap">${[1,2,3,4].map(k => `<button class="btn sm" data-u="${k}">${k} шт (${k*f.unit} г)</button>`).join('')}</div>` : ''}
    <div class="row wrap" style="margin-top:6px">${[50,100,150,200,300].map(g => `<button class="btn sm ghost" data-gg="${g}">${g} г</button>`).join('')}</div>
    <div class="cue" id="gSum"></div><button class="btn acc block" id="gAdd">Записать</button>`);
  const upd = () => { const g = parseFloat($('#gG').value.replace(',', '.')) || 0; $('#gSum').textContent = mtxt(scale(f, g/100)); };
  $('#gG').oninput = upd; upd();
  document.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { $('#gG').value = b.dataset.u * f.unit; upd(); });
  document.querySelectorAll('[data-gg]').forEach(b => b.onclick = () => { $('#gG').value = b.dataset.gg; upd(); });
  $('#gAdd').onclick = () => { const g = parseFloat($('#gG').value.replace(',', '.')) || 0; if (!g) return;
    pushLog([{name: f.n, g, ...scale(f, g/100)}], meal); G().closeSheet(); rerender(); G().toast('Записано'); };
}
function afRecipe(){
  const n = N();
  const b = n.batches.filter(x => x.left > 0);
  $('#afBody').innerHTML = `${b.length ? `<div class="list-sep">Приготовлено</div>` + b.map(x => { const r = recipeById(x.recipe); return r ? `<div class="ex" data-rb="${x.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}</div><div class="ex-sub">осталось ${fmtP(x.left)} порц. · 1 порция: ${mtxt(r.ps)}</div></div><button class="icon-btn">＋</button></div>` : ''; }).join('') : ''}
    <div class="list-sep">Все блюда</div><input class="search" id="arQ" placeholder="Поиск блюда"><div id="arList"></div>`;
  const draw = () => { const q = $('#arQ').value.trim().toLowerCase();
    $('#arList').innerHTML = allRecipes().filter(r => !q || r.n.toLowerCase().includes(q)).map(r => `<div class="ex" data-r="${r.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}</div><div class="ex-sub">1 порция: ${mtxt(r.ps)}</div></div><button class="icon-btn">＋</button></div>`).join('');
    document.querySelectorAll('#arList [data-r]').forEach(el => el.onclick = () => askPortions(recipeById(el.dataset.r), null));
  };
  $('#arQ').oninput = draw; draw();
  document.querySelectorAll('[data-rb]').forEach(el => el.onclick = () => { const x = n.batches.find(y => y.id === el.dataset.rb); askPortions(recipeById(x.recipe), x); });
}
function askPortions(r, batch){
  const meal = afMeal();
  G().openSheet(`<h3>${esc(r.n)}</h3><p class="muted small">1 порция: ${mtxt(r.ps)}${r.grams ? ` · около ${r0(r.grams / r.serv)} г` : ''}</p>
    <div class="row wrap">${[0.5,1,1.5,2,2.5].map(k => `<button class="btn ${k===1?'acc':''}" data-k="${k}">${fmtP(k)}</button>`).join('')}</div>`);
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k;
    pushLog([{name: r.n + (k !== 1 ? ` (${fmtP(k)} порц.)` : ''), g: r.grams ? r.grams / r.serv * k : 0, ...scale(r.ps, k)}], meal);
    if (batch) batch.left = Math.max(0, batch.left - k);
    save(); G().closeSheet(); rerender(); G().toast('Записано'); });
}

/* local text parser: "200 г риса, 2 яйца, банан" */
const COOKED = {rice:'rice_cooked', buckwheat:'buckwheat_cooked', pasta:'pasta_cooked', chicken_fillet:'chicken_cooked'};
const stemW = w => w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w;
function matchFoods(part){
  const words = part.split(/[^а-яёa-z0-9]+/i).filter(Boolean);
  return FOODS.filter(f => [f.n.toLowerCase().replace(/\(.*?\)/g, ''), ...f.al].some(a => { const aw = a.split(/[^а-яёa-z0-9]+/i).filter(Boolean); return aw.length && aw.every(x => words.some(w => w.startsWith(stemW(x)))); }));
}
function matchFood(part){
  const words = part.split(/[^а-яёa-z0-9]+/i).filter(Boolean);
  let best = null, bestScore = 0;
  for (const f of FOODS){
    for (const a of [f.n.toLowerCase().replace(/\(.*?\)/g, ''), ...f.al]){
      const aw = a.split(/[^а-яёa-z0-9]+/i).filter(Boolean); if (!aw.length) continue;
      const ok = aw.every(x => words.some(w => w.startsWith(stemW(x))));
      if (!ok) continue;
      const score = aw.reduce((t, x) => t + stemW(x).length, 0) + (aw.length > 1 ? 2 : 0);
      if (score > bestScore){ best = f; bestScore = score; }
    }
  }
  return best;
}
function parseLocal(text, eaten){
  const out = [];
  const parts = text.toLowerCase().replace(/ и /g, ',').split(/[,;\n+]+/).map(s => s.trim()).filter(Boolean);
  for (const part of parts){
    let best = matchFood(part);
    if (best && eaten && COOKED[best.id] && !/сух|сыр(ой|ая|ое)/.test(part)) best = FOOD[COOKED[best.id]];
    const m = part.match(/(\d+(?:[.,]\d+)?)\s*(кг|г|гр|грамм\w*|мл|л|шт\w*|ст\.?\s?л\w*|ч\.?\s?л\w*|лож\w*|скуп\w*|порц\w*)?/);
    let g = 0;
    if (m){ const v = parseFloat(m[1].replace(',', '.')); const u = m[2] || '';
      if (/^кг|^л$/.test(u)) g = v*1000; else if (/^(г|гр|грамм|мл)/.test(u)) g = v;
      else if (/^ст/.test(u) || /^лож/.test(u)) g = v*15; else if (/^ч/.test(u)) g = v*5;
      else if (/^скуп/.test(u)) g = v*30; else if (/^шт/.test(u) || !u) g = best && best.unit ? v*best.unit : (u ? v*100 : v);
      if (!u && best && !best.unit && v < 20) g = v*100;
    } else if (/ложк|ложечк/.test(part)) g = /чайн|ложечк/.test(part) ? 5 : 15;
    else if (/скуп/.test(part)) g = 30;
    else if (/тарелк/.test(part)) g = 300;
    else g = best && best.unit ? best.unit : 100;
    out.push(best ? {name: best.n, g, ...scale(best, g/100), raw: part} : {name: part, g, raw: part, unknown: true, kcal:0,p:0,f:0,c:0});
  }
  return out;
}
function previewItems(items, meal, ai, ctx){
  // каждую позицию можно поправить руками; для ответа ИИ можно написать исправление словами
  items = items.map(i => Object.assign({}, i, {base: i.g ? {g: i.g, kcal: i.kcal, p: i.p, f: i.f, c: i.c} : null}));
  const st = 'padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text);font-size:15px';
  const draw = () => {
    const ok = items.filter(i => !i.unknown && !i.off);
    const sum = ok.reduce((a, e) => add(a, e), Z());
    $('#afOut').innerHTML = items.map((i, k) => i.off ? '' : `<div class="card" style="margin-bottom:6px;padding:10px">
        <div class="row" style="gap:6px;align-items:center"><input data-pn="${k}" value="${esc(i.name)}" style="flex:1;min-width:0;${st}">
        <input data-pg="${k}" inputmode="decimal" value="${i.g ? r0(i.g) : ''}" placeholder="г" style="width:70px;flex:none;${st}"><span class="muted small">г</span>
        <button class="icon-btn" data-px="${k}" aria-label="Убрать">✕</button></div>
        <div class="ex-sub" style="margin-top:4px">${i.unknown ? 'не нашёл в базе - добавь через «Продукт» или ИИ' : mtxt(i)}</div></div>`).join('') +
      (ok.length ? `<div class="cue">Итого: ${mtxt(sum)}</div>` : '') +
      (ai && ctx ? `<details style="margin:8px 0" ${ctx.open ? 'open' : ''}><summary>✏️ Поправить словами</summary>
        <div class="field"><label>Например: это не кус-кус, а булгур, и мяса не 100 г, а 200</label><textarea id="afFix" style="height:70px"></textarea></div>
        <button class="btn block" id="afFixGo">Пересчитать через ИИ</button></details>` : '') +
      (ok.length ? `<button class="btn acc block" id="afSave">Записать ${ok.length} поз.</button>` : '');
    document.querySelectorAll('#afOut [data-pg]').forEach(el => el.onchange = () => { const i = items[+el.dataset.pg]; const g = parseFloat(String(el.value).replace(',', '.')) || 0;
      if (i.base && g > 0){ const k = g / i.base.g; Object.assign(i, {g, kcal: i.base.kcal*k, p: i.base.p*k, f: i.base.f*k, c: i.base.c*k}); }
      else if (!i.base && g > 0 && !i.unknown){ const f = FOODS.find(x => x.n === i.name); if (f) Object.assign(i, {g, ...scale(f, g/100)}); else i.g = g; }
      draw(); });
    document.querySelectorAll('#afOut [data-pn]').forEach(el => el.onchange = () => { const i = items[+el.dataset.pn]; i.name = el.value.trim() || i.name;
      if (i.unknown){ const f = matchFood(i.name.toLowerCase()); if (f){ const g = i.g || 100; Object.assign(i, {name: f.n, g, unknown: false, ...scale(f, g/100)}); i.base = {g, kcal: i.kcal, p: i.p, f: i.f, c: i.c}; } }
      draw(); });
    document.querySelectorAll('#afOut [data-px]').forEach(el => el.onclick = () => { items[+el.dataset.px].off = true; draw(); });
    const fx = $('#afFixGo'); if (fx) fx.onclick = async () => { const t = $('#afFix').value.trim(); if (!t) return;
      const cur = items.filter(i => !i.off).map(i => ({name: i.name, grams: r0(i.g || 0), kcal: r0(i.kcal), protein: r0(i.p), fat: r0(i.f), carbs: r0(i.c)}));
      fx.disabled = true; fx.textContent = 'ИИ пересчитывает…';
      try { const r = await AI.mealFix(ctx.content, cur, t);
        previewItems(r.items.map(x => ({name:x.name, g:x.grams, kcal:x.kcal, p:x.protein, f:x.fat, c:x.carbs})), meal, true, {content: ctx.content, open: false});
        if (r.note) $('#afOut').insertAdjacentHTML('beforeend', `<p class="note">${esc(r.note)}</p>`);
        G().toast('Пересчитано');
      } catch(e){ fx.disabled = false; fx.textContent = 'Пересчитать через ИИ'; G().toast(aiErrText(e)); } };
    const sv = $('#afSave'); if (sv) sv.onclick = () => { const m = $('#afMeal') ? $('#afMeal').value : meal;
      pushLog(ok.map(i => ({name: i.name, g: i.g, kcal: i.kcal, p: i.p, f: i.f, c: i.c, ai: !!ai})), m); G().closeSheet(); rerender(); G().toast('Записано'); };
  };
  draw();
}
function afText(){
  $('#afBody').innerHTML = `<div class="field"><label>Что съел (с граммами, если знаешь)</label><textarea id="afT" style="height:110px" placeholder="200 г риса, 150 г курицы, 2 яйца, банан"></textarea></div>
    <div class="row"><button class="btn block" id="afLocal">Посчитать</button><button class="btn acc block" id="afAI">✨ Через ИИ</button></div><div id="afOut" style="margin-top:10px"></div>`;
  $('#afLocal').onclick = () => { const t = $('#afT').value.trim(); if (!t) return; previewItems(parseLocal(t, true), afMeal(), false); };
  $('#afAI').onclick = async () => { const t = $('#afT').value.trim(); if (!t) return; const meal = afMeal();
    $('#afOut').innerHTML = '<div class="empty">ИИ считает…</div>';
    try { const content = [{type:'text', text: 'Съел: ' + t}]; const r = await AI.meal(content); previewItems(r.items.map(x => ({name:x.name, g:x.grams, kcal:x.kcal, p:x.protein, f:x.fat, c:x.carbs})), meal, true, {content}); if (r.note) $('#afOut').insertAdjacentHTML('beforeend', `<p class="note">${esc(r.note)}</p>`); }
    catch(e){ $('#afOut').innerHTML = aiErr(e); } };
}
function afPhoto(){
  $('#afBody').innerHTML = `<p class="note">Сфотографируй тарелку. ИИ определит блюда и примерный вес - это оценка, проверь граммы.</p>
    <label class="btn acc block" style="text-align:center">📷 Сфотографировать или выбрать<input type="file" accept="image/*" id="afF" hidden></label>
    <div class="field"><label>Подсказка (необязательно)</label><input id="afHint" placeholder="например: порция большая, курица жареная"></div>
    <div id="afOut" style="margin-top:10px"></div>`;
  $('#afF').onchange = async e => { const file = e.target.files[0]; if (!file) return; const meal = afMeal();
    $('#afOut').innerHTML = '<div class="empty">ИИ смотрит на фото…</div>';
    try { const b64 = await shrink(file); const hint = $('#afHint').value.trim();
      const content = [{type:'image', source:{type:'base64', media_type:'image/jpeg', data:b64}}, {type:'text', text:'Что на фото и сколько это по КБЖУ?' + (hint ? ' Подсказка: ' + hint : '')}];
      const r = await AI.meal(content);
      previewItems(r.items.map(x => ({name:x.name, g:x.grams, kcal:x.kcal, p:x.protein, f:x.fat, c:x.carbs})), meal, true, {content, open: true});
      if (r.note) $('#afOut').insertAdjacentHTML('beforeend', `<p class="note">${esc(r.note)}</p>`);
    } catch(err){ $('#afOut').innerHTML = aiErr(err); } };
}
function shrink(file){
  return new Promise((res, rej) => { const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 1024 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82).split(',')[1]); };
    img.onerror = () => rej(new Error('Не удалось открыть фото')); img.src = url; });
}

/* ---------- PLAN ---------- */
function slotsFor(meals){ return meals === 3 ? ['breakfast','lunch','dinner'] : meals === 4 ? ['breakfast','lunch','snack','dinner'] : ['breakfast','snack','lunch','snack','dinner']; }
function shareFor(meals, slot){ const base = {breakfast:.25, lunch:.3, dinner:.3}; if (slot !== 'snack') return meals === 3 ? {breakfast:.3, lunch:.35, dinner:.35}[slot] : base[slot]; return meals === 4 ? .15 : .075; }
function cookedLeft(){ const m = new Map(); for (const b of N().batches) if (b.left > 0) m.set(b.recipe, (m.get(b.recipe) || 0) + b.left); return m; }

/* что есть дома: строгие правила (соль, перец, специи и вода считаются всегда, из продуктов - только растительное масло) */
const STRICT_BASIC = new Set(['oil','olive_oil']);
// мелочи для вкуса: если на порцию их совсем немного, блюдо можно сделать и без них
const OPTIONAL = new Set(['butter','garlic','honey','sugar','soy','tomato_paste']);
const optionalIng = (r, id, g) => STRICT_BASIC.has(id) || (OPTIONAL.has(id) && g / r.serv <= 6);
const EQUIV = [['cottage0','cottage5','cottage9'],['pollock','hake'],['beef_mince','pork_mince'],['oil','olive_oil'],['yogurt','greek_yogurt'],['bread','rye_bread']];
const eqOf = id => EQUIV.find(a => a.includes(id)) || [id];
const haveG = (pan, id) => eqOf(id).reduce((a, x) => a + (pan.get(x) || 0), 0);
function takeG(pan, id, g){ for (const x of eqOf(id)){ const h = pan.get(x) || 0; const t = Math.min(h, g); if (t > 0){ pan.set(x, h - t); g -= t; } if (g <= 0) break; } }
const panMap = () => new Map(N().pantry.map(x => [x.food, x.g]));
// продукты, которые едят как есть: [порция в г, роль]
const RAW_READY = {cottage5:[200,'snack'], cottage9:[200,'snack'], cottage0:[200,'snack'], greek_yogurt:[150,'snack'], yogurt:[150,'snack'], kefir:[250,'snack'], milk:[250,'snack'],
  cheese:[40,'extra'], bread:[60,'carb'], rye_bread:[60,'carb'], lavash:[60,'carb'], banana:[120,'snack'], apple:[180,'snack'], orange:[150,'snack'], berries:[100,'snack'], dates:[40,'snack'],
  raisins:[30,'snack'], dried_apricot:[40,'snack'], walnuts:[30,'snack'], almonds:[30,'snack'], peanuts:[30,'snack'], seeds:[30,'snack'], peanut_butter:[20,'extra'], avocado:[100,'extra'],
  granola:[50,'snack'], whey:[30,'snack'], protein_bar:[60,'snack'], dark_chocolate:[20,'snack'], tuna:[120,'protein'], corn:[80,'veg'],
  tomato:[150,'veg'], cucumber:[150,'veg'], pepper:[120,'veg'], carrot:[100,'veg'], cabbage:[100,'veg']};
function rawRecipe(id){ const d = RAW_READY[id]; const f = FOOD[id]; if (!d || !d[0] || !f) return null;
  return {id: 'raw:' + id, raw: true, food: id, role: d[1], n: f.n.replace(/ \((сух|сыр)[а-яё]*\)/, ''), type: d[1] === 'protein' ? 'main' : d[1] === 'veg' || d[1] === 'carb' ? 'side' : 'snack',
    serv: 1, pg: d[0], ing: [[id, d[0]]], ps: macrosOf([[id, d[0]]]), grams: d[0], steps: ['Можно есть как есть, готовить не нужно.'], min: 0, main: [id]}; }
function rawAvailable(pan, roles){ return Object.keys(RAW_READY).map(rawRecipe).filter(r => r && (!roles || roles.includes(r.role)) && (pan.get(r.food) || 0) >= r.pg * 0.5); }
// сколько порций можно приготовить из того, что есть (0 - какого-то продукта нет)
function maxPortions(r, pan){
  if (r.raw) return (pan.get(r.food) || 0) / r.pg;
  if (!r.ing || !r.ing.length) return 0;
  let k = Infinity; for (const [id, g] of r.ing){ if (optionalIng(r, id, g) && haveG(pan, id) < g / r.serv) continue; k = Math.min(k, haveG(pan, id) / (g / r.serv)); }
  return k === Infinity ? 0 : k;
}
const fromPantry = (r, pan) => maxPortions(r, pan) >= 0.5;
// яичница, варёные яйца и т.п. тоже белок к гарниру
const eggMain = r => !!(r && r.ing && r.ps && r.ing.some(x => x[0] === 'egg') && r.ps.c*4/Math.max(1, r.ps.kcal) < 0.2 && r.ps.p*4/Math.max(1, r.ps.kcal) > 0.25);
const usesPantry = mode => mode === 'pantry' || mode === 'mix';
function newStock(){ return {left: cookedLeft(), pan: panMap()}; }
function consume(stock, id, k, mode){
  if (!id || !k) return; const r = recipeById(id); if (!r) return;
  if ((mode === 'cooked' || mode === 'mix') && (stock.left.get(id) || 0) > 0){ stock.left.set(id, Math.max(0, stock.left.get(id) - k)); return; }
  if (usesPantry(mode) && r.ing) for (const [fid, g] of r.ing){ if (!STRICT_BASIC.has(fid)) takeG(stock.pan, fid, g / r.serv * k); }
}
function consumeItem(stock, it, mode){ consume(stock, it.recipe, it.k, mode); consume(stock, it.side, it.sk, mode); consume(stock, it.ex, it.ek, mode); }

function candidatesFor(slot, mode, used, stock){
  const type = slot === 'breakfast' ? ['breakfast'] : slot === 'snack' ? ['snack','breakfast'] : ['main'];
  stock = stock || newStock(); const left = stock.left, pan = stock.pan;
  const rawRoles = slot === 'breakfast' || slot === 'snack' ? ['snack'] : ['protein'];
  if (mode === 'any') return allRecipes().filter(r => type.includes(r.type) && !used.has(r.id));
  let cooked = [];
  if (mode === 'cooked' || mode === 'mix'){
    cooked = allRecipes().filter(r => (left.get(r.id) || 0) > 0 && !isSideLike(r));
    if (!cooked.length && mode === 'cooked') cooked = allRecipes().filter(r => (left.get(r.id) || 0) > 0);
  }
  if (mode === 'cooked'){
    let c = cooked.filter(r => type.includes(r.type) && !used.has(r.id));
    if (!c.length) c = cooked.filter(r => !used.has(r.id));
    if (!c.length) c = cooked;
    return c;
  }
  // pantry и mix: только то, что реально можно приготовить или съесть из того, что есть
  const pick = ign => {
    const ok = r => ign || !used.has(r.id);
    let c = cooked.filter(r => type.includes(r.type) && ok(r));
    const lunchy = slot === 'lunch' || slot === 'dinner';
    c = c.concat(allRecipes().filter(r => type.includes(r.type) && ok(r) && !(left.get(r.id) > 0 && mode === 'mix') && fromPantry(r, pan)));
    c = c.concat(rawAvailable(pan, rawRoles).filter(ok));
    // яйца к гарниру - только если мяса, рыбы, сосисок и т.п. для этого приёма уже нет
    if (lunchy && !c.length) c = allRecipes().filter(r => eggMain(r) && ok(r) && fromPantry(r, pan));
    if (!c.length && mode === 'mix') c = cooked.filter(ok);
    return c;
  };
  let c = pick(false); if (!c.length) c = pick(true);
  return c;
}
function portionFor(r, kcal){ const k = kcal / Math.max(r.ps.kcal, 1); return Math.min(r.type === 'breakfast' || r.type === 'snack' || r.raw ? 2 : 2.5, Math.max(0.5, Math.round(k*4)/4)); }
// гарнир: блюдо с типом side или «почти только углеводы» (например, своё блюдо «Макароны»)
const SIDE_NAME = /булгур|гречк|(^|\s)рис($|\s|а)|макарон|спагет|паста($|\s)|картоф|картош|пюре|кускус|перлов|пшен|киноа|лапш|чечевиц|батат/i;
const NOT_SIDE_NAME = /(с|и)\s+(кур|мяс|говяд|свин|рыб|фарш|индей|котлет|тунц|кревет|яйц|сосис|печен|лосос|минта|хек)|по-флотски|плов|запеканк|суп|борщ|болонь/i;
const sideByName = r => SIDE_NAME.test(r.n || '') && !NOT_SIDE_NAME.test(r.n || '');
function isSideLike(r){ if (!r || !r.ps) return false; if (r.type === 'side') return true; if (r.type !== 'main') return false; const k = Math.max(1, r.ps.kcal);
  if (sideByName(r) && r.ps.p*4/k < 0.22) return true; return r.ps.p*4/k < 0.16 && r.ps.c*4/k > 0.5; }
function isStarch(r){ const k = Math.max(1, r.ps.kcal); return r.ps.c*4/k >= 0.45 || (sideByName(r) && r.ps.c*4/k >= 0.3); }
const PORT = [0.5,0.75,1,1.25,1.5,1.75,2,2.25,2.5];
function capFor(r, mode, stock){
  if ((mode === 'cooked' || mode === 'mix') && (stock.left.get(r.id) || 0) > 0) return Math.floor(stock.left.get(r.id) * 4) / 4;
  if (usesPantry(mode)) return Math.floor(maxPortions(r, stock.pan) * 4) / 4;
  return 99;
}
function makeItem(slot, r, t, meals, mode, stock){
  mode = mode || N().planOpts.mode; stock = stock || newStock();
  const target = t ? t.kcal * shareFor(meals, slot) : r.ps.kcal;
  let mainCap = capFor(r, mode, stock);
  const lightSlot = slot === 'breakfast' || slot === 'snack';
  if (mainCap < 99 && (slot === 'lunch' || slot === 'dinner') && (stock.mainLeft || 1) > 1) mainCap = Math.max(Math.min(mainCap, 0.5), Math.floor(mainCap / stock.mainLeft * 4) / 4);
  if (mainCap < 99 && lightSlot && (stock.lightLeft || 1) > 1) mainCap = Math.max(Math.min(mainCap, 0.5), Math.floor(mainCap / stock.lightLeft * 4) / 4);
  if (lightSlot && r.type === 'main') mainCap = Math.min(mainCap, 1);   // основное блюдо на перекус - не больше порции
  const usedP = stock.usedParts || new Set();
  const cap = k => mainCap < 99 ? Math.max(0.25, Math.min(k, mainCap)) : k;
  const carbShare = r.ps.c * 4 / Math.max(1, r.ps.kcal);
  let it = null;
  if ((slot === 'lunch' || slot === 'dinner') && (r.type === 'main' || eggMain(r) || r.role === 'protein') && !isSideLike(r) && carbShare < 0.35 && t){
    // белковое блюдо без гарнира: подбираем гарнир и порции обоих под норму приёма пищи
    const all = allRecipes().filter(x => x.id !== r.id && isSideLike(x) && isStarch(x));
    let pool;
    if (mode === 'cooked') pool = all.filter(x => (stock.left.get(x.id) || 0) >= 0.25);
    else if (usesPantry(mode)) pool = all.filter(x => (mode === 'mix' && (stock.left.get(x.id) || 0) >= 0.25) || fromPantry(x, stock.pan)).concat(rawAvailable(stock.pan, ['carb']));
    else { const pan = new Set(N().pantry.map(x => x.food)); const pref = all.filter(x => x.main && x.main.some(m => pan.has(m))); pool = pref.length ? pref : all; }
    let best = null;
    for (const side of pool){
      const sideCap = capFor(side, mode, stock);
      for (const k of PORT){ if (k > mainCap + 1e-9) break; if (k < 1 && mainCap >= 1) continue;
        for (const sk of PORT){ if (sk > sideCap + 1e-9) break;
          const cand = {slot, recipe: r.id, k, side: side.id, sk};
          const sc = fitScore(cand, t, meals) + Math.random() * 0.15 + (sk > k * 2 ? 0.2 : 0) + (usedP.has(side.id) ? 0.45 : 0);
          if (!best || sc < best[1]) best = [cand, sc];
        }
      }
      if (mainCap < 0.5 || sideCap < 0.5){
        const cand = {slot, recipe: r.id, k: Math.max(0.25, Math.min(1, mainCap)), side: side.id, sk: Math.max(0.25, Math.min(1, sideCap))};
        const sc = fitScore(cand, t, meals) + 0.5; if (!best || sc < best[1]) best = [cand, sc];
      }
    }
    if (best) it = best[0];
  }
  if (!it) it = {slot, recipe: r.id, k: cap(portionFor(r, target))};
  // из того, что есть дома: к обеду и ужину - овощи, к остальному - добавка, если не хватает калорий
  if (usesPantry(mode) && t){
    const tmp = {left: new Map(stock.left), pan: new Map(stock.pan)}; consumeItem(tmp, it, mode);
    const lunch = slot === 'lunch' || slot === 'dinner';
    const deficit = target - itemMacros(it).kcal;
    let ex = lunch ? rawAvailable(tmp.pan, ['veg']) : [];
    if (!ex.length && deficit > 120) ex = rawAvailable(tmp.pan, lunch ? ['carb','extra'] : ['snack','extra','carb']).filter(x => x.id !== it.recipe);
    if (ex.length){
      let best = null;
      for (const x of ex){ const xc = Math.floor(maxPortions(x, tmp.pan) * 4) / 4;
        for (const ek of [0.5, 1, 1.5, 2]){ if (ek > xc + 1e-9) break; const cand = Object.assign({}, it, {ex: x.id, ek}); const sc = fitScore(cand, t, meals) + Math.random() * 0.1 + (usedP.has(x.id) ? 0.3 : 0);
          if (!best || sc < best[1]) best = [cand, sc]; } }
      if (best && (lunch || best[1] < fitScore(it, t, meals))) it = best[0];
    }
  }
  return it;
}
function itemMacros(it){
  let m = Z();
  for (const [id, k] of [[it.recipe, it.k], [it.side, it.sk], [it.ex, it.ek]]){ const r = id && recipeById(id); if (r) m = add(m, scale(r.ps, k)); }
  return m;
}
function fitScore(it, t, meals){
  if (!t) return Math.random();
  const sh = shareFor(meals, it.slot); const m = itemMacros(it);
  return Math.abs(m.kcal - t.kcal*sh)/(t.kcal*sh) + Math.abs(m.p - t.p*sh)/(t.p*sh) + 1.3*Math.abs(m.f - t.f*sh)/(t.f*sh) + Math.abs(m.c - t.c*sh)/(t.c*sh);
}
function pickBest(slot, mode, used, t, meals, stock){
  const c = candidatesFor(slot, mode, used, stock); if (!c.length) return null;
  const scored = c.map(r => { const it = makeItem(slot, r, t, meals, mode, stock);
    const usedP = stock.usedParts || new Set();
    let bonus = mode === 'mix' && (stock.left.get(r.id) || 0) > 0 ? -0.4 : 0;   // готовое доедаем в первую очередь
    if (usedP.has(r.id)) bonus += 0.8;                                             // не повторяем то, что уже было в плане
    if (it.side) bonus -= 0.15;
    if ((slot === 'lunch' || slot === 'dinner') && r.type !== 'main') bonus += 0.5;                                                    // обед с гарниром лучше, чем без
    return [it, fitScore(it, t, meals) + bonus]; }).sort((a,b) => a[1]-b[1]);
  const top = scored.slice(0, Math.min(mode === 'any' ? 4 : 2, scored.length));
  return top[Math.floor(Math.random()*top.length)][0];
}
// что докупить, чтобы открылись новые блюда
function buyHints(pan){
  const cnt = {};
  for (const r of allRecipes()){ if (!r.ing || r.type === 'side') continue; const miss = r.ing.filter(([id, g]) => !optionalIng(r, id, g) && haveG(pan, id) < g / r.serv).map(x => x[0]);
    if (miss.length === 1) cnt[miss[0]] = (cnt[miss[0]] || 0) + 1; }
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4);
}
function generatePlan(){
  const n = N(); const t = targets(); const meals = n.planOpts.meals; const mode = n.planOpts.mode; const used = new Set(); const stock = newStock();
  const slots = slotsFor(meals); const pr = {lunch:0, dinner:1, breakfast:2, snack:3};
  const order = slots.map((sl, i) => i).sort((a, b) => pr[slots[a]] - pr[slots[b]]);   // сначала обед и ужин, потом завтрак и перекусы
  const got = [];
  for (const i of order){ const slot = slots[i];
    stock.mainLeft = order.filter(j => (slots[j] === 'lunch' || slots[j] === 'dinner') && !got.some(g => g[0] === j) && j !== -1).length;
    stock.lightLeft = order.filter(j => (slots[j] === 'breakfast' || slots[j] === 'snack') && !got.some(g => g[0] === j)).length;
    stock.usedParts = stock.usedParts || new Set();
    let it = pickBest(slot, mode, used, t, meals, stock);
    if (!it){ if (mode !== 'any') continue; it = makeItem(slot, allRecipes()[0], t, meals, mode, stock); }
    used.add(it.recipe); consumeItem(stock, it, mode);
    [it.recipe, it.side, it.ex].forEach(x => x && stock.usedParts.add(x));
    got.push([i, it]);
  }
  const items = got.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const short = mode !== 'any' && items.length < slotsFor(meals).length;
  n.plan = {date: today(), goal: n.profile.goal, mode, items, short, buy: short && usesPantry(mode) ? buyHints(panMap()) : []}; save();
}
function vPlan(){
  const n = N(); const t = targets(); const mode = n.planOpts.mode;
  let h = t ? '' : needProfileCard();
  const cl = cookedLeft();
  const cookedTxt = cl.size ? [...cl].map(([id, l]) => esc((recipeById(id)||{n:'?'}).n) + ' ' + fmtP(l) + ' порц.').join(', ') : 'пока ничего';
  const panTxt = n.pantry.length ? n.pantry.map(x => esc(FOOD[x.food].n.replace(/ \((сух|сыр)[а-яё]*\)/, '').toLowerCase())).join(', ') : 'пока ничего';
  h += `<div class="card"><div class="field"><label>Режим питания</label><select id="plGoal">${Object.entries(GOALS).map(([k,v]) => `<option value="${k}" ${k===n.profile.goal?'selected':''}>${v.n}</option>`).join('')}</select></div>
    <div class="field"><label>Приёмов пищи</label><div class="seg" id="plMeals">${[3,4,5].map(k => `<button data-v="${k}" class="${k===n.planOpts.meals?'on':''}">${k}</button>`).join('')}</div></div>
    <div class="field"><label>Из чего собирать</label><select id="plMode">${[['any','Любые блюда'],['pantry','Только из моих продуктов'],['cooked','Только из готовых блюд'],['mix','Всё, что есть дома (готовое + продукты)']].map(([k,v]) => `<option value="${k}" ${k===mode?'selected':''}>${v}</option>`).join('')}</select></div>
    ${mode === 'cooked' || mode === 'mix' ? `<p class="note" style="margin:0 0 4px">Готовые блюда: ${cookedTxt}.</p>` : ''}
    ${usesPantry(mode) ? `<p class="note" style="margin:0 0 8px">Продукты: ${panTxt}. Беру только блюда, для которых всё это есть (кроме соли, специй и масла), творог, овощи, фрукты и т.п. можно есть как есть.</p>` : ''}
    ${t ? `<div class="field"><label>Калории в день</label>${kcalStepper(t)}</div>
      <p class="note" style="margin:0 0 6px">На приём: ${slotsFor(n.planOpts.meals).map(sl => `${MEAL[sl].toLowerCase()} ~${Math.round(t.kcal * shareFor(n.planOpts.meals, sl) / 10) * 10}`).join(', ')} ккал. Белок ${t.p} г за день.</p>
      ${mealsFor(t.kcal) !== n.planOpts.meals ? `<p class="note" style="margin:0 0 10px">При ${t.kcal} ккал удобнее ${mealsFor(t.kcal)} ${mealsFor(t.kcal) === 5 ? 'приёмов' : 'приёма'} пищи. <button class="btn sm" id="plMealsFix">Сделать ${mealsFor(t.kcal)}</button></p>` : ''}` : ''}
    <button class="btn acc block" id="plGo">⚡ Составить план на день</button></div><div id="plOut"></div>`;
  NV().innerHTML = h;
  const np = $('#npOpen'); if (np) np.onclick = openProfile;
  $('#plGoal').onchange = e => { n.profile.goal = e.target.value; save(); vPlan(); };
  document.querySelectorAll('#plMeals button').forEach(b => b.onclick = () => { n.planOpts.meals = +b.dataset.v; save(); vPlan(); });
  $('#plMode').onchange = e => { n.planOpts.mode = e.target.value; n.plan = null; save(); vPlan(); if (usesPantry(e.target.value) && !n.pantry.length) G().toast('Сначала добавь продукты во вкладке «Продукты»'); };
  $('#plGo').onclick = () => { generatePlan(); drawPlan(); };
  bindStepper(NV(), vPlan);
  const mf = $('#plMealsFix'); if (mf) mf.onclick = () => { n.planOpts.meals = mealsFor(t.kcal); n.plan = null; save(); vPlan(); };
  drawPlan();
}
function partHtml(r, k, first){
  const g = r.grams ? r0(r.grams / r.serv * k) : 0;
  const amount = r.raw ? `${g} г` : `${fmtP(k)} порц.${g ? ` · ~${g} г` : ''}`;
  return `<div class="ex-name" style="margin:${first ? '2px' : '6px'} 0 2px"${r.raw ? '' : ` data-open="${r.id}"`}>${first ? '' : '+ '}${esc(r.n)}</div><div class="ex-sub">${amount}</div>`;
}
function drawPlan(){
  const n = N(); const P = n.plan; const out = $('#plOut'); if (!P || !out) return;
  const t = targets(); let sum = Z();
  let h = `<div class="h2">План на день</div>`;
  P.items.forEach((it, i) => { const r = recipeById(it.recipe); if (!r) return; const m = itemMacros(it); sum = add(sum, m);
    const sd = it.side && recipeById(it.side); const ex = it.ex && recipeById(it.ex);
    h += `<div class="card" style="margin-bottom:8px"><div class="muted small">${MEAL[it.slot]} · ${mtxt(m)}</div>
      ${partHtml(r, it.k, true)}${sd ? partHtml(sd, it.sk) : ''}${ex ? partHtml(ex, it.ek) : ''}
      <div class="row wrap" style="margin-top:8px">${r.raw ? '' : `<button class="btn sm" data-open="${r.id}">Рецепт</button>`}<button class="btn sm" data-swap="${i}">⇄ Заменить</button><button class="btn sm acc" data-ate="${i}">✓ Съел</button></div></div>`; });
  const buy = (P.buy || []).map(([id, c]) => `${esc(FOOD[id].n.replace(/ \((сух|сыр)[а-яё]*\)/, '').toLowerCase())} (+${c} ${c === 1 ? 'блюдо' : c < 5 ? 'блюда' : 'блюд'})`).join(', ');
  h += `<div class="card">${bar('Калории', sum.kcal, t && t.kcal)}${bar('Белки, г', sum.p, t && t.p)}${bar('Жиры, г', sum.f, t && t.f)}${bar('Углеводы, г', sum.c, t && t.c)}</div>
    ${P.short ? `<p class="note">${P.mode === 'cooked' ? 'Готовых блюд хватило не на все приёмы пищи. Добавь ещё готовое во вкладке «Продукты» или выбери «Всё, что есть дома».' : 'Из того, что есть дома, хватило не на все приёмы пищи.'}${buy ? ' Что докупить, чтобы вариантов стало больше: ' + buy + '.' : ''}</p>` : ''}
    ${!P.items.length ? `<p class="note">${P.mode === 'cooked' ? 'Нет готовых блюд. Добавь их во вкладке «Продукты» → «Готовое блюдо».' : 'Из этих продуктов пока нечего собрать. Добавь продукты во вкладке «Продукты».'}</p>` : ''}
    <p class="note">Меняй любое блюдо по отдельности, остальное останется. Порции подобраны под твою норму${P.mode !== 'any' ? ' и не больше, чем есть дома' : ''}.</p>
    ${planShopping(P)}`;
  out.innerHTML = h;
  out.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openRecipe(b.dataset.open));
  out.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => swapDish(+b.dataset.swap));
  out.querySelectorAll('[data-ate]').forEach(b => b.onclick = () => { const it = P.items[+b.dataset.ate];
    const logs = []; 
    for (const [id, k] of [[it.recipe, it.k], [it.side, it.sk], [it.ex, it.ek]]){ const r = id && recipeById(id); if (!r) continue;
      logs.push({name: r.n + (r.raw ? '' : (k !== 1 ? ` (${fmtP(k)} порц.)` : '')), g: r.grams ? r.grams/r.serv*k : 0, ...scale(r.ps, k)});
      const bt = n.batches.find(x => x.recipe === id && x.left > 0);
      if (bt) bt.left = Math.max(0, bt.left - k);
      else if (r.raw){ let g = r.pg * k; for (const x of eqOf(r.food)){ const p = n.pantry.find(y => y.food === x); if (!p) continue; const tk = Math.min(p.g, g); p.g -= tk; g -= tk; if (g <= 0) break; } }
    }
    pushLog(logs);
    n.batches = n.batches.filter(x => x.left > 0); n.pantry = n.pantry.filter(x => x.g > 0.5); save();
    G().toast('Записано в дневник'); });
}
function planShopping(P){
  const done = cookedLeft();
  const need = {}; for (const it of P.items){ for (const [rid, k] of [[it.recipe, it.k], [it.side, it.sk], [it.ex, it.ek]]){ const r = rid && recipeById(rid); if (!r || !r.ing || done.has(rid)) continue; for (const [id, g] of r.ing) need[id] = (need[id]||0) + g / r.serv * k; } }
  const pan = panMap();
  const miss = Object.entries(need).filter(([id, g]) => !STRICT_BASIC.has(id) && !BASIC.has(id) && haveG(pan, id) < g - 0.5);
  if (!miss.length) return Object.keys(need).length ? '<p class="note">Все продукты для плана есть в твоём списке.</p>' : '';
  return `<details><summary>Чего не хватает (${miss.length})</summary><ol>${miss.map(([id, g]) => `<li>${esc(FOOD[id].n)} - ${r0(g - haveG(pan, id))} г</li>`).join('')}</ol></details>`;
}
function stockExcept(P, i, mode){ const s = newStock(); P.items.forEach((x, j) => { if (j !== i) consumeItem(s, x, mode); }); return s; }
function swapDish(i){
  const n = N(); const P = n.plan; const it = P.items[i]; const t = targets(); const mode = n.planOpts.mode;
  const used = new Set(P.items.map(x => x.recipe)); const stock = stockExcept(P, i, mode);
  const cand = candidatesFor(it.slot, mode, used, stock).filter((r, k, a) => a.findIndex(x => x.id === r.id) === k)
    .map(r => [r, makeItem(it.slot, r, t, n.planOpts.meals, mode, stock)]).sort((a,b) => fitScore(a[1], t, n.planOpts.meals) - fitScore(b[1], t, n.planOpts.meals));
  const nm = id => esc(((recipeById(id) || {}).n || '').toLowerCase());
  G().openSheet(`<h3>Заменить: ${MEAL[it.slot].toLowerCase()}</h3>${cand.length ? '<button class="btn acc block" id="swRand">🎲 Случайное блюдо</button>' : '<p class="note">Из того, что есть дома, других вариантов нет.</p>'}
    <div style="margin-top:10px">${cand.map(([r, mi]) => `<div class="ex" data-pick="${r.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}${mi.side ? ' + ' + nm(mi.side) : ''}${mi.ex ? ' + ' + nm(mi.ex) : ''}</div><div class="ex-sub">${mtxt(itemMacros(mi))}</div></div><button class="btn sm acc">Выбрать</button></div>`).join('')}</div>`);
  const pick = id => { const c = cand.find(x => x[0].id === id); P.items[i] = c[1]; save(); G().closeSheet(); drawPlan(); G().toast('Блюдо заменено'); };
  const rb = $('#swRand'); if (rb) rb.onclick = () => pick(cand[Math.floor(Math.random()*cand.length)][0].id);
  document.querySelectorAll('[data-pick]').forEach(el => el.onclick = () => pick(el.dataset.pick));
}

/* ---------- RECIPE SHEET ---------- */
function openRecipe(id){
  const r = recipeById(id); if (!r) return; const n = N();
  let serv = r.serv;
  const draw = () => {
    const k = serv / r.serv;
    const cov = r.ing ? coverage(r) : null;
    G().openSheet(`<h3>${esc(r.n)}</h3><div class="muted small">${TYPE[r.type] || ''}${r.min ? ` · ${r.min} мин` : ''}${r.my ? ' · мой рецепт' : ''}</div>
      <div class="cue">1 порция${r.grams ? ` (~${r0(r.grams / r.serv)} г)` : ''}: ${mtxt(r.ps)}</div>
      ${r.ing ? `<div class="row" style="justify-content:space-between;margin:10px 0"><b>Продукты</b><div class="row"><button class="icon-btn" id="sMinus">−</button><span style="min-width:70px;text-align:center">${serv} порц.</span><button class="icon-btn" id="sPlus">＋</button></div></div>
      <div class="card">${r.ing.map(([fid, g]) => { const have = n.pantry.some(x => x.food === fid); return `<div class="row" style="justify-content:space-between;padding:3px 0"><span>${have || BASIC.has(fid) ? '✅' : '▫️'} ${esc(FOOD[fid].n)}</span><span class="muted">${r0(g*k)} г</span></div>`; }).join('')}
      <p class="note" style="margin:6px 0 0">Соль и специи - по вкусу.${cov && cov.missing.length ? ` Не хватает: ${cov.missing.map(m => FOOD[m].n.toLowerCase()).join(', ')}.` : ''}</p></div>` :
      `<div class="card">${(r.ingText || []).map(x => `<div>• ${esc(x)}</div>`).join('')}</div>`}
      <div class="h2">Как готовить</div><ol style="padding-left:20px;line-height:1.5">${r.steps.map(s => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ol>
      <div class="row wrap"><button class="btn acc" id="rCooked">🍳 Приготовил</button><button class="btn" id="rLog">＋ В дневник</button>${r.my ? '<button class="btn danger" id="rDel">Удалить</button>' : ''}</div>`);
    const mi = $('#sMinus'); if (mi) { mi.onclick = () => { if (serv > 1){ serv--; draw(); } }; $('#sPlus').onclick = () => { serv++; draw(); }; }
    $('#rCooked').onclick = () => cooked(r, serv);
    $('#rLog').onclick = () => { G().closeSheet(); setTimeout(() => { openAddFood('recipe'); setTimeout(() => askPortions(r, null), 50); }, 260); };
    const del = $('#rDel'); if (del) del.onclick = () => { if (!confirm('Удалить рецепт?')) return; n.myRecipes = n.myRecipes.filter(x => x.id !== r.id); save(); G().closeSheet(); rerender(); };
  };
  draw();
}
function cooked(r, serv){
  const n = N(); const k = serv / r.serv;
  n.batches.push({id: G().uid(), recipe: r.id, left: serv, date: today()});
  let used = [];
  if (r.ing) for (const [fid, g] of r.ing){ const p = n.pantry.find(x => x.food === fid); if (p){ p.g = Math.max(0, p.g - g*k); used.push(FOOD[fid].n.toLowerCase()); } }
  n.pantry = n.pantry.filter(x => x.g > 0);
  save(); G().closeSheet(); rerender();
  G().toast(`Готово: ${serv} порц. в «Приготовлено»` + (used.length ? ', продукты списаны' : ''));
}

/* ---------- PANTRY ---------- */
function vPantry(){
  const n = N();
  let h = `<p class="note" style="margin:0 2px 8px">Запиши, что есть дома: сырые продукты и уже готовые блюда. По ним я подберу рецепты и соберу план.</p>
    <div class="row"><button class="btn acc block" id="pAdd">＋ Сырой продукт</button><button class="btn acc block" id="pCooked">＋ Готовое блюдо</button></div>`;
  if (n.pantry.length){
    h += `<div class="list-sep">Есть дома</div><p class="note" style="margin:0 2px 4px">Нажми на продукт, чтобы увидеть, что из него приготовить.</p>` + n.pantry.map((x, i) => `<div class="ex"><div class="ex-main" data-pr="${x.food}"><div class="ex-name">${esc(FOOD[x.food].n)}</div><div class="ex-sub">${r0(x.g)} г · рецепты ›</div></div>
      <button class="icon-btn" data-pe="${i}" aria-label="Изменить">✎</button><button class="icon-btn" data-pd="${i}" aria-label="Удалить">✕</button></div>`).join('');
    h += `<div class="row" style="margin-top:10px"><button class="btn block" id="pWhat">🍳 Что приготовить</button><button class="btn block" id="pAI">✨ Рецепты от ИИ</button></div>`;
  } else h += `<div class="empty">Пока пусто. Сырое: куриное филе 500 г, рис 1 кг. Готовое: плов 3 порции, котлеты 4 порции.</div>`;
  const b = n.batches.filter(x => x.left > 0);
  if (b.length){
    h += `<div class="list-sep">Готовые блюда дома</div>` + b.map(x => { const r = recipeById(x.recipe); return r ? `<div class="ex"><div class="ex-main" data-open="${r.id}"><div class="ex-name">${esc(r.n)}</div><div class="ex-sub">${fmtP(x.left)} порц. · 1 порция ${mtxt(r.ps)}</div></div>
      <button class="icon-btn" data-be="${x.id}" aria-label="Изменить">✎</button><button class="icon-btn" data-bd="${x.id}" aria-label="Убрать">✕</button></div>` : ''; }).join('');
  }
  NV().innerHTML = h;
  $('#pAdd').onclick = addPantry;
  $('#pCooked').onclick = addCooked;
  NV().querySelectorAll('[data-be]').forEach(el => el.onclick = () => editBatch(el.dataset.be));
  NV().querySelectorAll('[data-pd]').forEach(el => el.onclick = () => { n.pantry.splice(+el.dataset.pd, 1); save(); vPantry(); });
  NV().querySelectorAll('[data-pe]').forEach(el => el.onclick = () => editPantry(+el.dataset.pe));
  NV().querySelectorAll('[data-bd]').forEach(el => el.onclick = () => { n.batches = n.batches.filter(x => x.id !== el.dataset.bd); save(); vPantry(); });
  NV().querySelectorAll('[data-open]').forEach(el => el.onclick = () => openRecipe(el.dataset.open));
  const w = $('#pWhat'); if (w) w.onclick = () => { n.sub = 'recipes'; recFilter = 'pantry'; recProd = ''; recQ = ''; save(); window.renderNutrition(); };
  NV().querySelectorAll('[data-pr]').forEach(el => el.onclick = () => { n.sub = 'recipes'; recFilter = 'pantry'; recProd = el.dataset.pr; recQ = ''; save(); window.renderNutrition(); });
  const ai = $('#pAI'); if (ai) ai.onclick = () => aiRecipes();
}
function addPantry(){
  G().openSheet(`<h3>Добавить продукт</h3><button class="btn acc block" id="paPhoto" style="margin-bottom:10px">📷 По фото (одно или несколько)</button><input class="search" id="paQ" placeholder="Курица, гречка, яйца…"><div id="paList"></div>
    <details><summary>Добавить списком</summary><div class="field"><label>Например: курица 500 г, рис 1 кг, яйца 10 шт</label><textarea id="paT" style="height:90px"></textarea></div><button class="btn acc block" id="paTxt">Добавить</button></details>`);
  const draw = () => { $('#paList').innerHTML = foodSearch($('#paQ').value).filter(f => f.cat !== 'ready').map(f => `<div class="ex" data-f="${f.id}"><div class="ex-main"><div class="ex-name">${esc(f.n)}</div></div><button class="icon-btn">＋</button></div>`).join('');
    document.querySelectorAll('#paList [data-f]').forEach(el => el.onclick = () => pantryGrams(FOOD[el.dataset.f])); };
  $('#paQ').oninput = draw; draw();
  $('#paPhoto').onclick = pantryPhoto;
  $('#paTxt').onclick = () => { const items = parseLocal($('#paT').value).filter(i => !i.unknown); const n = N();
    for (const i of items){ const f = FOODS.find(x => x.n === i.name); const ex = n.pantry.find(x => x.food === f.id); if (ex) ex.g += i.g; else n.pantry.push({food: f.id, g: i.g}); }
    save(); G().closeSheet(); vPantry(); G().toast(items.length ? `Добавлено: ${items.length}` : 'Не узнал продукты, добавь через поиск'); };
}
function pantryGrams(f, idx){
  const n = N(); const cur = idx != null ? n.pantry[idx].g : (f.unit ? f.unit*10 : 500);
  G().openSheet(`<h3>${esc(f.n)}</h3><div class="field"><label>Сколько есть, грамм</label><input id="pgG" inputmode="decimal" value="${r0(cur)}"></div>
    ${f.unit ? `<p class="note">1 шт ≈ ${f.unit} г. ${[6,10,20].map(k => `<button class="btn sm" data-u="${k}">${k} шт</button>`).join(' ')}</p>` : `<div class="row wrap">${[250,500,1000,2000].map(g => `<button class="btn sm ghost" data-gg="${g}">${g >= 1000 ? g/1000 + ' кг' : g + ' г'}</button>`).join('')}</div>`}
    <button class="btn acc block" id="pgSave" style="margin-top:10px">Сохранить</button>`);
  document.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { $('#pgG').value = b.dataset.u * f.unit; });
  document.querySelectorAll('[data-gg]').forEach(b => b.onclick = () => { $('#pgG').value = b.dataset.gg; });
  $('#pgSave').onclick = () => { const g = parseFloat($('#pgG').value.replace(',', '.')) || 0;
    if (idx != null) n.pantry[idx].g = g; else { const ex = n.pantry.find(x => x.food === f.id); if (ex) ex.g += g; else n.pantry.push({food: f.id, g}); }
    n.pantry = n.pantry.filter(x => x.g > 0); save(); G().closeSheet(); if (N().sub === 'pantry') vPantry(); G().toast('Сохранено'); };
}
function pantryPhoto(){
  G().openSheet(`<h3>Продукты по фото</h3>
    <p class="note">Сфотографируй продукты: холодильник, полку, пакеты из магазина. Можно выбрать сразу несколько фото (до 6). ИИ найдёт продукты и примерный вес, а ты проверишь список перед добавлением.</p>
    <label class="btn acc block" style="text-align:center">📷 Сфотографировать или выбрать<input type="file" accept="image/*" multiple id="ppF" hidden></label>
    <div class="field"><label>Подсказка (необязательно)</label><input id="ppHint" placeholder="например: курица 1 кг, рис пачка 900 г"></div>
    <div id="ppOut" style="margin-top:10px"></div>`);
  $('#ppF').onchange = async e => {
    const files = Array.from(e.target.files || []).slice(0, 6); if (!files.length) return;
    $('#ppOut').innerHTML = `<div class="empty">ИИ смотрит на ${files.length > 1 ? files.length + ' фото' : 'фото'}…</div>`;
    try {
      const imgs = []; for (const f of files) imgs.push(await shrink(f));
      const hint = $('#ppHint').value.trim();
      const content = imgs.map(b64 => ({type:'image', source:{type:'base64', media_type:'image/jpeg', data:b64}}));
      content.push({type:'text', text: 'Какие продукты на фото и сколько их примерно в граммах?' + (hint ? ' Подсказка: ' + hint : '')});
      const r = await AI.pantry(content);
      pantryReview(r.items || [], r.note || '');
    } catch(err){ $('#ppOut').innerHTML = aiErr(err); }
  };
}
function pantryReview(items, note){
  const raw = FOODS.filter(f => f.cat !== 'ready').slice().sort((a, b) => a.n.localeCompare(b.n, 'ru'));
  const opts = sel => `<option value="">- нет в базе, пропустить -</option>` + raw.map(f => `<option value="${f.id}"${f.id === sel ? ' selected' : ''}>${esc(f.n)}</option>`).join('');
  const rows = items.map((it, i) => { const ok = it.food_id && FOOD[it.food_id] && FOOD[it.food_id].cat !== 'ready'; return `<div class="card" style="margin-bottom:6px;padding:10px">
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pc="${i}" ${ok ? 'checked' : ''}><b>${esc(it.name)}</b></label>
      <div class="row" style="margin-top:6px;gap:6px"><select data-ps="${i}" style="flex:1;min-width:0;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text);font-size:15px">${opts(ok ? it.food_id : '')}</select>
      <input data-pg="${i}" type="number" inputmode="decimal" value="${r0(it.grams || 0)}" style="width:80px;flex:none;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text);font-size:15px"> <span class="muted small" style="align-self:center">г</span></div></div>`; }).join('');
  $('#ppOut').innerHTML = items.length ? `<div class="list-sep">Нашёл ${items.length}. Проверь вес и что выбрано правильно</div>${rows}
      ${note ? `<p class="note">${esc(note)}</p>` : ''}<button class="btn acc block" id="ppAdd">Добавить отмеченные</button>`
    : `<div class="empty">Продуктов на фото не нашёл. Попробуй снять ближе или при лучшем свете.</div>`;
  document.querySelectorAll('#ppOut [data-ps]').forEach(el => el.onchange = () => { const c = document.querySelector(`[data-pc="${el.dataset.ps}"]`); c.checked = !!el.value; });
  const btn = $('#ppAdd'); if (!btn) return;
  btn.onclick = () => { const n = N(); let k = 0;
    items.forEach((_, i) => { if (!document.querySelector(`[data-pc="${i}"]`).checked) return;
      const id = document.querySelector(`[data-ps="${i}"]`).value; const g = parseFloat(String(document.querySelector(`[data-pg="${i}"]`).value).replace(',', '.')) || 0;
      if (!id || !FOOD[id] || g <= 0) return; const ex = n.pantry.find(x => x.food === id); if (ex) ex.g += g; else n.pantry.push({food: id, g}); k++; });
    save(); G().closeSheet(); vPantry(); G().toast(k ? `Добавлено продуктов: ${k}` : 'Ничего не отмечено'); };
}
function addCooked(){
  G().openSheet(`<h3>Готовое блюдо дома</h3><p class="note">Выбери блюдо, которое уже приготовлено, и сколько его осталось. Если твоего блюда нет в списке, добавь своё внизу.</p>
    <input class="search" id="acQ" placeholder="Плов, котлеты, гречка…"><div id="acList"></div>
    <details><summary>Своё блюдо</summary>
      <div class="field"><label>Название</label><input id="cdN" placeholder="Например: рагу с курицей"></div>
      <div class="field"><label>Вес одной порции, г</label><input id="cdG" inputmode="decimal" value="300"></div>
      <p class="note">КБЖУ на одну порцию (если не знаешь, примерно; можно посчитать через ИИ в дневнике):</p>
      <div class="row"><div class="field" style="flex:1"><label>Ккал</label><input id="cdK" inputmode="decimal"></div><div class="field" style="flex:1"><label>Белки</label><input id="cdP" inputmode="decimal"></div></div>
      <div class="row"><div class="field" style="flex:1"><label>Жиры</label><input id="cdF" inputmode="decimal"></div><div class="field" style="flex:1"><label>Углеводы</label><input id="cdC" inputmode="decimal"></div></div>
      <div class="field"><label>Это</label><select id="cdT"><option value="main">Основное блюдо</option><option value="side">Гарнир</option><option value="breakfast">Завтрак</option><option value="snack">Перекус</option></select></div>
      <div class="field"><label>Сколько порций есть</label><input id="cdL" inputmode="decimal" value="3"></div>
      <button class="btn acc block" id="cdAdd">Добавить</button></details>`);
  const draw = () => { const q = $('#acQ').value.trim().toLowerCase();
    $('#acList').innerHTML = allRecipes().filter(r => !q || r.n.toLowerCase().includes(q)).slice(0, 60).map(r => `<div class="ex" data-ac="${r.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}</div><div class="ex-sub">${TYPE[r.type] || ''}${r.grams ? ` · порция ~${r0(r.grams / r.serv)} г` : ''}</div></div><button class="icon-btn">＋</button></div>`).join('');
    document.querySelectorAll('#acList [data-ac]').forEach(el => el.onclick = () => batchAmount(recipeById(el.dataset.ac))); };
  $('#acQ').oninput = draw; draw();
  $('#cdAdd').onclick = () => { const n = N(); const v = id => parseFloat(($(id).value || '0').replace(',', '.')) || 0;
    const name = $('#cdN').value.trim(); if (!name || !v('#cdK')) { G().toast('Нужны название и калории'); return; }
    const id = 'my_' + G().uid();
    n.myRecipes.push({id, n: name, type: $('#cdT').value, serv: 1, ingText: [], steps: ['Уже приготовлено.'], min: 0, ps: {kcal: v('#cdK'), p: v('#cdP'), f: v('#cdF'), c: v('#cdC')}, grams: v('#cdG') || 0});
    n.batches.push({id: G().uid(), recipe: id, left: v('#cdL') || 1, date: today()});
    save(); G().closeSheet(); vPantry(); G().toast('Готовое блюдо добавлено'); };
}
function batchAmount(r, batch){
  const per = r.grams ? r0(r.grams / r.serv) : 0;
  G().openSheet(`<h3>${esc(r.n)}</h3><p class="note">1 порция${per ? ` ≈ ${per} г` : ''}: ${mtxt(r.ps)}</p>
    <div class="field"><label>Сколько порций есть</label><input id="baL" inputmode="decimal" value="${batch ? fmtP(batch.left) : r.serv}"></div>
    ${per ? `<div class="field"><label>или сколько грамм всего</label><input id="baG" inputmode="decimal" placeholder="например 900"></div>` : ''}
    <div class="row wrap">${[1,2,3,4,6].map(k => `<button class="btn sm ghost" data-bl="${k}">${k} порц.</button>`).join('')}</div>
    <button class="btn acc block" id="baSave" style="margin-top:10px">Сохранить</button>`);
  document.querySelectorAll('[data-bl]').forEach(b => b.onclick = () => { $('#baL').value = b.dataset.bl; const g = $('#baG'); if (g) g.value = ''; });
  $('#baSave').onclick = () => { const n = N(); const gEl = $('#baG'); const g = gEl ? parseFloat((gEl.value || '').replace(',', '.')) : 0;
    let left = g && per ? g / per : parseFloat(($('#baL').value || '0').replace(',', '.'));
    left = Math.round((left || 0) * 4) / 4;
    if (batch){ batch.left = left; if (left <= 0) n.batches = n.batches.filter(x => x !== batch); }
    else if (left > 0) n.batches.push({id: G().uid(), recipe: r.id, left, date: today()});
    save(); G().closeSheet(); if (N().sub === 'pantry') vPantry(); G().toast('Сохранено'); };
}
function editBatch(id){ const b = N().batches.find(x => x.id === id); if (b) batchAmount(recipeById(b.recipe), b); }
function editPantry(i){ pantryGrams(FOOD[N().pantry[i].food], i); }

/* ---------- RECIPES ---------- */
let recFilter = 'all', recQ = '', recProd = '';
function vRecipes(){
  const n = N();
  let h = `<input class="search" id="rcQ" placeholder="Поиск: курица, гречка, завтрак…" value="${esc(recQ)}">
    <div class="chips">${[['all','Все'],['pantry','Из моих продуктов'],['breakfast','Завтраки'],['main','Основные'],['snack','Перекусы'],['side','Гарниры'],['my','Мои']].map(([k,v]) => `<button class="chip ${k===recFilter?'on':''}" data-rf="${k}">${v}</button>`).join('')}</div>
    <div id="rcList"></div><button class="btn block" id="rcAI" style="margin-top:8px">✨ Придумать рецепты через ИИ</button>`;
  NV().innerHTML = h;
  document.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { recFilter = b.dataset.rf; vRecipes(); });
  $('#rcQ').oninput = e => { recQ = e.target.value; drawRec(); };
  $('#rcAI').onclick = () => aiRecipes(recFilter === 'pantry' ? recProd : '');
  drawRec();
}
function drawRec(){
  const n = N(); const q = recQ.trim().toLowerCase();
  let list = allRecipes().filter(r => !q || r.n.toLowerCase().includes(q) || (r.ing || []).some(([id]) => FOOD[id].n.toLowerCase().includes(q) || FOOD[id].al.some(a => a.includes(q))));
  if (['breakfast','main','snack','side'].includes(recFilter)) list = list.filter(r => r.type === recFilter);
  if (recFilter === 'my') list = list.filter(r => r.my);
  if (recFilter === 'pantry'){
    if (!n.pantry.length){ $('#rcList').innerHTML = '<div class="empty">Добавь продукты во вкладке «Продукты», и я покажу, что из них приготовить.</div>'; return; }
    drawPantryRec(list); return;
  }
  let withCov = list.map(r => [r, r.ing && n.pantry.length ? coverage(r) : null]);
  $('#rcList').innerHTML = withCov.map(([r, c]) => `<div class="ex" data-open="${r.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}</div>
      <div class="ex-sub">${TYPE[r.type] || ''} · порция ${mtxt(r.ps)}${c ? ` · есть ${r0(c.k*100)}%${c.missing.length ? ', нет: ' + c.missing.slice(0,2).map(m => FOOD[m].n.toLowerCase()).join(', ') : ''}` : ''}</div></div></div>`).join('') || '<div class="empty">Ничего не нашлось.</div>';
  document.querySelectorAll('#rcList [data-open]').forEach(el => el.onclick = () => openRecipe(el.dataset.open));
}

// «Что приготовить»: выбор конкретного продукта, сначала то, что можно сделать сейчас
const shortName = id => FOOD[id].n.replace(/ \((сух|сыр)[а-яё]*\)/, '');
function drawPantryRec(list){
  const n = N(); const pan = panMap();
  const hasIng = (r, id) => !!r.ing && r.ing.some(([x]) => eqOf(id).includes(x));
  const prods = [...new Set(n.pantry.map(x => x.food))].filter(id => FOOD[id]);
  const real = list.filter(r => r.ing && r.ing.length);
  const usesMine = r => r.ing.some(([x, g]) => !optionalIng(r, x, g) && haveG(pan, x) > 0);
  if (recProd && !prods.includes(recProd)) recProd = '';
  const pool = recProd ? real.filter(r => hasIng(r, recProd)) : real.filter(usesMine);
  const missOf = r => r.ing.filter(([x, g]) => !optionalIng(r, x, g) && haveG(pan, x) < g / r.serv * 0.5).map(x => x[0]);
  const mineCount = r => r.ing.filter(([x, g]) => !optionalIng(r, x, g) && haveG(pan, x) > 0).length;
  const can = pool.filter(r => maxPortions(r, pan) >= 0.5).sort((a, b) => mineCount(b) - mineCount(a));
  const near = pool.filter(r => maxPortions(r, pan) < 0.5).map(r => [r, missOf(r)]).filter(([, m]) => m.length && m.length <= 2).sort((a, b) => a[1].length - b[1].length);
  const cnt = id => real.filter(r => hasIng(r, id) && maxPortions(r, pan) >= 0.5).length;
  const row = (r, miss) => `<div class="ex" data-open="${r.id}"><div class="ex-main"><div class="ex-name">${esc(r.n)}</div>
      <div class="ex-sub">${TYPE[r.type] || ''} · ${r.min ? r.min + ' мин · ' : ''}порция ${mtxt(r.ps)}${miss ? ` · докупить: ${esc(miss.map(m => shortName(m).toLowerCase()).join(', '))}` : ''}</div></div></div>`;
  let h = `<div class="note" style="margin:2px 2px 6px">Выбери продукт, чтобы увидеть рецепты только с ним.</div>
    <div class="chips" style="flex-wrap:wrap">${`<button class="chip ${!recProd ? 'on' : ''}" data-rp="">Все мои</button>`}${prods.map(id => `<button class="chip ${recProd === id ? 'on' : ''}" data-rp="${id}">${esc(shortName(id))} · ${cnt(id)}</button>`).join('')}</div>`;
  h += `<div class="list-sep">Можно приготовить сейчас · ${can.length}</div>` + (can.length ? can.map(r => row(r)).join('') : `<div class="empty">${recProd ? 'Из того, что есть, с этим продуктом пока ничего не выходит.' : 'Пока ничего не выходит целиком из твоих продуктов.'}</div>`);
  if (near.length) h += `<div class="list-sep">Не хватает 1-2 продуктов · ${near.length}</div>` + near.map(([r, m]) => row(r, m)).join('');
  if (recProd) h += `<button class="btn acc block" id="rcAIp" style="margin-top:10px">✨ Рецепты от ИИ: ${esc(shortName(recProd).toLowerCase())}</button>`;
  $('#rcList').innerHTML = h;
  const ap = $('#rcAIp'); if (ap) ap.onclick = () => aiRecipes(recProd);
  document.querySelectorAll('#rcList [data-rp]').forEach(b => b.onclick = () => { recProd = b.dataset.rp; drawRec(); });
  document.querySelectorAll('#rcList [data-open]').forEach(el => el.onclick = () => openRecipe(el.dataset.open));
}

/* ---------- WEIGHT ---------- */
function vWeight(){
  const n = N(); const p = n.profile; const W = n.weights.slice().sort((a,b) => a.d.localeCompare(b.d));
  let h = `<div class="card"><div class="row"><input id="wKg" inputmode="decimal" placeholder="Вес, кг" style="flex:1;min-width:0;padding:11px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:16px">
    <input id="wD" type="date" value="${today()}" style="width:150px;flex:none;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:15px"></div>
    <button class="btn acc block" id="wAdd" style="margin-top:8px">Записать вес</button><p class="note" style="margin:8px 0 0">Взвешивайся раз в неделю, утром натощак.</p></div>`;
  h += `<div class="card" style="margin-top:10px">${weightChart(W, p)}</div>`;
  if (W.length){
    const first = W[0], last = W[W.length-1];
    const days = Math.max(1, (new Date(last.d) - new Date(first.d)) / 864e5);
    const rate = W.length > 1 ? (last.kg - first.kg) / days * 7 : 0;
    const left = (parseFloat(p.goalWeight) || 75) - last.kg;
    const weeksLeft = Math.max(0.1, (new Date(p.goalDate) - new Date(last.d)) / 864e5 / 7);
    const need = left / weeksLeft;
    h += `<div class="card" style="margin-top:10px">
      <div class="row" style="justify-content:space-between"><span>Сейчас</span><b>${last.kg} кг</b></div>
      <div class="row" style="justify-content:space-between"><span>Изменение с ${esc(first.d)}</span><b>${(last.kg-first.kg>0?'+':'')}${(last.kg-first.kg).toFixed(1)} кг</b></div>
      ${W.length > 1 ? `<div class="row" style="justify-content:space-between"><span>Темп</span><b>${rate>0?'+':''}${rate.toFixed(2)} кг/нед</b></div>` : ''}
      <div class="row" style="justify-content:space-between"><span>До цели ${esc(p.goalWeight)} кг</span><b>${left.toFixed(1)} кг · нужно ${need.toFixed(2)} кг/нед</b></div>
      ${W.length > 1 ? `<p class="note" style="margin:8px 0 0">${rate >= need*0.9 ? 'Идёшь в графике.' : 'Пока медленнее графика: можно добавить 200–300 ккал в день, например перекус или гейнер-коктейль.'}</p>` : ''}</div>`;
    h += `<div class="list-sep">Записи</div>` + W.slice().reverse().map(w => `<div class="ex"><div class="ex-main"><div class="ex-name">${w.kg} кг</div><div class="ex-sub">${esc(w.d)}</div></div><button class="icon-btn" data-wd="${w.d}">✕</button></div>`).join('');
  }
  NV().innerHTML = h;
  $('#wAdd').onclick = () => { const kg = parseFloat($('#wKg').value.replace(',', '.')); const d = $('#wD').value || today(); if (!kg) return;
    n.weights = n.weights.filter(w => w.d !== d); n.weights.push({d, kg}); if (d >= (W.length ? W[W.length-1].d : '')) n.profile.weight = kg; save(); vWeight(); G().toast('Вес записан'); };
  NV().querySelectorAll('[data-wd]').forEach(b => b.onclick = () => { n.weights = n.weights.filter(w => w.d !== b.dataset.wd); save(); vWeight(); });
}
function weightChart(W, p){
  const goal = parseFloat(p.goalWeight) || 75; const gd = new Date(p.goalDate);
  const startD = W.length ? new Date(W[0].d) : new Date(); const startKg = W.length ? W[0].kg : (parseFloat(p.weight) || 56);
  const endD = new Date(Math.max(gd, W.length ? new Date(W[W.length-1].d) : gd));
  const minKg = Math.floor(Math.min(startKg, goal, ...W.map(w => w.kg)) - 1), maxKg = Math.ceil(Math.max(startKg, goal, ...W.map(w => w.kg)) + 1);
  const Wd = 340, Hd = 190, pl = 34, pr = 10, pt = 10, pb = 24;
  const x = d => pl + (Wd-pl-pr) * ((d - startD) / Math.max(1, endD - startD));
  const y = kg => pt + (Hd-pt-pb) * (1 - (kg - minKg) / Math.max(1, maxKg - minKg));
  let s = `<svg viewBox="0 0 ${Wd} ${Hd}" width="100%" style="display:block">`;
  for (let k = minKg; k <= maxKg; k += Math.max(1, Math.round((maxKg-minKg)/5))) s += `<line x1="${pl}" x2="${Wd-pr}" y1="${y(k)}" y2="${y(k)}" stroke="var(--line)"/><text x="${pl-6}" y="${y(k)+4}" font-size="10" text-anchor="end" fill="var(--muted)">${k}</text>`;
  s += `<line x1="${x(startD)}" y1="${y(startKg)}" x2="${x(gd)}" y2="${y(goal)}" stroke="var(--acc2)" stroke-dasharray="5 4" stroke-width="2"/>`;
  s += `<text x="${Math.min(x(gd), Wd-pr)}" y="${y(goal)-6}" font-size="10" text-anchor="end" fill="var(--acc2)">цель ${goal} кг</text>`;
  if (W.length){ s += `<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${W.map(w => `${x(new Date(w.d))},${y(w.kg)}`).join(' ')}"/>`;
    s += W.map(w => `<circle cx="${x(new Date(w.d))}" cy="${y(w.kg)}" r="3.5" fill="var(--acc)"/>`).join(''); }
  s += `<text x="${pl}" y="${Hd-6}" font-size="10" fill="var(--muted)">${startD.toLocaleDateString('ru', {day:'numeric', month:'short'})}</text>
    <text x="${Wd-pr}" y="${Hd-6}" font-size="10" text-anchor="end" fill="var(--muted)">${gd.toLocaleDateString('ru', {day:'numeric', month:'short', year:'numeric'})}</text></svg>`;
  return (W.length ? '' : '<p class="note" style="margin:0 0 6px">Запиши первый вес, и тут появится твоя линия. Пунктир - путь до цели.</p>') + s;
}

/* ---------- PROFILE ---------- */
function openProfile(){
  const n = N(); const p = n.profile; const t = targets();
  G().openSheet(`<h3>Профиль и цели</h3>
    <div class="row"><div class="field" style="flex:1"><label>Пол</label><select id="prSex"><option value="m" ${p.sex==='m'?'selected':''}>Мужской</option><option value="f" ${p.sex==='f'?'selected':''}>Женский</option></select></div>
      <div class="field" style="flex:1"><label>Возраст</label><input id="prAge" inputmode="numeric" value="${esc(p.age)}" placeholder="лет"></div></div>
    <div class="row"><div class="field" style="flex:1"><label>Рост, см</label><input id="prH" inputmode="decimal" value="${esc(p.height)}"></div>
      <div class="field" style="flex:1"><label>Вес, кг</label><input id="prW" inputmode="decimal" value="${esc(p.weight)}"></div></div>
    <div class="row"><div class="field" style="flex:1"><label>Цель, кг</label><input id="prGW" inputmode="decimal" value="${esc(p.goalWeight)}"></div>
      <div class="field" style="flex:1"><label>К дате</label><input id="prGD" type="date" value="${esc(p.goalDate)}"></div></div>
    <div class="field"><label>Активность</label><select id="prAct">${ACT.map(([v,t]) => `<option value="${v}" ${+p.act===v?'selected':''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label>Режим питания</label><select id="prGoal">${Object.entries(GOALS).map(([k,v]) => `<option value="${k}" ${k===p.goal?'selected':''}>${v.n}</option>`).join('')}</select></div>
    ${t ? `<div class="cue">${goalText(t) || `Норма по режиму: <b>${t.rec} ккал</b>. Поддержание - около ${t.maint} ккал. Укажи цель в кг, чтобы посчитать под неё.`}</div>
      <div class="h2" style="margin-top:10px">Моя норма</div>${kcalStepper(t)}
      <p class="note">Белок ${t.p} г, жиры ${t.f} г, углеводы ${t.c} г. План на день подстраивается под эту норму.</p>` : '<p class="note">Заполни возраст, рост и вес, и я посчитаю норму.</p>'}
    <button class="btn acc block" id="prSave">Сохранить</button>
    <div class="h2">ИИ-помощник</div>
    <p class="note">ИИ считает еду по фото и тексту, придумывает рецепты и отвечает в чате. Нужен API-ключ. Ключ хранится только в этом браузере на телефоне, запросы идут напрямую в сервис.</p>
    <div class="seg" id="aiProv" style="margin:8px 0"><button data-v="gemini" class="${n.ai.provider !== 'anthropic' ? 'on' : ''}">Google Gemini</button><button data-v="anthropic" class="${n.ai.provider === 'anthropic' ? 'on' : ''}">Anthropic Claude</button></div>
    ${n.ai.provider !== 'anthropic' ? `
      <p class="note">Ключ Gemini берётся в Google AI Studio (раздел API keys). У Google есть бесплатный лимит запросов в день.</p>
      <div class="field"><label>Ключ Gemini</label><input id="aiKey" type="password" autocomplete="off" placeholder="${n.ai.gkey ? 'ключ сохранён' : 'AIza…'}"></div>
      <div class="field"><label>Модель</label><select id="aiModel">${(n.ai.gmodels && n.ai.gmodels.length ? n.ai.gmodels : ['gemini-2.5-flash','gemini-2.5-flash-lite','gemini-2.5-pro']).map(v => `<option value="${esc(v)}" ${v === (n.ai.gmodel || 'gemini-2.5-flash') ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
      <button class="btn sm ghost" id="aiList">Загрузить модели с моего ключа</button>
      <p class="note">Для фото еды подходит любая модель Gemini, flash - быстрее и дешевле.</p>` : `
      <p class="note">Ключ берётся в Claude Console (API Keys), оплата Anthropic за каждый запрос.</p>
      <div class="field"><label>Ключ Anthropic</label><input id="aiKey" type="password" autocomplete="off" placeholder="${n.ai.key ? 'ключ сохранён' : 'sk-ant-…'}"></div>
      <div class="field"><label>Модель</label><select id="aiModel">${MODELS.map(([v,t]) => `<option value="${v}" ${v===n.ai.model?'selected':''}>${t}</option>`).join('')}</select></div>
      <p class="note">Opus 5.6 точнее всех, но Anthropic хранит запросы к нему 30 дней. Haiku 5.5 - самый дешёвый.</p>`}
    <div class="row" style="margin-top:8px"><button class="btn block" id="aiSave">Сохранить ключ</button><button class="btn block" id="aiTest">Проверить</button></div>
    ${(n.ai.provider === 'anthropic' ? n.ai.key : n.ai.gkey) ? '<button class="btn danger block" id="aiDel" style="margin-top:8px">Удалить ключ</button>' : ''}`);
  const readForm = () => Object.assign(p, {sex: $('#prSex').value, age: $('#prAge').value.trim(), height: $('#prH').value.trim(), weight: $('#prW').value.trim(), goalWeight: $('#prGW').value.trim(), goalDate: $('#prGD').value, act: +$('#prAct').value, goal: $('#prGoal').value});
  $('#prSave').onclick = () => { readForm(); save(); G().closeSheet(); rerender(); G().toast('Профиль сохранён'); };
  // пересчёт сразу при изменении полей
  ['#prSex','#prAge','#prH','#prW','#prGW','#prGD','#prAct','#prGoal'].forEach(id => { const el = $(id); if (el) el.onchange = () => { readForm();
    if (['#prW','#prGW','#prGD'].includes(id) && p.kcalCustom){ delete p.kcalCustom; G().toast('Цель изменилась, норма пересчитана'); }
    save(); openProfile(); }; });
  bindStepper(document, () => { readForm(); save(); openProfile(); });
  const isG = n.ai.provider !== 'anthropic';
  const keepKey = () => { const k = $('#aiKey').value.trim(); if (k){ if (isG) n.ai.gkey = k; else n.ai.key = k; } if (isG) n.ai.gmodel = $('#aiModel').value; else n.ai.model = $('#aiModel').value; save(); return k; };
  document.querySelectorAll('#aiProv button').forEach(b => b.onclick = () => { n.ai.provider = b.dataset.v; save(); openProfile(); });
  $('#aiSave').onclick = () => { const k = keepKey(); G().toast(k ? 'Ключ сохранён' : 'Модель сохранена'); openProfile(); };
  $('#aiTest').onclick = async () => { keepKey();
    G().toast('Проверяю…'); try { await AI.ask({system: 'Отвечай одним словом.', messages: [{role:'user', content:'Скажи «работает».'}], max: 200, effort: 'low'}); G().toast('Ключ работает ✅'); } catch(e){ G().toast(aiErrText(e)); } };
  const ls = $('#aiList'); if (ls) ls.onclick = async () => { keepKey(); if (!n.ai.gkey){ G().toast('Сначала вставь ключ'); return; }
    try { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {headers: {'x-goog-api-key': n.ai.gkey}}); const d = await r.json();
      if (!r.ok) throw Object.assign(new Error((d.error && d.error.message) || r.status), {status: r.status, gemini: true});
      const list = (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name) && !/embedding|tts|image-generation|live|audio/.test(m.name)).map(m => m.name.replace(/^models\//, ''));
      if (!list.length) throw new Error('модели не найдены');
      n.ai.gmodels = list; if (!list.includes(n.ai.gmodel)) n.ai.gmodel = list.find(x => /flash/.test(x) && !/lite|preview|exp/.test(x)) || list[0];
      save(); openProfile(); G().toast('Найдено моделей: ' + list.length);
    } catch(e){ G().toast(aiErrText(e)); } };
  const del = $('#aiDel'); if (del) del.onclick = () => { if (isG) delete n.ai.gkey; else delete n.ai.key; save(); openProfile(); G().toast('Ключ удалён'); };
}

/* ---------- AI ---------- */
function loadSDK(){
  if (window.Anthropic) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'anthropic-sdk.js?v=13'; s.onload = res; s.onerror = () => rej(new Error('Не удалось загрузить модуль ИИ, проверь интернет')); document.head.appendChild(s); });
}
function aiErrText(e){
  if (e && e.code === 'nokey') return 'Добавь API-ключ в ⚙︎ Профиль';
  if (e && e.code === 'busy') return 'Модели Gemini сейчас перегружены. Я попробовал несколько раз и запасные модели - попробуй через пару минут';
  if (e && e.code === 'limit') return 'Закончился бесплатный лимит запросов Gemini на сейчас. Попробуй позже или завтра';
  const st = e && e.status; const msg = (e && e.message) || '';
  if (st === 401 || /API key not valid|API_KEY_INVALID/i.test(msg)) return 'Ключ не подошёл, проверь его';
  if (e && e.gemini && st === 404) return 'Такой модели нет. В ⚙︎ нажми «Загрузить модели» и выбери другую';
  if (e && e.gemini && st === 403) return 'Ключ не даёт доступа к Gemini, проверь его в Google AI Studio';
  if (st === 429) return 'Слишком много запросов или кончился лимит, попробуй позже';
  if (st === 400 && /credit|balance/i.test(e.message || '')) return 'На счёте Anthropic нет средств';
  return 'Ошибка ИИ: ' + ((e && e.message) || e);
}
function aiErr(e){ return `<div class="card"><p class="note" style="margin:0">${esc(aiErrText(e))}</p>${e && e.code === 'nokey' ? '<button class="btn sm acc" style="margin-top:8px" onclick="document.getElementById(\'nutProfile\').click()">Открыть профиль</button>' : ''}</div>`; }
function toGeminiSchema(sc){
  if (Array.isArray(sc)) return sc.map(toGeminiSchema);
  if (!sc || typeof sc !== 'object') return sc;
  const o = {};
  for (const [k, v] of Object.entries(sc)){
    if (k === 'additionalProperties') continue;
    if (k === 'type') o.type = String(v).toUpperCase();
    else if (k === 'properties') o.properties = Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, toGeminiSchema(pv)]));
    else if (k === 'items') o.items = toGeminiSchema(v);
    else o[k] = v;
  }
  return o;
}
function toGeminiParts(content){
  if (typeof content === 'string') return [{text: content}];
  return content.map(b => b.type === 'image' ? {inline_data: {mime_type: b.source.media_type, data: b.source.data}} : {text: b.text});
}
const GEMINI_FALLBACKS = ['gemini-flash-latest','gemini-flash-lite-latest','gemini-2.5-flash','gemini-2.5-flash-lite','gemini-2.0-flash'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
function geminiModelOrder(){
  const n = N(); const first = n.ai.gmodel || 'gemini-flash-latest';
  const pool = (n.ai.gmodels && n.ai.gmodels.length ? n.ai.gmodels : GEMINI_FALLBACKS).filter(m => /flash/.test(m) && !/image|tts|audio|live/.test(m));
  const rank = m => (/lite/.test(m) ? 1 : 0) + (/preview|exp/.test(m) ? 2 : 0);
  return [first, ...pool.filter(m => m !== first).sort((x, y) => rank(x) - rank(y))].slice(0, 4);
}
async function geminiOnce(model, key, body){
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: {'content-type': 'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body)});
  const data = await res.json().catch(() => ({}));
  if (!res.ok){ const e = new Error((data.error && data.error.message) || ('HTTP ' + res.status)); e.status = res.status; e.gemini = true; throw e; }
  return data;
}
async function geminiAsk({system, messages, schema, max}){
  const n = N(); const key = n.ai.gkey;
  if (!key){ const e = new Error('nokey'); e.code = 'nokey'; throw e; }
  const body = {
    systemInstruction: {parts: [{text: system}]},
    contents: messages.map(m => ({role: m.role === 'assistant' ? 'model' : 'user', parts: toGeminiParts(m.content)})),
    generationConfig: Object.assign({maxOutputTokens: Math.max(max, 8192)}, schema ? {responseMimeType: 'application/json', responseSchema: toGeminiSchema(schema)} : {})
  };
  const models = geminiModelOrder(); let data = null, used = null, last = null;
  outer: for (const model of models){
    for (let attempt = 0; attempt < 3; attempt++){
      try { data = await geminiOnce(model, key, body); used = model; break outer; }
      catch(e){
        last = e;
        const busy = e.status === 503 || e.status === 429 || e.status === 500 || /high demand|overloaded|unavailable/i.test(e.message);
        if (e.status === 404) continue outer;      // такой модели нет - следующая
        if (!busy) throw e;                         // ключ, запрос и т.п. - сразу показываем
        if (attempt < 2) await sleep(1500 * (attempt + 1));
      }
    }
  }
  if (!data){
    const e = new Error('busy'); e.code = last && last.status === 429 ? 'limit' : 'busy'; throw e;
  }
  if (used !== models[0]) G().toast('Ответила запасная модель: ' + used);
  const cand = (data.candidates || [])[0];
  if (!cand){ throw new Error(data.promptFeedback && data.promptFeedback.blockReason ? 'ИИ отказался отвечать на этот запрос' : 'ИИ ничего не ответил'); }
  if (cand.finishReason === 'SAFETY' || cand.finishReason === 'PROHIBITED_CONTENT') throw new Error('ИИ отказался отвечать на этот запрос');
  const text = ((cand.content && cand.content.parts) || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
  if (cand.finishReason === 'MAX_TOKENS' && schema) throw new Error('ответ получился слишком длинным, попробуй короче');
  if (!schema) return text;
  try { return JSON.parse(text); } catch(e){ throw new Error('ИИ вернул неполный ответ, попробуй ещё раз'); }
}
async function anthropicAsk({system, messages, schema, max, effort}){
  const n = N(); if (!n.ai.key){ const e = new Error('nokey'); e.code = 'nokey'; throw e; }
  await loadSDK();
  const client = new window.Anthropic({apiKey: n.ai.key, dangerouslyAllowBrowser: true});
  const req = {model: n.ai.model || 'claude-opus-5-6', max_tokens: max, system, messages,
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: schema ? {effort, format: {type: 'json_schema', schema}} : {effort}};
  for (let attempt = 0; attempt < 2; attempt++){
    const res = await client.beta.messages.create(req);
    if (res.stop_reason === 'schema_enforcement_failed') continue;
    if (res.stop_reason === 'refusal') throw new Error('ИИ отказался отвечать на этот запрос');
    if (res.stop_reason === 'max_tokens') throw new Error('ответ получился слишком длинным, попробуй короче');
    const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
    if (!schema) return text;
    try { return JSON.parse(text); } catch(e){ if (attempt) throw new Error('ИИ вернул неполный ответ'); }
  }
  throw new Error('ИИ не смог оформить ответ, попробуй ещё раз');
}
const AI = {
  ask(opts){ const o = Object.assign({max: 4000, effort: 'medium'}, opts); return (N().ai.provider === 'anthropic' ? anthropicAsk : geminiAsk)(o); },
  meal(content){
    const schema = {type:'object', additionalProperties:false, required:['items','note'], properties:{
      items:{type:'array', items:{type:'object', additionalProperties:false, required:['name','grams','kcal','protein','fat','carbs'], properties:{
        name:{type:'string'}, grams:{type:'number'}, kcal:{type:'number'}, protein:{type:'number'}, fat:{type:'number'}, carbs:{type:'number'}}}},
      note:{type:'string'}}};
    return this.ask({system: 'Ты нутрициолог. По описанию или фото еды определи каждый продукт или блюдо, оцени вес в граммах и посчитай калории, белки, жиры и углеводы для этого веса по стандартным таблицам. Названия пиши по-русски. Если вес не указан, бери обычную порцию. В note коротко (до 20 слов) напиши, что было неточно, или пустую строку.',
      messages: [{role:'user', content}], schema, max: 3000, effort: 'low'});
  },
  mealFix(content, current, fix){
    const schema = {type:'object', additionalProperties:false, required:['items','note'], properties:{
      items:{type:'array', items:{type:'object', additionalProperties:false, required:['name','grams','kcal','protein','fat','carbs'], properties:{
        name:{type:'string'}, grams:{type:'number'}, kcal:{type:'number'}, protein:{type:'number'}, fat:{type:'number'}, carbs:{type:'number'}}}},
      note:{type:'string'}}};
    return this.ask({system: 'Ты нутрициолог. Пользователь поправляет твою оценку еды. Примени его исправления (другой продукт, другой вес, убрать или добавить позицию), остальное оставь как было, и пересчитай калории, белки, жиры и углеводы по стандартным таблицам. Верни полный исправленный список. Названия по-русски. В note коротко (до 15 слов), что изменил.',
      messages: [{role:'user', content}, {role:'assistant', content: JSON.stringify({items: current})}, {role:'user', content: 'Исправь: ' + fix}], schema, max: 3000, effort: 'low'});
  },
  pantry(content){
    const ids = FOODS.filter(f => f.cat !== 'ready').map(f => f.id);
    const list = FOODS.filter(f => f.cat !== 'ready').map(f => `${f.id}: ${f.n}`).join('; ');
    const schema = {type:'object', additionalProperties:false, required:['items','note'], properties:{
      items:{type:'array', items:{type:'object', additionalProperties:false, required:['name','food_id','grams'], properties:{
        name:{type:'string'}, food_id:{type:'string', enum: ids.concat(['none'])}, grams:{type:'number'}}}},
      note:{type:'string'}}};
    return this.ask({system: 'Ты помогаешь вести список продуктов дома. По фото найди сырые продукты и полуфабрикаты (мясо, рыбу, яйца, крупы, макароны, молочку, овощи, фрукты, орехи и т.п.). Для каждого дай короткое русское название, оцени общий вес в граммах (по упаковке, если вес на ней виден; яйцо около 55 г) и выбери самый близкий food_id из списка базы. Если подходящего нет, ставь none. Одинаковые продукты с разных фото объединяй, если это явно тот же продукт. Соль, специи и соусы пропускай. В note коротко (до 20 слов) напиши, в чём не уверен, или пустую строку. База: ' + list,
      messages: [{role:'user', content}], schema, max: 3000, effort: 'low'});
  },
  recipes(pantryText, goal, focus){
    const schema = {type:'object', additionalProperties:false, required:['recipes'], properties:{recipes:{type:'array', items:{type:'object', additionalProperties:false,
      required:['title','type','servings','minutes','ingredients','steps','kcal','protein','fat','carbs'], properties:{
        title:{type:'string'}, type:{type:'string', enum:['breakfast','main','snack','side']}, servings:{type:'integer'}, minutes:{type:'integer'},
        ingredients:{type:'array', items:{type:'string'}}, steps:{type:'array', items:{type:'string'}},
        kcal:{type:'number'}, protein:{type:'number'}, fat:{type:'number'}, carbs:{type:'number'}}}}}};
    return this.ask({system: 'Ты повар и нутрициолог. Придумай до 4 простых домашних рецептов СТРОГО из продуктов пользователя. Кроме них можно брать только соль, перец, сухие специи, воду и растительное масло. Нельзя добавлять ничего другого: ни яиц, ни лука, ни чеснока, ни молока, ни муки, ни сыра, ни соусов, если их нет в списке пользователя. Не обязательно использовать все продукты сразу. Если вариантов мало, дай 1-2 рецепта, но не добавляй продукты. Пиши по-русски, шаги короткие и понятные новичку. Ингредиенты с граммами на весь рецепт, количество не больше, чем есть у пользователя. kcal, protein, fat, carbs - на одну порцию.',
      messages: [{role:'user', content: `Мои продукты: ${pantryText}. Цель питания: ${goal}.` + (focus ? ` Каждый рецепт должен быть именно с продуктом «${focus}» как главным ингредиентом, разными способами приготовления.` : '')}], schema, max: 6000, effort: 'medium'});
  }
};
async function aiRecipes(focusId){
  const n = N();
  const pantryText = n.pantry.length ? n.pantry.map(x => `${FOOD[x.food].n} ${r0(x.g)} г`).join(', ') : '';
  G().openSheet(`<h3>Рецепты от ИИ${focusId && FOOD[focusId] ? ': ' + esc(shortName(focusId).toLowerCase()) : ''}</h3><div class="field"><label>Из чего готовить</label><textarea id="arT" style="height:80px" placeholder="куриное филе 500 г, рис, помидоры">${esc(pantryText)}</textarea></div>
    <button class="btn acc block" id="arGo">✨ Придумать</button><div id="arOut" style="margin-top:10px"></div>`);
  $('#arGo').onclick = async () => { const t = $('#arT').value.trim(); if (!t) return;
    $('#arOut').innerHTML = '<div class="empty">ИИ придумывает рецепты…</div>';
    try { const r = await AI.recipes(t, GOALS[n.profile.goal].n, focusId && FOOD[focusId] ? shortName(focusId).toLowerCase() : '');
      const allowed = new Set(); t.toLowerCase().split(/[,;\n]+/).forEach(part => matchFoods(part).forEach(f => eqOf(f.id).forEach(e => allowed.add(e))));
      STRICT_BASIC.forEach(x => allowed.add(x));
      const bad = x => { const miss = []; for (const ing of x.ingredients){ const s = ing.toLowerCase();
          if (/по вкусу|соль|чёрн|черн|молот|специ|приправ|паприк|зир[аы]|лавров|кориандр|куркум|вода|воды|растительн|подсолнечн|оливков/.test(s) && !/сливочн/.test(s)) continue;
          const clean = s.replace(/\d+([.,]\d+)?\s*(кг|г|гр|мл|л|шт)?\.?/g, ' ');
          const fs = matchFoods(clean); if (!fs.length || fs.some(f => allowed.has(f.id))) continue;
          const f = matchFood(clean) || fs[0]; miss.push(f.n.replace(/ \((сух|сыр)[а-яё]*\)/, '').toLowerCase()); }
        return [...new Set(miss)]; };
      r.recipes.forEach(x => { x.miss = bad(x); });
      const good = r.recipes.filter(x => !x.miss.length), off = r.recipes.filter(x => x.miss.length);
      r.recipes = good.concat(off);
      $('#arOut').innerHTML = (good.length ? '' : '<p class="note">ИИ не смог придумать рецепт только из этих продуктов. Ниже варианты, для которых чего-то не хватает.</p>') + r.recipes.map((x, i) => (i === good.length && off.length && good.length ? `<details><summary>Ещё ${off.length}, но нужны продукты, которых нет</summary>` : '') + `<div class="card" style="margin-bottom:8px"><b>${esc(x.title)}</b><div class="ex-sub">${x.minutes} мин · ${x.servings} порц. · порция ${r0(x.kcal)} ккал, Б ${r0(x.protein)}</div>
        <details><summary>Продукты и шаги</summary><div class="note" style="margin-top:6px">${x.ingredients.map(esc).join('<br>')}</div><ol>${x.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>
        ${x.miss.length ? `<p class="note" style="margin:6px 0">Нужно докупить: ${esc(x.miss.join(', '))}</p>` : ''}<button class="btn sm acc" data-keep="${i}">Сохранить в мои рецепты</button></div>`).join('') + (off.length && good.length ? '</details>' : '');
      document.querySelectorAll('[data-keep]').forEach(b => b.onclick = () => { const x = r.recipes[+b.dataset.keep];
        n.myRecipes.push({id: 'my_' + G().uid(), n: x.title, type: x.type, serv: x.servings, ingText: x.ingredients, steps: x.steps, min: x.minutes, ps: {kcal: x.kcal, p: x.protein, f: x.fat, c: x.carbs}, grams: 0});
        save(); b.textContent = 'Сохранено ✓'; b.disabled = true; });
    } catch(e){ $('#arOut').innerHTML = aiErr(e); } };
}

/* ---------- CHAT ---------- */
function vChat(){
  const n = N();
  let h = `<div id="chatBox">${n.chat.length ? n.chat.map(m => `<div class="card" style="margin-bottom:8px;${m.role==='user'?'background:var(--card2);margin-left:40px':'margin-right:20px'}"><div style="white-space:pre-wrap">${esc(m.content)}</div></div>`).join('') :
    `<div class="empty">Спроси про готовку или питание. Например: «Как замариновать курицу, чтобы была сочной?» или «Чем добрать 40 г белка вечером?»</div>`}</div>
    <div class="field"><textarea id="chT" style="height:70px" placeholder="Твой вопрос…"></textarea></div>
    <div class="row"><button class="btn acc block" id="chSend">Отправить</button>${n.chat.length ? '<button class="btn" id="chClear">Очистить</button>' : ''}</div>`;
  NV().innerHTML = h;
  window.scrollTo(0, document.body.scrollHeight);
  const c = $('#chClear'); if (c) c.onclick = () => { n.chat = []; save(); vChat(); };
  $('#chSend').onclick = async () => { const t = $('#chT').value.trim(); if (!t) return;
    n.chat.push({role:'user', content:t}); save(); vChat();
    $('#chatBox').insertAdjacentHTML('beforeend', '<div class="empty" id="chWait">Думаю…</div>');
    const tg = targets(); const p = n.profile;
    const ctx = `Профиль: рост ${p.height} см, вес ${p.weight} кг, цель ${p.goalWeight} кг к ${p.goalDate}, режим «${GOALS[p.goal].n}».` +
      (tg ? ` Норма: ${tg.kcal} ккал, белок ${tg.p} г, жиры ${tg.f} г, углеводы ${tg.c} г.` : '') +
      (n.pantry.length ? ` Продукты дома: ${n.pantry.map(x => FOOD[x.food].n + ' ' + r0(x.g) + ' г').join(', ')}.` : '');
    try {
      const text = await AI.ask({system: 'Ты дружелюбный помощник по готовке и спортивному питанию в приложении для зала. Отвечай по-русски, коротко и по делу, простыми словами, без markdown-разметки. Не ставь диагнозов; при вопросах о здоровье, болезнях и лекарствах советуй врача. ' + ctx,
        messages: n.chat.slice(-20).map(m => ({role: m.role, content: m.content})), max: 3000, effort: 'medium'});
      n.chat.push({role:'assistant', content:text}); save(); vChat();
    } catch(e){ const w = $('#chWait'); if (w) w.outerHTML = aiErr(e); n.chat.pop(); save(); }
  };
}
})();
