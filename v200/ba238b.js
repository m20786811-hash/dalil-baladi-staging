/* تطبيق — مجمّع (v238b) */

/* ===== v175-teachers.js ===== */
/* v175: باب المدرسين — مواعيد (مادة × صف)، مجموعات، طلب حجز، أسعار، مراجعة محتوى */
(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var busy=false, lastKey='';

  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function sheet(h){ try{ window.openSheet && window.openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && window.closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function hm(t){ if(!t) return ''; var p=String(t).split(':'); var h=parseInt(p[0],10), m=p[1]||'00';
    var ap = h>=12 ? 'م' : 'ص'; var hh = h%12; if(hh===0) hh=12; return hh+':'+m+' '+ap; }
  function itemOf(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m ? 't:'+m[1] : ''; }
  function ownerId(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m ? m[1] : ''; }
  function isAdminRoute(){ return /^#\/admin/.test(location.hash||''); }
  function signedIn(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }

  /* ---------- public teacher page ---------- */
  function pubHTML(card, groups, slots){
    var h='<div class="mg-wrap" id="tSec">';
    var pm = card && card.price_month ? String(card.price_month) : '';
    var ps = card && card.price_session ? String(card.price_session) : '';
    if(pm || ps){
      h+='<div class="mg-sec">الأسعار</div>';
      if(pm) h+='<div class="req" style="margin-top:8px"><div class="req-name">شهري</div><div class="req-when" style="font-size:13px">'+esc(pm)+'</div></div>';
      if(ps) h+='<div class="req" style="margin-top:8px"><div class="req-name">بالحصة</div><div class="req-when" style="font-size:13px">'+esc(ps)+'</div></div>';
    }
    if(card && card.grades && card.grades.length){
      h+='<div class="mg-fine" style="margin-top:8px">الصفوف: '+esc(card.grades.join(' · '))+'</div>';
    }
    if(slots && slots.length){
      h+='<div class="mg-sec">مواعيد متاحة للحجز</div>';
      var bySub={}, order=[];
      slots.forEach(function(s){ var k=String(s.subject||'')+'|'+String(s.grade||''); if(!bySub[k]){ bySub[k]=[]; order.push(k); } bySub[k].push(s); });
      order.forEach(function(k){
        var arr=bySub[k], f=arr[0];
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(f.subject||'')+(f.grade?' · '+esc(f.grade):'')+(f.stage?' ('+esc(f.stage)+')':'')+'</div>';
        arr.forEach(function(s){
          var full = Number(s.taken||0) >= Number(s.capacity||1);
          var label = DAYS[Number(s.day)] + ' · ' + (s.period ? esc(s.period) : hm(s.start_time) + (s.end_time ? ' – ' + hm(s.end_time) : ''));
          h+='<div class="req-when" style="font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px">'+
             '<span>'+label+(full?' · <b style="color:#A33">مكتمل</b>':'')+'</span>'+
             (full?'':'<button class="mini" data-tbook="'+esc(s.id)+'" data-tsub="'+esc(f.subject||'')+'" data-tgrade="'+esc(f.grade||'')+'" data-tlabel="'+esc(label)+'">احجز</button>')+
             '</div>';
        });
        h+='</div>';
      });
    }
    if(groups && groups.length){
      h+='<div class="mg-sec">جدول المجموعات</div>';
      groups.forEach(function(g){
        var when = (g.day!=null? DAYS[Number(g.day)] : '') + (g.start_time ? ' · '+hm(g.start_time)+(g.end_time?' – '+hm(g.end_time):'') : '');
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(g.subject||'')+(g.grade?' — '+esc(g.grade):'')+(g.stage?' ('+esc(g.stage)+')':'')+'</div>'+
           '<div class="req-when" style="font-size:12px">'+esc(when)+(g.place?' · '+esc(g.place):'')+(g.price?' · '+esc(g.price):'')+(g.capacity?' · عدد '+esc(String(g.capacity)):'')+'</div>'+
           (g.note?'<div class="req-when" style="font-size:12px">'+esc(g.note)+'</div>':'')+'</div>';
      });
    }
    h+='</div>';
    return h;
  }

  /* بنتأكد إن المستخدم بيكتب في خانة جوه القسم — ساعتها منعيدش الرسم */
  function typingIn(sec){
    try{
      var a=document.activeElement; if(!a||!sec.contains(a)) return false;
      var tg=String(a.tagName||'').toUpperCase();
      return tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT';
    }catch(e){ return false; }
  }
  function paintPublic(){
    var item=itemOf(); if(!item) return;
    var app=document.getElementById('app'); if(!app) return;
    var cur=document.getElementById('tSec');
    if(cur && typingIn(cur)) return;
    if(busy) return; busy=true;
    Promise.all([
      rpc('teacher_card',{p_item:item}),
      rpc('teacher_groups_public',{p_item:item}),
      rpc('teacher_slots_public',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(itemOf()!==item) return;
      var card = res[0] && !res[0].error ? res[0].data : null;
      var groups = res[1] && !res[1].error ? (res[1].data||[]) : [];
      var slots = res[2] && !res[2].error ? (res[2].data||[]) : [];
      if(!card && !groups.length && !slots.length) return;
      var sig=JSON.stringify([card,groups,slots]);
      var have=document.getElementById('tSec');
      if(have && have.getAttribute('data-sig')===sig) return;
      var box=document.createElement('div');
      box.innerHTML=pubHTML(card, groups, slots);
      var sec=box.firstChild;
      sec.setAttribute('data-sig',sig);
      if(have && have.parentNode) have.remove();
      var qa=document.getElementById('qaBox'), tb=app.querySelector('.tabbar');
      if(qa&&qa.parentNode) qa.parentNode.insertBefore(sec,qa);
      else if(tb) app.insertBefore(sec,tb);
      else app.appendChild(sec);
    }, function(){ busy=false; });
  }

  function bookSheet(item, slotId, subject, grade, label){
    if(!signedIn()){ toast('سجّل دخول الأول عشان تبعت طلب حجز'); return; }
    sheet('<h3>طلب حجز</h3>'+
      '<p>'+esc(subject||'')+(grade?' — '+esc(grade):'')+'<br><b>'+esc(label||'')+'</b></p>'+
      '<div class="field"><label>اسمك</label><input id="tbName" type="text" maxlength="40" placeholder="الاسم"></div>'+
      '<div class="field"><label>موبايلك</label><input id="tbPhone" type="tel" maxlength="11" dir="ltr" placeholder="01xxxxxxxxx"></div>'+
      '<div class="field"><label>ملاحظة (اختياري)</label><input id="tbNote" type="text" maxlength="120" placeholder="مثلاً: الصف الثالث الإعدادي"></div>'+
      '<div class="rev-msg" id="tbMsg"></div>'+
      '<button class="btn btn-p" id="tbSend">ابعت الطلب</button><button class="close">إلغاء</button>');
    var btn=document.getElementById('tbSend');
    btn&&btn.addEventListener('click',function(){
      var nm=(document.getElementById('tbName').value||'').trim();
      var ph=(document.getElementById('tbPhone').value||'').replace(/[^0-9]/g,'');
      var nt=(document.getElementById('tbNote').value||'').trim();
      var m=document.getElementById('tbMsg');
      if(nm.length<2){ m.textContent='اكتب اسمك'; return; }
      if(!/^01[0-9]{9}$/.test(ph)){ m.textContent='رقم الموبايل لازم ١١ رقم ويبدأ بـ 01'; return; }
      btn.disabled=true; m.textContent='بنبعت…';
      rpc('booking_create_teacher',{p_item:item,p_name:nm,p_phone:ph,p_slot:slotId,p_note:nt||null}).then(function(r){
        btn.disabled=false;
        if(r.error){ m.textContent=msg(r)||'حصلت مشكلة'; return; }
        var d=r.data||{};
        closeS();
        toast('طلبك راح للمدرس — رقم الحجز '+String(d.ref_code||''));
        paintPublic();
      });
    });
  }

  /* ---------- owner screen ---------- */
  function ownerHTML(item, card, slots, groups, bookings){
    var h='<div class="mg-wrap" id="tSec"><div class="mg-sec">الأسعار</div>'+
      '<div class="field"><label>سعر الشهر</label><input id="tpMonth" type="text" maxlength="40" value="'+esc(card&&card.price_month||'')+'" placeholder="مثال: ٣٠٠ جنيه"></div>'+
      '<div class="field"><label>سعر الحصة</label><input id="tpSess" type="text" maxlength="40" value="'+esc(card&&card.price_session||'')+'" placeholder="مثال: ٧٥ جنيه"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tpSave">احفظ الأسعار</button></div>';
    h+='<div class="mg-sec">مواعيدي (مادة × صف)</div>';
    if(slots.length){
      slots.forEach(function(s){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(s.subject||'')+(s.grade?' · '+esc(s.grade):'')+' <span class="mg-fine">'+DAYS[Number(s.day)]+' '+(s.period?esc(s.period):hm(s.start_time))+' · '+esc(String(s.taken||0))+'/'+esc(String(s.capacity||1))+'</span></div>'+
           '<div class="mg-act"><button class="mini" data-tsdel="'+esc(s.id)+'">امسح</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش مواعيد لسه.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف ميعاد</div>'+
      '<div class="field"><label>المادة</label><input id="tsSub" type="text" maxlength="40" placeholder="مثال: علوم"></div>'+
      '<div class="field"><label>الصف</label><input id="tsGrade" type="text" maxlength="40" placeholder="مثال: الثالث الإعدادي"></div>'+
      '<div class="field"><label>اليوم</label><select id="tsDay">'+DAYS.map(function(d,i){return '<option value="'+i+'">'+d+'</option>'}).join('')+'</select></div>'+
      '<div class="field"><label>من (مثال 17:00)</label><input id="tsFrom" type="text" dir="ltr" placeholder="17:00"></div>'+
      '<div class="field"><label>لـ (اختياري)</label><input id="tsTo" type="text" dir="ltr" placeholder="18:30"></div>'+
      '<div class="field"><label>عدد الطلبة في الميعاد</label><input id="tsCap" type="number" min="1" max="50" value="1"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tsAdd">ضيف الميعاد</button></div></div>';
    h+='<div class="mg-sec">جدول المجموعات</div>';
    if(groups.length){
      groups.forEach(function(g){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(g.subject||'')+(g.grade?' — '+esc(g.grade):'')+' <span class="mg-fine">'+(g.day!=null?DAYS[Number(g.day)]:'')+' '+(g.start_time?hm(g.start_time):'')+(g.price?' · '+esc(g.price):'')+'</span></div>'+
           '<div class="mg-act"><button class="mini" data-tgdel="'+esc(g.id)+'">امسح</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش مجموعات لسه.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف مجموعة</div>'+
      '<div class="field"><label>المادة</label><input id="tgSub" type="text" maxlength="40"></div>'+
      '<div class="field"><label>الصف</label><input id="tgGrade" type="text" maxlength="40" placeholder="مثال: الثاني الثانوي"></div>'+
      '<div class="field"><label>اليوم</label><select id="tgDay"><option value="">—</option>'+DAYS.map(function(d,i){return '<option value="'+i+'">'+d+'</option>'}).join('')+'</select></div>'+
      '<div class="field"><label>من</label><input id="tgFrom" type="text" dir="ltr" placeholder="17:00"></div>'+
      '<div class="field"><label>لـ</label><input id="tgTo" type="text" dir="ltr" placeholder="19:00"></div>'+
      '<div class="field"><label>المكان</label><input id="tgPlace" type="text" maxlength="80"></div>'+
      '<div class="field"><label>السعر</label><input id="tgPrice" type="text" maxlength="40"></div>'+
      '<div class="field"><label>عدد الطلبة</label><input id="tgCap" type="number" min="1" max="100"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="tgAdd">ضيف المجموعة</button></div></div>';
    h+='<div class="mg-sec">طلبات الحجز</div>';
    if(bookings.length){
      bookings.forEach(function(b){
        var st=b.status==='confirmed'?'مؤكد':(b.status==='canceled'?'ملغي':(b.status==='done'?'خلص':'مستني'));
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(b.name||'')+' · '+esc(b.subject||'')+(b.grade?' — '+esc(b.grade):'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+esc(b.day_text||'')+' '+esc(b.period||'')+' · '+esc(b.phone||'')+' · '+st+(b.alt_day?' · اقترحت '+esc(b.alt_day)+' '+esc(b.alt_period||''):'')+'</div>'+
          '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          '<button class="mini" data-tbconf="'+esc(b.id)+'">تأكيد</button>'+
          '<button class="mini" data-tbprop="'+esc(b.id)+'">اقترح ميعاد</button>'+
          '<button class="mini" data-tbcanc="'+esc(b.id)+'">إلغاء</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش طلبات لسه.</div>';
    h+='</div>';
    return h;
  }

  function paintOwner(){
    var id=ownerId(); if(!id) return;
    var item='t:'+id;
    var app=document.getElementById('app'); if(!app) return;
    var cur=document.getElementById('tSec');
    /* متلمسش الفورم وانت بتكتب جواه: الرسم المتكرر كان بيمسح اللي المستخدم كتبه */
    if(cur && typingIn(cur)) return;
    if(busy) return; busy=true;
    Promise.all([
      rpc('teacher_card',{p_item:item}),
      rpc('teacher_slots_owner',{p_item:item}),
      rpc('teacher_groups_owner',{p_item:item}),
      rpc('teacher_booking_list',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(ownerId()!==id) return;
      if(res[1] && res[1].error && /الصلاحية/.test(msg(res[1])||'')) return;
      var sig=JSON.stringify([res[0]&&res[0].data, res[1]&&res[1].data, res[2]&&res[2].data, res[3]&&res[3].data]);
      var have=document.getElementById('tSec');
      if(have && have.getAttribute('data-sig')===sig) return;
      var box=document.createElement('div');
      box.innerHTML=ownerHTML(item, res[0]&&res[0].data, res[1]&&(res[1].data||[]), res[2]&&(res[2].data||[]), res[3]&&(res[3].data||[]));
      var sec=box.firstChild, tb=app.querySelector('.tabbar');
      sec.setAttribute('data-sig',sig);
      if(have && have.parentNode) have.remove();
      if(tb) app.insertBefore(sec,tb); else app.appendChild(sec);
      /* شيل سطر «بنجيب صلاحيتك من السيرفر…» اللي بيفضل معلّق فوق الفورم */
      var ph=document.getElementById('owBody');
      if(ph && /بنجيب صلاحيتك/.test(ph.textContent||'')) ph.remove();
    }, function(){ busy=false; });
  }

  /* ---------- admin content review ---------- */
  function adminSheet(){
    if(!(window.SB&&SB.isStaff&&SB.isStaff())){ toast('الأدمن بس'); return; }
    sheet('<h3>مراجعة المحتوى</h3><div id="cmList">بنجيب…</div><button class="close">إغلاق</button>');
    var box=document.getElementById('cmList');
    Promise.all([ rpc('questions_pending',{p_limit:30}), rpc('reviews_admin',{p_limit:30,p_only_hidden:true}) ]).then(function(res){
      var qs=(res[0]&&!res[0].error?res[0].data:[])||[];
      var rs=(res[1]&&!res[1].error?res[1].data:[])||[];
      var h='<div class="mg-sec">أسئلة مستنية</div>';
      if(!qs.length) h+='<div class="mg-fine">مفيش أسئلة مستنية.</div>';
      qs.forEach(function(q){
        h+='<div class="req" style="margin-top:8px"><div class="req-when" style="font-size:12.5px">'+esc(q.body||'')+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px"><button class="mini" data-cmok="'+esc(q.id)+'">انشر</button>'+
           '<button class="mini" data-cmdel="'+esc(q.id)+'">امسح</button></div></div>';
      });
      h+='<div class="mg-sec">تقييمات مخفية</div>';
      if(!rs.length) h+='<div class="mg-fine">مفيش تقييمات مخفية.</div>';
      rs.forEach(function(r){
        h+='<div class="req" style="margin-top:8px"><div class="req-when" style="font-size:12.5px">'+esc(r.stars)+'★ '+esc(r.comment||'')+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px"><button class="mini" data-cmunhide="'+esc(r.id)+'">أظهره</button></div></div>';
      });
      box.innerHTML=h;
    });
  }

  function adminBtn(){
    if(!isAdminRoute()){ var b=document.getElementById('cmBtn'); if(b) b.remove(); return; }
    if(document.getElementById('cmBtn')) return;
    if(!(window.SB&&SB.isStaff&&SB.isStaff())) return;
    var btn=document.createElement('button');
    btn.id='cmBtn'; btn.className='btn btn-p';
    btn.style.cssText='position:fixed;left:14px;bottom:76px;z-index:60;width:auto;padding:10px 14px;font-size:12.5px';
    btn.textContent='مراجعة المحتوى';
    btn.addEventListener('click',adminSheet);
    document.body.appendChild(btn);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('[data-tbook],[data-tsdel],[data-tgdel],[data-tbconf],[data-tbprop],[data-tbcanc],[data-cmok],[data-cmdel],[data-cmunhide],#tsAdd,#tgAdd,#tpSave'):null;
    if(!b) return;
    var id=b.getAttribute('data-tbook');
    if(id){ bookSheet(itemOf(), id, b.getAttribute('data-tsub'), b.getAttribute('data-tgrade'), b.getAttribute('data-tlabel')); return; }
    var del=b.getAttribute('data-tsdel');
    if(del){ rpc('teacher_slot_del',{p_id:del}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); paintOwner(); }); return; }
    var gdel=b.getAttribute('data-tgdel');
    if(gdel){ rpc('teacher_group_del',{p_id:gdel}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); paintOwner(); }); return; }
    if(b.id==='tsAdd'){
      var p={subject:(document.getElementById('tsSub').value||'').trim(), grade:(document.getElementById('tsGrade').value||'').trim(),
             day:document.getElementById('tsDay').value, start_time:(document.getElementById('tsFrom').value||'').trim(),
             end_time:(document.getElementById('tsTo').value||'').trim()||null, capacity:document.getElementById('tsCap').value||1};
      if(!p.subject){ toast('اكتب المادة'); return; }
      if(!p.start_time){ toast('اكتب وقت البداية زي 17:00'); return; }
      rpc('teacher_slot_save',{p_item:'t:'+ownerId(),p_payload:p}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف'); paintOwner(); });
      return;
    }
    if(b.id==='tgAdd'){
      var g={subject:(document.getElementById('tgSub').value||'').trim(), grade:(document.getElementById('tgGrade').value||'').trim(),
             day:document.getElementById('tgDay').value||null, start_time:(document.getElementById('tgFrom').value||'').trim()||null,
             end_time:(document.getElementById('tgTo').value||'').trim()||null, place:(document.getElementById('tgPlace').value||'').trim()||null,
             price:(document.getElementById('tgPrice').value||'').trim()||null, capacity:document.getElementById('tgCap').value||null};
      if(!g.subject){ toast('اكتب المادة'); return; }
      rpc('teacher_group_save',{p_item:'t:'+ownerId(),p_payload:g}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضافت'); paintOwner(); });
      return;
    }
    if(b.id==='tpSave'){
      rpc('teacher_price_set',{p_item:'t:'+ownerId(),p_month:(document.getElementById('tpMonth').value||'').trim(),p_session:(document.getElementById('tpSess').value||'').trim()})
        .then(function(r){ if(r.error){toast(msg(r));return;} toast('اتحفظ'); paintOwner(); });
      return;
    }
    var conf=b.getAttribute('data-tbconf');
    if(conf){ rpc('teacher_booking_status',{p_booking_id:conf,p_status:'confirmed'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتأكد'); paintOwner(); }); return; }
    var canc=b.getAttribute('data-tbcanc');
    if(canc){ rpc('teacher_booking_status',{p_booking_id:canc,p_status:'canceled'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتلغى'); paintOwner(); }); return; }
    var prop=b.getAttribute('data-tbprop');
    if(prop){
      sheet('<h3>اقترح ميعاد تاني</h3><div class="field"><label>اليوم</label><input id="pbDay" type="text" maxlength="20" placeholder="مثال: السبت"></div>'+
        '<div class="field"><label>الوقت</label><input id="pbTime" type="text" maxlength="20" dir="ltr" placeholder="18:00"></div>'+
        '<button class="btn btn-p" id="pbSend">ابعت الاقتراح</button><button class="close">إلغاء</button>');
      document.getElementById('pbSend').addEventListener('click',function(){
        var d=(document.getElementById('pbDay').value||'').trim(), tt=(document.getElementById('pbTime').value||'').trim();
        if(!d){ toast('اكتب اليوم'); return; }
        rpc('teacher_booking_status',{p_booking_id:prop,p_status:'proposed',p_alt_day:d,p_alt_period:tt}).then(function(r){
          if(r.error){ toast(msg(r)); return; } closeS(); toast('اتبعت للطالب'); paintOwner();
        });
      });
      return;
    }
    var cmok=b.getAttribute('data-cmok');
    if(cmok){ rpc('question_moderate',{p_id:cmok,p_status:'approved'}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتنشر'); adminSheet(); }); return; }
    var cmdel=b.getAttribute('data-cmdel');
    if(cmdel){ rpc('question_admin_delete',{p_id:cmdel}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); adminSheet(); }); return; }
    var cmu=b.getAttribute('data-cmunhide');
    if(cmu){ rpc('review_unhide',{p_id:cmu}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتظاهر'); adminSheet(); }); return; }
  });

  /* عدد الفروع جنب اسم المكان على أي كارت */
  function decorate(){
    var arts=document.querySelectorAll('article.doc[data-go]');
    Array.prototype.forEach.call(arts,function(a){
      var go=a.getAttribute('data-go')||''; var m=go.match(/^#\/[sd]\/([A-Za-z0-9_-]+)/); if(!m) return;
      var nm=a.querySelector('.doc-name .nm'); if(!nm) return;
      var tags=a.querySelectorAll('.doc-name .tag');
      Array.prototype.forEach.call(tags,function(t){ if(/فرع واحد|فروع/.test(t.textContent||'')) t.remove(); });
      var rows=null; try{ rows=(window.BRS&&BRS.of)?BRS.of(m[1]):null; }catch(e){}
      var n=rows?rows.length:0;
      var cur=nm.querySelector('.brcount');
      if(!n){ if(cur) cur.remove(); return; }
      if(cur){ cur.textContent=(n===1?'فرع واحد':n+' فروع'); return; }
      var sp=document.createElement('span'); sp.className='brcount'; sp.textContent=(n===1?'فرع واحد':n+' فروع');
      nm.appendChild(document.createTextNode(' ')); nm.appendChild(sp);
    });
  }

  function tick(){
    var k=(location.hash||'');
    if(k!==lastKey) lastKey=k;
    decorate();
    if(itemOf()) paintPublic();
    else if(ownerId()) paintOwner();
    adminBtn();
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 700); });
  setInterval(tick, 6000);
  setTimeout(tick, 1800);
})();
;

/* ===== v176-teachers2.js ===== */
/* v176: باب المدرسين — الطلبة + الحضور + حصص الطالب */
(function(){
  var busy=false;
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function sheet(h){ try{ window.openSheet && window.openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && window.closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function signedIn(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function tid(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function today(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  var ST={present:'حاضر',absent:'غايب',late:'متأخر',excused:'بعذر'};

  /* ---------- owner: students + attendance ---------- */
  function ownerBox(students, att, date){
    var h='<div class="mg-wrap" id="tSec2">';
    h+='<div class="mg-sec">طلبتي ('+students.length+')</div>';
    h+='<div class="mg-act"><button class="mini" id="tsPull">اسحب من الحجوزات المؤكدة</button></div>';
    if(students.length){
      students.forEach(function(s){
        h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(s.name||'')+(s.active?'':' <span class="mg-fine">(متوقف)</span>')+'</div>'+
           '<div class="req-when" style="font-size:12px">'+esc(s.phone||'')+(s.grade?' · '+esc(s.grade):'')+(s.group_name?' · '+esc(s.group_name):'')+'</div>'+
           '<div class="req-when" style="font-size:12px">حضر '+esc(String(s.attended||0))+' · غاب '+esc(String(s.absent||0))+'</div>'+
           '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
           '<button class="mini" data-attp="'+esc(s.id)+'">حاضر</button>'+
           '<button class="mini" data-atta="'+esc(s.id)+'">غايب</button>'+
           '<button class="mini" data-attl="'+esc(s.id)+'">سجل الحضور</button>'+
           '<button class="mini" data-stdel="'+esc(s.id)+'">إيقاف</button></div></div>';
      });
    } else h+='<div class="mg-fine">مفيش طلبة لسه — ضيف واحد أو اسحب من الحجوزات.</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف طالب</div>'+
      '<div class="field"><label>الاسم</label><input id="stName" type="text" maxlength="40"></div>'+
      '<div class="field"><label>الموبايل</label><input id="stPhone" type="tel" maxlength="11" dir="ltr" placeholder="01xxxxxxxxx"></div>'+
      '<div class="field"><label>الصف</label><input id="stGrade" type="text" maxlength="40"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="stAdd">ضيف الطالب</button></div></div>';
    h+='<div class="mg-sec">الحضور</div>';
    h+='<div class="field"><label>تاريخ الحصة</label><input id="attDay" type="date" dir="ltr" value="'+esc(date)+'"></div>';
    if(att.length){
      att.slice(0,40).forEach(function(a){
        h+='<div class="req-when" style="font-size:12px;margin-top:6px">'+esc(a.day)+' · '+esc(a.student_name||'')+' · '+esc(ST[a.status]||a.status)+(a.by_who==='student'?' <span class="mg-fine">(سجّله الطالب)</span>':'')+'</div>';
      });
    } else h+='<div class="mg-fine">مفيش تسجيل حضور لسه.</div>';
    h+='</div>';
    return h;
  }

  function paintOwner(){
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var app=document.getElementById('app'); if(!app) return;
    var old=document.getElementById('tSec2'); if(old) old.remove();
    if(busy) return; busy=true;
    Promise.all([ rpc('teacher_students_list',{p_item:item}), rpc('attendance_list',{p_item:item}) ]).then(function(res){
      busy=false;
      if(oid()!==id) return;
      if(res[0] && res[0].error && /الصلاحية/.test(msg(res[0])||'')) return;
      var d=document.getElementById('attDay');
      var day=(d&&d.value)||today();
      var box=document.createElement('div');
      box.innerHTML=ownerBox(res[0]&&(res[0].data||[])||[], res[1]&&(res[1].data||[])||[], day);
      var sec=box.firstChild, t1=document.getElementById('tSec'), tb=app.querySelector('.tabbar');
      if(t1&&t1.parentNode) t1.parentNode.insertBefore(sec,t1.nextSibling);
      else if(tb) app.insertBefore(sec,tb);
      else app.appendChild(sec);
    }, function(){ busy=false; });
  }

  /* ---------- student: my sessions on the teacher page ---------- */
  function studentBox(rows, id){
    var mine=(rows||[]).filter(function(r){ return String(r.teacher_id)===String(id); });
    if(!mine.length) return '';
    var h='<div class="mg-wrap" id="tSec3"><div class="mg-sec">حصصي مع المدرس</div>';
    mine.forEach(function(r){
      h+='<div class="req" style="margin-top:8px"><div class="req-name">'+esc(r.subject||'')+(r.grade?' — '+esc(r.grade):'')+'</div>'+
         '<div class="req-when" style="font-size:12px">'+esc(r.day_text||'')+' '+esc(r.period||'')+
         (r.next_date?' · الجاية '+esc(r.next_date):'')+' · '+(r.status==='confirmed'?'مؤكد':'مستني تأكيد')+'</div></div>';
    });
    h+='<div class="mg-act"><button class="mini" id="attByRef">سجّل حضورك برقم الحجز</button></div></div>';
    return h;
  }

  function paintStudent(){
    var id=tid(); if(!id) return;
    if(!signedIn()) { var o=document.getElementById('tSec3'); if(o) o.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    var old=document.getElementById('tSec3'); if(old) old.remove();
    rpc('my_teacher_sessions').then(function(r){
      if(tid()!==id) return;
      var html=studentBox(r&&!r.error?(r.data||[]):[], id);
      if(!html) return;
      var box=document.createElement('div'); box.innerHTML=html;
      var sec=box.firstChild;
      var qa=document.getElementById('qaBox');
      if(qa&&qa.parentNode) qa.parentNode.insertBefore(sec,qa);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    });
  }

  function attByRefSheet(){
    sheet('<h3>سجّل حضورك</h3><p>اكتب رقم الحجز اللي المدرس أكّده.</p>'+
      '<div class="field"><label>رقم الحجز</label><input id="arRef" type="text" dir="ltr" maxlength="10" placeholder="ABC123"></div>'+
      '<div class="rev-msg" id="arMsg"></div>'+
      '<button class="btn btn-p" id="arGo">سجّل حاضر</button><button class="close">إلغاء</button>');
    var b=document.getElementById('arGo');
    b&&b.addEventListener('click',function(){
      var ref=(document.getElementById('arRef').value||'').trim();
      var m=document.getElementById('arMsg');
      if(!ref){ m.textContent='اكتب رقم الحجز'; return; }
      b.disabled=true;
      rpc('attendance_mark_by_ref',{p_ref:ref,p_status:'present'}).then(function(r){
        b.disabled=false;
        if(r.error){ m.textContent=msg(r)||'حصلت مشكلة'; return; }
        closeS(); toast('اتسجل حضورك'); paintStudent();
      });
    });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('[data-attp],[data-atta],[data-attl],[data-stdel],#stAdd,#tsPull,#attByRef'):null;
    if(!b) return;
    var id=oid(), item='t:'+id;
    var day=(document.getElementById('attDay')||{}).value||today();
    var p=b.getAttribute('data-attp'), a=b.getAttribute('data-atta'), l=b.getAttribute('data-attl'), del=b.getAttribute('data-stdel');
    if(p||a){
      rpc('attendance_mark',{p_item:item,p_student:p||a,p_day:day,p_status:p?'present':'absent'}).then(function(r){
        if(r.error){ toast(msg(r)); return; } toast(p?'اتسجل حاضر':'اتسجل غايب'); paintOwner();
      }); return;
    }
    if(l){
      rpc('attendance_student_history',{p_item:item,p_student:l}).then(function(r){
        var rows=(r&&!r.error?(r.data||[]):[]);
        sheet('<h3>سجل الحضور</h3>'+(rows.length?rows.map(function(x){return '<div class="req-when" style="font-size:12.5px;margin-top:6px">'+esc(x.day)+' · '+esc(ST[x.status]||x.status)+'</div>';}).join(''):'<div class="mg-fine">مفيش سجل.</div>')+'<button class="close">إغلاق</button>');
      }); return;
    }
    if(del){ rpc('teacher_student_del',{p_id:del}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتوقف'); paintOwner(); }); return; }
    if(b.id==='stAdd'){
      var payload={name:(document.getElementById('stName').value||'').trim(), phone:(document.getElementById('stPhone').value||'').trim(), grade:(document.getElementById('stGrade').value||'').trim()};
      if(payload.name.length<2){ toast('اكتب الاسم'); return; }
      rpc('teacher_student_save',{p_item:item,p_payload:payload}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف'); paintOwner(); }); return;
    }
    if(b.id==='tsPull'){
      rpc('teacher_students_from_bookings',{p_item:item}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتضاف '+((r.data||{}).added||0)+' طالب'); paintOwner(); }); return;
    }
    if(b.id==='attByRef'){ attByRefSheet(); return; }
  });

  function tick(){
    if(oid()) paintOwner();
    else if(tid()) paintStudent();
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 900); });
  setInterval(tick, 6000);
  setTimeout(tick, 2200);
})();
;

/* ===== v177-teachers3.js ===== */
/* v177: باب المدرسين — المدفوعات والمصاريف + تقرير الشهر */
(function(){
  var busy=false, lastKey='';
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function today(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  function thisMonth(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2); }
  function money(n){ var v=Number(n||0); if(!isFinite(v)) v=0; v=Math.round(v*100)/100;
    var s=(v%1===0)? String(v) : v.toFixed(2); return s; }
  var KINDS={monthly:'شهري',session:'حصة',other:'تاني'};
  var MON=new Date().getMonth();

  function monthVal(){ var i=document.getElementById('payMonth'); return (i&&i.value)||thisMonth(); }

  function shell(){
    var h='<div class="mg-wrap" id="tSec4">';
    h+='<div class="mg-sec">المدفوعات والمصاريف</div>';
    h+='<div class="field"><label>الشهر</label><input id="payMonth" type="month" dir="ltr" value="'+esc(thisMonth())+'"></div>';
    h+='<div id="paySum" class="mg-fine" style="margin-top:6px">…</div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف دفعة</div>'+
       '<div class="field"><label>الطالب (اختياري)</label><select id="payStudent"><option value="">بدون طالب</option></select></div>'+
       '<div class="field"><label>المبلغ (ج.م)</label><input id="payAmt" type="number" inputmode="decimal" min="1" step="any" dir="ltr" placeholder="300"></div>'+
       '<div class="field"><label>النوع</label><select id="payKind"><option value="monthly">شهري</option><option value="session">حصة</option><option value="other">تاني</option></select></div>'+
       '<div class="field"><label>تاريخ الدفع</label><input id="payDate" type="date" dir="ltr" value="'+esc(today())+'"></div>'+
       '<div class="field"><label>ملاحظة (اختياري)</label><input id="payNote" type="text" maxlength="60"></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="payAdd">سجّل الدفعة</button></div></div>';
    h+='<div class="mg-sec">دفعات الشهر</div><div id="payList"><div class="mg-fine">…</div></div>';
    h+='<div class="req" style="margin-top:10px"><div class="req-name">ضيف مصروف</div>'+
       '<div class="field"><label>اسم المصروف</label><input id="expTitle" type="text" maxlength="60" placeholder="ورق / باص / إيجار"></div>'+
       '<div class="field"><label>المبلغ (ج.م)</label><input id="expAmt" type="number" inputmode="decimal" min="1" step="any" dir="ltr"></div>'+
       '<div class="field"><label>التاريخ</label><input id="expDate" type="date" dir="ltr" value="'+esc(today())+'"></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="expAdd">سجّل المصروف</button></div></div>';
    h+='<div class="mg-sec">مصاريف الشهر</div><div id="expList"><div class="mg-fine">…</div></div>';
    h+='</div>';
    return h;
  }

  function ensure(){
    var id=oid(); if(!id) return false;
    var app=document.getElementById('app'); if(!app) return false;
    if(document.getElementById('tSec4')) return true;
    var box=document.createElement('div'); box.innerHTML=shell();
    var sec=box.firstChild;
    var prev=document.getElementById('tSec2')||document.getElementById('tSec');
    if(prev&&prev.parentNode) prev.parentNode.insertBefore(sec,prev.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    var m=document.getElementById('payMonth');
    m&&m.addEventListener('change', function(){ lastKey=''; refresh(true); });
    return true;
  }

  function refresh(force){
    var id=oid(); if(!id) return;
    if(!ensure()) return;
    if(busy) return;
    var item='t:'+id, mv=monthVal();
    var key=id+'|'+mv;
    if(!force && key===lastKey) return;
    busy=true;
    Promise.all([
      rpc('payments_list',{p_item:item,p_month:mv+'-01'}),
      rpc('expenses_list',{p_item:item,p_month:mv+'-01'}),
      rpc('teacher_report',{p_item:item,p_month:mv+'-01'}),
      rpc('teacher_students_list',{p_item:item})
    ]).then(function(res){
      busy=false;
      if(oid()!==id) return;
      var pays=(res[0]&&!res[0].error)?(res[0].data||[]):null;
      var exps=(res[1]&&!res[1].error)?(res[1].data||[]):null;
      var rep=(res[2]&&!res[2].error)?(res[2].data||null):null;
      var sts=(res[3]&&!res[3].error)?(res[3].data||[]):null;
      if(pays===null||exps===null){ return; }
      lastKey=key;
      var sum=document.getElementById('paySum');
      if(sum){
        if(rep){
          sum.innerHTML='المحصّل <b>'+esc(money(rep.income))+'</b> ج.م · المصاريف <b>'+esc(money(rep.expenses))+'</b> ج.م · الصافي <b>'+esc(money(rep.net))+'</b> ج.م'+
            (Number(rep.expected||0)>0?'<br>المتوقع من '+esc(String(rep.students||0))+' طالب: '+esc(money(rep.expected))+' ج.م':'');
        } else sum.textContent='مش عارفين نجيب التقرير';
      }
      var pl=document.getElementById('payList');
      if(pl){
        if(!pays.length) pl.innerHTML='<div class="mg-fine">مفيش دفعات الشهر ده.</div>';
        else pl.innerHTML=pays.slice(0,20).map(function(p){
          return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(p.student_name||'دفعة عامة')+'</div>'+
            '<div class="req-when" style="font-size:12.5px">'+esc(KINDS[p.kind]||p.kind)+' · <b>'+esc(money(p.amount))+'</b> ج.م · '+esc(p.paid_at||'')+
            (p.note?' · '+esc(p.note):'')+'</div>'+
            '<div class="mg-act"><button class="mini" data-paydel="'+esc(p.id)+'">امسح</button></div></div>';
        }).join('');
      }
      var el=document.getElementById('expList');
      if(el){
        if(!exps.length) el.innerHTML='<div class="mg-fine">مفيش مصاريف الشهر ده.</div>';
        else el.innerHTML=exps.slice(0,20).map(function(e){
          return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(e.title||'')+'</div>'+
            '<div class="req-when" style="font-size:12.5px"><b>'+esc(money(e.amount))+'</b> ج.م · '+esc(e.spent_at||'')+
            (e.note?' · '+esc(e.note):'')+'</div>'+
            '<div class="mg-act"><button class="mini" data-expdel="'+esc(e.id)+'">امسح</button></div></div>';
        }).join('');
      }
      var sel=document.getElementById('payStudent');
      if(sel&&sts){
        var cur=sel.value||'';
        sel.innerHTML='<option value="">بدون طالب</option>'+sts.filter(function(s){return s.active!==false;}).map(function(s){
          return '<option value="'+esc(s.id)+'">'+esc(s.name||'')+'</option>';
        }).join('');
        if(cur) sel.value=cur;
      }
    }, function(){ busy=false; });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('#payAdd,#expAdd,[data-paydel],[data-expdel]'):null;
    if(!b) return;
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var pd=b.getAttribute('data-paydel'), ed=b.getAttribute('data-expdel');
    if(pd){ rpc('payment_del',{p_id:pd}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسحت'); lastKey=''; refresh(true); }); return; }
    if(ed){ rpc('expense_del',{p_id:ed}).then(function(r){ if(r.error){toast(msg(r));return;} toast('اتمسح'); lastKey=''; refresh(true); }); return; }
    if(b.id==='payAdd'){
      var amt=parseFloat((document.getElementById('payAmt')||{}).value||'');
      if(!(amt>0)){ toast('اكتب المبلغ'); return; }
      var payload={amount:amt, kind:(document.getElementById('payKind')||{}).value||'monthly',
        student_id:(document.getElementById('payStudent')||{}).value||'',
        paid_at:(document.getElementById('payDate')||{}).value||today(),
        month:monthVal()+'-01', note:(document.getElementById('payNote')||{}).value||''};
      b.disabled=true;
      rpc('payment_save',{p_item:item,p_payload:payload}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        var a=document.getElementById('payAmt'); if(a) a.value='';
        var n=document.getElementById('payNote'); if(n) n.value='';
        toast('اتسجلت الدفعة'); lastKey=''; refresh(true);
      }); return;
    }
    if(b.id==='expAdd'){
      var title=((document.getElementById('expTitle')||{}).value||'').trim();
      var eamt=parseFloat((document.getElementById('expAmt')||{}).value||'');
      if(title.length<2){ toast('اكتب اسم المصروف'); return; }
      if(!(eamt>0)){ toast('اكتب المبلغ'); return; }
      var p2={title:title, amount:eamt, spent_at:(document.getElementById('expDate')||{}).value||today()};
      b.disabled=true;
      rpc('expense_save',{p_item:item,p_payload:p2}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        var tt=document.getElementById('expTitle'); if(tt) tt.value='';
        var ea=document.getElementById('expAmt'); if(ea) ea.value='';
        toast('اتسجل المصروف'); lastKey=''; refresh(true);
      }); return;
    }
  });

  function tick(){
    if(oid()) refresh(false);
    else { var o=document.getElementById('tSec4'); if(o) o.remove(); lastKey=''; }
  }
  window.addEventListener('hashchange', function(){ lastKey=''; setTimeout(tick, 1100); });
  setInterval(tick, 6000);
  setTimeout(tick, 2600);
})();
;

/* ===== media-store.js ===== */
/* v181: طبقة التخزين — مكان واحد لتغيير مكان تخزين صور المدرسين لاحقاً.
   دلوقتي: Supabase Storage (نفس bucket الصور ونفس سياسات الوصول بتاعة باقي التطبيق).
   لو احتاجنا ننقل التخزين (R2 / Worker / أي استضافة تانية) بنغيّر الملف ده بس:
   setHost({ put, remove, url }) أو تعديل الدوال تحت. */
(function(){
  var BUCKET='places', PREFIX='pages', EDGE=1600, Q=0.82, MAXSRC=12*1024*1024, MAXOUT=2*1024*1024;
  function cfg(){ try{ return window.SBCFG||{}; }catch(e){ return {}; } }
  function client(){ try{ return (window.SB && window.SB.client && SB.client()) || null; }catch(e){ return null; } }
  function base(){ var c=cfg(); return c.img||''; }
  function norm(item){ return String(item||'').replace(/[^a-z0-9]/gi,'_'); }

  function publicUrl(path){
    var c=cfg();
    if(c.img) return c.img + '/p/' + String(path).replace(/^\/+/,'');
    var cl=client();
    try{ return cl.storage.from(BUCKET).getPublicUrl(path).data.publicUrl||''; }catch(e){ return ''; }
  }
  function pathOf(url){
    var b=base(); var s=String(url||'');
    if(b && s.indexOf(b+'/p/')===0) return s.slice((b+'/p/').length);
    var m=s.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)$/);
    return m?m[1]:'';
  }

  function compress(file){
    return new Promise(function(res,rej){
      if(!file) return rej(new Error('مفيش صورة'));
      if(file.type && !/^image\//i.test(String(file.type))) return rej(new Error('الملف لازم يكون صورة (JPG أو PNG أو WebP)'));
      if(file.size > MAXSRC) return rej(new Error('الصورة كبيرة — أقصى حجم ١٢ ميجا'));
      var fr=new FileReader();
      fr.onerror=function(){ rej(new Error('الصورة مش مقروءة')); };
      fr.onload=function(){
        var im=new Image();
        im.onerror=function(){ rej(new Error('الصورة مش مقروءة')); };
        im.onload=function(){
          try{
            var sw=im.naturalWidth||im.width, sh=im.naturalHeight||im.height;
            if(!sw||!sh) return rej(new Error('الصورة مش مقروءة'));
            var sc=Math.min(1, EDGE/Math.max(sw,sh));
            var w=Math.max(1,Math.round(sw*sc)), h=Math.max(1,Math.round(sh*sc));
            var cv=document.createElement('canvas'); cv.width=w; cv.height=h;
            cv.getContext('2d').drawImage(im,0,0,w,h);
            cv.toBlob(function(b){ b?res(b):rej(new Error('الضغط فشل')); },'image/webp',Q);
          }catch(e){ rej(new Error('الصورة مش مقروءة')); }
        };
        im.src=fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function put(file, itemKey, tag){
    var cl=client();
    if(!cl) return Promise.reject(new Error('مفيش اتصال بالسيرفر'));
    return compress(file).then(function(blob){
      if(blob.size > MAXOUT) throw new Error('الصورة لسه كبيرة بعد الضغط ('+Math.round(blob.size/1024)+' ك.ب) — جرّب صورة أصغر');
      var p=PREFIX+'/'+norm(itemKey)+'/'+(tag||'img')+'-'+Date.now()+'-'+Math.floor(Math.random()*1000)+'.webp';
      return cl.storage.from(BUCKET).upload(p, blob, {upsert:true, contentType:blob.type||'image/webp', cacheControl:'31536000'}).then(function(r){
        if(r && r.error){
          var m=String(r.error.message||'الرفع فشل');
          if(/row-level security|policy|Unauthorized|403/i.test(m)) throw new Error('السيرفر رفض رفع الصورة (صلاحيات التخزين)');
          throw new Error(m);
        }
        return {url:publicUrl(p), path:p, bytes:blob.size};
      });
    });
  }

  function remove(urls){
    var cl=client(); if(!cl) return Promise.resolve(false);
    var paths=(urls||[]).map(pathOf).filter(Boolean);
    if(!paths.length) return Promise.resolve(false);
    return cl.storage.from(BUCKET).remove(paths).then(function(){ return true; }, function(){ return false; });
  }

  window.MEDIA={
    maxEdge:EDGE, quality:Q, maxSourceBytes:MAXSRC, maxStoredBytes:MAXOUT, bucket:BUCKET,
    compress:compress, put:put, remove:remove, url:publicUrl, pathOf:pathOf
  };
})();
;

/* ===== forms-guard.js ===== */
/* v183: بوابة الحقول الإجبارية — رسالة بتسمّي الحقل الناقص قبل ما الفورم يتبعت */
(function(){
  function el(id){ return document.getElementById(id); }
  function val(id){ var e=el(id); return e? String(e.value||'').trim() : ''; }
  function visible(id){ var e=el(id); if(!e) return false; var b=e.getBoundingClientRect(); return !!(b.width||b.height) && e.style.display!=='none'; }
  function digits(s){ return String(s||'').replace(/[^0-9]/g,''); }
  function phoneOk(s){ var d=digits(s); if(/^20\d{10}$/.test(d)) d='0'+d.slice(2); return /^01\d{9}$/.test(d)||/^0\d{8,10}$/.test(d); }
  function numOk(s){ return /^[0-9٠-٩\s.,]+$/.test(String(s||'')) && digits(String(s||'').replace(/[٠-٩]/g,function(c){return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c));}))!==''; }

  var MSG={'adMsg':'ads','jbMsg':'jobs','tchMsg':'teacher','svcAddMsg':'svc'};
  function say(boxId, text){
    var box=el(boxId);
    if(box){ box.style.display='block'; box.style.background='#FDECEA'; box.style.color='#9B3324'; box.textContent=text; return; }
    try{ window.toast && window.toast(text); }catch(e){}
  }
  function focusField(id){
    var e=el(id); if(!e) return;
    try{ e.classList.add('fld-bad'); setTimeout(function(){ e.classList.remove('fld-bad'); },2500); }catch(_e){}
    try{ e.scrollIntoView({block:'center'}); e.focus({preventScroll:true}); }catch(_e){}
  }

  /* كل فورم: زرار الإرسال + الحقول الإجبارية بالترتيب */
  var FORMS=[
    { btn:'tchSend', msg:'tchMsg', fields:[
      {id:'tchName', label:'اسم المدرس', kind:'text'},
      {id:'tchSubs', label:'المواد', kind:'text'},
      {id:'tchStage', label:'المرحلة', kind:'select'},
      {id:'tchArea', label:'المنطقة', kind:'select'},
      {id:'tchPhone', label:'تليفون المدرس', kind:'phone'},
      {id:'tchPerson', label:'اسمك (اللي بيبعت)', kind:'text'},
      {id:'tchPersonPhone', label:'رقمك للتواصل', kind:'phone'}
    ]},
    { btn:'apSend', msg:null, fields:[
      {id:'apName', label:'اسم المكان', kind:'text'},
      {id:'apType', label:'النوع', kind:'select'},
      {id:'apSpec', label:'تخصص الدكتور', kind:'select', onlyIf:'apSpecWrap'},
      {id:'apBranch', label:'الفرع', kind:'select'},
      {id:'apArea', label:'المنطقة', kind:'select'},
      {id:'apAddr', label:'العنوان أو أقرب علامة', kind:'text'},
      {id:'apPhone', label:'رقم تليفون المكان', kind:'phone'},
      {id:'apLink', label:'لينك صفحة المكان', kind:'text'},
      {id:'apPerson', label:'اسمك', kind:'text'},
      {id:'apPP', label:'رقم تليفونك', kind:'phone'}
    ]},
    { btn:'adSave', msg:'adMsg', fields:[
      {id:'adTitle', label:'العنوان', kind:'text'},
      {id:'adBody', label:'الوصف', kind:'text'},
      {id:'adCat', label:'القسم', kind:'select'},
      {id:'adPhone', label:'رقم التليفون', kind:'phone'}
    ]},
    { btn:'jbSave', msg:'jbMsg', fields:[
      {id:'jbTitle', label:'اسم الوظيفة', kind:'text'},
      {id:'jbPlace', label:'اسم المكان', kind:'text'},
      {id:'jbBody', label:'تفاصيل الوظيفة', kind:'text'},
      {id:'jbEnds', label:'تاريخ انتهاء الإعلان', kind:'select'}
    ]},
    { btn:'ocSave', msg:null, fields:[
      {id:'ocType', label:'نوع المناسبة', kind:'select'},
      {id:'ocTitle', label:'اسم صاحب المناسبة', kind:'text'},
      {id:'ocDate', label:'اليوم', kind:'select'}
    ]},
    { btn:'odSave', msg:null, fields:[
      {id:'odName', label:'اسم المتوفى', kind:'text'}
    ]},
    { btn:'svcAddSave', msg:'svcAddMsg', fields:[
      {id:'svcAddCat', label:'القسم', kind:'select'},
      {id:'svcAddName', label:'اسم الخدمة', kind:'text'},
      {id:'svcAddPhone', label:'التليفون', kind:'phone'}
    ]}
  ];

  function check(cfg){
    for(var i=0;i<cfg.fields.length;i++){
      var f=cfg.fields[i];
      var node=el(f.id);
      if(!node) continue;
      if(f.onlyIf && !visible(f.onlyIf)) continue;
      if(!visible(f.id)) continue;
      var v=val(f.id);
      if(f.kind==='select'){
        if(!v){ say(cfg.msg, 'اختار '+f.label); focusField(f.id); return false; }
        continue;
      }
      if(!v){ say(cfg.msg, 'اكتب '+f.label); focusField(f.id); return false; }
      if(f.kind==='phone' && !phoneOk(v)){ say(cfg.msg, f.label+': الرقم مش صح — أرقام بس، مثال 01012345678'); focusField(f.id); return false; }
    }
    return true;
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    for(var i=0;i<FORMS.length;i++){
      var cfg=FORMS[i];
      var btn=t.closest('#'+cfg.btn);
      if(!btn) continue;
      if(!check(cfg)){ ev.preventDefault(); ev.stopPropagation(); }
      return;
    }
  }, true);

  var st=document.createElement('style');
  st.textContent='.fld-bad{border-color:#B42318 !important;box-shadow:0 0 0 3px rgba(180,35,24,.12) !important}';
  document.head.appendChild(st);
})();
;

/* ===== v185-verified.js ===== */
/* v193: شارة «✓ موثقة» على الكروت + عدد الموثّق في كل باب */
(function(){
  var KEYRE=/#\/([a-z]{1,4})\/([A-Za-z0-9_-]{4,})/;
  var counts=null, fetching=false;
  var KEYS={};
  function has(k){ if(KEYS[k]) return true; try{ return !!(window.OWNERS && OWNERS.has && OWNERS.has(k)); }catch(e){ return false; } }
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function loadKeys(){
    var c=cli(); if(!c) return;
    c.rpc('owners_keys',{}).then(function(r){
      if(r && !r.error && Array.isArray(r.data)){
        var o={}; for(var i=0;i<r.data.length;i++) o[r.data[i]]=1;
        if(Object.keys(o).length!==Object.keys(KEYS).length){ KEYS=o; setTimeout(decorateCards, 250); }
        else KEYS=o;
      }
    }, function(){});
  }

  function style(){
    if(document.getElementById('vfc-style')) return;
    var st=document.createElement('style'); st.id='vfc-style';
    st.textContent=
      '.vfc{display:inline-flex;align-items:center;gap:4px;background:#E7F3EF;color:#0B5A49;border:1px solid #BFE0D6;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;margin-inline-start:6px;vertical-align:middle;white-space:nowrap}'+
      '.vfc.on-dark{background:rgba(255,255,255,.18);color:#fff;border-color:rgba(255,255,255,.35)}'+
      /* مساحة سفلية: سطر بيانات الكارت يبان كامل فوق زر «اسأل» وشريط التنقل */
      'body.has-fab #app{padding-bottom:214px!important}'+
      '#app{padding-bottom:186px}'+
      '.doc,.fcard,.wcard,.pn-card,.jobcard,.mg-row{margin-bottom:10px}'+
      '.doc .doc-foot,.doc .doc-hrs,.doc .doc-meta,.doc .svc-acts{padding-bottom:2px}'+
      '.doc:last-of-type,.fcard:last-of-type{margin-bottom:34px}'+
      'body.has-fab #aiFab{right:12px;bottom:78px;height:44px;padding:0 12px;font-size:13px;box-shadow:0 8px 18px rgba(9,63,53,.30)}'+
      'body.has-fab #aiFab svg{width:16px;height:16px}';
    document.head.appendChild(st);
  }

  /* ---------- شارة على الكروت ---------- */
  var CARDCLS=['doc','dcard','card','req','mg-row','fcard','wcard','pn-card','jobcard','doorcard','svc-card','cv-doc'];
  function isCard(el){
    if(!el || el.nodeType!==1) return false;
    if(el.tagName==='ARTICLE') return true;
    if(el.tagName!=='A' && el.tagName!=='DIV') return false;
    var cl=el.classList||{contains:function(){return false}};
    for(var q=0;q<CARDCLS.length;q++){ if(cl.contains(CARDCLS[q])) return true; }
    return false;
  }
  function cardOf(a){
    var cur=a;
    for(var d=0; d<4 && cur; d++){
      if(isCard(cur)) return cur;
      cur=cur.parentElement;
    }
    return null;
  }
  function titleNode(card){
    return card.querySelector('.doc-name, .nm, .req-name, .card-name, .mg-t, .fname, h3, h4') || null;
  }
  function decorateCards(){
    style();
    if(!Object.keys(KEYS).length) return;
    var cands=document.querySelectorAll('[data-go],[data-fav]');
    for(var i=0;i<cands.length;i++){
      var a=cands[i];
      if(a.classList && a.classList.contains('favbtn')) continue;
      var src=a.getAttribute('data-go')||a.getAttribute('data-fav')||'';
      var m=KEYRE.exec(src);
      if(!m) continue;
      var key=m[1]+':'+m[2];
      if(!has(key)) continue;
      var card=cardOf(a);
      if(!card) continue;                       /* مفيش كارت حقيقي: منحطش شارة في الشرايط/الفلاتر */
      if(card.getAttribute('data-vf')) continue;
      if(card.querySelector('.vfc')){ card.setAttribute('data-vf','1'); continue; }
      var el=document.createElement('span');
      el.className='vfc';
      el.textContent='✓ موثقة';
      el.title='الصفحة دي عليها صاحب موثّق';
      var tn=titleNode(card);
      if(tn && tn.parentNode && card.contains(tn)) tn.parentNode.insertBefore(el, tn.nextSibling);
      else card.appendChild(el);                /* جوه الكارت نفسه بس، مش في الحاوية */
      card.setAttribute('data-vf','1');
    }
  }
  function cleanStray(){
    /* شيل أي شارة اتحطت غلط بره الكروت (نسخة قديمة) */
    var all=document.querySelectorAll('.vfc');
    for(var i=0;i<all.length;i++){
      var p=all[i].parentElement;
      if(!p || !isCard(p)) { if(p && !p.closest('[data-vf]')) all[i].remove(); }
    }
  }

  /* ---------- عدد الموثّق في شاشة الأبواب ---------- */
  var NAMES=[['عيادتنا','clinic'],['محلات','shops'],['صنعتنا','trade'],['خدماتي','svc'],['مدرسين','teachers'],['إعلانات ووظائف','ads'],['المناسبات','occ']];
  function paintDoors(){
    var cards=document.querySelectorAll('.doorcard');
    if(!cards.length || !counts) return;
    for(var i=0;i<cards.length;i++){
      var c=cards[i];
      if(c.querySelector('.vfc')) continue;
      var t=c.innerText||'';
      var id=null;
      for(var j=0;j<NAMES.length;j++){ if(t.indexOf(NAMES[j][0])>=0){ id=NAMES[j][1]; break; } }
      if(!id) continue;
      var n=Number((counts||{})[id]||0);
      if(!n) continue;
      var el=document.createElement('span');
      el.className='vfc on-dark';
      el.textContent='✓ '+n+' موثقة';
      c.appendChild(el);
    }
  }
  function loadCounts(){
    if(counts || fetching) return;
    var c=cli(); if(!c) return;
    fetching=true;
    c.rpc('owners_counts',{}).then(function(r){
      fetching=false;
      if(r && !r.error && r.data){ counts=r.data; paintDoors(); }
    }, function(){ fetching=false; });
  }

  function tick(){
    try{ if(!Object.keys(KEYS).length) loadKeys(); }catch(e){}
    try{ cleanStray(); }catch(e){}
    try{ decorateCards(); }catch(e){}
    try{ if(document.querySelector('.doorcard')){ loadCounts(); paintDoors(); } }catch(e){}
  }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 600); setTimeout(tick, 1600); });
  setInterval(tick, 4000);
  setTimeout(tick, 900);
})();
;

/* ===== v191-notify.js ===== */
/* v191: الإشعارات المحفوظة — «اللي فاتك» + عدّاد غير مقروء + استدراك عند فتح التطبيق/رجوع النت */
(function(){
  var rows=[], unread=0, loading=false, lastAt=0;
  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function when(s){
    try{
      var d=new Date(s), now=Date.now(), diff=(now-d.getTime())/1000;
      if(diff<60) return 'الآن';
      if(diff<3600) return Math.floor(diff/60)+' دقيقة';
      if(diff<86400) return Math.floor(diff/3600)+' ساعة';
      if(diff<172800) return 'امبارح';
      if(diff<604800) return Math.floor(diff/86400)+' يوم';
      return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
    }catch(e){ return ''; }
  }

  function paintBadge(){
    var nav=document.querySelector('.tabbar a[href="#/reqs"]');
    if(!nav) return;
    var b=nav.querySelector('.nbadge');
    if(unread>0){
      if(!b){ b=document.createElement('span'); b.className='nbadge'; nav.appendChild(b); }
      b.textContent=unread>99?'99+':String(unread);
    } else if(b){ b.remove(); }
  }

  function card(n,isNew){
    return '<div class="req" data-nid="'+esc(n.id)+'" style="margin-top:8px;'+(isNew?'border-inline-start:3px solid #0B5A49':'opacity:.6')+'">'+
      '<div class="req-name">'+esc(n.title||'إشعار')+'</div>'+
      '<div class="req-when" style="font-size:12.5px">'+esc(n.body||'')+'</div>'+
      '<div class="req-when" style="font-size:11.5px">'+esc(when(n.created_at))+(n.url?' · <a href="'+esc(n.url)+'">افتح</a>':'')+'</div>'+
      (isNew?'<div class="mg-act"><button class="mini" data-nread="'+esc(n.id)+'">تم</button></div>':'')+
      '</div>';
  }
  function paintList(){
    var box=document.getElementById('pastBox');
    if(!box) return;
    var h='<div class="mg-sec">اللي فاتك'+(unread?' ('+unread+')':'')+'</div>';
    if(!rows.length){ box.innerHTML=h+'<div class="mg-fine">مفيش إشعارات لسه.</div>'; return; }
    var list=rows.slice(0,30);
    var fresh=list.filter(function(n){ return !n.read_at; });
    var seen=list.filter(function(n){ return !!n.read_at; });
    h+=fresh.map(function(n){ return card(n,true); }).join('');
    if(!fresh.length) h+='<div class="mg-fine">مفيش جديد — كله اتقرأ.</div>';
    if(unread) h+='<div class="mg-act"><button class="mini" id="nReadAll">تحديد الكل كمقروء</button></div>';
    if(seen.length){
      h+='<div class="mg-sec" style="margin-top:16px;color:#8a9a94">مقروء ('+seen.length+')</div>';
      h+=seen.map(function(n){ return card(n,false); }).join('');
    }
    box.innerHTML=h;
  }

  /* تاب «حسابي» في الشريط بيودّي على #/reqs، فالصندوق لازم يشتغل على الاتنين */
  function routeOk(){
    var h=location.hash||'';
    return h.indexOf('#/reqs')===0 || h.indexOf('#/accounts')===0;
  }
  function ensureBox(){
    var box=document.getElementById('pastBox');
    if(!routeOk()){ if(box && box.parentNode) box.remove(); return false; }
    var app=document.getElementById('app'); if(!app) return false;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='pastBox';
      box.innerHTML='<div class="mg-sec">اللي فاتك</div><div class="mg-fine">بنجيب…</div>';
    }
    /* v234: في «#/reqs» بعد الهيدر مباشرة (قبل صف التابات)؛ وفي «#/accounts» بعد بلوكات العائلة */
    var prev=(location.hash||'').indexOf('#/reqs')===0 ? null : (document.getElementById('gdBox')||document.getElementById('fmAdminCard')||document.getElementById('fmBox'));
    if(prev && prev.parentNode===app){
      if(box.previousSibling!==prev || box.parentNode!==app) app.insertBefore(box, prev.nextSibling);
    } else {
      var head=app.querySelector('.pagehead')||app.querySelector('header')||app.querySelector('.hero');
      if(head && head.parentNode===app){
        if(box.previousSibling!==head || box.parentNode!==app) app.insertBefore(box, head.nextSibling);
      } else if(box.parentNode!==app || box!==app.firstChild){
        app.insertBefore(box, app.firstChild);
      }
    }
    return true;
  }

  function load(force){
    if(!signed()) { rows=[]; unread=0; paintBadge(); return; }
    var c=cli(); if(!c) return;
    if(loading) return;
    if(!force && Date.now()-lastAt < 20000) return;
    loading=true;
    c.rpc('notifications_list',{p_limit:50}).then(function(r){
      loading=false; lastAt=Date.now();
      if(r && !r.error && r.data){
        rows=r.data.rows||[]; unread=Number(r.data.unread||0);
        paintBadge(); paintList(); markOpened();
      }
    }, function(){ loading=false; });
  }

  var opened={};
  function markOpened(){
    var h=String(location.hash||''); if(!h||h==='#/'||h==='#/start') return;
    var hit=null,i;
    for(i=0;i<rows.length;i++){ var n=rows[i]; if(!n.read_at && n.url && String(n.url).indexOf(h)>=0){ hit=n; break; } }
    if(!hit || opened[hit.id]) return;
    opened[hit.id]=1; markRead(hit.id);
  }
  var sent={};
  function markRead(id){
    var c=cli(); if(!c) return;
    if(!id || sent[id]) return;
    sent[id]=1;
    c.rpc('notification_read',{p_id:id}).then(function(){ load(true); });
  }
  function markAll(){
    var c=cli(); if(!c) return;
    c.rpc('notifications_read_all',{}).then(function(r){ toast('اتعلموا مقروء'); load(true); });
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    if(t.closest('#nReadAll')){ markAll(); return; }
    var b=t.closest('[data-nread]');
    if(b){ markRead(b.getAttribute('data-nread')); return; }
    var a=t.closest('a[href]'), row=a&&a.closest? a.closest('[data-nid]') : null;
    if(row){ markRead(row.getAttribute('data-nid')); }
  }, false);

  function tick(){
    if(ensureBox()){ if(!rows.length) load(false); else paintList(); }
    paintBadge();
  }

  window.addEventListener('online', function(){ load(true); });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) load(true); });
  window.addEventListener('focus', function(){ load(true); });
  window.addEventListener('hashchange', function(){ setTimeout(tick, 600); });
  setInterval(function(){ if(!document.hidden) { load(false); tick(); } }, 30000);

  var st=document.createElement('style');
  st.textContent='.nbadge{position:absolute;top:2px;inset-inline-end:14px;background:#B42318;color:#fff;border-radius:999px;font-size:10px;font-weight:900;padding:1px 5px;line-height:1.35}';
  document.head.appendChild(st);
  var navCss=document.createElement('style');
  navCss.textContent='.tabbar a{position:relative}';
  document.head.appendChild(navCss);

  setTimeout(function(){ load(true); tick(); }, 1800);
})();
;

/* ===== v200-attendance.js ===== */
/* v200: حضور بالـQR — شاشة الكود للمدرس + قارئ للطالب + GPS */
(function(){
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var qrTimer=null, scanStream=null, scanRAF=null, lastToken=null;
  function cli(){ try{ return window.SB&&SB.client&&SB.client()||null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast&&toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){return r||{};},function(){return {error:{message:'مش عارفين نوصل بالسيرفر'}};}); }
  function ownerId(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function pageId(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function sheet(h){ try{ window.openSheet&&openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet&&closeSheet(); }catch(e){} }
  function stopQr(){ if(qrTimer){ clearInterval(qrTimer); qrTimer=null; } }
  function stopScan(){ if(scanRAF){ cancelAnimationFrame(scanRAF); scanRAF=null; } if(scanStream){ scanStream.getTracks().forEach(function(t){t.stop();}); scanStream=null; } }

  /* ---------- QR drawing ---------- */
  function drawQr(box, text){
    try{
      var qr=window.qrcode(0,'M'); qr.addData(text); qr.make();
      box.innerHTML=qr.createSvgTag({cellSize:5,margin:8});
      var svg=box.querySelector('svg'); if(svg){ svg.style.width='100%'; svg.style.height='auto'; svg.style.maxWidth='280px'; }
    }catch(e){ box.textContent='مش قادرين نرسم الكود'; }
  }

  /* ---------- owner screen ---------- */
  function ownerBtn(){
    if(!ownerId()) return;
    var sec=document.getElementById('tSec'); if(!sec) return;
    if(document.getElementById('qrOpenBtn')) return;
    var slotsBox=null;
    var secs=sec.querySelectorAll('.mg-sec');
    for(var i=0;i<secs.length;i++){ if(/مواعيدي/.test(secs[i].textContent||'')) { slotsBox=secs[i]; break; } }
    if(!slotsBox) return;
    var wrap=document.createElement('div'); wrap.className='mg-act';
    wrap.innerHTML='<button class="btn btn-p" id="qrOpenBtn">كود الحصة (QR)</button>';
    slotsBox.parentNode.insertBefore(wrap, slotsBox.nextSibling);
  }

  function openQr(){
    var item='t:'+ownerId();
    sheet('<h3>كود الحصة</h3><div id="qrBox" class="mg-fine">بنجيب…</div>'+
          '<div class="field"><label>الميعاد</label><select id="qrSlot" class="mg-in"></select></div>'+
          '<div class="mg-fine" id="qrTimer">الكود بيتغير كل ٦٠ ثانية</div>'+
          '<button class="close">إغلاق</button>');
    var sel=document.getElementById('qrSlot');
    rpc('teacher_slots_owner',{p_item:item}).then(function(r){
      var list=(r&&!r.error&&r.data)||[];
      if(!list.length){ document.getElementById('qrBox').textContent='مفيش مواعيد — ضيف ميعاد الأول'; return; }
      sel.innerHTML=list.map(function(s){
        return '<option value="'+esc(s.id)+'">'+esc(s.subject||'')+(s.grade?' · '+esc(s.grade):'')+' — '+(s.day!=null?DAYS[Number(s.day)]:'')+' '+(s.start_time||'')+'</option>';
      }).join('');
      sel.addEventListener('change',function(){ refreshQr(item); });
      refreshQr(item);
    });
  }

  function refreshQr(item){
    stopQr();
    var sel=document.getElementById('qrSlot'); var box=document.getElementById('qrBox');
    if(!sel||!box) return;
    var slot=sel.value; if(!slot) return;
    rpc('teacher_qr_issue',{p_item:item,p_slot:slot}).then(function(r){
      if(r&&r.error){ box.textContent=(r.error.message||'مش عارفين نجيب الكود'); return; }
      var tok=r.data&&r.data.token; if(!tok){ box.textContent='مش عارفين نجيب الكود'; return; }
      lastToken=tok;
      drawQr(box, tok);
      var left=60;
      var tEl=document.getElementById('qrTimer');
      qrTimer=setInterval(function(){
        left--;
        if(tEl) tEl.textContent='الكود بيتغير بعد '+left+' ثانية';
        if(left<=0){ clearInterval(qrTimer); refreshQr(item); }
      },1000);
    });
  }

  /* ---------- student scanner ---------- */
  function studentBtn(){
    if(!pageId()) return;
    if(document.getElementById('attScanBtn')) return;
    var app=document.getElementById('app'); if(!app) return;
    var signed=false; try{ signed=!!(window.SB&&SB.session&&SB.session()); }catch(e){}
    if(!signed) return;
    var sec=document.getElementById('tSec');
    var wrap=document.createElement('div'); wrap.className='mg-wrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="attScanBtn">سجّل حضوري بالـQR</button></div>';
    if(sec&&sec.parentNode) sec.parentNode.insertBefore(wrap, sec.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap); }
  }

  function openScan(){
    sheet('<h3>سجّل حضوري</h3><div id="attMsg" class="mg-fine">بنفتح الكاميرا…</div>'+
          '<video id="attVid" playsinline muted style="width:100%;border-radius:14px;background:#000;max-height:46vh"></video>'+
          '<canvas id="attCanvas" style="display:none"></canvas>'+
          '<button class="close">إغلاق</button>');
    startScan();
  }

  function msg(t,err){ var m=document.getElementById('attMsg'); if(m){ m.textContent=t; m.style.color=err?'#9B3324':'#1F6B3D'; } }

  function startScan(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      msg('المتصفح ده مش بيدعم الكاميرا',true); return;
    }
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(function(st){
      scanStream=st;
      var v=document.getElementById('attVid');
      if(!v){ stopScan(); return; }
      v.srcObject=st; v.play();
      msg('وجّه الكاميرا على كود المدرس');
      var cv=document.getElementById('attCanvas'); var ctx=cv.getContext('2d');
      function loop(){
        if(!scanStream) return;
        if(v.readyState===v.HAVE_ENOUGH_DATA){
          cv.width=v.videoWidth; cv.height=v.videoHeight;
          ctx.drawImage(v,0,0,cv.width,cv.height);
          var img=ctx.getImageData(0,0,cv.width,cv.height);
          if(window.jsQR){
            var code=window.jsQR(img.data,img.width,img.height,{inversionAttempts:'dontInvert'});
            if(code&&code.data){ stopScan(); submitToken(code.data); return; }
          }
        }
        scanRAF=requestAnimationFrame(loop);
      }
      scanRAF=requestAnimationFrame(loop);
    },function(){
      msg('لازم توافق على الكاميرا عشان تسجل الحضور',true);
    });
  }

  function submitToken(tok){
    msg('بناخد موقعك…');
    function send(lat,lng,acc){
      rpc('teacher_attend_scan',{p_token:tok,p_lat:lat,p_lng:lng,p_acc:acc}).then(function(r){
        if(r&&r.error){ msg((r.error.message||'حصلت مشكلة'),true); return; }
        var d=r.data||{};
        if(d.ok===false){ msg(d.error||'الكود مش صالح',true); return; }
        msg((d.msg||'اتسجل')+(d.distance!=null?(' · '+d.distance+' متر'):' · بدون موقع'),false);
        if(window.toast) toast(d.msg||'اتسجل');
      });
    }
    if(!navigator.geolocation){ send(null,null,null); return; }
    navigator.geolocation.getCurrentPosition(function(p){
      send(p.coords.latitude,p.coords.longitude,p.coords.accuracy);
    },function(){ send(null,null,null); },{enableHighAccuracy:true,timeout:8000,maximumAge:30000});
  }

  document.addEventListener('click',function(ev){
    var t=ev.target; if(!t||!t.closest) return;
    if(t.closest('#qrOpenBtn')){ openQr(); return; }
    if(t.closest('#attScanBtn')){ openScan(); return; }
  },false);

  var mo=new MutationObserver(function(){ setTimeout(tick,60); });
  function tick(){
    try{ ownerBtn(); }catch(e){}
    try{ studentBtn(); }catch(e){}
  }
  window.addEventListener('hashchange',function(){ setTimeout(tick,700); setTimeout(tick,2000); });
  document.addEventListener('visibilitychange',function(){ if(document.hidden) stopScan(); });
  setTimeout(tick,1500);
})();
;

/* ===== v207-guardian.js ===== */
/* v201: حساب ولي الأمر — طلب ربط، موافقة الطالب أو المدرس، وشاشة «ابني» (قراءة فقط) */
(function(){
  var links=[], pending=[], students=[], busy=false, lastRoute='';

  function cli(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function uid(){ try{ return (window.SB && SB.uid && SB.uid()) || ''; }catch(e){ return ''; } }
  function sheet(h){ try{ window.openSheet && openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet && closeSheet(); }catch(e){} }
  function rpc(n,a){
    var c=cli(); if(!c) return Promise.resolve({ok:false,msg:'مفيش نت'});
    return c.rpc(n,a||{}).then(function(r){ return (r&&r.data)||{ok:false,msg:'مفيش رد'}; },
                               function(e){ return {ok:false,msg:(e&&e.message)||'مش عارفين نوصل بالسيرفر'}; });
  }
  function when(s){
    try{ var d=new Date(s), diff=(Date.now()-d.getTime())/1000;
      if(diff<3600) return Math.floor(diff/60)+' دقيقة';
      if(diff<86400) return Math.floor(diff/3600)+' ساعة';
      if(diff<172800) return 'امبارح';
      return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
    }catch(e){ return ''; }
  }
  function dayName(n){ return ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][n]||''; }
  function hm(t){ return String(t||'').slice(0,5); }

  var ST={pending:'مستني موافقة',approved:'متأكد',rejected:'مرفوض',revoked:'اتفك'};
  var STC={pending:'#8A6D1F',approved:'#0B5A49',rejected:'#9B3324',revoked:'#7A7A7A'};

  function teacherIdFromHash(){
    var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:'';
  }
  function ownerIdFromHash(){
    var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:'';
  }
  function routeOk(){ var h=location.hash||''; return h.indexOf('#/reqs')===0 || h.indexOf('#/accounts')===0; }

  /* ---------- صندوق «متابعة الأبناء» في حسابي ---------- */
  function ensureBox(){
    var box=document.getElementById('gdBox');
    if(!routeOk()){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='gdBox';
      load();
    }
    /* v234: بعد «السجل الطبي العائلي»؛ ولو مش موجود، بعد الهيدر، وإلا الأول */
    var fam=document.getElementById('fmAdminCard')||document.getElementById('fmBox');
    if(fam && fam.parentNode===app){ if(box.previousSibling!==fam || box.parentNode!==app) app.insertBefore(box, fam.nextSibling); }
    else {
      var hd=app.querySelector('.pagehead');
      if(hd && hd.parentNode===app){ if(box.previousSibling!==hd || box.parentNode!==app) app.insertBefore(box, hd.nextSibling); }
      else if(box.parentNode!==app) app.insertBefore(box, app.firstChild);
    }
    paintBox();
  }

  function load(){
    if(busy||!signed()) return; busy=true;
    Promise.all([rpc('guardian_list'),rpc('guardian_pending'),rpc('guardian_teacher_students')]).then(function(r){
      busy=false;
      if(r[0]&&r[0].ok) links=r[0].items||[];
      if(r[1]&&r[1].ok) pending=r[1].items||[];
      if(r[2]&&r[2].ok) students=r[2].items||[];
      paintBox(); paintOwner();
    });
  }

  function paintBox(){
    var box=document.getElementById('gdBox'); if(!box) return;
    var h='<div class="mg-sec">متابعة الأبناء</div>';
    if(pending.length){
      h+='<div class="mg-fine" style="margin-bottom:6px">طلبات مستنية موافقتك:</div>';
      h+=pending.map(function(p){
        return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.guardian||'ولي أمر')+' ('+esc(p.relation||'ولي أمر')+')</div>'+
          '<div class="req-when" style="font-size:12px">على: '+esc(p.teacher||'مدرس')+' · '+esc(when(p.created_at))+'</div>'+
          '<div class="mg-act"><button class="mini" data-gok="'+esc(p.id)+'">موافق</button>'+
          '<button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div></div>';
      }).join('');
    }
    if(!links.length){
      h+='<div class="mg-fine">لسه مضفتش حد. افتح صفحة مدرس ابنك واضغط «أنا ولي أمر — تابع ابني».</div>';
    }else{
      h+=links.map(function(l){
        var st=l.status||'pending';
        return '<div class="req" style="margin-top:8px">'+
          '<div class="req-name">'+esc(l.student_name||l.student_phone||'طالب')+
            ' <span style="font-size:11.5px;color:'+(STC[st]||'#666')+'">· '+esc(ST[st]||st)+'</span></div>'+
          '<div class="req-when" style="font-size:12px">'+esc(l.teacher||'')+(l.relation?' · '+esc(l.relation):'')+'</div>'+
          '<div class="mg-act">'+
            (st==='approved'?'<button class="mini" data-gview="'+esc(l.id)+'">افتح بيانات ابني</button>':'')+
            (st!=='revoked'?'<button class="mini" data-grev="'+esc(l.id)+'">فك الربط</button>':'')+
          '</div></div>';
      }).join('');
    }
    box.innerHTML=h;
  }

  /* ---------- زر «أنا ولي أمر» على صفحة المدرس ---------- */
  function ensureTeacherBtn(){
    var tid=teacherIdFromHash();
    var old=document.getElementById('gdAddBtn');
    if(!tid||!signed()){ if(old&&old.parentNode) old.parentNode.remove(); return; }
    if(old) return;
    var app=document.getElementById('app'); if(!app) return;
    var wrap=document.createElement('div'); wrap.className='mg-wrap'; wrap.id='gdAddWrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="gdAddBtn">أنا ولي أمر — تابع ابني</button></div>';
    var sec=document.getElementById('tSec');
    if(sec&&sec.parentNode) sec.parentNode.insertBefore(wrap, sec.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap); }
  }

  function openRequest(){
    var tid=teacherIdFromHash(); if(!tid) return;
    sheet('<h3>متابعة ابني</h3>'+
      '<div class="mg-fine" style="margin-bottom:8px">اكتب رقمك انت اللي المدرس يعرفك بيه — هو اللي مسجّله في قايمة طلابه، مش رقم ابنك.</div>'+
      '<input id="gdPhone" type="tel" inputmode="tel" placeholder="رقم ولي الأمر" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="gdName" type="text" placeholder="اسم الطالب (ابنك)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<select id="gdRel" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:10px">'+
        '<option>ولي أمر</option><option>الأب</option><option>الأم</option><option>أخ / أخت</option></select>'+
      '<div class="mg-fine" id="gdMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="gdSend">ابعت الطلب</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function sendRequest(){
    var tid=teacherIdFromHash();
    var ph=(document.getElementById('gdPhone')||{}).value||'';
    var nm=(document.getElementById('gdName')||{}).value||'';
    var rel=(document.getElementById('gdRel')||{}).value||'ولي أمر';
    var m=document.getElementById('gdMsg');
    if(m){ m.textContent='بنبعت…'; m.style.color='#1F6B3D'; }
    rpc('guardian_request',{p_teacher:tid,p_phone:ph,p_name:nm,p_relation:rel}).then(function(r){
      if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
      if(r.ok){ toast(r.msg||'تم إرسال الطلب'); load(); setTimeout(closeS,1400); }
    });
  }

  /* ---------- طلبات المدرس على صفحته ---------- */
  function paintOwner(){
    var tid=ownerIdFromHash();
    var box=document.getElementById('gdOwnerBox');
    if(!tid||!signed()){ if(box&&box.parentNode) box.remove(); return; }
    var mine=pending.filter(function(p){ return String(p.teacher_id)===String(tid); });
    var app=document.getElementById('app'); if(!app) return;
    if(!box){
      box=document.createElement('div'); box.className='mg-wrap'; box.id='gdOwnerBox';
      var sec=document.getElementById('tSec');
      if(sec&&sec.parentNode) sec.parentNode.insertBefore(box, sec.nextSibling);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(box,tb); else app.appendChild(box); }
    }
    if(!mine.length){ box.innerHTML=''; box.style.display='none'; return; }
    box.style.display='';
    box.innerHTML='<div class="mg-sec">طلبات ربط أولياء أمور ('+mine.length+')</div>'+
      mine.map(function(p){
        var matched=!!(p.student&&p.student.length);
        var opts='<option value="">اختار الطالب من قايمتك</option>'+students.map(function(st){
          return '<option value="'+esc(st.id)+'">'+esc(st.name||'')+(st.phone?' · '+esc(st.phone):'')+'</option>';
        }).join('');
        return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.guardian||'ولي أمر')+' ('+esc(p.relation||'')+')</div>'+
          '<div class="req-when" style="font-size:12px">'+(matched?'الطالب: '+esc(p.student):'اسم مكتوب: '+esc(p.note||'—'))+' · '+esc(when(p.created_at))+'</div>'+
          (matched?'<div class="mg-act"><button class="mini" data-gok="'+esc(p.id)+'">موافق</button><button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div>'
                 :'<select id="gsel-'+esc(p.id)+'" style="width:100%;padding:9px;border-radius:10px;border:1px solid #d8d2c4;margin-top:6px">'+opts+'</select>'+
                  '<div class="mg-act"><button class="mini" data-gattach="'+esc(p.id)+'">اربط الطالب</button><button class="mini" data-gno="'+esc(p.id)+'">رفض</button></div>')+
          '</div>';
      }).join('');
  }

  /* ---------- شاشة «ابني» ---------- */
  function openChild(id){
    sheet('<h3>بيانات ابني</h3><div class="mg-fine" id="gdChildMsg">بنجيب البيانات…</div><button class="close">إغلاق</button>');
    rpc('guardian_child',{p_id:id}).then(function(r){
      var m=document.getElementById('gdChildMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||'مش عارفين نجيب البيانات'; m.style.color='#9B3324'; return; }
      var h='<div style="font-weight:800;font-size:15px;margin-bottom:6px">'+esc(r.name||'')+'</div>'+
            '<div class="mg-fine" style="margin-bottom:8px">'+esc(r.teacher||'')+' · '+esc(r.relation||'')+'</div>';
      var s=r.summary||{};
      h+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'+
         '<span class="pill-spec">حضر: '+(s.present||0)+'</span>'+
         '<span class="pill-spec">غاب: '+(s.absent||0)+'</span>'+
         '<span class="pill-spec">متأخر: '+(s.late||0)+'</span></div>';
      if(r.no_account){
        h+='<div class="mg-fine" style="color:#8A6D1F">الطالب ده لسه ماعملش حساب، فالحضور مش بيتسجل. الحجوزات تحت.</div>';
      }
      var att=r.attendance||[];
      if(att.length){
        h+='<div class="mg-sec">آخر الحضور</div>';
        h+=att.slice(0,10).map(function(a){
          var c=a.status==='present'?'#0B5A49':(a.status==='absent'?'#9B3324':'#8A6D1F');
          var t=a.status==='present'?'حضر':(a.status==='absent'?'غاب':(a.status==='late'?'متأخر':esc(a.status||'')));
          return '<div class="req" style="margin-top:6px"><div class="req-name" style="font-size:13px">'+esc(a.day||'')+
            ' · '+esc(a.subject||'')+' <span style="color:'+c+'">· '+t+'</span></div>'+
            (a.note?'<div class="req-when" style="font-size:11.5px">'+esc(a.note)+'</div>':'')+'</div>';
        }).join('');
      }
      var sl=r.slots||[];
      if(sl.length){
        h+='<div class="mg-sec">مواعيد المدرس</div>';
        h+=sl.slice(0,8).map(function(x){
          return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(dayName(x.day))+' · '+esc(hm(x.start_time))+'–'+esc(hm(x.end_time))+' · '+esc(x.subject||'')+'</div>';
        }).join('');
      }
      var pay=r.payments||[];
      h+='<div class="mg-sec">الحجوزات والدفع</div>';
      if(!pay.length){ h+='<div class="mg-fine">مفيش حجوزات.</div>'; }
      else{
        h+=pay.slice(0,10).map(function(b){
          return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(b.day_text||'')+' · '+esc(b.period||'')+
            ' · '+esc(b.subject||'')+' <b>'+esc(b.status||'')+'</b>'+(b.ref?' · '+esc(b.ref):'')+'</div>';
        }).join('');
      }
      m.outerHTML=h;
    });
  }

  function respond(id,act){
    rpc('guardian_respond',{p_id:id,p_action:act}).then(function(r){
      toast(r.msg||'');
      load();
    });
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button,a'):null; if(!t) return;
    if(t.id==='gdAddBtn'){ e.preventDefault(); openRequest(); return; }
    if(t.id==='gdSend'){ e.preventDefault(); sendRequest(); return; }
    var gok=t.getAttribute&&t.getAttribute('data-gok');
    if(gok){ e.preventDefault(); respond(gok,'approve'); return; }
    var gno=t.getAttribute&&t.getAttribute('data-gno');
    if(gno){ e.preventDefault(); respond(gno,'reject'); return; }
    var gv=t.getAttribute&&t.getAttribute('data-gview');
    if(gv){ e.preventDefault(); openChild(gv); return; }
    var ga=t.getAttribute&&t.getAttribute('data-gattach');
    if(ga){
      e.preventDefault();
      var sel=document.getElementById('gsel-'+ga);
      if(!sel||!sel.value){ toast('اختار الطالب الأول'); return; }
      rpc('guardian_attach',{p_link:ga,p_ts:sel.value}).then(function(r){ toast(r.msg||''); load(); });
      return;
    }
    var gr=t.getAttribute&&t.getAttribute('data-grev');
    if(gr){
      e.preventDefault();
      rpc('guardian_revoke',{p_id:gr}).then(function(r){ toast(r.msg||''); load(); });
      return;
    }
  },true);

  function tick(){
    var r=(location.hash||'');
    var changed=(r!==lastRoute); lastRoute=r;
    if(!signed()){
      ['gdBox','gdAddWrap','gdOwnerBox'].forEach(function(id){ var el=document.getElementById(id); if(el&&el.parentNode) el.parentNode.removeChild(el); });
      return;
    }
    ensureBox();
    ensureTeacherBtn();
    paintOwner();
    if(changed) load();
  }

  var mo=new MutationObserver(function(){ setTimeout(tick,80); });
  function boot(){
    try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange',function(){ setTimeout(tick,500); });
    setTimeout(tick,1500);
    setInterval(tick,15000);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
;

/* ===== v205-family.js ===== */
/* v203: السجل الطبي العائلي — أولاد تحت ولي الأمر + موافقة متبادلة للبالغين */
(function(){
  var data={children:[],adults:[],minor_age:18,admin:false}, pend=[], busy=false, lastRoute='';

  function cli(){ try{ return window.SB&&SB.client&&SB.client()||null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast&&toast(m); }catch(e){} }
  function signed(){ try{ return !!(window.SB&&SB.session&&SB.session()); }catch(e){ return false; } }
  function sheet(h){ try{ window.openSheet&&openSheet(h); }catch(e){} }
  function closeS(){ try{ window.closeSheet&&closeSheet(); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({ok:false,msg:'مفيش نت'});
    return c.rpc(n,a||{}).then(function(r){return (r&&r.data)||{ok:false,msg:'مفيش رد'};},function(e){return {ok:false,msg:(e&&e.message)||'مش عارفين نوصل'};}); }
  function routeOk(){ var h=location.hash||''; return h.indexOf('#/reqs')===0||h.indexOf('#/accounts')===0; }

  function ensureBox(){
    var box=document.getElementById('fmBox');
    if(!routeOk()){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){ box=document.createElement('div'); box.className='mg-wrap'; box.id='fmBox'; load(); }
    /* v234: في «#/reqs» بعد صف التابات #acctSeg؛ وفي «#/accounts» بعد الهيدر */
    var seg=document.getElementById('acctSeg'), hd=app.querySelector('.pagehead');
    if((location.hash||'').indexOf('#/reqs')===0 && seg && seg.parentNode===app){ if(box.previousSibling!==seg||box.parentNode!==app) app.insertBefore(box, seg.nextSibling); }
    else if(hd && hd.parentNode===app){ if(box.previousSibling!==hd||box.parentNode!==app) app.insertBefore(box, hd.nextSibling); }
    else if(box.parentNode!==app) app.insertBefore(box, app.firstChild);
    paint();
  }
  function load(){
    if(busy||!signed()) return; busy=true;
    Promise.all([rpc('family_list'),rpc('family_adult_pending')]).then(function(r){
      busy=false;
      if(r[0]&&r[0].ok){ data.children=r[0].children||[]; data.adults=r[0].adults||[]; data.minor_age=r[0].minor_age||18; data.admin=!!r[0].admin; }
      pend=(r[1]&&r[1].ok)?(r[1].items||[]):[];
      paint(); try{ ensureAdminCard(); }catch(e){}
    });
  }

  function paint(){
    var box=document.getElementById('fmBox'); if(!box) return;
    var h='<div class="mg-sec">السجل الطبي العائلي</div>';
    if(pend.length){
      h+='<div class="mg-fine" style="margin-bottom:4px">حد من العيلة طلب يشوف ملفك الطبي:</div>';
      h+=pend.map(function(p){
        return '<div class="req" style="margin-top:6px;border-inline-start:3px solid #8A6D1F">'+
          '<div class="req-name">'+esc(p.viewer||'حساب')+(p.relation?' ('+esc(p.relation)+')':'')+'</div>'+
          '<div class="mg-act"><button class="mini" data-faok="'+esc(p.id)+'">موافق</button>'+
          '<button class="mini" data-fano="'+esc(p.id)+'">رفض</button></div></div>';
      }).join('');
    }
    if(data.children.length){
      h+=data.children.map(function(c){
        var st=c.status==='active'?'<span style="color:#0B5A49">تحت يدك</span>':'<span style="color:#8A6D1F">اتفصل — بقى ملفه</span>';
        return '<div class="req" style="margin-top:6px"><div class="req-name">'+esc(c.name)+
          (c.age!=null?' <span style="font-size:12px;color:#666">· '+c.age+' سنة</span>':'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+st+(c.linked?' · عنده حساب':' · من غير حساب')+'</div>'+
          '<div class="mg-act">'+(c.status==='active'?'<button class="mini" data-fmview="'+esc(c.id)+'">افتح الملف</button>':'')+
          '<button class="mini" data-fmdel="'+esc(c.id)+'">حذف</button></div></div>';
      }).join('');
    } else {
      h+='<div class="mg-fine">لسه مفيش أولاد متسجلين.</div>';
    }
    h+='<div class="mg-act"><button class="mini" id="fmAddChild">+ ضيف ابن</button></div>';

    h+='<div class="mg-sec">ملفات البالغين</div>';
    if(data.adults.length){
      h+=data.adults.map(function(a){
        var st=a.status==='approved'?'<span style="color:#0B5A49">موافقة</span>':(a.status==='pending'?'<span style="color:#8A6D1F">مستني موافقة صاحبه</span>':'<span style="color:#9B3324">مرفوض</span>');
        return '<div class="req" style="margin-top:6px"><div class="req-name">'+esc(a.owner||'حساب')+(a.relation?' · '+esc(a.relation):'')+'</div>'+
          '<div class="req-when" style="font-size:12px">'+st+'</div><div class="mg-act">'+
          (a.status==='approved'?'<button class="mini" data-faview="'+esc(a.id)+'">افتح الملف</button>':'')+
          (a.status!=='rejected'?'<button class="mini" data-farev="'+esc(a.id)+'">اسحب</button>':'')+'</div></div>';
      }).join('');
    } else {
      h+='<div class="mg-fine">مفيش ملفات بالغين مربوطة بيك.</div>';
    }
    h+='<div class="mg-act"><button class="mini" id="fmAskAdult">اطلب ملف بالغ</button></div>';

    box.innerHTML=h;
  }

  function addChildSheet(){
    sheet('<h3>ضيف ابن</h3>'+
      '<input id="fmName" placeholder="اسم الابن" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmBirth" type="date" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmPhone" type="tel" placeholder="موبايل الابن (اختياري)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmBlood" placeholder="فصيلة الدم" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmChronic" placeholder="أمراض مزمنة" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="fmAllergy" placeholder="حساسية" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<div class="mg-fine" id="fmMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="fmSaveChild">احفظ الملف</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function saveChild(){
    var v=function(id){ var e=document.getElementById(id); return e?e.value:''; };
    var m=document.getElementById('fmMsg'); if(m){ m.textContent='بنحفظ…'; m.style.color='#1F6B3D'; }
    rpc('family_add',{p_name:v('fmName'),p_birth:v('fmBirth')||null,p_relation:'ابن',p_phone:v('fmPhone')||null,
      p_blood:v('fmBlood')||null,p_chronic:v('fmChronic')||null,p_allergies:v('fmAllergy')||null,p_meds:null,p_notes:null}).then(function(r){
      if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
      if(r.ok){ toast(r.msg||'تم'); load(); setTimeout(closeS,1000); }
    });
  }

  function openChild(id){
    sheet('<h3>الملف الطبي</h3><div class="mg-fine" id="fmChildMsg">بنجيب البيانات…</div><button class="close">إغلاق</button>');
    rpc('family_view',{p_id:id}).then(function(r){
      var m=document.getElementById('fmChildMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||''; m.style.color='#9B3324'; return; }
      var h='<div style="font-weight:800;margin-bottom:6px">'+esc(r.name)+
            (r.age!=null?' <span style="font-size:12px;color:#666">· '+r.age+' سنة</span>':'')+'</div>'+
        '<input id="fcBlood" value="'+esc(r.blood_type||'')+'" placeholder="فصيلة الدم" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcChronic" value="'+esc(r.chronic||'')+'" placeholder="أمراض مزمنة" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcAllergy" value="'+esc(r.allergies||'')+'" placeholder="حساسية" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcMeds" value="'+esc(r.meds||'')+'" placeholder="أدوية" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:6px">'+
        '<input id="fcNotes" value="'+esc(r.notes||'')+'" placeholder="ملاحظات" style="width:100%;padding:10px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
        '<div class="mg-act"><button class="mini" data-fcsave="'+esc(r.id)+'">احفظ</button></div>';
      var bk=r.bookings||[];
      h+='<div class="mg-sec">كشوفات وحجوزات</div>';
      if(!bk.length) h+='<div class="mg-fine">مفيش حجوزات.</div>';
      else h+=bk.slice(0,8).map(function(b){
        return '<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(b.day||'')+' · '+esc(b.period||'')+
          (b.subject?' · '+esc(b.subject):'')+' <b>'+esc(b.status||'')+'</b></div>';
      }).join('');
      m.outerHTML=h;
    });
  }

  function saveChildFile(id){
    var v=function(x){ var e=document.getElementById(x); return e?e.value:null; };
    rpc('family_update',{p_id:id,p_blood:v('fcBlood'),p_chronic:v('fcChronic'),p_allergies:v('fcAllergy'),p_meds:v('fcMeds'),p_notes:v('fcNotes')}).then(function(r){
      toast(r.msg||''); if(r.ok){ load(); setTimeout(closeS,900); }
    });
  }

  function askAdultSheet(){
    sheet('<h3>اطلب ملف بالغ</h3>'+
      '<div class="mg-fine" style="margin-bottom:8px">اكتب رقم موبايل صاحب الملف (الزوجة/الزوج/الأخ) — هو اللي هيوافق أو يرفض.</div>'+
      '<input id="faPhone" type="tel" placeholder="01xxxxxxxxx" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<input id="faRel" placeholder="الصلة (الزوجة، الأخ…)" style="width:100%;padding:11px;border-radius:12px;border:1px solid #d8d2c4;margin-bottom:8px">'+
      '<div class="mg-fine" id="faMsg"></div>'+
      '<div class="mg-act"><button class="btn btn-p" id="faSend">ابعت الطلب</button></div>'+
      '<button class="close">إغلاق</button>');
  }

  function openAdult(id){
    sheet('<h3>الملف الطبي</h3><div class="mg-fine" id="faViewMsg">بنجيب…</div><button class="close">إغلاق</button>');
    rpc('family_adult_view',{p_id:id}).then(function(r){
      var m=document.getElementById('faViewMsg'); if(!m) return;
      if(!r.ok){ m.textContent=r.msg||''; m.style.color='#9B3324'; return; }
      var rows=[['فصيلة الدم',r.blood_type],['أمراض مزمنة',r.chronic],['حساسية',r.allergies],['أدوية',r.meds],['ملاحظات',r.notes]];
      var h='<div style="font-weight:800;margin-bottom:6px">'+esc(r.name||'')+(r.relation?' · '+esc(r.relation):'')+'</div>';
      h+=rows.map(function(x){ return '<div class="req-when" style="font-size:13px;margin-top:4px">'+x[0]+': <b>'+esc(x[1]||'—')+'</b></div>'; }).join('');
      h+='<div class="mg-fine" style="margin-top:8px">الوصول مسجل في لوج الملفات الطبية.</div>';
      m.outerHTML=h;
    });
  }

  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button,a'):null; if(!t) return;
    if(t.id==='fmAddChild'){ e.preventDefault(); addChildSheet(); return; }
    if(t.id==='fmSaveChild'){ e.preventDefault(); saveChild(); return; }
    if(t.id==='fmAskAdult'){ e.preventDefault(); askAdultSheet(); return; }
    if(t.id==='faSend'){ e.preventDefault();
      var p=(document.getElementById('faPhone')||{}).value||'', rl=(document.getElementById('faRel')||{}).value||'';
      var m=document.getElementById('faMsg'); if(m){ m.textContent='بنبعت…'; m.style.color='#1F6B3D'; }
      rpc('family_adult_request',{p_phone:p,p_relation:rl}).then(function(r){
        if(m){ m.textContent=r.msg||''; m.style.color=r.ok?'#1F6B3D':'#9B3324'; }
        if(r.ok){ toast(r.msg||''); load(); setTimeout(closeS,1200); }
      }); return; }
    if(t.id==='fmAgeSave'){ e.preventDefault();
      var a=(document.getElementById('fmAge')||{}).value||'';
      rpc('family_admin_set_age',{p_age:parseInt(a,10)}).then(function(r){ toast(r.msg||''); load(); }); return; }
    var g;
    if((g=t.getAttribute&&t.getAttribute('data-fmview'))){ e.preventDefault(); openChild(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fmdel'))){ e.preventDefault();
      if(!confirm('تحذف ملف الابن؟')) return;
      rpc('family_remove',{p_id:g}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fcsave'))){ e.preventDefault(); saveChildFile(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-faview'))){ e.preventDefault(); openAdult(g); return; }
    if((g=t.getAttribute&&t.getAttribute('data-farev'))){ e.preventDefault();
      rpc('family_adult_revoke',{p_id:g}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-faok'))){ e.preventDefault();
      rpc('family_adult_respond',{p_id:g,p_action:'approve'}).then(function(r){ toast(r.msg||''); load(); }); return; }
    if((g=t.getAttribute&&t.getAttribute('data-fano'))){ e.preventDefault();
      rpc('family_adult_respond',{p_id:g,p_action:'reject'}).then(function(r){ toast(r.msg||''); load(); }); return; }
  },true);

  function ensureAdminCard(){
    var box=document.getElementById('fmAdminCard');
    var isAdmin=/^#\/accounts\/?$/.test(location.hash||'');
    if(!isAdmin){ if(box&&box.parentNode) box.remove(); return; }
    if(!signed()||!data.admin){ if(box&&box.parentNode) box.remove(); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(!box){ box=document.createElement('div'); box.className='mg-wrap'; box.id='fmAdminCard'; }
    var fmb=document.getElementById('fmBox');
    if(fmb&&fmb.parentNode===app){ if(box.previousSibling!==fmb||box.parentNode!==app) app.insertBefore(box, fmb.nextSibling); }
    else if(box.parentNode!==app) app.insertBefore(box, app.firstChild);
    box.innerHTML='<div class="mg-sec">السجل الطبي العائلي</div>'+
      '<div class="mg-fine">سن الفصل: بعد السن ده ملف الابن بيبقى بتاعه هو ومش تحت يد ولي الأمر.</div>'+
      '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">'+
      '<input id="fmAge" type="number" min="10" max="30" value="'+esc(data.minor_age)+'" style="width:90px;padding:8px;border-radius:10px;border:1px solid #d8d2c4">'+
      '<button class="mini" id="fmAgeSave">حفظ</button></div>';
  }

  function tick(){
    var r=location.hash||''; var changed=(r!==lastRoute); lastRoute=r;
    if(!signed()){ ['fmBox','fmAdminCard'].forEach(function(id){ var b=document.getElementById(id); if(b&&b.parentNode) b.parentNode.removeChild(b); }); return; }
    ensureBox();
    ensureAdminCard();
    if(changed) load();
  }
  var mo=new MutationObserver(function(){ setTimeout(tick,90); });
  function boot(){
    try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange',function(){ setTimeout(tick,500); });
    setTimeout(tick,1600); setInterval(tick,15000);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
;

/* ===== v208-signup.js ===== */
/* v208: «سجّل نفسك» — زرار في باب المدرسين بيفتح نفس مسار إضافة المدرس الموجود (TCHADD) */
(function(){
  function signed(){ try{ return !!(window.SB&&SB.session&&SB.session()); }catch(e){ return false; } }
  function isTeachers(){ return (location.hash||'').indexOf('#/teachers')===0; }
  function tick(){
    var old=document.getElementById('selfSignWrap');
    if(!isTeachers()){ if(old&&old.parentNode) old.parentNode.removeChild(old); return; }
    var app=document.getElementById('app'); if(!app) return;
    if(old) return;
    var wrap=document.createElement('div'); wrap.className='mg-wrap'; wrap.id='selfSignWrap';
    wrap.innerHTML='<div class="mg-act"><button class="btn btn-p" id="selfSignBtn">سجّل نفسك كمدرس</button></div>'+
      '<div class="mg-fine" style="text-align:center;margin-top:4px">ابعت بياناتك ومستني موافقة الإدارة — صفحتك تظهر بعد الموافقة.</div>';
    var tb=app.querySelector('.tabbar');
    if(tb) app.insertBefore(wrap,tb); else app.appendChild(wrap);
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button'):null; if(!t) return;
    if(t.id!=='selfSignBtn') return;
    e.preventDefault();
    if(!signed()){ try{ window.toast&&toast('سجّل دخول الأول عشان تبعت طلبك'); }catch(x){} return; }
    try{ if(window.TCHADD&&TCHADD.open) TCHADD.open(); else toast&&toast('المسار مش جاهز'); }catch(x){}
  },true);
  var mo=new MutationObserver(function(){ setTimeout(tick,90); });
  function boot(){ try{ mo.observe(document.getElementById('app')||document.body,{childList:true,subtree:true}); }catch(e){} window.addEventListener('hashchange',function(){ setTimeout(tick,500); }); setTimeout(tick,1500); setInterval(tick,15000); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
;

/* ===== v209-areas.js ===== */
/* v209: الأماكن من الداتابيز (areas_list) + «➕ مكان جديد» في كل قوايم المناطق + شاشة «طلبات الأماكن» للأدمن */
(function(){
  'use strict';
  var AREAS = [], lastLoad = 0;
  function sb(){ try{ return (window.SB && SB.client) ? SB.client() : null; }catch(e){ return null; } }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function T(m){ try{ window.toast && toast(m); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dstr(iso){ try{ var d=new Date(iso); return d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'}); }catch(e){ return ''; } }

  var AREA_SEL = 'button.chip[data-area],button.chip[data-parea],button.chip[data-tarea],button.chip[data-svcarea],button.chip[data-occarea],button.chip[data-city]';

  function load(){
    var c = sb(); if(!c) return;
    lastLoad = Date.now();
    c.rpc('areas_list').then(function(r){
      if(!r || r.error) return;
      var items = (r.data && r.data.items) || [];
      if(!items.length) return;
      AREAS = items; window.AREAS = AREAS;
      var names = items.map(function(a){ return a.name; });
      try{
        if(Array.isArray(window.CITY_LIST)){
          window.CITY_LIST.length = 0;
          for(var i=0;i<names.length;i++) window.CITY_LIST.push(names[i]);
        }
      }catch(e){}
      paint();
    }).catch(function(){});
  }

  function paint(){
    var chips = document.querySelectorAll(AREA_SEL), rows = [], i;
    for(i=0;i<chips.length;i++){
      var p = chips[i].parentNode;
      if(p && rows.indexOf(p) < 0) rows.push(p);
    }
    for(i=0;i<rows.length;i++){
      var row = rows[i];
      if(row.querySelector('button[data-newarea]')) continue;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.setAttribute('data-newarea','1');
      b.style.borderStyle = 'dashed';
      b.textContent = '➕ مكان جديد';
      try{
        row.style.flexWrap = 'wrap';
        row.style.overflowX = 'visible';
        row.style.rowGap = '8px';
        row.style.paddingBottom = '4px';
      }catch(e){}
      row.appendChild(b);
    }
  }

  /* v224: عدادات الهيدر في الأبواب اللي ملهاش عداداتها — نعرض عدد المناطق بس بدل أرقام الدكاترة/الصيدليات */
  function heroStats(){
    try{
      var hero=document.querySelector('header.hero[data-door]')||document.querySelector('header.hero')||document.querySelector('header');
      if(!hero) return;
      var door=hero.getAttribute('data-door')||'';
      if(!door){ var hh=(location.hash||''); if(hh.indexOf('#/favs')===0) door='favs'; else if(hh.indexOf('#/jobs')===0) door='jobs'; else if(hh.indexOf('#/reqs')===0) door='reqs'; }
      if(['ads','jobs','occ','favs','reqs'].indexOf(door)<0) return;
      var st=hero.querySelector('.stats')||document.querySelector('.stats'); if(!st) return;
      var n=(window.CITY_LIST||[]).length||3;
      var want='<span class="stat"><b>'+n+'</b> مناطق</span>';
      if(st.innerHTML!==want) st.innerHTML=want;
    }catch(e){}
  }

  /* v226: حارس لشاشة «موافقة الإعلانات» — لو السيرفر ماردش، تظهر رسالة بدل ما تفضل «بنجيب…» للأبد */
  var adsWatch = 0;
  function adsWatchdog(){
    try{
      if((location.hash||'').indexOf('#/admin/ads')!==0){ adsWatch=0; return; }
      var l=document.getElementById('admList'); if(!l){ adsWatch=0; return; }
      var txt=l.innerText||'';
      if(txt.indexOf('بنجيب الإعلانات')<0){ adsWatch=0; return; }
      if(!adsWatch){ adsWatch=Date.now(); return; }
      if(Date.now()-adsWatch > 12000){
        l.innerHTML='<div class="mg-note warn">السيرفر ماردش على طلب الإعلانات — اضغط «تحديث» أو جرّب تاني بعد شوية.</div>';
        adsWatch=0;
      }
    }catch(e){}
  }

  function overlay(html){
    var o = document.createElement('div'); o.id = 'areaModal';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.25);max-height:85vh;overflow:auto">'+html+'</div>';
    document.body.appendChild(o);
    o.addEventListener('click', function(e){ if(e.target === o) o.remove(); });
    return o;
  }

  function newAreaModal(){
    if(!signed()){ T('سجّل دخول الأول عشان تقترح مكان'); return; }
    var o = overlay(
      '<div style="font-weight:700;margin-bottom:6px">إضافة مكان جديد</div>'+
      '<div style="font-size:13px;color:#6b6455;margin-bottom:10px">اكتب اسم القرية أو المنطقة. هيظهر في القوايم بعد موافقة الإدارة.</div>'+
      '<input class="mg-in" id="areaNewName" placeholder="مثال: كفر الشرفا" maxlength="40">'+
      '<div class="mg-err" id="areaNewErr"></div>'+
      '<div class="mg-act" style="margin-top:10px"><button class="btn btn-p" id="areaNewGo">ابعت الطلب</button><button class="btn btn-s" id="areaNewCancel">إلغاء</button></div>'
    );
    var inp = o.querySelector('#areaNewName'), err = o.querySelector('#areaNewErr');
    setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 80);
    o.querySelector('#areaNewCancel').addEventListener('click', function(){ o.remove(); });
    o.querySelector('#areaNewGo').addEventListener('click', function(){
      var v = (inp.value||'').trim();
      if(v.length < 3){ err.textContent = 'اكتب ٣ حروف على الأقل'; return; }
      err.textContent = '';
      var c = sb(); if(!c){ err.textContent = 'مفيش اتصال'; return; }
      this.disabled = true; var btn = this;
      c.rpc('area_request', { p_name: v }).then(function(r){
        var d = (r && r.data) || {};
        if(r && r.error){ err.textContent = r.error.message || 'حصل خطأ'; btn.disabled = false; return; }
        T(d.msg || (d.ok ? 'تم إرسال الطلب' : 'مش عارف أبعت الطلب'));
        if(d.ok) o.remove(); else btn.disabled = false;
      }).catch(function(){ err.textContent = 'حصل خطأ في الاتصال'; btn.disabled = false; });
    });
  }

  function adminCard(){
    if((location.hash||'').indexOf('#/admin') !== 0) return;
    var app = document.getElementById('app'); if(!app) return;
    if(document.getElementById('areaAdminCard')) return;
    var c = sb(); if(!c) return;
    c.rpc('areas_pending').then(function(r){
      if(!r || r.error || !r.data || !r.data.ok) return;
      var items = r.data.items || [];
      if(document.getElementById('areaAdminCard')) return;
      var wrap = document.createElement('div'); wrap.id = 'areaAdminCard'; wrap.className = 'mg-wrap';
      wrap.innerHTML = '<div class="mg-sec">طلبات الأماكن ('+items.length+')</div>'+
        (items.length ? items.map(function(a){
          return '<div class="req" style="margin-top:8px;border-inline-start:3px solid #8A6D1F">'+
            '<div class="req-name">'+esc(a.name)+'</div>'+
            '<div class="req-when" style="font-size:12px">'+(a.by ? esc(a.by) : '—')+' · '+esc(dstr(a.created_at))+'</div>'+
            '<div class="mg-act"><button class="mini" data-aok="'+esc(a.id)+'">موافق</button><button class="mini" data-ano="'+esc(a.id)+'">رفض</button></div>'+
          '</div>';
        }).join('') : '<div class="mg-fine">مفيش طلبات جديدة.</div>');
      var tb = app.querySelector('.tabbar');
      if(tb) app.insertBefore(wrap, tb); else app.appendChild(wrap);
    }).catch(function(){});
  }

  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('button') : null;
    if(!t) return;
    if(t.hasAttribute('data-newarea')){
      e.preventDefault(); e.stopPropagation(); newAreaModal(); return;
    }
    var ok = t.getAttribute('data-aok'), no = t.getAttribute('data-ano');
    if(ok || no){
      e.preventDefault(); e.stopPropagation();
      var c = sb(); if(!c) return;
      t.disabled = true;
      c.rpc('area_decide', { p_id: (ok||no), p_approve: !!ok }).then(function(r){
        var d = (r && r.data) || {};
        if(r && r.error){ T('حصل خطأ: '+(r.error.message||'')); t.disabled = false; return; }
        T(d.msg || (d.ok ? 'تم' : 'مش عارف'));
        var card = document.getElementById('areaAdminCard'); if(card) card.remove();
        load(); setTimeout(adminCard, 600);
      }).catch(function(){ t.disabled = false; });
    }
  }, true);

  function tick(){ paint(); adminCard(); heroStats(); adsWatchdog(); }
  function soft(){ paint(); setTimeout(paint,400); setTimeout(paint,1200); setTimeout(paint,3000); }

  function boot(){
    load();
    try{
      var mo = new MutationObserver(tick);
      mo.observe(document.body, { childList:true, subtree:true });
    }catch(e){}
    window.addEventListener('hashchange', function(){ setTimeout(soft, 250); });
    setInterval(function(){ paint(); adminCard(); heroStats(); if(Date.now()-lastLoad > 120000) load(); }, 4000);
    setTimeout(function(){ paint(); adminCard(); }, 1500);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
;

/* ===== v210-selfsignup.js ===== */
/* v210: «سجّل نفسك» في كل الأقسام — زرار بيروح على مسار «ضيف مكانك» الموجود (#/add) */
(function(){
  'use strict';
  var MAP = [
    {h:'#/clinic', label:'سجّل عيادتك',   fine:'دكتور أو معمل أو مركز — ابعت بياناتك والإدارة بتراجعها.'},
    {h:'#/shops',  label:'ضيف محلك',      fine:'محل أو كافيه أو مطعم — الطلب بيتراجع قبل ما يظهر.'},
    {h:'#/trade',  label:'سجّل كصنايعي',  fine:'نجار أو سباك أو كهربائي — اكتب تخصصك ومنطقتك.'},
    {h:'#/doors',  label:'ضيف مكانك',     fine:'أي نشاط تاني — اكتب البيانات والإدارة بتراجعها.'},
    {h:'#/svc',    label:'ضيف خدمتك',     fine:'مكتب خدمات أو نقل — ابعت بياناتك.'}
  ];
  function cur(){ return (location.hash||'').split('?')[0]; }
  function signed(){ try{ return !!(window.SB && SB.session && SB.session()); }catch(e){ return false; } }
  function tick(){
    var h = cur();
    var hit = null, i;
    for(i=0;i<MAP.length;i++){ if(h === MAP[i].h){ hit = MAP[i]; break; } }
    var old = document.getElementById('selfSignWrap210');
    if(!hit){ if(old && old.parentNode) old.parentNode.removeChild(old); return; }
    if(old) return;
    var app = document.getElementById('app'); if(!app) return;
    var wrap = document.createElement('div'); wrap.className='mg-wrap'; wrap.id='selfSignWrap210';
    wrap.innerHTML = '<div class="mg-act"><a class="btn btn-p" href="#/add" id="selfSign210">'+hit.label+'</a></div>'+
      '<div class="mg-fine" style="text-align:center;margin-top:4px">'+hit.fine+'</div>';
    var list = app.querySelector('.list');
    if(list) app.insertBefore(wrap, list);
    else {
      var first = app.firstElementChild;
      if(first && first.nextSibling) app.insertBefore(wrap, first.nextSibling);
      else app.appendChild(wrap);
    }
  }
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('#selfSign210') : null;
    if(!t) return;
    if(!signed()){
      e.preventDefault();
      try{ window.toast && toast('سجّل دخول الأول عشان تبعت بياناتك'); }catch(x){}
      location.hash = '#/start';
    }
  }, true);
  var tmr=null;
  function sched(){ clearTimeout(tmr); tmr = setTimeout(tick, 120); }
  function boot(){
    try{ new MutationObserver(sched).observe(document.body, {childList:true, subtree:true}); }catch(e){}
    window.addEventListener('hashchange', function(){ setTimeout(tick, 400); });
    setTimeout(tick, 1200); setInterval(tick, 8000);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
;

/* ===== v178-teachers4.js ===== */
/* v180: باب المدرسين — مكتبة المحتوى (درس/شرح/مراجعة/أسئلة) بنص أو يوتيوب أو ملف أو صور */
(function(){
  var busy=false, lastKey='', pubKey='', pubRows=null, pubF={kind:'',grade:'',subject:''};
  var IMGS=[];
  function cli(){ try{ return window.SB && window.SB.client && SB.client() || null; }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function toast(m){ try{ window.toast && window.toast(m); }catch(e){} }
  function rpc(n,a){ var c=cli(); if(!c) return Promise.resolve({error:{message:'مفيش نت'}});
    return c.rpc(n,a||{}).then(function(r){ return r||{}; }, function(){ return {error:{message:'مش عارفين نوصل بالسيرفر'}}; }); }
  function msg(r){ return (r && r.error && (r.error.message||r.error.details)) || ''; }
  function oid(){ var m=(location.hash||'').match(/^#\/owner\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  function tid(){ var m=(location.hash||'').match(/^#\/t\/([A-Za-z0-9_-]+)/); return m?m[1]:''; }
  var KINDS={lesson:'درس',explain:'شرح',review:'مراجعة',question:'أسئلة'};

  function fmt(t){
    var s=esc(t||'');
    s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
    return s.split('\n').map(function(l){
      var h=l.match(/^#\s+(.*)$/);
      if(h) return '<div style="font-weight:700;font-size:14.5px;margin:5px 0 2px">'+h[1]+'</div>';
      var b=l.match(/^[-•]\s+(.*)$/);
      if(b) return '<div style="margin:2px 0">• '+b[1]+'</div>';
      return '<div>'+l+'</div>';
    }).join('');
  }
  function gallery(imgs, size){
    var a=Array.isArray(imgs)?imgs:[];
    if(!a.length) return '';
    return a.map(function(u){
      return '<div style="margin-top:6px"><a href="'+esc(u)+'" target="_blank" rel="noopener">'+
        '<img src="'+esc(u)+'" loading="lazy" alt="صورة" style="width:100%;max-width:420px;border-radius:10px;border:1px solid var(--line);display:block"></a></div>';
    }).join('');
  }

  function shell(){
    var h='<div class="mg-wrap" id="tSec5">';
    h+='<div class="mg-sec">مكتبة المحتوى</div>';
    h+='<div class="req"><div class="req-name">ضيف محتوى</div>'+
       '<div class="field"><label>النوع</label><select id="rsKind">'+
         '<option value="lesson">درس</option><option value="explain">شرح</option>'+
         '<option value="review">مراجعة</option><option value="question">أسئلة</option></select></div>'+
       '<div class="field"><label>العنوان</label><input id="rsTitle" type="text" maxlength="80" placeholder="مراجعة الوحدة الأولى"></div>'+
       '<div class="field"><label>الصف</label><input id="rsGrade" type="text" maxlength="40" placeholder="الثالث الإعدادي"></div>'+
       '<div class="field"><label>المادة</label><input id="rsSubject" type="text" maxlength="40" placeholder="علوم"></div>'+
       '<div class="field"><label>النص (أو السؤال) — تكتبه بنفسك</label>'+
         '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">'+
         '<button class="mini" type="button" id="edBold">غامق</button>'+
         '<button class="mini" type="button" id="edHead">عنوان</button>'+
         '<button class="mini" type="button" id="edBullet">نقطة</button></div>'+
         '<textarea id="rsBody" rows="6" maxlength="6000" placeholder="اكتب الدرس أو السؤال هنا..."></textarea></div>'+
       '<div class="field"><label>الإجابة (للأسئلة)</label><textarea id="rsAns" rows="3" maxlength="2000"></textarea></div>'+
       '<div class="field"><label>لينك يوتيوب (اختياري)</label><input id="rsVid" type="url" dir="ltr" maxlength="300" placeholder="https://youtu.be/..."></div>'+
       '<div class="field"><label>لينك ملف PDF أو صورة (اختياري)</label><input id="rsUrl" type="url" dir="ltr" maxlength="300" placeholder="https://..."></div>'+
       '<div class="field"><label>صور (رفع من الموبايل أو لينك)</label>'+
         '<input id="rsImgFile" type="file" accept="image/*" multiple style="display:none">'+
         '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">'+
         '<button class="mini" type="button" id="rsImgPick">ارفع صور من الموبايل</button>'+
         '<span class="mg-fine" id="rsImgState"></span></div>'+
         '<div style="display:flex;gap:6px"><input id="rsImgUrl" type="url" dir="ltr" maxlength="300" placeholder="https://...jpg">'+
         '<button class="mini" type="button" id="rsImgAdd" style="white-space:nowrap">ضيف لينك</button></div>'+
         '<div id="rsImgs" class="mg-fine" style="margin-top:6px"></div></div>'+
       '<div class="mg-act"><button class="btn btn-p" id="rsAdd">ضيف للمكتبة</button></div></div>';
    h+='<div class="mg-sec">المحتوى</div><div id="rsList"><div class="mg-fine">…</div></div>';
    h+='</div>';
    return h;
  }

  function paintImgs(){
    var el=document.getElementById('rsImgs'); if(!el) return;
    el.innerHTML=IMGS.length? IMGS.map(function(u,i){
      return '<div style="margin-top:6px;display:flex;gap:6px;align-items:center;justify-content:space-between">'+
        '<img src="'+esc(u)+'" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">'+
        '<button class="mini" type="button" data-imgdel="'+i+'">شيل</button></div>';
    }).join('') : 'مفيش صور مضافة.';
  }

  var UPLOADING=false;
  function uploadFiles(files){
    var st=document.getElementById('rsImgState');
    if(UPLOADING){ return; }
    var list=[].slice.call(files||[]).filter(function(f){ return f && (!f.type || /^image\//i.test(f.type)); });
    if(!list.length){ if(st) st.textContent='اختار صور بس'; return; }
    var room=6-IMGS.length;
    if(room<=0){ if(st) st.textContent='٦ صور بالكتير'; return; }
    if(list.length>room){ list=list.slice(0,room); }
    var i=0;
    UPLOADING=true;
    function next(){
      if(i>=list.length){ UPLOADING=false; if(st) st.textContent='خلص الرفع'; paintImgs(); return; }
      if(st) st.textContent='بنضغط ونرفع '+(i+1)+' من '+list.length+'…';
      var M=window.MEDIA;
      if(!M){ UPLOADING=false; if(st) st.textContent='التخزين مش محمّل'; return; }
      M.put(list[i], 't:'+oid(), 'teacher').then(function(res){
        if(res&&res.url){ IMGS.push(res.url); }
        i++; paintImgs(); next();
      }, function(e){
        if(st) st.textContent=(e&&e.message)||'الرفع فشل';
        i++; next();
      });
    }
    next();
  }

  function ensureOwner(){
    var id=oid(); if(!id) return false;
    var app=document.getElementById('app'); if(!app) return false;
    if(document.getElementById('tSec5')) return true;
    var box=document.createElement('div'); box.innerHTML=shell();
    var sec=box.firstChild;
    var prev=document.getElementById('tSec4')||document.getElementById('tSec2')||document.getElementById('tSec');
    if(prev&&prev.parentNode) prev.parentNode.insertBefore(sec,prev.nextSibling);
    else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
    IMGS=[]; paintImgs();
    var fi=document.getElementById('rsImgFile');
    if(fi) fi.addEventListener('change', function(){
      var fs=fi.files; if(!fs||!fs.length) return;
      var arr=[].slice.call(fs); fi.value='';
      uploadFiles(arr);
    });
    return true;
  }

  function refreshOwner(force){
    var id=oid(); if(!id) return;
    if(!ensureOwner()) return;
    if(busy) return;
    if(!force && lastKey===id) return;
    busy=true;
    rpc('resources_list',{p_item:'t:'+id}).then(function(r){
      busy=false;
      if(oid()!==id) return;
      if(r&&r.error) return;
      lastKey=id;
      var rows=r&&r.data||[];
      window.__RS_CACHE={}; rows.forEach(function(x){ window.__RS_CACHE[x.id]=x; });
      var el=document.getElementById('rsList'); if(!el) return;
      if(!rows.length){ el.innerHTML='<div class="mg-fine">المكتبة فاضية لسه.</div>'; return; }
      el.innerHTML=rows.map(function(x){
        var nimg=Array.isArray(x.images)?x.images.length:0;
        var ways=[];
        if(x.body) ways.push('نص');
        if(x.video_url) ways.push('يوتيوب');
        if(x.file_url) ways.push('ملف');
        if(nimg) ways.push('صور '+nimg);
        return '<div class="req" style="margin-top:8px"><div class="req-name">'+esc(x.title||'')+
          ' <span class="mg-fine">('+esc(KINDS[x.kind]||x.kind)+(x.published?'':' · مخفي')+')</span></div>'+
          '<div class="req-when" style="font-size:12px">'+(x.grade?esc(x.grade)+' · ':'')+(x.subject?esc(x.subject)+' · ':'')+esc(String(x.created_at||'').slice(0,10))+
          (ways.length?' · '+esc(ways.join(' + ')):'')+(x.answer?' · فيه إجابة':'')+'</div>'+
          (x.body?'<div class="req-when" style="font-size:12.5px;margin-top:4px">'+esc(String(x.body).slice(0,140))+(String(x.body).length>140?'…':'')+'</div>':'')+
          '<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          '<button class="mini" data-rstog="'+esc(x.id)+'">'+(x.published?'إخفاء':'نشر')+'</button>'+
          '<button class="mini" data-rsdel="'+esc(x.id)+'">امسح</button></div></div>';
      }).join('');
    }, function(){ busy=false; });
  }

  /* ---------- public view ---------- */
  function opts(list, cur){
    var h='<option value="">الكل</option>', seen={};
    list.forEach(function(v){ if(!v||seen[v]) return; seen[v]=1;
      h+='<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(v)+'</option>'; });
    return h;
  }
  function uniq(rows,key){
    var out=[]; rows.forEach(function(r){ var v=r[key]; if(v&&out.indexOf(v)<0) out.push(v); });
    return out.sort();
  }
  function matches(r){
    if(pubF.kind && r.kind!==pubF.kind) return false;
    if(pubF.grade && r.grade!==pubF.grade) return false;
    if(pubF.subject && r.subject!==pubF.subject) return false;
    return true;
  }
  function renderPub(){
    var listEl=document.getElementById('rsPubList'); if(!listEl||!pubRows) return;
    var rows=pubRows.filter(matches);
    var c=document.getElementById('rsPubCount'); if(c) c.textContent='بيظهر '+rows.length+' من '+pubRows.length;
    if(!rows.length){ listEl.innerHTML='<div class="mg-fine">مفيش محتوى بالفلتر ده.</div>'; return; }
    listEl.innerHTML=rows.map(function(x){
      var h='<details class="req" style="margin-top:8px"><summary class="req-name">'+esc(x.title||'')+
        ' <span class="mg-fine">('+esc(KINDS[x.kind]||x.kind)+')</span></summary>'+
        '<div class="req-when" style="font-size:12px">'+(x.grade?esc(x.grade)+' · ':'')+(x.subject?esc(x.subject)+' · ':'')+esc(String(x.created_at||'').slice(0,10))+'</div>'+
        (x.body?'<div class="req-when" style="font-size:12.5px;margin-top:6px">'+fmt(String(x.body).slice(0,4000))+'</div>':'')+
        gallery(x.images);
      if(x.kind==='question' && x.has_answer){
        h+='<div class="mg-act"><button class="mini" data-ans="'+esc(x.id)+'">اعرض الإجابة</button></div>'+
           '<div class="req-when" id="ans_'+esc(x.id)+'" style="font-size:12.5px;margin-top:6px;white-space:pre-wrap"></div>';
      }
      if(x.video_url||x.file_url){
        h+='<div class="mg-act" style="display:flex;gap:6px;flex-wrap:wrap">'+
          (x.video_url?'<a class="mini" href="'+esc(x.video_url)+'" target="_blank" rel="noopener">شوف الفيديو</a>':'')+
          (x.file_url?'<a class="mini" href="'+esc(x.file_url)+'" target="_blank" rel="noopener">افتح الملف</a>':'')+'</div>';
      }
      return h+'</details>';
    }).join('');
  }
  function paintPublic(){
    var id=tid(); if(!id) return;
    var app=document.getElementById('app'); if(!app) return;
    if(pubKey===id && document.getElementById('tSec6')) return;
    rpc('resources_public',{p_item:'t:'+id}).then(function(r){
      if(tid()!==id) return;
      var rows=(r&&!r.error)?(r.data||[]):[];
      var o=document.getElementById('tSec6'); if(o) o.remove();
      if(!rows.length){ pubKey=id; pubRows=null; return; }
      pubRows=rows; pubF={kind:'',grade:'',subject:''};
      var h='<div class="mg-wrap" id="tSec6"><div class="mg-sec">مكتبة المدرس ('+rows.length+')</div>'+
        '<div class="field"><label>النوع</label><select id="rsFKind"><option value="">الكل</option>'+
          Object.keys(KINDS).map(function(k){
            var has=rows.some(function(x){return x.kind===k;});
            return has?'<option value="'+k+'">'+KINDS[k]+'</option>':'';
          }).join('')+'</select></div>'+
        '<div class="field"><label>الصف</label><select id="rsFGrade">'+opts(uniq(rows,'grade'),'')+'</select></div>'+
        '<div class="field"><label>المادة</label><select id="rsFSubject">'+opts(uniq(rows,'subject'),'')+'</select></div>'+
        '<div class="mg-fine" id="rsPubCount" style="margin-top:6px"></div>'+
        '<div id="rsPubList"></div></div>';
      var box=document.createElement('div'); box.innerHTML=h;
      var sec=box.firstChild;
      var anchor=document.getElementById('tSec3')||document.getElementById('qaBox');
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(sec,anchor.nextSibling);
      else { var tb=app.querySelector('.tabbar'); if(tb) app.insertBefore(sec,tb); else app.appendChild(sec); }
      ['rsFKind','rsFGrade','rsFSubject'].forEach(function(fid){
        var e=document.getElementById(fid);
        e&&e.addEventListener('change', function(){
          pubF.kind=(document.getElementById('rsFKind')||{}).value||'';
          pubF.grade=(document.getElementById('rsFGrade')||{}).value||'';
          pubF.subject=(document.getElementById('rsFSubject')||{}).value||'';
          renderPub();
        });
      });
      renderPub();
      pubKey=id;
    });
  }

  function wrapSel(before, after){
    var t=document.getElementById('rsBody'); if(!t) return;
    var s=t.selectionStart||0, e=t.selectionEnd||0, v=t.value||'';
    var sel=v.slice(s,e)||'نص';
    t.value=v.slice(0,s)+before+sel+after+v.slice(e);
    t.focus(); t.selectionStart=s+before.length; t.selectionEnd=s+before.length+sel.length;
  }

  document.addEventListener('click', function(ev){
    var t=ev.target; if(!t||!t.getAttribute) return;
    var b=t.closest?t.closest('#rsAdd,#rsImgAdd,#edBold,#edHead,#edBullet,[data-imgdel],[data-rsdel],[data-rstog],[data-ans]'):null;
    if(!b) return;
    if(b.id==='edBold'){ wrapSel('**','**'); return; }
    if(b.id==='edHead'){ wrapSel('# ',''); return; }
    if(b.id==='edBullet'){ wrapSel('- ',''); return; }
    if(b.id==='rsImgPick'){
      var fi=document.getElementById('rsImgFile');
      if(fi){ fi.value=''; fi.click(); }
      return;
    }
    if(b.id==='rsImgAdd'){
      var inp=document.getElementById('rsImgUrl');
      var u=((inp&&inp.value)||'').trim();
      if(!/^https?:\/\//i.test(u)){ toast('لينك الصورة لازم يبدأ بـ http'); return; }
      if(IMGS.length>=6){ toast('٦ صور بالكتير'); return; }
      IMGS.push(u); if(inp) inp.value=''; paintImgs(); return;
    }
    var di=b.getAttribute('data-imgdel');
    if(di!==null && di!==undefined && di!==''){ IMGS.splice(parseInt(di,10),1); paintImgs(); return; }
    var ans=b.getAttribute('data-ans');
    if(ans){
      b.disabled=true;
      rpc('resource_answer',{p_id:ans}).then(function(r){
        b.disabled=false;
        var box=document.getElementById('ans_'+ans);
        var a=(r&&!r.error&&r.data)?r.data.answer:null;
        if(box) box.textContent=a?('الإجابة: '+a):'مفيش إجابة منشورة.';
        if(a) b.remove();
      });
      return;
    }
    var id=oid(); if(!id) return;
    var item='t:'+id;
    var del=b.getAttribute('data-rsdel'), tog=b.getAttribute('data-rstog');
    if(del){
      var old=(window.__RS_CACHE||{})[del];
      rpc('resource_del',{p_id:del}).then(function(r){
        if(r.error){toast(msg(r));return;}
        try{ if(old&&old.images&&old.images.length&&window.MEDIA) MEDIA.remove(old.images); }catch(e){}
        toast('اتمسح'); lastKey=''; refreshOwner(true);
      }); return;
    }
    if(tog){
      var c=(window.__RS_CACHE||{})[tog];
      if(!c){ toast('حدّث الصفحة وجرب تاني'); return; }
      var pl={id:c.id, kind:c.kind, title:c.title, body:c.body||'', answer:c.answer||'', grade:c.grade||'',
              subject:c.subject||'', file_url:c.file_url||'', video_url:c.video_url||'',
              images:(c.images||[]), published:!c.published};
      rpc('resource_save',{p_item:item,p_payload:pl}).then(function(r){ if(r.error){toast(msg(r));return;} toast(c.published?'اتخفي':'اتنشر'); lastKey=''; refreshOwner(true); }); return;
    }
    if(b.id==='rsAdd'){
      var payload={kind:(document.getElementById('rsKind')||{}).value||'lesson',
        title:((document.getElementById('rsTitle')||{}).value||'').trim(),
        grade:((document.getElementById('rsGrade')||{}).value||'').trim(),
        subject:((document.getElementById('rsSubject')||{}).value||'').trim(),
        body:((document.getElementById('rsBody')||{}).value||'').trim(),
        answer:((document.getElementById('rsAns')||{}).value||'').trim(),
        video_url:((document.getElementById('rsVid')||{}).value||'').trim(),
        file_url:((document.getElementById('rsUrl')||{}).value||'').trim(),
        images:IMGS.slice()};
      if(payload.title.length<2){ toast('اكتب العنوان'); return; }
      if(!payload.body && !payload.video_url && !payload.file_url && !payload.images.length){ toast('ضيف نص أو يوتيوب أو ملف أو صورة'); return; }
      b.disabled=true;
      rpc('resource_save',{p_item:item,p_payload:payload}).then(function(r){
        b.disabled=false;
        if(r.error){ toast(msg(r)||'حصلت مشكلة'); return; }
        ['rsTitle','rsGrade','rsSubject','rsBody','rsAns','rsVid','rsUrl'].forEach(function(k){ var e=document.getElementById(k); if(e) e.value=''; });
        IMGS=[]; paintImgs();
        toast('اتضاف للمكتبة'); lastKey=''; refreshOwner(true);
      }); return;
    }
  });

  function tick(){
    if(oid()) refreshOwner(false);
    else { var o=document.getElementById('tSec5'); if(o) o.remove(); lastKey=''; }
    if(tid()) paintPublic();
  }
  window.addEventListener('hashchange', function(){ lastKey=''; pubKey=''; pubRows=null; setTimeout(tick, 1200); });
  setInterval(tick, 8000);
  setTimeout(tick, 3000);
})();
;

/* ===== v237-cardfix.js ===== */
/* v237: فتح الكارت الصح من الإشعار (s/d/t) + زرار تعديل واضح في صفحة الدكتور */
(function(){
  function sb(){ try{ return window.SB && SB.client && SB.client() || null; }catch(e){ return null; } }
  function arr(kind){ try{ if(kind==='d') return window.DATA||[]; if(kind==='t') return window.TEACHERS||[]; return window.PLACES||[]; }catch(e){ return []; } }
  function hit(kind,id){
    var a=arr(kind), i, r;
    for(i=0;i<a.length;i++){ r=a[i]; if(!r) continue;
      if(String(r.id)===String(id) || String(r.code_id||'')===String(id) || String(r.sb_id||'')===String(id)) return r; }
    return null;
  }
  var tried={};
  function go(kind,id){
    var want='#/'+kind+'/'+id;
    if((location.hash||'')===want){ try{ window.route&&route(); }catch(e){} return; }
    location.hash=want;
  }
  function deep(){ try{ return window.__DEEP||''; }catch(e){ return ''; } }
  function resolve(){
    var m=(String(location.hash||'')).match(/^#\/(s|d|t)\/([^/?#]+)/) || (deep()||'').match(/^#\/(s|d|t)\/([^/?#]+)/);
    if(!m) return;
    var kind=m[1], id=m[2], order=['d','s','t'], i;
    if(hit(kind,id)){ if(deep()===location.hash || !deep()){ window.__DEEP=''; return; } window.__DEEP=''; go(kind,id); return; }
    for(i=0;i<order.length;i++){ if(order[i]!==kind && hit(order[i],id)){ window.__DEEP=''; go(order[i],id); return; } }
    var key=kind+'|'+id;
    if(tried[key]) return;
    tried[key]=1;
    var c=sb(); if(!c) return;
    c.from('places').select('id,item_key').eq('id',id).maybeSingle().then(function(r){
      var row=r&&!r.error?r.data:null;
      var k=row&&row.item_key?String(row.item_key).split(':')[0]:'';
      if(!k){ tried[key]=0; return; }
      try{ window.SB && SB.refresh && SB.refresh(true); }catch(e){}
      setTimeout(function(){
        var j;
        if(hit(kind,id)){ go(kind,id); return; }
        for(j=0;j<order.length;j++){ if(order[j]!==kind && hit(order[j],id)){ go(order[j],id); return; } }
        tried[key]=0;
      },1500);
    }, function(){ tried[key]=0; });
  }
  function editBtn(){
    var m=(location.hash||'').match(/^#\/d\/([^/?#]+)/);
    if(!m) return;
    var id=m[1];
    var app=document.getElementById('app'); if(!app) return;
    var card=app.querySelector('.dcard'); if(!card) return;
    if(document.getElementById('docEditBtn')) return;
    var role='';
    try{ role=window.canEditPage?canEditPage('d',id):''; }catch(e){ role=''; }
    if(!role) return;
    var href=('owner'===role?'#/owner/d/':'#/admin/edit/d/')+id;
    var wrap=document.createElement('div');
    wrap.className='mg-act'; wrap.id='docEditBtn'; wrap.style.margin='10px 14px 12px';
    wrap.innerHTML='<a class="btn btn-p" style="display:block;text-align:center" href="'+href+'">✏️ عدّل صفحتك</a>';
    var dhead=card.querySelector('.dhead');
    if(dhead && dhead.parentNode===card) card.insertBefore(wrap, dhead.nextSibling);
    else card.insertBefore(wrap, card.firstChild);
  }
  function tick(){ try{ resolve(); }catch(e){} try{ editBtn(); }catch(e){} }
  window.addEventListener('hashchange', function(){ setTimeout(tick, 500); });
  setTimeout(tick, 900);
  setInterval(function(){ if(!document.hidden) tick(); }, 1500);
  window.__CARD_FIX=tick;
})();
;
