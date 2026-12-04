// كتالوج البروشورات: الفلاتر، اختيار حتى 3 ستايلات للواتساب، ?all للداخلية، وعارض البروشور الكامل
// المرجع (2026-12-02): رمز الحملة من الرابط (utm_source + utm_content، أو ref) يُحفظ في الجهاز 60 يوماً،
// ويُضاف سطر «المرجع: …» لأي رسالة واتساب، فنعرف كل طلب من أي إعلان جا. ويُرسل لـ Clarity كوسم ref.
// الرئيسية تبدأ من فوق دائماً (طلب يوسف 2026-12-04): التحديث ما يرجّع لآخر ستايل، والرابط في شريط العنوان يرجع نظيف
// (/brochure/ بلا #ST-.. ولا index.html) عشان أي نسخ ومشاركة تفتح الرئيسية. الرجوع بزر الخلف من صفحة ستايل يبقى على مكانه.
(() => {
  if (!document.getElementById('styles')) return;
  const nav = (performance.getEntriesByType('navigation')[0] || {}).type;
  if (nav !== 'back_forward' && !location.hash && 'scrollRestoration' in history) {
    const hadHash = !!location.hash;
    history.scrollRestoration = 'manual';
    if (!hadHash) scrollTo(0, 0);
    addEventListener('load', () => setTimeout(() => { if (!hadHash && nav === 'reload') scrollTo({top: 0, behavior: 'instant'}) }, 0));
    // سفاري يرجّع مكان التمرير متأخراً بعد load، فيبقى manual طول عمر الصفحة ويرجع auto عند المغادرة (عشان زر الخلف يرجّع المكان)
    addEventListener('pagehide', () => { history.scrollRestoration = 'auto' });
  }
  const clean = () => { const p = location.pathname.replace(/index\.html$/, ''); if (location.hash || p !== location.pathname) history.replaceState(history.state, '', p + location.search) };
  addEventListener('load', () => setTimeout(clean, 400));
  addEventListener('hashchange', () => setTimeout(clean, 50));
})();
(() => {
  const K = 'bro_ref', DAYS = 60;
  let ref = '';
  try {
    const q = new URLSearchParams(location.search);
    const src = q.get('utm_source') || '', raw = q.get('utm_content') || q.get('ref') || q.get('src') || src;
    let v = raw ? (src && raw !== src ? src + '-' + raw : raw) : '';
    v = v.replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 40);
    if (v) localStorage.setItem(K, JSON.stringify({v, t: Date.now()}));
    const s = JSON.parse(localStorage.getItem(K) || 'null');
    if (s && s.v && Date.now() - s.t < DAYS * 864e5) ref = s.v; else if (s) localStorage.removeItem(K);
  } catch (e) {}
  if (!ref) return;
  const tag = () => { try { if (window.clarity) clarity('set', 'ref', ref) } catch (e) {} };
  tag(); addEventListener('load', tag);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    try {
      const u = new URL(a.href), t = u.searchParams.get('text') || '';
      if (t.includes('المرجع:')) return;
      a.href = u.origin + u.pathname + '?text=' + encodeURIComponent((t ? t.replace(/\s+$/, '') + '\n\n' : '') + 'المرجع: ' + ref);
    } catch (err) {}
  }, {capture: true});
})();
(() => {
  // Clarity (2026-12-02): أحداث مسار العميل. clarity() موجود في الرابط الحي فقط
  const ev = (n, v) => { try { if (window.clarity) { clarity('event', n); if (v) clarity('set', n, v) } } catch (e) {} };
  document.addEventListener('click', e => {
    const a = e.target.closest('a,button'); if (!a) return;
    const h = a.getAttribute('href') || '';
    if (h.includes('wa.me')) ev('click_wa', location.pathname);
    else if (/(^|\/)b\/[A-Z]+-\d+\.html/.test(h)) ev('open_style', h.match(/[A-Z]+-\d+/)[0]);
    else if (a.classList.contains('hp-go')) ev('help_pick');
    else if (a.classList.contains('pick')) ev('pick_style', a.dataset.code);
    else if (a.classList.contains('more-rows')) ev('show_all_styles');
    else if (h.includes('try.html')) ev('go_try');
    else if (h.includes('prices')) ev('go_prices');
  }, {capture: true});
  const WA = '966557774992';
  const all = new URLSearchParams(location.search).has('all');
  // روابط تحافظ على ?all
  if (all) document.querySelectorAll('a[data-keep]').forEach(a => { const u = new URL(a.href, location.href); u.searchParams.set('all', ''); a.href = u.href.replace('all=', 'all') });

  // ---------- صفحة الكتالوج
  const rows = [...document.querySelectorAll('.row')];
  if (rows.length) {
    rows.forEach(r => { if (r.dataset.pub === '0' && !all) r.remove() });
    const live = [...document.querySelectorAll('.row')];
    const count = document.querySelector('.count');
    const setCount = () => { const n = live.filter(r => !r.hidden).length; if (count) count.textContent = n + ' ستايل' };
    // الفلترة تقصّر الصفحة: بدون حد أدنى للقائمة كان المتصفح ينزّل الزائر لآخر الصفحة (التذييل) مع كل اختيار.
    // نثبّت الفلاتر مكانها، وإذا كان الزائر نازلاً تحتها نرجعه لها والنتائج تحتها مباشرة.
    const flt = document.querySelector('.filters'), wrap = flt && flt.parentElement;
    const gapAbove = flt ? flt.getBoundingClientRect().top - flt.previousElementSibling.getBoundingClientRect().bottom : 0; // تُقاس عند التحميل والفلاتر في مكانها
    const fTop = () => flt.previousElementSibling.getBoundingClientRect().bottom + scrollY + gapAbove; // مكانها الطبيعي حتى لو كانت ملتصقة
    const hold = () => { if (wrap) wrap.style.minHeight = Math.ceil(fTop() - (wrap.getBoundingClientRect().top + scrollY) + innerHeight - 76) + 'px' };
    const keepPlace = () => {
      if (!flt) return; hold();
      const target = fTop() - 76;
      if (scrollY > target) window.scrollTo({top: Math.max(0, target), behavior: 'instant'});
    };
    document.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === ch));
      const m = ch.dataset.m;
      keepPlace();
      live.forEach(r => { r.hidden = m !== '*' && !r.dataset.mood.split(' ').includes(m) });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) live.filter(r => !r.hidden).slice(0, 3).forEach((r, i) => r.animate([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}], {duration: 420, delay: i * 70, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards'}));
      setCount();
    }));
    setCount();
    // الجوال: أول 6 ستايلات، والباقي بزر (الرئيسية كانت 26 شاشة)
    const sty = document.getElementById('styles'), more = document.querySelector('.more-rows');
    const unclip = () => { if (sty) sty.classList.remove('clip'); if (more) more.hidden = true };
    if (sty && more && matchMedia('(max-width: 820px)').matches && !location.hash.startsWith('#ST-')) { sty.classList.add('clip'); more.hidden = false; more.addEventListener('click', unclip) }
    document.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', unclip));
    // «ساعدني أختار»: يعرض ستايلات المجموعة فقط، و«الكل» من الفلاتر يرجّع القائمة
    document.querySelectorAll('.hp-go').forEach(bt => bt.addEventListener('click', () => {
      const set = bt.dataset.codes.split(' '); unclip(); if (flt) hold();
      document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
      live.forEach(r => { r.hidden = !set.includes(r.id) });
      setCount(); const f = live.find(r => !r.hidden); if (f) f.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
    }));
    const tray = document.querySelector('.tray'), picked = [];
    const draw = () => {
      tray.classList.toggle('on', picked.length > 0); document.body.style.paddingBottom = picked.length ? (tray.offsetHeight + 16) + 'px' : '';
      tray.querySelector('p').innerHTML = picked.length ? `اخترت ${picked.length} من 3: ` + picked.map(c => `<b>${c}</b>`).join('، ') : '';
      const msg = `السلام عليكم، أبغى بروشور بأحد هذه الستايلات: ${picked.join('، ')}\nنوع المشروع: \nعدد النماذج: \nالموعد المطلوب: `;
      tray.querySelector('a').href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
      document.querySelectorAll('a[data-wa]').forEach(l => { l.dataset.h0 ??= l.href; l.href = picked.length ? `https://wa.me/${WA}?text=${encodeURIComponent(msg)}` : l.dataset.h0 });
      document.querySelectorAll('.pick').forEach(b => {
        const on = picked.includes(b.dataset.code); b.setAttribute('aria-pressed', on);
        b.textContent = on ? 'مختار' : 'اختر'; b.disabled = !on && picked.length >= 3;
      });
      if (!tray.classList.contains('on')) tray.setAttribute('inert', ''); else tray.removeAttribute('inert');
    };
    document.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => {
      const c = b.dataset.code, i = picked.indexOf(c);
      if (i >= 0) picked.splice(i, 1); else if (picked.length < 3) picked.push(c);
      draw();
    }));
    draw();
  }

  // ---------- عارض البروشور
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const P = JSON.parse(document.getElementById('pages').textContent);
  const base = stage.dataset.base;
  const land = P[0].w > P[0].h;
  const mq = matchMedia('(max-width: 820px)');
  let spreads = [], cur = 0;
  const build = () => {
    spreads = [];
    if (land || mq.matches) P.forEach((p, i) => spreads.push([i]));
    else { spreads.push([0]); for (let i = 1; i < P.length; i += 2) spreads.push(i + 1 < P.length ? [i, i + 1] : [i]) }
  };
  const box = stage.querySelector('.spread'), count = document.querySelector('.vcount');
  const prev = document.querySelector('[data-go=prev]'), next = document.querySelector('[data-go=next]');
  const thumbs = [...document.querySelectorAll('.rail button')];
  const src = i => `${base}/${String(i + 1).padStart(2, '0')}.jpg`;
  const preload = k => { (spreads[k] || []).forEach(i => { const im = new Image(); im.src = src(i) }) };
  const show = (k, dir) => {
    cur = Math.max(0, Math.min(spreads.length - 1, k));
    const s = spreads[cur];
    box.className = 'spread' + (s.length === 2 ? ' two' : '') + (land ? ' land' : '');
    // في العربي الصفحة الأولى من الزوج على اليمين: نضع الصور بترتيبها والاتجاه RTL يتكفل
    box.innerHTML = s.map(i => `<img src="${src(i)}" width="${P[i].w}" height="${P[i].h}" alt="صفحة ${i + 1} من ${P.length}" decoding="async" draggable="false">`).join('');
    if (dir) { void box.offsetWidth; box.classList.add(dir > 0 ? 'in-next' : 'in-prev') }
    const a = s[0] + 1, b = s[s.length - 1] + 1;
    count.textContent = (a === b ? `صفحة ${a}` : `الصفحتان ${a}–${b}`) + ` من ${P.length}`;
    prev.disabled = cur === 0; next.disabled = cur === spreads.length - 1;
    thumbs.forEach((t, i) => t.setAttribute('aria-current', s.includes(i)));
    const t = thumbs[s[0]], rail = t && t.parentElement;
    if (t && dir !== undefined && rail) { const rr = rail.getBoundingClientRect(), tr = t.getBoundingClientRect(); rail.scrollBy({left: (tr.left + tr.width / 2) - (rr.left + rr.width / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}) }
    preload(cur + 1); preload(cur - 1);
  };
  const go = d => { if ((d > 0 && cur < spreads.length - 1) || (d < 0 && cur > 0)) show(cur + d, d) };
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  thumbs.forEach((t, i) => t.addEventListener('click', () => { const k = spreads.findIndex(s => s.includes(i)); show(k, k > cur ? 1 : -1) }));
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') { go(1); e.preventDefault() } else if (e.key === 'ArrowRight') { go(-1); e.preventDefault() }
  });
  // السحب باللمس: إلى اليمين = الصفحة التالية (مثل تقليب كتاب عربي)
  let x0 = null, y0 = null;
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY });
  stage.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx > 0 ? 1 : -1);
  });
  document.querySelectorAll('.allp a').forEach((a, i) => a.addEventListener('click', e => {
    e.preventDefault(); const k = spreads.findIndex(s => s.includes(i)); show(k, 1);
    document.getElementById('viewer').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }));
  mq.addEventListener('change', () => { const p = spreads[cur][0]; build(); show(spreads.findIndex(s => s.includes(p))) });
  build(); show(0);
})();
