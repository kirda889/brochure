// «شوف مشروعك»: يد تشيل صورة المبنى وتحطها على غلاف جاهز، فيتحول الغلاف لمشروع الزائر. يعيد نفسه وهو ظاهر، ويقف إذا خرج من الشاشة.
(() => {
  const stage = document.querySelector('.tstage'); if (!stage) return;
  const $ = s => stage.querySelector(s);
  const desk = $('.tdesk'), book = $('.tbook'), b1 = $('.b1'), print = $('.tprint'), hand = $('.thand'), sweep = $('.tsweep'), badge = $('.tbadge');
  const steps = [...document.querySelectorAll('.tsteps li')];
  const still = () => { stage.classList.add('still'); steps.forEach(s => s.classList.add('on')) };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return still();

  const E = { out: 'cubic-bezier(.16,1,.3,1)', io: 'cubic-bezier(.65,0,.35,1)', soft: 'cubic-bezier(.2,.7,.2,1)' };
  let run = 0, live = [], visible = false;
  const A = (el, kf, o) => { const a = el.animate(kf, { fill: 'forwards', ...o }); live.push(a); return a.finished.catch(() => {}) };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const on = n => steps.forEach(s => s.classList.toggle('on', +s.dataset.s === n));
  const box = el => { const d = desk.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - d.left + r.width / 2, y: r.top - d.top + r.height / 2, w: r.width, h: r.height } };
  const reset = () => { live.forEach(a => a.cancel()); live = []; hand.classList.remove('grab') };

  async function loop(id) {
    while (id === run) {
      reset();
      const B = box(book), P = box(print), H = box(hand);
      const alive = () => id === run;
      // 1: البروشور الجاهز
      on(1);
      await A(book, [{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.025)' }, { transform: 'translateY(-50%) scale(1)' }], { duration: 1100, easing: E.io });
      if (!alive()) return;
      // 2: اليد تدخل وتمسك الصورة
      on(2);
      const hx = P.x - H.x, hy = P.y - P.h / 2 + H.h * .12 - H.y;
      await A(hand, [{ transform: 'translate(0,0) rotate(-10deg)' }, { transform: `translate(${hx}px,${hy}px) rotate(0deg)` }], { duration: 950, easing: E.out });
      if (!alive()) return;
      hand.classList.add('grab');
      await A(hand, [{ transform: `translate(${hx}px,${hy}px) scale(1)` }, { transform: `translate(${hx}px,${hy}px) scale(.9)` }, { transform: `translate(${hx}px,${hy - 10}px) scale(.94)` }], { duration: 380, easing: E.soft });
      await A(print, [{ transform: 'rotate(7deg) scale(1)', boxShadow: '0 2px 3px #0006,0 18px 30px -10px #000c' }, { transform: 'translate(0,-10px) rotate(2deg) scale(1.07)', boxShadow: '0 4px 6px #0006,0 40px 60px -14px #000' }], { duration: 420, easing: E.out });
      if (!alive()) return;
      // يشيلها في قوس ويحطها فوق الغلاف بنفس مقاسه
      const dx = B.x - P.x, dy = B.y - P.y, sc = B.w / P.w, lift = -Math.max(40, B.h * .16);
      const path = [[0, -10], [dx * .5, dy * .5 + lift], [dx, dy]];
      const fx = B.x - H.x, fy = B.y - B.h / 2 + H.h * .12 - H.y;
      await Promise.all([
        A(print, [
          { transform: `translate(${path[0][0]}px,${path[0][1]}px) rotate(2deg) scale(1.07)` },
          { transform: `translate(${path[1][0]}px,${path[1][1]}px) rotate(-3deg) scale(${(1.07 + sc) / 2 + .06})`, offset: .5 },
          { transform: `translate(${dx}px,${dy}px) rotate(0deg) scale(${sc})` }], { duration: 1500, easing: E.io }),
        A(hand, [
          { transform: `translate(${hx}px,${hy - 10}px) scale(.94)` },
          { transform: `translate(${(hx + fx) / 2}px,${(hy - 10 + fy) / 2 + lift - B.h * .05}px) scale(.94)`, offset: .5 },
          { transform: `translate(${fx}px,${fy}px) scale(.94)` }], { duration: 1500, easing: E.io })
      ]);
      if (!alive()) return;
      // 3: يفلتها، والغلاف يتحول لمشروعه
      hand.classList.remove('grab'); on(3);
            A(hand, [{ transform: `translate(${fx}px,${fy}px) scale(.94)`, opacity: 1 }, { transform: `translate(${fx - B.w * .9}px,${fy - B.h * .25}px) scale(1)`, opacity: 0 }], { duration: 900, delay: 120, easing: E.soft });
      A(print, [{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 150, easing: 'linear' });
      A(b1, [{ clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(120% at 50% 55%)' }], { duration: 1250, delay: 80, easing: E.io });
      A(sweep, [{ transform: 'translateX(120%)' }, { transform: 'translateX(-120%)' }], { duration: 1300, delay: 380, easing: E.io });
      await A(book, [{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.035)', offset: .35 }, { transform: 'translateY(-50%) scale(1)' }], { duration: 1300, easing: E.out });
      await A(badge, [{ opacity: 0, translate: '0 10px', scale: .9 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 520, easing: E.out });
      await wait(2800);
      if (!alive()) return;
      // يرجع للبداية بهدوء
      await Promise.all([A(b1, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'linear' }), A(badge, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 })]);
      await wait(250);
    }
  }
  const start = () => { if (visible) return; visible = true; loop(++run) };
  const stop = () => { visible = false; run++; reset(); on(0) };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: .35 }).observe(stage);
  let lw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - lw) < 2) return; lw = innerWidth; if (visible) { stop(); start() } });
})();
