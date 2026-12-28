// All motion lives here. With reduced motion on, or without this file, the page is still complete.
(() => {
  const root = document.documentElement;
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pump jacks: the crank turns, the pitman arm pushes the beam, the beam lifts the rod.
  const jacks = all('.jack').map((g, i) => {
    g.innerHTML = `<g fill="none" stroke="#3b2a24" stroke-linecap="round">
      <path stroke-width="7" d="M-62-3H66"/><path stroke-width="6" d="M-16-4 0-64 16-4M-9-30H9"/>
      <path class="rod" stroke-width="3"/><path class="arm" stroke-width="4"/><path class="crank" stroke-width="11"/>
      <g class="beam"><path stroke-width="8" d="M-54-64H46"/><path fill="#b93a20" stroke="none" d="M-50-84Q-70-64-50-42H-42V-84Z"/></g></g>`;
    const [rod, arm, crank, beam] = ['.rod', '.arm', '.crank', '.beam'].map((q) => g.querySelector(q));
    return (t) => {
      const a = t / 800 + i * 2.1;
      const px = 46 + 13 * Math.cos(a), py = -20 + 13 * Math.sin(a);
      const tilt = Math.asin((13 * Math.sin(a)) / 46);
      const head = -48 - 58 * Math.sin(tilt);
      beam.setAttribute('transform', `rotate(${(tilt * 180) / Math.PI} 0 -64)`);
      arm.setAttribute('d', `M${px} ${py}L${46 * Math.cos(tilt)} ${-64 + 46 * Math.sin(tilt)}`);
      crank.setAttribute('d', `M46-20L${px} ${py}`);
      rod.setAttribute('d', `M-60 ${head}V-3`);
    };
  });
  jacks.forEach((move) => move(600));
  if (calm) return;
  if (document.querySelector('.hero')) hero();
  arrivals();
  if (document.querySelector('.jobs')) pipeline();
  if (window.gsap && window.ScrollTrigger && window.SplitText) guided();

  function hero() {
  // The lift: hook lowers the flange (CSS), then the bolts go in, in star order.
  // The small flange on the Play again button shows the same bolts.
  const play = document.getElementById('play');
  const still = document.getElementById('still');
  const flange = document.getElementById('flange');
  const bolts = all('#bolts > g').sort((a, b) => a.textContent - b.textContent);
  const dots = all('.dots circle', play);
  let down = flange.getAnimations().every((a) => a.playState === 'finished');
  let n = 0, wait = 0;
  const show = () => {
    [bolts, dots].forEach((set) => set.forEach((el, i) => el.classList.toggle('on', i < n)));
  };
  flange.addEventListener('animationend', (e) => { if (e.animationName === 'lower') down = true; });
  show();
  document.querySelector('.knobs').hidden = false;

  // One clock for the bolts and the pump jacks. It runs only while the first screen is visible.
  // When the valve closes the bolts wait and the jacks slow down to a stop.
  let paused = false, visible = true, last = 0, time = 600, speed = 1, frame = 0;
  const tick = (now) => {
    const gap = Math.min(now - last, 250);   // bolts keep real time on a slow phone
    const dt = Math.min(gap, 50);
    last = now;
    speed += ((paused ? 0 : 1) - speed) * Math.min(dt / 220, 1);
    if (paused && speed < 0.01) speed = 0;
    time += dt * speed;
    jacks.forEach((move) => move(time));
    if (down && !paused && n < bolts.length) {
      wait += gap;
      if (wait > 500 + n * 330) { n++; show(); }
    }
    if (speed) frame = requestAnimationFrame(tick);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && (!paused || speed)) { last = performance.now(); frame = requestAnimationFrame(tick); }
  };
  const valve = (closed) => {
    paused = closed;
    still.querySelector('.word').textContent = closed ? 'Resume' : 'Pause';
    root.classList.toggle('paused', closed);
    run();
  };
  still.addEventListener('click', () => valve(!paused));
  play.addEventListener('click', () => {
    down = false;
    n = wait = 0;
    show();
    root.classList.remove('motion');
    void root.offsetWidth;            // restarts the CSS animations
    root.classList.add('motion');
    valve(false);
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(document.querySelector('.hero'));
  }

  // Things that arrive once as you reach them.
  function arrivals() {
  all('.card, .big > div, .jobs > li > div, .about > div, .plan li, .sizes, .meta > div').forEach((el) => el.classList.add('rise'));
  root.classList.add('ready');
  const count = (dt) => {
    const [, end, rest] = dt.textContent.match(/^(\d+)(.*)$/);
    const start = performance.now();
    const step = (now) => {
      const k = Math.min((now - start) / 1400, 1);
      dt.textContent = Math.round(end * (1 - (1 - k) ** 3)) + rest;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.add('seen');
    const dt = e.target.querySelector('.big dt');
    if (dt && !e.target.dataset.scrub) count(dt);
  }), { rootMargin: '0px 0px -12% 0px' });
  all('.rise, main figure').forEach((el) => seen.observe(el));
  }

  // Scroll: the far hills lag behind, and the job pipeline fills up.
  function pipeline() {
  const jobs = document.querySelector('.jobs');
  const scenes = all('.scene');
  const stops = all(':scope > li', jobs);
  let queued = false;
  const onScroll = () => {
    queued = false;
    root.style.setProperty('--y', Math.min(scrollY, 900));
    scenes.forEach((el) => {
      const r = el.getBoundingClientRect();
      const k = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2);
      el.style.setProperty('--drift', Math.max(-1, Math.min(1, k)) * -Math.min(r.height * 0.09, 40));
    });
    const line = innerHeight * 0.62;
    const box = jobs.getBoundingClientRect();
    jobs.style.setProperty('--fill', Math.max(0, Math.min(1, (line - box.top) / box.height)));
    stops.forEach((li) => li.classList.toggle('live', li.getBoundingClientRect().top + 46 < line));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  onScroll();
  }

  // GSAP and Lenis: smooth scroll, headlines from behind an edge, the pinned crane, buttons that lean to the pointer.
  function guided() {
    const { gsap, ScrollTrigger, SplitText } = window;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    if (window.Lenis) {
      const lenis = new Lenis({ autoRaf: false, lerp: 0.12, stopInertiaOnNavigate: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const to = document.getElementById(a.hash.slice(1));
        if (!to) return;
        e.preventDefault();
        history.pushState(null, '', a.hash);
        to.tabIndex = -1;                       // keyboard users continue from the section
        to.focus({ preventScroll: true });
        lenis.scrollTo(to, { duration: 1.1 });
      });
    }

    // The crane photo holds still while the numbers come in one by one. Not on phones.
    gsap.matchMedia().add('(min-width: 981px) and (min-height: 600px)', () => {
      const scene = document.querySelector('.crane');
      if (!scene) return;
      scene.classList.add('pinned');
      const stats = all('.big > div', scene);
      const tl = gsap.timeline({ scrollTrigger: { trigger: scene, start: 'top top', end: '+=130%', pin: true, scrub: 0.5 } });
      tl.fromTo(scene, { '--zoom': 1.14 }, { '--zoom': 1, ease: 'none', duration: 3 }, 0);
      stats.slice(1).forEach((el, i) => {
        const dt = el.querySelector('dt');
        const [, end, rest] = dt.textContent.match(/^(\d+)(.*)$/);
        const n = { v: 0 };
        el.dataset.scrub = '1';
        el.classList.remove('rise');
        tl.fromTo(el, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.6 }, i * 0.85)
          .to(n, { v: +end, ease: 'power1.out', duration: 0.6, onUpdate: () => { dt.textContent = Math.round(n.v) + rest; } }, '<');
      });
      tl.to({}, { duration: 0.4 });
      return () => scene.classList.remove('pinned');
    });

    // Headlines
    all('h2, .work h1, .say').forEach((h) => SplitText.create(h, {
      type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 118, duration: 1, ease: 'power4.out', stagger: 0.09,
        scrollTrigger: { trigger: h, start: 'top 90%', once: true },
      }),
    }));

    // Photos settle from slightly large to their real size
    all('.wide img, .gear img, .jobs figure img, .about figure img').forEach((img) => {
      const frame = document.createElement('div');
      frame.className = 'frame';
      img.replaceWith(frame);
      frame.append(img);
      gsap.fromTo(img, { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom 55%', scrub: true } });
    });

    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      all('.btn').forEach((el) => {
        const x = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'elastic.out(1, .55)' });
        const y = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'elastic.out(1, .55)' });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          x((e.clientX - r.left - r.width / 2) * 0.22);
          y((e.clientY - r.top - r.height / 2) * 0.3);
        });
        el.addEventListener('pointerleave', () => { x(0); y(0); });
      });
      all('.card').forEach((el) => el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }));
    }
  }
})();
