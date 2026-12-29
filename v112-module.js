/* ============================================================
   دليل بلدي — v112
   خانة «تاريخ بدء العمل / سنوات الخبرة» في كل الأقسام:
   (1) سطر على كل كارت في كل الأقسام
   (2) تعديل من صفحة المكان لصاحب الصفحة والأدمن والمشرف
   (3) صفحة الطلبات: قوايم الموافقة التلاتة فوق، وبعدها التنبيهات والكروت
   (4) خانة الخبرة جوه فورم «عدّل صفحتك» (صاحب الصفحة) وفي فورم خدمة المناسبات
   (5) صور الأغلفة: هيدر الأبواب، كارت كل باب، وهيدر صفحة كل قسم
   (6) زرار «ضيف مكانك» في هيدر الأبواب: لمعة متحركة راقية
   (7) الزرار: نص ذهبي متدرّج + نجوم بتبرق
   (8) البحث الذكي «اسأل»: محرك جديد بيقرأ من داتا التطبيق نفسها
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


/* ============================================================
   (8) محرك «اسأل» الجديد (v112)
   بيقرأ من داتا التطبيق نفسها (window.DATA / PLACES / TEACHERS)
   فأي قسم أو نوع أو خانة جديدة بتشتغل معاه أوتوماتيك.
   ============================================================ */
function nz2(s){
  return String(s == null ? '' : s)
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه').replace(/ـ/g, '')
    .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}
function numOf(v){
  if (v == null) return null;
  var m = String(v).match(/[0-9٠-٩]+/);
  if (!m) return null;
  var d = String(m[0]).replace(/[٠-٩]/g, function(c){ return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); });
  var n = parseInt(d, 10);
  return isNaN(n) ? null : n;
}
function phonesOf(o){
  var out = [];
  if (o.phones && o.phones.length) out = out.concat(o.phones);
  if (o.phone) out.push(o.phone);
  if (o.phones_display && o.phones_display.length) out = out.concat(o.phones_display);
  return out.filter(Boolean).map(String).filter(function(x, i, a){ return a.indexOf(x) === i; });
}
function ratingOf(o){
  try { if (window.REV && REV.ratingOf){ var r = REV.ratingOf(o); if (r != null) return +r; } } catch(e){}
  var v = o.avg_stars != null ? o.avg_stars : (o.stars != null ? o.stars : (o.rating != null ? o.rating : null));
  return v == null ? null : +v;
}
function reviewsOf(o){
  var v = o.n_reviews != null ? o.n_reviews : (o.reviews_count != null ? o.reviews_count : null);
  return v == null ? null : +v;
}

function typeAr(t){
  try { if (window.typeLabel) return typeLabel(t); } catch(e){}
  try { if (window.TYPES && window.TYPES[t]) return window.TYPES[t].ar; } catch(e){}
  return t || '';
}
function specAr(sp){
  var v = String(sp || '').trim();
  if (!v) return '';
  try {
    var hit = '';
    (window.SPECS || []).forEach(function(x){ if (x && (x.id === v || x.label === v)) hit = x.label; });
    return hit || v;
  } catch(e){ return v; }
}

var IDX = { at:0, rows:[] };
function buildIdx(){
  var rows = [];
  function add(kind, o){
    if (!o || o.id == null) return;
    var name = String(o.name || '').trim();
    if (!name) return;
    rows.push({
      kind:kind, id:o.id, o:o, name:name, nname:nz2(name),
      type:String(o.type || (kind === 'd' ? 'doctor' : '') || '').trim(),
      spec:String(o.spec || '').trim(),
      area:[o.city, o.village, o.area].filter(Boolean).join(' '),
      narea:nz2([o.city, o.village, o.area].filter(Boolean).join(' ')),
      sub:String(o.sub || '').trim(),
      subject:String(o.subject || o.subjects || '').trim(),
      typeAr:typeAr(o.type || (kind === 'd' ? 'doctor' : '')),
      specAr:specAr(o.spec),
      about:String(o.about || o.bio || '').trim(),
      fee:(function(v){ var n = numOf(o.fee || o.price); return (n && n > 0) ? n : null; })(),
      years:(o.years_exp != null ? +o.years_exp : null),
      startYear:(o.start_year != null ? +o.start_year : null),
      rating:ratingOf(o), reviews:reviewsOf(o),
      phones:phonesOf(o)
    });
  }
  try { (window.DATA || []).forEach(function(d){ add('d', d); }); } catch(e){}
  try { (window.PLACES || []).forEach(function(p){ add('s', p); }); } catch(e){}
  try { (window.TEACHERS || []).forEach(function(t){ add('t', t); }); } catch(e){}
  IDX.rows = rows; IDX.at = Date.now();
  return rows;
}
function rows(){
  if (!IDX.rows.length || Date.now() - IDX.at > 60000) buildIdx();
  return IDX.rows;
}

function openNow(r){
  try { if (window.isOpenNow) return !!window.isOpenNow(r.kind, r.o); } catch(e){}
  return null;
}
function labelOf(r){
  if (r.kind === 'd') return 'دكتور';
  if (r.kind === 't') return 'مدرس';
  try { if (window.typeLabel && r.type) return typeLabel(r.type); } catch(e){}
  return r.type || 'مكان';
}
function item(r){ return { kind:r.kind, id:r.id }; }
function shortLine(r){
  var bits = [];
  var t = labelOf(r); if (t) bits.push(t);
  if (r.spec) bits.push(r.spec);
  if (r.narea) bits.push(r.area);
  if (r.years != null) bits.push('خبرة ' + r.years + ' سنة');
  if (r.rating != null) bits.push('★ ' + (Math.round(r.rating * 10) / 10) + (r.reviews ? ' (' + r.reviews + ')' : ''));
  if (r.fee) bits.push(r.fee + ' جنيه');
  return bits.join(' · ');
}
function areaTokens(pool){
  var set = {};
  (pool || rows()).forEach(function(r){
    r.narea.split(' ').forEach(function(w){ if (w.length > 2) set[w] = 1; });
  });
  return set;
}
function typeWords(){
  var set = {};
  try {
    if (window.TYPES) Object.keys(window.TYPES).forEach(function(k){
      set[k] = 1;
      nz2(window.TYPES[k].ar).split(' ').forEach(function(w){ if (w.length > 2) set[w] = 1; });
    });
  } catch(e){}
  try {
    (window.SPECS || []).forEach(function(x){ if (x && x.label) nz2(x.label).split(' ').forEach(function(w){ if (w.length > 2) set[w] = 1; }); });
  } catch(e){}
  ['دكتور','دكاتره','عياده','عيادات','مدرس','مدرسين','صيدليه','مطعم','كافيه','محل','صنايعي','ورشه','مناسبات'].forEach(function(w){ set[w] = 1; });
  return set;
}
function typeFilter(qt, pool){
  var tw = typeWords();
  var hits = qt.filter(function(w){ return tw[w]; });
  if (!hits.length) return null;
  var out = (pool || rows()).filter(function(r){
    var hay = nz2((r.type || '') + ' ' + (r.typeAr || '') + ' ' + (r.spec || '') + ' ' + (r.specAr || '') + ' ' + (r.sub || '') + ' ' + (r.subject || '') +
      (r.kind === 't' ? ' مدرس مدرسين مدرسه' : '') + (r.kind === 'd' ? ' دكتور دكاتره عياده عيادات' : ''));
    return hits.some(function(h){ return hay.indexOf(h) >= 0; });
  });
  return out.length ? out : [];
}
function areaList(pool){
  var set = {};
  (pool || rows()).forEach(function(r){
    [r.o.city, r.o.village, r.o.area].forEach(function(a){
      var v = String(a || '').trim();
      if (v && v.length > 2) set[v] = 1;
    });
  });
  return Object.keys(set);
}
function detectArea(nq, pool){
  var list = areaList(pool);
  var best = '';
  list.forEach(function(a){
    var na = nz2(a);
    if (na && nq.indexOf(na) >= 0 && na.length > best.length) best = a;
  });
  return best;
}
function inArea(r, area){
  if (!area) return true;
  var na = nz2(area);
  return nz2([r.o.city, r.o.village, r.o.area].join(' ')).indexOf(na) >= 0;
}
function tokensOf(q){ return nz2(q).split(' ').filter(function(w){ return w.length > 1; }); }

var STOP = ('في من عن على الي اللي هو هي ايه ايه؟ مين ايه عايز عاوز محتاج ابغى ابحث دور لاقي لي ليه فين كام عند عندك فيه فيه؟ دلوقتي حالا قريب اقرب ' +
  'ممكن هل ولا او و ثم كل حاجه حاجة ياريت لو كمان تاني').split(/\s+/);

function findByName(q, pool){
  var areas = areaTokens(pool);
  var all = tokensOf(q).filter(function(w){ return STOP.indexOf(w) < 0; });
  var toks = all.filter(function(w){ return !areas[w]; });
  if (!toks.length) toks = all;
  if (!toks.length) return [];
  var hits = [];
  (pool || rows()).forEach(function(r){
    var score = 0;
    toks.forEach(function(t){
      if (r.nname.indexOf(t) >= 0) score += t.length >= 4 ? 3 : 2;
      else if (r.nname.split(' ').some(function(w){ return w.length > 2 && t.length > 2 && (w.indexOf(t) === 0 || t.indexOf(w) === 0); })) score += 1;
    });
    if (score >= 3) hits.push({ r:r, s:score });
  });
  return hits.sort(function(a, b){ return b.s - a.s; }).map(function(x){ return x.r; });
}
function filterRows(q, pool){
  var toks = tokensOf(q).filter(function(w){ return STOP.indexOf(w) < 0; });
  if (!toks.length) return [];
  var scored = [];
  (pool || rows()).forEach(function(r){
    var nm = r.nname,
        ty = nz2((r.type || '') + ' ' + (r.typeAr || '') + ' ' + (r.kind === 'd' ? 'دكتور دكاتره عياده عيادات' : '') + (r.kind === 't' ? 'مدرس مدرسين مدرسه' : '')),
        sp = nz2((r.spec || '') + ' ' + (r.specAr || '') + ' ' + r.sub + ' ' + r.subject),
        ar = r.narea, ab = nz2(r.about);
    var score = 0, typeHit = 0;
    toks.forEach(function(t){
      if (nm.indexOf(t) >= 0) score += 4;
      else if (ty.indexOf(t) >= 0) { score += 4; typeHit++; }
      else if (sp.indexOf(t) >= 0) score += 3;
      else if (ar.indexOf(t) >= 0) score += 2;
      else if (ab.indexOf(t) >= 0) score += 1;
    });
    if (score > 0) scored.push({ r:r, s:score });
  });
  scored.sort(function(a, b){ return b.s - a.s; });
  if (!scored.length) return [];
  var best = scored[0].s;
  return scored.filter(function(x){ return x.s >= Math.max(3, best - 2); }).map(function(x){ return x.r; });
}
function chipsFromData(){
  var out = [];
  try {
    var areas = {};
    rows().forEach(function(r){ if (r.area) areas[r.area.split(' ')[0]] = (areas[r.area.split(' ')[0]] || 0) + 1; });
    Object.keys(areas).sort(function(a, b){ return areas[b] - areas[a]; }).slice(0, 2).forEach(function(a){
      out.push('دكتور في ' + a);
    });
  } catch(e){}
  out.push('مين فاتح دلوقتي؟');
  out.push('الأعلى تقييم');
  out.push('الأرخص');
  out.push('مين عنده خبرة سنين؟');
  out.push('إزاي أضيف مكاني؟');
  return out.slice(0, 6);
}

/* أسئلة عن التطبيق نفسه — من الشاشات الحقيقية */
var HOWTO = [
  { k:/اضيف|اضف|ازود|تضيف|اضافه مكان|ضيف مكان/, a:'من زرار «ضيف مكانك» في أول الصفحة الرئيسية (أو من القائمة). تملّي بيانات المكان والمنطقة والتليفون وسنة بدء العمل، والإدارة بتراجع الطلب وبعد الموافقة المكان بينزل في قسمه. اللينك: #/add',
    go:'#/add', goLabel:'افتح «ضيف مكانك»' },
  { k:/احجز|حجز|احجز عند|موعد/, a:'الحجز بيتم من صفحة الدكتور: افتح صفحته واضغط «اطلب حجز»، ولو المكان مش بيدعم الحجز بتلاقي زرار «اتصل» ورقم التليفون على الصفحة.', go:'#/clinic', goLabel:'روح لدليل عيادتنا' },
  { k:/اقيم|تقييم|نجوم|اقيم المكان/, a:'افتح صفحة المكان واضغط «قيّم المكان»، اختار النجوم واكتب تعليقك لو حبيت. التقييم بيظهر على الكارت على طول.', go:'#/doors', goLabel:'افتح الأقسام' },
  { k:/صفحه ليا|اعمل صفحه|صفحه شخصيه|ملكيه|امتلك|صاحب الصفحه/, a:'من صفحة المكان اللي بتاعك اضغط «اطلب صفحة المكان»، وبعد موافقة الإدارة الصفحة بتبقى بتاعتك وتقدر تعدّل النبذة والمواعيد والسعر والخبرة من «عدّل صفحتك».', go:'#/doors', goLabel:'افتح الأقسام' },
  { k:/اعلان|وظيفه|انشر|نشر/, a:'الإعلانات والوظائف من باب «إعلانات ووظائف»: اضغط «أضف إعلان» أو «أضف وظيفة»، وبعد موافقة الإدارة الإعلان بيظهر للناس.', go:'#/ads', goLabel:'افتح إعلانات ووظائف' },
  { k:/اشعار|تنبيه|نوتيف/, a:'الإشعارات بتتفعّل من زرار تفعيل الإشعارات اللي بيظهر في أول التطبيق، وبعدها بيوصلك جديد الأقسام اللي تهمك.', go:'#/doors', goLabel:'افتح الأقسام' },
  { k:/مناسبات|فرح|وفيات|عزا/, a:'باب «المناسبات» فيه أفراح وخطوبة ووفيات، وتقدر تنشر مناسبتك من «انشر مناسبة» بعد موافقة الإدارة.', go:'#/occ', goLabel:'افتح المناسبات' },
  { k:/ازاي بتشتغل|ازاي التطبيق|ايه التطبيق|مين عامل|عن التطبيق/, a:'«دليل بلدي» دليل خدمات لكفر تصفا وكفر شكر ومنيا القمح: عيادات وصيدليات، محلات، صنايعية، خدماتي، مدرسين، إعلانات ووظائف، ومناسبات. كل باب بفلتره وقايمته، والبحث الذكي بيشتغل من غير نت.' }
];

function askV112(q){
  var raw = String(q == null ? '' : q).trim();
  if (!raw) return null;
  if (/^كل المناطق\s*:/.test(raw)) raw = raw.replace(/^كل المناطق\s*:/, '').trim();
  var nq = nz2(raw);
  var out = { q:raw, text:'', items:[], chips:chipsFromData(), go:'', goLabel:'' };
  var pool = rows();
  if (!pool.length) return null;
  var askedArea = detectArea(nq, pool);

  /* ٠) تحية */
  if (/^(السلام عليكم|سلام عليكم|اهلا|اهلا وسهلا|هاي|هلا|مرحبا|صباح الخير|مساء الخير|ازيك|اخبارك)/.test(nq)){
    out.text = 'أهلاً بيك 👋 أنا مساعد «دليل بلدي». اسألني عن دكتور أو صيدلية أو محل أو صنايعي أو مدرس، أو «مين فاتح دلوقتي»، أو إزاي تضيف مكانك.';
    return out;
  }

  /* ١) أسئلة عن التطبيق */
  var isHow = /ازاي|إزاي|كيف|طريقه|طريقة|اعمل ايه|اعمل ايه/.test(nq);
  for (var i = 0; i < HOWTO.length; i++){
    if (isHow && HOWTO[i].k.test(nq)){
      out.text = HOWTO[i].a;
      if (HOWTO[i].go){ out.go = HOWTO[i].go; out.goLabel = HOWTO[i].goLabel; }
      return out;
    }
  }

  /* ٢) مقارنة بين مكانين */
  if (/قارن|الفرق بين|افضل من|احسن من/.test(nq)){
    var base = raw.replace(/(قارن\s+بين|قارن\s+لي|قارن|الفرق\s+بين|افضل\s+من|احسن\s+من)/g, ' ').trim();
    var parts = base.split(/\s+و\s*|\s+ولا\s*|\s+vs\s*|\s+VS\s*|\s+مع\s+|\s*،\s*|\s*,\s*/).map(function(x){ return x.trim(); }).filter(function(x){ return x.length > 2; });
    if (parts.length >= 2){
      var fa = findByName(parts[0], pool)[0] || null;
      var fb = findByName(parts[1], pool)[0] || null;
      if (fa && fb){
        function cmpLine(r){
          var rows2 = [];
          rows2.push('النوع: ' + (labelOf(r) + (r.spec ? ' — ' + r.spec : '')));
          rows2.push('المنطقة: ' + (r.area || 'مش مسجلة'));
          rows2.push('التقييم: ' + (r.rating != null ? ('★ ' + (Math.round(r.rating * 10) / 10) + (r.reviews ? ' (' + r.reviews + ' مقيّم)' : '')) : 'مفيش تقييم'));
          rows2.push('الخبرة: ' + (r.years != null ? (r.years + ' سنة' + (r.startYear ? ' (من ' + r.startYear + ')' : '')) : 'مش مسجلة'));
          var hh = '';
          try { if (window.hoursText) hh = hoursText(r.o); } catch(e){}
          if (!hh && r.o && r.o.hours) hh = String(r.o.hours).slice(0, 40);
          rows2.push('المواعيد: ' + (hh || 'مش مسجلة'));
          rows2.push('التليفون: ' + (r.phones[0] ? r.phones[0] : 'مش مسجل'));
          return '<b>' + esc(r.name) + '</b><br>' + rows2.map(function(x){ return esc(x); }).join(' · ');
        }
        out.text = cmpLine(fa) + '<br><br>' + cmpLine(fb);
        out.items = [item(fa), item(fb)];
        return out;
      }
      var missing = [];
      if (!fa) missing.push(parts[0]);
      if (!fb) missing.push(parts[1]);
      if (missing.length){
        out.text = 'ملقيتش «' + esc(missing.join('» و«')) + '» في الدليل. اكتب الاسم زي ما هو على الكارت أو جرّب اسم أقصر.';
        if (fa) out.items = [item(fa)];
        if (fb) out.items = (out.items || []).concat([item(fb)]);
        return out;
      }
    }
  }

  /* ٣) فاتح دلوقتي */
  if (/فاتح|شغال دلوقتي|مفتوح|بيفتح|مقفول|قافل/.test(nq)){
    var wantOpen = !/مقفول|قافل/.test(nq);
    var aPool = askedArea ? pool.filter(function(r){ return inArea(r, askedArea); }) : pool;
    var cand = filterRows(raw, aPool).filter(function(r){ return r.kind !== 't'; });
    if (!cand.length) cand = aPool.filter(function(r){ return r.kind !== 't'; });
    var withHours = cand.filter(function(r){ return openNow(r) !== null; });
    var list = withHours.filter(function(r){ return openNow(r) === wantOpen; });
    if (!list.length){
      out.text = wantOpen ? 'مفيش حد مسجّل مواعيده إنه فاتح دلوقتي. جرّب تشوف المواعيد على صفحة المكان أو كلّمه بالتليفون.'
                          : 'مفيش حد مسجّل إنه مقفول دلوقتي من اللي ليه مواعيد.';
      return out;
    }
    out.text = (wantOpen ? 'دول فاتحين دلوقتي' : 'دول مقفولين دلوقتي') + ' (' + list.length + '): ' +
      esc(list.slice(0, 3).map(function(r){ return r.name; }).join(' · ')) +
      (list.length > 3 ? ' وكمان ' + (list.length - 3) + ' غيرهم' : '');
    out.items = list.slice(0, 4).map(item);
    return out;
  }

  /* ٤) الأعلى تقييم */
  if (/اعلي تقييم|احسن تقييم|افضل تقييم|اعلي نجوم|احسن نجوم|متوسط النجوم/.test(nq)){
    var rPool = askedArea ? pool.filter(function(r){ return inArea(r, askedArea); }) : pool;
    var rated = filterRows(raw, rPool).filter(function(r){ return r.rating != null; });
    if (!rated.length) rated = rPool.filter(function(r){ return r.rating != null; });
    rated.sort(function(a, b){ return (b.rating - a.rating) || ((b.reviews || 0) - (a.reviews || 0)); });
    if (!rated.length){ out.text = 'لسه مفيش تقييمات مسجّلة. أول ما الناس تقيّم هتلاقي الترتيب هنا.'; return out; }
    var top = rated[0];
    out.text = 'الأعلى تقييم: <b>' + esc(top.name) + '</b> ★ ' + (Math.round(top.rating * 10) / 10) +
      (top.reviews ? ' (' + top.reviews + ' تقييم)' : '') +
      (rated[1] ? ' — وبعده ' + esc(rated[1].name) + ' ★ ' + (Math.round(rated[1].rating * 10) / 10) : '');
    out.items = rated.slice(0, 4).map(item);
    return out;
  }

  /* ٥) الأرخص */
  if (/ارخص|اقل سعر|رخيص|بكام|سعره|السعر/.test(nq)){
    var pPool = askedArea ? pool.filter(function(r){ return inArea(r, askedArea); }) : pool;
    var priced = filterRows(raw, pPool).filter(function(r){ return r.fee != null; });
    if (!priced.length) priced = pPool.filter(function(r){ return r.fee != null; });
    priced.sort(function(a, b){ return a.fee - b.fee; });
    if (!priced.length){ out.text = 'مفيش أسعار مسجّلة على الكروت دلوقتي.'; return out; }
    out.text = 'الأرخص: <b>' + esc(priced[0].name) + '</b> بـ ' + priced[0].fee + ' جنيه' +
      (priced[1] ? ' — وبعده ' + esc(priced[1].name) + ' بـ ' + priced[1].fee + ' جنيه' : '');
    out.items = priced.slice(0, 4).map(item);
    return out;
  }

  /* ٦) الخبرة */
  if (/خبره|خبرة|سنين|شغل من|بيشتغل من|قديم/.test(nq)){
    var ePool = askedArea ? pool.filter(function(r){ return inArea(r, askedArea); }) : pool;
    var exp = filterRows(raw, ePool).filter(function(r){ return r.years != null; });
    if (!exp.length) exp = ePool.filter(function(r){ return r.years != null; });
    exp.sort(function(a, b){ return b.years - a.years; });
    if (!exp.length){ out.text = 'مفيش حد مسجّل سنوات خبرة لحد الآن. صاحب المكان يقدر يكتبها من «عدّل صفحتك».'; return out; }
    var e0 = exp[0];
    out.text = 'أطول خبرة: <b>' + esc(e0.name) + '</b> — ' + e0.years + ' سنة' +
      (e0.startYear ? ' (من ' + e0.startYear + ')' : '') +
      (exp[1] ? '، وبعده ' + esc(exp[1].name) + ' — ' + exp[1].years + ' سنة' : '');
    out.items = exp.slice(0, 4).map(item);
    return out;
  }

  /* ٧) الأقرب */
  if (/الاقرب|اقرب|قريب مني|جنبي|حواليا/.test(nq)){
    var loc = null;
    try { loc = window.LOC || window.LASTLOC || null; } catch(e){}
    if (!loc || loc.lat == null){
      out.text = 'محتاج أعرف مكانك الأول — اضغط «حدد موقعي» في صفحة المكان أو فعّل الموقع في المتصفح وأنا أرتّبلك الأقرب.';
      return out;
    }
    out.text = 'ترتيب الأقرب ليك محتاج إحداثيات الأماكن — افتح «الأقرب ليك» في أي قسم وهو بيرتّبهم على الخريطة.';
    return out;
  }

  /* ٨) اسم مكان / نوع */
  var tw = typeWords();
  var qt = tokensOf(raw);
  var hasTypeWord = qt.some(function(w){ return tw[w]; });
  var basePool = askedArea ? pool.filter(function(r){ return inArea(r, askedArea); }) : pool;
  var byName = findByName(raw, basePool);
  var strict = typeFilter(qt, basePool);
  var filteredFirst = (strict && strict.length) ? filterRows(raw, strict) : filterRows(raw, basePool);
  if (strict && strict.length && !filteredFirst.length) filteredFirst = strict;

  /* المنطقة مطلوبة ومالقيناش فيها حاجة → بنقول ونقترح كل المناطق */
  if (askedArea && !byName.length && !filteredFirst.length){
    var noAreaQ = raw;
    areaList(pool).forEach(function(a){ noAreaQ = noAreaQ.split(a).join(' '); });
    noAreaQ = noAreaQ.replace(/\s+/g, ' ').trim();
    out.text = 'مفيش نتايج في «' + esc(askedArea) + '» للنوع/الكلمة دي. تحب أدوّر في كل المناطق؟';
    out.chips = ['كل المناطق: ' + noAreaQ].concat(chipsFromData().slice(0, 4));
    return out;
  }
  if (hasTypeWord && strict && !strict.length){
    var w = qt.filter(function(x){ return tw[x]; })[0] || '';
    out.text = 'مفيش ' + esc(w) + (askedArea ? ' في «' + esc(askedArea) + '»' : '') + ' متسجل في الدليل دلوقتي. لو تعرف حد قولنا عليه من «ضيف مكانك».';
    out.go = '#/add'; out.goLabel = 'ضيف مكانك';
    return out;
  }
  if (hasTypeWord && filteredFirst.length){
    var wantBest = /احسن|افضل|أحسن|أفضل/.test(nq);
    var lst = filteredFirst;
    if (wantBest){
      var rated2 = lst.filter(function(r){ return r.rating != null; });
      if (rated2.length){
        rated2.sort(function(a, b){ return (b.rating - a.rating) || ((b.reviews || 0) - (a.reviews || 0)); });
        lst = rated2;
      }
    }
    out.text = (wantBest && lst[0].rating != null ? 'الأحسن تقييمًا: <b>' + esc(lst[0].name) + '</b> ★ ' + (Math.round(lst[0].rating * 10) / 10) + ' — ' : 'لقيت ' + lst.length + ' نتيجة: ') +
      esc(lst.slice(0, 3).map(function(r){ return r.name; }).join(' · ')) + (lst.length > 3 ? ' وغيرهم' : '');
    out.items = lst.slice(0, 5).map(item);
    return out;
  }
  if (byName.length){
    var r0 = byName[0];
    out.text = '<b>' + esc(r0.name) + '</b> — ' + esc(shortLine(r0)) +
      (r0.phones[0] ? ' · <span dir="ltr">' + esc(r0.phones[0]) + '</span>' : '');
    out.items = byName.slice(0, 4).map(item);
    return out;
  }

  /* ٩) فلترة بالمنطقة/النوع/التخصص */
  var filtered = filteredFirst.length ? filteredFirst : filterRows(raw, pool);
  if (filtered.length){
    out.text = 'لقيت ' + filtered.length + ' نتيجة' + (filtered.length > 1 ? '' : '') + ': ' +
      esc(filtered.slice(0, 3).map(function(r){ return r.name; }).join(' · ')) +
      (filtered.length > 3 ? ' وغيرهم' : '');
    out.items = filtered.slice(0, 5).map(item);
    return out;
  }

  /* ١٠) نوع معروف بس مفيش منه حاجة */
  try {
    var known = {};
    if (window.TYPES) Object.keys(window.TYPES).forEach(function(k){ known[nz2(k)] = window.TYPES[k].ar; });
    var qtok = nq.split(' ');
    var kk = Object.keys(known);
    for (var z = 0; z < kk.length; z++){
      var k = kk[z];
      var arTok = nz2(known[k]).split(' ');
      var hit = qtok.indexOf(k) >= 0 || arTok.some(function(w){ return w.length > 2 && qtok.indexOf(w) >= 0; });
      if (hit){
        out.text = 'مفيش ' + known[k] + ' متسجل في الدليل دلوقتي. لو تعرف واحد قولنا عليه من «ضيف مكانك» وهو ينزل بعد المراجعة.';
        out.go = '#/add'; out.goLabel = 'ضيف مكانك';
        return out;
      }
    }
  } catch(e){}

  /* ١١) سؤال عن حاجة مش موجودة */
  if (/فيه|عندكم|فين|هل|ممكن الاقي/.test(nq)){
    var noun = qt.filter(function(w){ return STOP.indexOf(w) < 0; }).slice(0, 3).join(' ');
    out.text = 'مفيش حاجة مطابقة لـ«' + esc(noun || raw) + '» في الدليل. جرّب اسم المكان أو نوعه أو المنطقة، أو ضيفه من «ضيف مكانك».';
    out.go = '#/add'; out.goLabel = 'ضيف مكانك';
    return out;
  }

  return null;   /* مش عارف → المحرك القديم يجاوب */
}

/* الاعتراض: بنستخدم محرك v112 الأول، ولو مرجّعش حاجة بنكمّل بالمحرك القديم */
function askHook(){
  if (!window.AI || window.AI.__v112) return;
  var orig = window.AI.answer;
  window.AI.__v112 = true;
  window.AI.answer = function(q){
    try { var a = askV112(q); if (a && a.text) return a; } catch(e){}
    return orig.apply(null, arguments);
  };
  window.V112 = { ask:askV112, idx:function(){ return rows().length; } };
}

function hookAiScreen(){
  if (D.__v112Hook) return;
  D.__v112Hook = true;
  D.addEventListener('submit', function(ev){
    if (ev.target && ev.target.id === 'aiIn') ev.preventDefault();
  }, true);
  D.addEventListener('click', function(ev){
    var b = ev.target.closest ? ev.target.closest('#aiSend') : null;
    if (!b) return;
    var inp = D.getElementById('aiIn');
    if (!inp) return;
    var v = String(inp.value || '').trim();
    if (!v) return;
    ev.stopPropagation(); ev.preventDefault();
    inp.value = '';
    try {
      window.AI.incoming({ who:'u', text:v });
      var a = (window.AI && window.AI.answer ? window.AI.answer(v) : askV112(v));
      window.AI.incoming({ who:'b', text:a.text, items:a.items, go:a.go, goLabel:a.goLabel, chips:a.chips, src:a.src });
    } catch(e){}
  }, true);
  D.addEventListener('keydown', function(ev){
    if (!ev.target || ev.target.id !== 'aiIn' || ev.key !== 'Enter') return;
    ev.stopPropagation(); ev.preventDefault();
    var b = D.getElementById('aiSend');
    if (b) b.click();
  }, true);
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
  askHook();
  hookAiScreen();
  hookFormSave();
  new MutationObserver(schedule).observe(app, { childList:true, subtree:true });
  window.addEventListener('hashchange', schedule);
  schedule();
}

if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start);
else start();
})();
