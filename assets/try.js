// «شوف اسمك عليه»: يرسم غلاف الستايل وغلافه الخلفي باسم الزائر وشعاره وصورته، داخل المتصفح فقط.
// المرجع (2026-12-02): رمز الحملة من الرابط (utm_source + utm_content، أو ref) يُحفظ في الجهاز 60 يوماً،
// ويُضاف سطر «المرجع: …» لأي رسالة واتساب، فنعرف كل طلب من أي إعلان جا. ويُرسل لـ Clarity كوسم ref.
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
// الملفات تُقرأ بـ URL.createObjectURL ولا تُرسل لأي مكان، ولا يُحفظ شيء.
(() => {
  const WA = '966557774992';
  const MM = 96 / 25.4, PW = 135 * MM, PH = 240 * MM;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BASE = `.pgw{all:initial;display:block;direction:rtl;position:relative;width:135mm;height:240mm;overflow:hidden}
.pgw .pg{margin:0!important}.k{display:inline-block;white-space:nowrap}.k-tag{display:inline;white-space:normal}
[data-hero]{overflow:hidden}.hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.k-logo{position:absolute;display:flex;align-items:center;font-size:10pt;line-height:1.3}
.k-logo img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}.k-fb{display:inline-block;white-space:nowrap}`;
  const cache = {};
  const st = { code: null, name: '', dev: '', logo: null, logoMode: 'none', photo: null };

  const tpl = c => cache[c] ||= fetch(`try/tpl/${c}.json`).then(r => { if (!r.ok) throw new Error(c); return r.json() });

  function mount(host, page) {
    const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${BASE}${page.css}</style><div class="pgw" dir="rtl">${page.html}</div>`;
    return root;
  }

  // عدد أسطر نص عنصر (من مستطيلات السطور)
  function lines(el) {
    const r = document.createRange(); r.selectNodeContents(el);
    const tops = new Set([...r.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top)));
    return tops.size;
  }

  // ---------------------------------------------------------------- الهندسة: صناديق الحبر الفعلي للنص
  const cv = document.createElement('canvas').getContext('2d');
  const pgw = el => el.getRootNode().querySelector('.pgw');
  const kOf = el => { const p = pgw(el); return p.getBoundingClientRect().width / p.offsetWidth };
  // لكل سطر نص: عرضه من المتصفح، وارتفاعه من حبر الحروف نفسها (لا من line-height)
  function ink(node) {
    const out = [], k = kOf(node.nodeType === 1 ? node : node.parentElement);
    const tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t = node.nodeType === 3 ? node : tw.nextNode(); t; t = node.nodeType === 3 ? null : tw.nextNode()) {
      if (!t.data.trim()) continue;
      const cs = getComputedStyle(t.parentElement), fpx = parseFloat(cs.fontSize);
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${fpx}px ${cs.fontFamily}`;
      const m = cv.measureText(t.data);
      const fa = m.fontBoundingBoxAscent ?? fpx * .9, aa = m.actualBoundingBoxAscent ?? fpx * .9, ad = m.actualBoundingBoxDescent ?? fpx * .35;
      const r = document.createRange(); r.selectNodeContents(t);
      for (const q of r.getClientRects()) {
        if (q.width < .5) continue;
        const base = q.top + fa * k;
        out.push({ l: q.left, r: q.right, t: base - aa * k, b: base + ad * k });
      }
    }
    return out;
  }
  const hit = (a, b, p) => a.l < b.r + p && b.l < a.r + p && a.t < b.b + p && b.t < a.b + p;
  function obstacles(el) {
    const own = el.closest('.t'), root = el.getRootNode(), list = [];
    root.querySelectorAll('.t, .k-logo').forEach(o => {
      if (o === own || o.contains(el) || el.contains(o)) return;
      if (o.classList.contains('k-logo')) { if (o.firstElementChild) list.push(o); return }
      if (el.classList.contains('k-dev') && o.querySelector('.k-name')) return; // المطوّر يُضبط قبل الاسم
      list.push(o);
    });
    return list;
  }
  const rectsOf = o => o.classList.contains('k-logo') ? (o.firstElementChild.tagName === 'IMG' ? [o.firstElementChild.getBoundingClientRect()] : ink(o)).map(q => ({ l: q.l ?? q.left, r: q.r ?? q.right, t: q.t ?? q.top, b: q.b ?? q.bottom })) : ink(o);
  // معايرة: بالنص الأصلي، أي تداخل موجود في التصميم نفسه يُتجاهَل، وحدود الصفحة = حدود الأصل أو هامش 2 ملم
  function calibrate(el) {
    const P = pgw(el).getBoundingClientRect(), k = kOf(el), mine = ink(el);
    el._ign = new Set(obstacles(el).filter(o => rectsOf(o).some(a => mine.some(b => hit(a, b, 2.5 * MM * k)))));
    const u = mine.reduce((a, q) => ({ l: Math.min(a.l, q.l), r: Math.max(a.r, q.r), t: Math.min(a.t, q.t), b: Math.max(a.b, q.b) }), { l: 1e9, r: -1e9, t: 1e9, b: -1e9 });
    const m = 2 * MM;
    el._allow = { l: Math.min((u.l - P.left) / k, m), r: Math.max((u.r - P.left) / k, PW - m), t: Math.min((u.t - P.top) / k, m), b: Math.max((u.b - P.top) / k, PH - m) };
  }
  function clear(el, obs) {
    const P = pgw(el).getBoundingClientRect(), k = kOf(el), mine = ink(el), A = el._allow, pad = 2.5 * MM * k;
    for (const q of mine) {
      if ((q.l - P.left) / k < A.l - .5 || (q.r - P.left) / k > A.r + .5 || (q.t - P.top) / k < A.t - .5 || (q.b - P.top) / k > A.b + .5) return false;
      for (const o of obs) if (o.some(a => hit(a, q, pad))) return false;
    }
    return true;
  }

  // يصغّر الخط حتى يدخل النص في صندوقه بلا تداخل مع أي نص أو شعار مجاور (بحد أدنى)
  // nl: أقصى عدد أسطر. wrap2: للاسم — إذا صغر كثيراً في سطر، يجرّب سطرين متوازنين بارتفاع سطر ≥ 1.15
  function fit(el, maxMM, nl = 1, minPt = 9, wrap2 = false) {
    const max = maxMM * MM;
    let lhw = '';
    const set = (n, px) => {
      el.style.whiteSpace = n > 1 ? 'normal' : 'nowrap'; el.style.maxWidth = n > 1 ? max + 'px' : '';
      el.style.fontSize = px ? px + 'px' : ''; el.style.lineHeight = n > 1 ? lhw : ''; el.style.textWrap = n > 1 ? 'balance' : '';
    };
    set(nl);
    const geo = el._allow ? obstacles(el).filter(o => !el._ign.has(o)).map(rectsOf) : null;
    const h0 = el.offsetHeight;
    const ok = n => el.scrollWidth <= max + .5 && el.offsetWidth <= max + .5 && (n === 1 || lines(el) <= n) && (!geo || clear(el, geo));
    if (!el.textContent || ok(nl)) { if (nl > 1) { lhw = wrapLH(el); set(nl) } return 1 }
    const base = parseFloat(getComputedStyle(el).fontSize), min = minPt * 4 / 3;
    lhw = wrapLH(el);
    const search = (n, extra = () => true) => {
      let lo = min, hi = base;
      for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; set(n, m); if (ok(n) && extra()) lo = m; else hi = m }
      return lo;
    };
    let s = search(nl), n = nl;
    if (wrap2 && nl === 1 && s < base * .6) {
      const s2 = search(2, () => el.offsetHeight <= h0 * 1.02);
      if (s2 > s * 1.15) { s = s2; n = 2 }
    }
    set(n, s);
    if (!ok(n) && n === 1 && !(el.scrollWidth <= max + .5)) set(2, s); // آخر حل: سطران بأصغر خط
    return s / base;
  }
  // ارتفاع السطر عند الالتفاف: يكفي حبر الحروف العربية (≥ 1.15، ≤ 1.45)
  function wrapLH(el) {
    const cs = getComputedStyle(el), fpx = parseFloat(cs.fontSize);
    cv.font = `${cs.fontStyle} ${cs.fontWeight} ${fpx}px ${cs.fontFamily}`;
    const m = cv.measureText(el.textContent || 'أبراج');
    const inkH = ((m.actualBoundingBoxAscent ?? fpx) + (m.actualBoundingBoxDescent ?? fpx * .4)) / fpx;
    const cur = parseFloat(cs.lineHeight) / fpx || 1.2;
    return String(Math.min(1.45, Math.max(1.15, cur, inkH * .92)).toFixed(3));
  }

  // ---------------------------------------------------------------- الوضوح على صورة الزائر
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 };
  const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const rgb = s => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  let pImg = null, pSrc = null;
  const photo = () => { if (pSrc !== st.photo) { pSrc = st.photo; pImg = new Image(); pImg.src = st.photo; pImg._p = pImg.decode().then(() => pImg, () => null) } return pImg._p };
  const sc = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  // يقرأ إضاءة الصورة تحت صندوق النص كما رُسمت (object-fit:cover) ويرجّع النسب المئوية 10/50/90
  function under(img, hero, box) {
    const hr = hero.getBoundingClientRect(), W = 240, H = Math.max(1, Math.round(W * hr.height / hr.width));
    sc.canvas.width = W; sc.canvas.height = H;
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    sc.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
    const x0 = Math.max(0, Math.floor((box.l - hr.left) / hr.width * W)), x1 = Math.min(W, Math.ceil((box.r - hr.left) / hr.width * W));
    const y0 = Math.max(0, Math.floor((box.t - hr.top) / hr.height * H)), y1 = Math.min(H, Math.ceil((box.b - hr.top) / hr.height * H));
    if (x1 - x0 < 1 || y1 - y0 < 1) return null;
    const d = sc.getImageData(x0, y0, x1 - x0, y1 - y0).data, L = [];
    for (let i = 0; i < d.length; i += 4) L.push(lum([d[i], d[i + 1], d[i + 2]]));
    L.sort((a, b) => a - b);
    return [L[Math.floor(L.length * .1)], L[Math.floor(L.length * .5)], L[Math.floor(L.length * .9)]];
  }
  // فقط مع صورة الزائر وفقط إذا التباين < 3:1: تدرّج خطي واحد بعرض الصورة من أقرب حافة (كسماء معتمة طبيعياً)،
  // يمتد 12 ملم بعد آخر سطر ثم يذوب بمنحنى طويل، وظل نص خفيف جداً. لون النص لا يتغير، ولا أشكال خلف النص.
  const delin = L => { const v = L <= .0031308 ? L * 12.92 : 1.055 * L ** (1 / 2.4) - .055; return Math.min(1, Math.max(0, v)) };
  // إضاءة الخلفية بعد طبقة بلون (r,g,b) وشفافية a (المزج يصير على قيم sRGB)
  const mixL = (L, a, o) => lum([0, 1, 2].map(i => 255 * (delin(L) * (1 - a) + o[i] / 255 * a)));
  function alphaFor(Lt, Lbg, o) {
    if (ratio(mixL(Lbg, 0, o), Lt) >= 3) return 0;
    let lo = 0, hi = .55;
    if (ratio(mixL(Lbg, hi, o), Lt) < 3) return hi;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (ratio(mixL(Lbg, m, o), Lt) >= 3) hi = m; else lo = m }
    return hi;
  }
  // هل خلف النص صورة الزائر فعلاً، أو كتلة لون صلبة من الستايل (مثل الشريط الأصفر)؟
  function overPhoto(root, e, box, hero) {
    const pts = [[.5, .5], [.2, .5], [.8, .5]].map(([fx, fy]) => [box.l + (box.r - box.l) * fx, box.t + (box.b - box.t) * fy]);
    let photo = 0;
    for (const [x, y] of pts) {
      for (const el of root.elementsFromPoint(x, y)) {
        if (el.closest('.t') || el.classList.contains('k-logo') || el.closest('.k-logo') || el.classList.contains('k-grad')) continue;
        if (el === hero || hero.contains(el)) { photo++; break }
        const cs = getComputedStyle(el), bg = rgb(cs.backgroundColor), a = (cs.backgroundColor.match(/[\d.]+/g) || [])[3];
        const solid = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent' && (a === undefined || +a > .85);
        if (solid || (cs.backgroundImage !== 'none' && el.classList.contains('im'))) break; // كتلة لون أو صورة عيّنة فوق الصورة
      }
    }
    return photo >= 2;
  }
  async function legible(root) {
    root.querySelectorAll('.k-grad').forEach(s => s.remove());
    const els = $$('.k-name, .k-tag, .k-dev', root);
    els.forEach(e => { e.style.textShadow = ''; delete e.dataset.cr; delete e.dataset.cr2; delete e.dataset.fix });
    if (!st.photo) return;
    const src = st.photo, img = await photo();
    if (!img || src !== st.photo || !root.isConnected) return;
    const heroes = $$('[data-hero]', root).filter(h => h.querySelector('.hero-img'));
    const P = root.querySelector('.pgw').getBoundingClientRect(), k = P.width / PW;
    const groups = new Map(); // لكل صورة: مجموعة علوية ومجموعة سفلية
    for (const e of els) {
      const q = ink(e); if (!q.length) continue;
      const box = q.reduce((a, r) => ({ l: Math.min(a.l, r.l), r: Math.max(a.r, r.r), t: Math.min(a.t, r.t), b: Math.max(a.b, r.b) }), { l: 1e9, r: -1e9, t: 1e9, b: -1e9 });
      for (const h of heroes) {
        const hr = h.getBoundingClientRect();
        if (!hit(box, { l: hr.left, r: hr.right, t: hr.top, b: hr.bottom }, 0)) continue;
        if (!overPhoto(root, e, box, h)) break;
        const p = under(img, h, box); if (!p) break;
        const Lt = lum(rgb(getComputedStyle(e).color)), cr = Math.min(...p.map(L => ratio(L, Lt)));
        e.dataset.cr = cr.toFixed(2);
        const top = ((box.t + box.b) / 2 - P.top) / k < PH / 2;
        const key = h, g = groups.get(key) || { h, hr, top: [], bottom: [] };
        g[top ? 'top' : 'bottom'].push({ e, box, p, Lt, cr });
        groups.set(key, g);
        break;
      }
    }
    for (const g of groups.values()) for (const side of ['top', 'bottom']) {
      const items = g[side]; if (!items.some(i => i.cr < 3)) continue;
      const lead = items.find(i => i.e.classList.contains('k-name')) || items[0];
      const light = lead.Lt > .179, o = light ? [10, 12, 16] : [255, 255, 255];
      // أسوأ حالة لكل نص: أفتح إضاءة تحت النص الفاتح، وأغمق إضاءة تحت النص الداكن
      // النص كله داخل الجزء الثابت (حتى 97%)، فنحسب الشفافية لتلك القيمة
      const a = Math.min(.55, Math.max(...items.filter(i => i.cr < 3).map(i => alphaFor(i.Lt, light ? i.p[2] : i.p[0], o))) / .97);
      const hr = g.hr, hk = hr.height / k; // ارتفاع الصورة بوحدات الصفحة
      const far = side === 'top' ? Math.max(...items.map(i => (i.box.b - hr.top) / k)) : Math.max(...items.map(i => (hr.bottom - i.box.t) / k));
      const hold = Math.min(hk, far + 12 * MM), fade = Math.min(hk, hold + 48 * MM);
      const c = (x) => `rgba(${o.join(',')},${(a * x).toFixed(3)})`, pc = v => (v / hk * 100).toFixed(2) + '%';
      // منحنى ذوبان طويل بعدة نقاط (smoothstep) حتى ما يبان حدّ للشريط
      const stops = [`${c(1)} 0%`, `${c(1)} ${pc(hold * .6)}`, `${c(.97)} ${pc(hold)}`];
      for (const f of [.15, .3, .45, .6, .75, .9]) { const s = 1 - f * f * (3 - 2 * f); stops.push(`${c(.97 * s)} ${pc(hold + (fade - hold) * f)}`) }
      stops.push(`${c(0)} ${pc(fade)}`);
      const d = document.createElement('div');
      d.className = 'k-grad';
      d.style.cssText = `position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(${side === 'top' ? 'to bottom' : 'to top'},${stops.join(',')})`;
      g.h.querySelector('.hero-img').after(d);
      for (const i of items) {
        if (i.cr >= 3) continue;
        i.e.style.textShadow = light ? '0 1px 2px rgba(0,0,0,.25)' : '0 1px 2px rgba(255,255,255,.3)';
        i.e.dataset.fix = 'grad' + a.toFixed(2);
        i.e.dataset.cr2 = Math.min(...i.p.map(L => ratio(mixL(L, a * .97, o), i.Lt))).toFixed(2);
      }
    }
  }

  function fill(root) {
    // المعايرة بالنص الأصلي وبلا شعار، ثم نص الزائر
    $$('.k-logo', root).forEach(s => s.replaceChildren());
    const ks = $$('.k-name, .k-dev', root);
    ks.forEach(e => { e.textContent = e.dataset.d; e.removeAttribute('style') });
    ks.forEach(calibrate);
    $$('.k-logo', root).forEach(s => {
      if (st.logo) {
        const i = new Image(); i.alt = ''; i.src = st.logo;
        i.style.filter = st.logoMode === 'light' ? 'brightness(0) invert(1)' : st.logoMode === 'dark' ? 'brightness(0)' : '';
        s.append(i);
      } else if (s.dataset.fb === '1' && st.dev.trim()) {
        const t = document.createElement('span'); t.className = 'k-fb'; t.textContent = st.dev.trim(); s.append(t);
        fit(t, parseFloat(s.style.width), 1, 6.5);
      }
    });
    $$('.k-dev', root).forEach(e => { e.textContent = st.dev.trim() || e.dataset.d; fit(e, +e.dataset.max, +e.dataset.lines, 7) });
    $$('.k-name', root).forEach(e => { e.textContent = st.name.trim() || e.dataset.d; fit(e, +e.dataset.max, 1, 10, true) });
    $$('[data-hero]', root).forEach(h => {
      let i = $('.hero-img', h);
      if (!st.photo) { i?.remove(); return }
      if (!i) { i = new Image(); i.className = 'hero-img'; i.alt = ''; h.append(i) }
      if (i.src !== st.photo) i.src = st.photo;
    });
    root._leg = legible(root);
    return !!$('[data-hero]', root);
  }

  // ---------------------------------------------------------------- الصفحة
  const hosts = { cover: $('[data-k=cover] .thost'), back: $('[data-k=back] .thost') };
  if (!hosts.cover) return;
  const roots = {};
  const picks = $$('.tpick button');
  const nameIn = $('#f-name'), devIn = $('#f-dev'), wa = $('#t-wa'), err = $('.terr');

  function scale() {
    Object.values(hosts).forEach(h => {
      const card = h.parentElement, w = card.clientWidth;
      h.style.transform = `scale(${w / PW})`;
    });
  }
  new ResizeObserver(() => requestAnimationFrame(scale)).observe($(".tprev"));

  let pending = 0;
  function draw() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      for (const k of ['cover', 'back']) if (roots[k]) {
        const hasHero = fill(roots[k]);
        const demo = hosts[k].closest('.tpage').querySelector('.tdemo');
        if (demo) demo.hidden = !(hasHero && !st.photo);
      }
      link();
    });
  }
  // الخطوط تنزل بعد أول رسم، فنعيد القياس بعدها
  document.fonts.addEventListener('loadingdone', draw);

  function link() {
    const s = picks.find(b => b.dataset.code === st.code);
    const nm = st.name.trim();
    const msg = `السلام عليكم، ${nm ? `شفت مشروعي «${nm}»` : 'شفت مشروعي'} على ستايل ${st.code}${s ? ` (${s.dataset.name})` : ''} وأبغى بروشوري الكامل\nنوع المشروع: \nعدد النماذج: \nالموعد المطلوب: `;
    wa.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    if (nm) { err.textContent = ''; nameIn.removeAttribute('aria-invalid') }
  }

  async function pick(code, focus) {
    const b = picks.find(x => x.dataset.code === code) || picks[0];
    st.code = b.dataset.code;
    picks.forEach(x => { const on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1 });
    if (focus) b.focus();
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    $('.tnow').innerHTML = `<b dir="ltr">${st.code}</b> ${b.dataset.name}`;
    const u = new URL(location.href); u.searchParams.set('s', st.code); history.replaceState(null, '', u);
    $('.tprev').classList.add('busy');
    try {
      const t = await tpl(st.code);
      if (t.code !== st.code) return;
      roots.cover = mount(hosts.cover, t.cover); roots.back = mount(hosts.back, t.back);
      nameIn.placeholder = 'مثل: ' + (t.sample.name || 'أبراج الياسمين');
      scale(); fill(roots.cover); fill(roots.back);
      await document.fonts.ready;
      draw();
    } catch (e) { $('.tnow').textContent = 'ما قدرنا نفتح هذا الستايل، جرّب غيره.' }
    $('.tprev').classList.remove('busy');
  }

  picks.forEach((b, i) => {
    b.addEventListener('click', () => pick(b.dataset.code));
    b.addEventListener('keydown', e => {
      const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pick(picks[(i + d + picks.length) % picks.length].dataset.code, true) }
    });
  });
  nameIn.addEventListener('input', () => { st.name = nameIn.value; draw() });
  devIn.addEventListener('input', () => { st.dev = devIn.value; draw() });

  function fileField(id, key, okTypes) {
    const inp = $('#' + id), box = inp.closest('.tfile'), fn = $('.tfn', box), clr = $('.tclear', box);
    inp.addEventListener('change', () => {
      const f = inp.files[0]; if (!f) return;
      if (!okTypes.test(f.type) && !okTypes.test(f.name)) { fn.textContent = 'هذا الملف ما ينفع، جرّب صورة'; return }
      if (st[key]) URL.revokeObjectURL(st[key]);
      st[key] = URL.createObjectURL(f); fn.textContent = f.name; clr.hidden = false; draw();
    });
    clr.addEventListener('click', () => {
      if (st[key]) URL.revokeObjectURL(st[key]);
      st[key] = null; inp.value = ''; fn.textContent = ''; clr.hidden = true; draw(); inp.focus();
    });
  }
  fileField('f-logo', 'logo', /(png|svg|jpe?g|webp)$/i);
  fileField('f-photo', 'photo', /(png|jpe?g|webp|heic|heif|avif)$/i);
  $$('input[name=lm]').forEach(r => r.addEventListener('change', () => { st.logoMode = r.value; draw() }));

  wa.addEventListener('click', e => {
    if (!st.name.trim()) {
      e.preventDefault(); err.textContent = 'اكتب اسم مشروعك أول.'; nameIn.setAttribute('aria-invalid', 'true');
      nameIn.focus(); nameIn.scrollIntoView({ block: 'center' });
    }
  });
  $('#t-other').addEventListener('click', e => {
    e.preventDefault(); const p = $('.tpick-wrap'); p.scrollIntoView({ block: 'start' });
    const i = picks.findIndex(b => b.dataset.code === st.code); picks[(i + 1) % picks.length].focus();
  });
  $('.tform').addEventListener('submit', e => e.preventDefault());

  // للفحص الآلي فقط: نفس دوال الرسم
  window.TW = { tpl, mount, fill, st, pick, draw, fit };
  const want = new URLSearchParams(location.search).get('s');
  pick(picks.some(b => b.dataset.code === want) ? want : picks[0].dataset.code);
})();

// Clarity: «شوف مشروعك» (مرة وحدة لكل حدث)
(() => { const once = {}; const ev = n => { if (once[n]) return; once[n] = 1; try { window.clarity && clarity('event', n) } catch (e) {} };
  document.addEventListener('input', e => { if (e.target.id === 'f-name') ev('try_name') }, true);
  document.addEventListener('change', e => { if (e.target.id === 'f-photo') ev('try_photo'); if (e.target.id === 'f-logo') ev('try_logo') }, true);
  document.addEventListener('click', e => { if (e.target.closest('.tpick button')) ev('try_pick_style') }, true); })();
