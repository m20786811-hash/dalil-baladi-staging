/* ============================================================
   دليل بلدي — v111
   خانة «تاريخ بدء العمل / سنوات الخبرة» في كل الأقسام:
   (1) سطر على كل كارت في كل الأقسام
   (2) تعديل من صفحة المكان لصاحب الصفحة والأدمن والمشرف
   (3) صفحة الطلبات: قوايم الموافقة التلاتة فوق، وبعدها التنبيهات والكروت
   (4) خانة الخبرة جوه فورم «عدّل صفحتك» (صاحب الصفحة) وفي فورم خدمة المناسبات
   (5) صور الأغلفة: هيدر الأبواب، كارت كل باب، وهيدر صفحة كل قسم
   (6) زرار «ضيف مكانك» في هيدر الأبواب: لمعة متحركة راقية
   (7) الزرار: نص ذهبي متدرّج + نجوم بتبرق
   ============================================================ */
(function(){
'use strict';
var D = document;

var M = {};          /* key -> {start_year, years_exp} */
var AT = 0, LOADING = null;

function cl(){ try { return (window.SB && SB.client && SB.client()) || null; } catch(e){ return null; } }
function rpc(n, a){
  var c = cl();
  if (!c) return Promise.resolve({ error:{ message:'مفيش اتصال' } });
  return c.rpc(n, a || {}).then(function(r){ return r || {}; }, function(e){ return { error:{ message:(e && e.message) || 'خطأ' } }; });
}
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c];
  });
}
function uid(){ try { return (window.SB && SB.uid && SB.uid()) || ''; } catch(e){ return ''; } }
function adminNow(){ try { return !!(window.SB && SB.role && SB.role() === 'admin'); } catch(e){ return false; } }
function staffNow(){ try { return !!(window.SB && SB.isStaff && SB.isStaff()); } catch(e){ return false; } }
function canEdit(){ try { return !!(window.TEAM && TEAM.hasCap && TEAM.hasCap('places_edit')); } catch(e){ return false; } }

function load(force){
  if (!force && AT && (Date.now() - AT) < 120000) return Promise.resolve(M);
  if (!force && LOADING) return LOADING;
  var c = cl();
  if (!c) return Promise.resolve(M);
  var q = function(table){
    return c.from(table).select('id,kind,item_key,start_year,years_exp')
      .not('start_year', 'is', null).limit(2000)
      .then(function(r){ return (r && r.data) || []; }, function(){ return []; });
  };
  LOADING = Promise.all([ q('places'), q('teachers'), rpc('occ_svc_public', {}) ]).then(function(res){
    LOADING = null; AT = Date.now();
    var m = {};
    res[0].forEach(function(x){
      if (x.item_key) m[x.item_key] = x;
      m[(x.kind === 'doctor' ? 'd:' : 's:') + x.id] = x;
    });
    res[1].forEach(function(x){
      if (x.item_key) m[x.item_key] = x;
      m['t:' + x.id] = x;
    });
    (res[2] && res[2].data || []).forEach(function(o){
      if (o.start_year != null) m['occ:' + o.id] = { item_key:'occ:' + o.id, start_year:o.start_year, years_exp:o.years_exp };
    });
    M = m;
    if (Object.keys(m).length) setTimeout(function(){
      try { window.dispatchEvent(new Event('hashchange')); } catch(e){}
    }, 0);
    return M;
  }, function(){ LOADING = null; return M; });
  return LOADING;
}

function lineFor(key){
  var r = M[key];
  if (!r || r.years_exp == null) return '';
  var from = r.start_year ? ('في العمل من ' + r.start_year + ' · ') : '';
  return '<div class="v104-exp">' + from + 'خبرة ' + r.years_exp + ' سنة</div>';
}

function keyOf(card){
  var go = card.getAttribute('data-go') || '';
  if (go.indexOf('#/s/') === 0) return 's:' + go.slice(4);
  if (go.indexOf('#/d/') === 0) return 'd:' + go.slice(4);
  if (go.indexOf('#/t/') === 0) return 't:' + go.slice(4);
  if (card.hasAttribute('data-svcgo')) return 'occ:' + card.getAttribute('data-svcgo');
  return '';
}

/* ---------- (1) سطر الخبرة على كل كارت ---------- */
function decoCards(){
  var cards = D.querySelectorAll('[data-go],[data-svcgo]');
  if (!cards.length) return;
  load().then(function(){
    Array.prototype.forEach.call(D.querySelectorAll('[data-go],[data-svcgo]'), function(card){
      if (card.getAttribute('data-v106') === '1') return;
      var key = keyOf(card);
      if (!key) return;
      var line = lineFor(key);
      if (!line) return;
      card.setAttribute('data-v106', '1');
      var host = card.querySelector('.doc-meta') || card.querySelector('.doc-body') || card;
      host.insertAdjacentHTML('afterbegin', line);
    });
  });
}

/* ---------- (2) تعديل الخبرة من صفحة المكان ---------- */
function editBlock(key){
  return '<div class="mg-card" id="v106ExpCard"><div class="mg-h"><span class="mg-t">تاريخ بدء العمل / سنوات الخبرة</span></div>' +
    '<div class="mg-fine">اكتب سنة البدء والتطبيق يحسب السنوات، أو اكتب عدد السنوات على طول لو مش عارف السنة.</div>' +
    '<div class="occfield"><span class="occlabel">سنة البدء</span>' +
      '<input class="mg-in" id="v106Year" inputmode="numeric" maxlength="4" placeholder="مثال 2015"></div>' +
    '<div class="occfield"><span class="occlabel">أو عدد سنوات الخبرة</span>' +
      '<input class="mg-in" id="v106Years" inputmode="numeric" maxlength="2" placeholder="مثال 11"></div>' +
    '<div id="v106Msg" class="mg-fine"></div>' +
    '<div class="mg-act"><button class="btn btn-p" id="v106Save">احفظ الخبرة</button></div></div>';
}

function decoPage(){
  var h = location.hash || '';
  var m = h.match(/^#\/(?:s|d|t)\/([^\/?]+)/);
  if (!m) return;
  var wrap = D.querySelector('.dwrap');
  if (!wrap || D.getElementById('v106ExpCard')) return;
  var key = (h.indexOf('#/d/') === 0 ? 'd:' : (h.indexOf('#/t/') === 0 ? 't:' : 's:')) + m[1];

  load().then(function(){
    var r = M[key] || {};
    var isOwner = false;
    try { isOwner = !!(window.OWN && OWN.isOwner && OWN.isOwner(key)); } catch(e){}
    if (!isOwner && !adminNow() && !staffNow() && !canEdit()) return;
    wrap.insertAdjacentHTML('beforeend', editBlock(key));
    var y = D.getElementById('v106Year'), n = D.getElementById('v106Years');
    if (y) y.value = r.start_year || '';
    if (n) n.value = (r.years_exp == null ? '' : r.years_exp);
    var b = D.getElementById('v106Save');
    if (b) b.addEventListener('click', function(){
      var msg = D.getElementById('v106Msg');
      var sv = (D.getElementById('v106Year').value || '').trim();
      var sn = (D.getElementById('v106Years').value || '').trim();
      b.disabled = true;
      rpc('page_exp_set', { p_item: key, p_start_year: sv ? parseInt(sv, 10) : null, p_years: sn ? parseInt(sn, 10) : null })
        .then(function(res){
          b.disabled = false;
          if (res && res.error){ msg.textContent = res.error.message || 'ماحفظتش'; return; }
          msg.textContent = 'اتحفظت الخبرة';
          AT = 0;
          load(true).then(function(){ location.reload(); });
        });
    });
  });
}


/* ---------- (3) صفحة الطلبات: قوايم الموافقة فوق كل حاجة ---------- */
/* الترتيب: طلبات الإضافة → طلبات ملكية الصفحات/التعديل → طلبات خدمات المناسبات
   وبعدهم تنبيهات جديدة وكروت المناسبات والإعلانات. الشاشة أصلاً للأدمن والمشرفين. */
var APV_ORDER = ['addApvBox', 'apvBox', 'occApvBox', 'apvNotices'];

function apvBlock(id){
  var el = D.getElementById(id);
  if (!el) return null;
  return el.closest ? (el.closest('.mg-wrap') || el.parentNode) : el.parentNode;
}

function orderApprovals(){
  var app = D.getElementById('app');
  if (!app) return;
  if ((location.hash || '').indexOf('#/admin/approvals') !== 0) return;
  var blocks = [];
  APV_ORDER.forEach(function(id){
    var b = apvBlock(id);
    if (b && b.parentNode === app && blocks.indexOf(b) < 0) blocks.push(b);
  });
  if (blocks.length < 2) return;

  var now = blocks.slice().sort(function(a, b){
    if (a === b) return 0;
    return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1;
  });
  var same = now.every(function(el, i){ return el === blocks[i]; });
  if (same) return;

  var anchor = app.querySelector('.tabbar') || null;
  blocks.forEach(function(el){ app.insertBefore(el, anchor); });

  /* جوه آخر بلوك: التنبيهات تبقى قبل كارت المناسبات وكارت الإعلانات */
  var nb = D.getElementById('apvNotices');
  var nbw = nb && nb.parentNode;
  if (nb && nbw && nbw.firstChild !== nb) nbw.insertBefore(nb, nbw.firstChild);
}


/* ---------- (4) خانة الخبرة جوه فورم التعديل ---------- */
/* بتشتغل في: محرر صاحب الصفحة (#owSave) — عيادات/محلات/صنايعية،
   محرر المدرس (#owSaveT)، وفورم خدمة المناسبات (#svSave). */
function formKey(){
  var h = location.hash || '';
  var m = h.match(/^#\/owner\/(s|d|t)\/([^\/?]+)/);
  if (m) return m[1] + ':' + m[2];
  var sv = D.getElementById('svcId');
  if (sv && sv.value && D.getElementById('svSave')) return 'occ:' + sv.value;
  return '';
}

function formSaveBtn(){
  return D.getElementById('owSave') || D.getElementById('owSaveT') || D.getElementById('svSave');
}

function formBlock(key){
  return '<div id="v107FormExp" data-key="' + esc(key) + '">' +
    '<div class="mg-sec">تاريخ بدء العمل / سنوات الخبرة</div>' +
    '<div class="mg-fine">اكتب سنة البدء والتطبيق بيحسب السنوات لوحده، أو اكتب عدد السنوات على طول لو مش عارف السنة.</div>' +
    '<input class="mg-in" id="v107fYear" inputmode="numeric" maxlength="4" placeholder="سنة البدء — مثال 2015">' +
    '<input class="mg-in" id="v107fYears" inputmode="numeric" maxlength="2" placeholder="أو عدد سنوات الخبرة — مثال 11">' +
    '<div class="mg-fine">ده اللي بيظهر على كارتك وصفحتك: «في العمل من 2015 · خبرة 11 سنة».</div>' +
  '</div>';
}

function decoForms(){
  var key = formKey();
  if (!key) return;
  var btn = formSaveBtn();
  if (!btn) return;
  var host = D.getElementById('v107FormExp');
  if (host && host.getAttribute('data-key') === key) return;
  /* خدمة المناسبات لصاحبها عندها الخانة من v104 — مش بنكرّرها */
  if (D.getElementById('v104ExpBox')) return;

  var act = btn.closest('.mg-act') || btn.parentNode;
  if (!act || !act.parentNode) return;
  act.insertAdjacentHTML('beforebegin', formBlock(key));

  load().then(function(){
    var y = D.getElementById('v107fYear'), n = D.getElementById('v107fYears');
    var r = M[key] || {};
    if (y && !y.value) y.value = r.start_year || '';
    if (n && !n.value) n.value = (r.years_exp == null ? '' : r.years_exp);
  });
}

/* الحفظ: بنحفظ الخبرة مع نفس زرار الحفظ بتاع الفورم */
var EXP_HOOKED = false;
function hookFormSave(){
  if (EXP_HOOKED) return;
  EXP_HOOKED = true;
  D.addEventListener('click', function(ev){
    var b = ev.target.closest ? ev.target.closest('#owSave,#owSaveT,#svSave') : null;
    if (!b) return;
    var y = D.getElementById('v107fYear'), n = D.getElementById('v107fYears');
    if (!y || !n) return;
    var key = formKey();
    if (!key) return;
    var sv = String(y.value || '').trim();
    var sn = String(n.value || '').trim();
    var had = M[key] && M[key].years_exp != null;
    if (!sv && !sn && !had) return;          /* مفيش حاجة مكتوبة ومفيش قيمة قديمة */
    rpc('page_exp_set', {
      p_item: key,
      p_start_year: sv ? parseInt(sv, 10) : null,
      p_years: sn ? parseInt(sn, 10) : null
    }).then(function(res){
      if (res && res.error){
        var m = String(res.error.message || '');
        if (m.indexOf('سنة البدء') >= 0 || m.indexOf('سنوات الخبرة') >= 0 || m.indexOf('الخبرة') >= 0){
          try { toast('الخبرة مش اتحفظت: ' + m); } catch(e){}
        }
        return;
      }
      AT = 0;
      try { load(true); } catch(e){}
    });
  }, true);
}


/* ---------- (5) صور الأغلفة (v109) ---------- */
var COVER_CSS = `
/* هيدر شاشة الأبواب */
.hero[data-door="doors"]{
  background-image:linear-gradient(180deg,rgba(8,56,47,.50) 0%,rgba(8,56,47,.84) 100%),url(img/hero.webp);
  background-size:cover;background-position:center 42%;background-repeat:no-repeat}
/* هيدر صفحة كل قسم */
.hero[data-door="clinic"]{background-image:linear-gradient(180deg,rgba(14,107,88,.58) 0%,rgba(9,63,53,.88) 100%),url(img/clinic.webp);background-size:cover;background-position:center}
.hero[data-door="shops"]{background-image:linear-gradient(180deg,rgba(180,102,28,.55) 0%,rgba(122,68,16,.88) 100%),url(img/shops.webp);background-size:cover;background-position:center}
.hero[data-door="trade"]{background-image:linear-gradient(180deg,rgba(55,107,150,.55) 0%,rgba(35,74,107,.88) 100%),url(img/trade.webp);background-size:cover;background-position:center}
.hero[data-door="svc"]{background-image:linear-gradient(180deg,rgba(91,107,47,.55) 0%,rgba(58,70,28,.88) 100%),url(img/svc.webp);background-size:cover;background-position:center}
.hero[data-door="teachers"]{background-image:linear-gradient(180deg,rgba(106,76,147,.55) 0%,rgba(69,47,99,.88) 100%),url(img/teachers.webp);background-size:cover;background-position:center}
.hero[data-door="ads"]{background-image:linear-gradient(180deg,rgba(194,74,92,.55) 0%,rgba(138,38,52,.88) 100%),url(img/ads.webp);background-size:cover;background-position:center}
.hero[data-door="occ"]{background-image:linear-gradient(180deg,rgba(192,154,52,.52) 0%,rgba(92,68,13,.88) 100%),url(img/occ.webp);background-size:cover;background-position:center}
/* كارت كل باب في شاشة الأبواب */
.doorcard[href="#/clinic"]{background-image:linear-gradient(to left,rgba(9,63,53,.95) 0%,rgba(9,63,53,.62) 55%,rgba(9,63,53,.26) 100%),url(img/clinic.webp);background-size:cover;background-position:center right}
.doorcard[href="#/shops"]{background-image:linear-gradient(to left,rgba(122,68,16,.95) 0%,rgba(122,68,16,.62) 55%,rgba(122,68,16,.26) 100%),url(img/shops.webp);background-size:cover;background-position:center right}
.doorcard[href="#/trade"]{background-image:linear-gradient(to left,rgba(35,74,107,.95) 0%,rgba(35,74,107,.62) 55%,rgba(35,74,107,.26) 100%),url(img/trade.webp);background-size:cover;background-position:center right}
.doorcard[href="#/svc"]{background-image:linear-gradient(to left,rgba(58,70,28,.95) 0%,rgba(58,70,28,.62) 55%,rgba(58,70,28,.26) 100%),url(img/svc.webp);background-size:cover;background-position:center right}
.doorcard[href="#/teachers"]{background-image:linear-gradient(to left,rgba(69,47,99,.95) 0%,rgba(69,47,99,.62) 55%,rgba(69,47,99,.26) 100%),url(img/teachers.webp);background-size:cover;background-position:center right}
.doorcard[href="#/ads"]{background-image:linear-gradient(to left,rgba(138,38,52,.95) 0%,rgba(138,38,52,.62) 55%,rgba(138,38,52,.26) 100%),url(img/ads.webp);background-size:cover;background-position:center right}
.doorcard[href="#/occ"]{background-image:linear-gradient(to left,rgba(92,68,13,.95) 0%,rgba(92,68,13,.62) 55%,rgba(92,68,13,.26) 100%),url(img/occ.webp);background-size:cover;background-position:center right}
/* النقش القديم يخف فوق الصور */
.hero[data-door]::after{opacity:.07}
.doorcard::after{opacity:.06}
`;

function coverCss(){
  if (D.getElementById('v109Covers')) return;
  var st = D.createElement('style');
  st.id = 'v109Covers';
  st.textContent = COVER_CSS;
  (D.head || D.documentElement).appendChild(st);
}


/* ---------- (6) زرار «ضيف مكانك» (v110) ---------- */
var ADD_CSS = `
/* المقاس زي ما هو بالظبط — الحركة بس */
.hero[data-door="doors"] .dl-add{
  overflow:hidden;isolation:isolate;
  animation:v110Glow 3.2s ease-in-out infinite}
.hero[data-door="doors"] .dl-add::after{
  content:"";position:absolute;top:-70%;bottom:-70%;width:38%;left:-55%;z-index:1;pointer-events:none;
  background:linear-gradient(100deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.66) 50%,rgba(255,255,255,0) 100%);
  transform:rotate(9deg);animation:v110Shine 3.2s ease-in-out infinite}
.hero[data-door="doors"] .dl-add > *{position:relative;z-index:2}
@keyframes v110Shine{
  0%{left:-55%;opacity:0}
  12%{opacity:1}
  55%{left:118%;opacity:1}
  62%{left:118%;opacity:0}
  100%{left:118%;opacity:0}
}
@keyframes v110Glow{
  0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.30), inset 0 0 0 0 rgba(255,255,255,0)}
  50%{box-shadow:0 0 0 5px rgba(255,255,255,.10), inset 0 0 18px 0 rgba(255,255,255,.14)}
}
@media (prefers-reduced-motion: reduce){
  .hero[data-door="doors"] .dl-add{animation:none}
  .hero[data-door="doors"] .dl-add::after{animation:none;opacity:0}
}
`;

function addCss(){
  if (D.getElementById('v110Add')) return;
  var st = D.createElement('style');
  st.id = 'v110Add';
  st.textContent = ADD_CSS;
  (D.head || D.documentElement).appendChild(st);
}


/* ---------- (7) الزرار الذهبي + النجوم (v111) ---------- */
var GOLD_CSS = `
.hero[data-door="doors"] .dl-add span{
  font-size:16px;line-height:1.25;color:#F3D08A;
  text-shadow:0 1px 2px rgba(0,0,0,.45), 0 0 10px rgba(201,151,63,.35);
  transition:filter .2s ease}
.hero[data-door="doors"] .dl-add svg{color:#E9C173;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
  .hero[data-door="doors"] .dl-add span{
    background:linear-gradient(180deg,#FBE7B4 0%,#E0B155 46%,#BE8A33 100%);
    -webkit-background-clip:text;background-clip:text;
    -webkit-text-fill-color:transparent;color:transparent;text-shadow:none;
    filter:drop-shadow(0 1px 1.4px rgba(0,0,0,.5))}
}
/* نجوم صغيرة حوالين النص */
.hero[data-door="doors"] .dl-add .v111Stars{position:absolute;inset:0;pointer-events:none;z-index:1}
.hero[data-door="doors"] .dl-add .v111Stars i{
  position:absolute;font-style:normal;font-size:9px;line-height:1;color:#F6DFA6;
  opacity:0;text-shadow:0 0 6px rgba(246,223,166,.9);
  animation:v111Twinkle 3.2s ease-in-out infinite}
.hero[data-door="doors"] .dl-add .v111Stars i:nth-child(1){left:16%;top:26%;animation-delay:.1s;font-size:8px}
.hero[data-door="doors"] .dl-add .v111Stars i:nth-child(2){left:29%;top:68%;animation-delay:.9s;font-size:7px}
.hero[data-door="doors"] .dl-add .v111Stars i:nth-child(3){left:63%;top:22%;animation-delay:1.6s;font-size:9px}
.hero[data-door="doors"] .dl-add .v111Stars i:nth-child(4){left:76%;top:64%;animation-delay:2.3s;font-size:8px}
.hero[data-door="doors"] .dl-add .v111Stars i:nth-child(5){left:88%;top:34%;animation-delay:1.2s;font-size:7px}
@keyframes v111Twinkle{
  0%,100%{opacity:0;transform:scale(.6)}
  18%{opacity:.95;transform:scale(1.15)}
  36%{opacity:.25;transform:scale(.85)}
  54%{opacity:.85;transform:scale(1.05)}
  72%{opacity:0;transform:scale(.7)}
}
@media (prefers-reduced-motion: reduce){
  .hero[data-door="doors"] .dl-add .v111Stars i{animation:none;opacity:.55}
}
`;

function goldCss(){
  if (D.getElementById('v111Gold')) return;
  var st = D.createElement('style');
  st.id = 'v111Gold';
  st.textContent = GOLD_CSS;
  (D.head || D.documentElement).appendChild(st);
}

function stars(){
  var b = D.getElementById('dlAdd');
  if (!b || b.querySelector('.v111Stars')) return;
  var w = D.createElement('span');
  w.className = 'v111Stars';
  w.innerHTML = '<i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✦</i>';
  b.insertBefore(w, b.firstChild);
}

var t = null;
function schedule(){
  if (t) clearTimeout(t);
  t = setTimeout(function(){
    try { decoCards(); } catch(e){}
    try { decoPage(); } catch(e){}
    try { orderApprovals(); } catch(e){}
    try { decoForms(); } catch(e){}
    try { stars(); } catch(e){}
  }, 160);
}

function start(){
  var app = D.getElementById('app');
  if (!app) return;
  coverCss();
  addCss();
  goldCss();
  hookFormSave();
  new MutationObserver(schedule).observe(app, { childList:true, subtree:true });
  window.addEventListener('hashchange', schedule);
  schedule();
}

if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start);
else start();
})();
