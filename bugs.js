// Bug hunt: now and then a ladybug flies across the screen, leaving a dashed
// trail. Click (or tap) it to catch it: it bursts into hand-drawn doodles.
// At most 3 bugs at once; nothing runs for people who prefer reduced motion.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const MAX_BUGS = 3;
  const FIRST_DELAY = [8000, 14000];   // ms before the first visit
  const NEXT_DELAY = [25000, 45000];   // ms between later visits
  const LIFETIME = [12000, 18000];     // ms a bug wanders before it leaves
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const rand = (a, b) => a + Math.random() * (b - a);

  const layer = document.createElement('div');
  layer.className = 'bugs-layer';
  layer.setAttribute('aria-hidden', 'true');
  const trails = document.createElementNS(SVG_NS, 'svg');
  trails.setAttribute('class', 'bug-trails');
  layer.append(trails);
  document.body.append(layer);

  const BUG_SVG = `
    <svg viewBox="0 0 64 52" class="bug-svg">
      <path class="bug-antenna" d="M50 17c3-6 7-9 10-7 2 1.5 0 4.5-2 3.5"/>
      <path class="bug-antenna" d="M52 24c5-3 9-2 9.5 1 .3 2.4-2.8 3-3.6 1.2"/>
      <circle class="bug-head" cx="48" cy="24" r="8"/>
      <ellipse class="bug-body" cx="32" cy="27" rx="16" ry="14"/>
      <g class="bug-wing bug-wing-back">
        <path d="M38 24C38 12 26 4 14 9 6 12.5 6 22 13 25.5z"/>
        <circle cx="16" cy="14" r="2.6"/><circle cx="24" cy="11" r="2.2"/><circle cx="29" cy="18" r="2.4"/><circle cx="19" cy="21" r="2"/>
      </g>
      <g class="bug-wing bug-wing-front">
        <path d="M39 28C40 41 29 50 17 46 9 43.5 8 34 15 29.5z"/>
        <circle cx="19" cy="40" r="2.6"/><circle cx="27" cy="44" r="2"/><circle cx="31" cy="35" r="2.6"/><circle cx="22" cy="33" r="2"/>
      </g>
    </svg>`;

  // Doodle pieces for the burst, drawn around (0, 0) pointing outward along +x.
  const PIECES = [
    '<path d="M0 0h16"/>',
    '<path d="M0 0c6-5 16-5 22 0-6 5-16 5-22 0z"/>',
    '<circle cx="6" cy="0" r="4.5"/>',
    '<path d="M0 0l4-6 4 12 4-12 4 12 4-6"/>',
    '<path d="M0 0c4-6 8 6 12 0s8 6 12 0"/>',
    '<circle cx="3" cy="0" r="2" class="fill"/>',
  ];

  // What a bug may say. A line is picked at random; Vietnamese when the page is in Vietnamese.
  const LINES = [
    ['Hello!', 'Xin chào!'],
    ['Have a nice day!', 'Chúc bạn một ngày tốt lành!'],
    ['Nice to meet you!', 'Rất vui được gặp bạn!'],
    ['Catch me if you can!', 'Bắt được tớ không nè?'],
    ['I’m not a bug, I’m a feature!', 'Tớ không phải bug, tớ là tính năng!'],
    ['It works on my machine!', 'Trên máy tớ chạy ngon mà!'],
    ['Did you check the logs?', 'Bạn xem log chưa?'],
    ['Shh… QA is watching.', 'Suỵt… QA đang nhìn kìa.'],
    ['Just passing through!', 'Tớ chỉ ghé ngang thôi!'],
    ['Thanks for visiting!', 'Cảm ơn bạn đã ghé thăm!'],
  ];
  const TALK_FOR = 3000;               // ms a speech bubble stays up
  const FIRST_TALK = [1200, 2600];     // ms after a bug appears before it first speaks
  const TALK_GAP = [1800, 2300];       // ms of silence after a bubble hides, before the next line

  const bugs = new Set();
  let timer = null;

  function say(bug, now) {
    const vi = document.documentElement.lang === 'vi';
    let i;
    do { i = Math.floor(Math.random() * LINES.length); } while (i === bug.lastLine && LINES.length > 1);
    bug.lastLine = i;
    if (!bug.bubble) {
      bug.bubble = document.createElement('span');
      bug.bubble.className = 'bug-bubble';
      layer.append(bug.bubble);
    }
    bug.bubble.textContent = LINES[i][vi ? 1 : 0];
    bug.bubble.classList.add('show');
    bug.talkUntil = now + TALK_FOR;
    // Keep chatting: the next line comes about 2 s after this bubble hides.
    bug.nextTalk = now + TALK_FOR + rand(...TALK_GAP);
  }

  // Every bug flies in from the left or the right edge, picked at random.
  function spawn() {
    if (bugs.size >= MAX_BUGS || document.hidden || document.body.classList.contains('modal-open')) return;
    const w = innerWidth, h = innerHeight, m = 40;
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -m : w + m;
    const y = rand(h * 0.15, h * 0.85);
    const toward = Math.atan2(h / 2 - y + rand(-h / 4, h / 4), w / 2 - x + rand(-w / 4, w / 4));

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'bug';
    el.tabIndex = -1;
    el.innerHTML = BUG_SVG;
    const trail = document.createElementNS(SVG_NS, 'path');
    trail.setAttribute('class', 'bug-trail');
    trails.append(trail);
    layer.append(el);

    const bug = {
      el, trail, x, y, a: toward, turn: 0,
      speed: rand(90, 140) * (w < 600 ? 0.75 : 1),
      bornAt: performance.now(), life: rand(...LIFETIME), leaving: false,
      points: [[x, y]],
      bubble: null, talkUntil: 0, nextTalk: performance.now() + rand(...FIRST_TALK), lastLine: -1,
    };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); catchBug(bug); });
    bugs.add(bug);
    if (bugs.size === 1) { last = performance.now(); requestAnimationFrame(tick); }
  }

  function remove(bug) {
    bugs.delete(bug);
    bug.el.remove();
    bug.trail.remove();
    if (bug.bubble) bug.bubble.remove();
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = innerWidth, h = innerHeight, edge = 70;

    for (const bug of bugs) {
      if (!bug.leaving && now - bug.bornAt > bug.life) bug.leaving = true;

      // Wander: the turn rate drifts a little each frame, so the path curls and loops.
      bug.turn += rand(-1, 1) * 6 * dt;
      bug.turn = Math.max(-2.2, Math.min(2.2, bug.turn));
      let steer = bug.turn;

      const inside = bug.x > edge && bug.x < w - edge && bug.y > edge && bug.y < h - edge;
      if (!bug.leaving && !inside && now - bug.bornAt > 1500) {
        // Near an edge: turn back toward the middle of the screen.
        const want = Math.atan2(h / 2 - bug.y, w / 2 - bug.x);
        const diff = Math.atan2(Math.sin(want - bug.a), Math.cos(want - bug.a));
        steer += diff * 2.5;
      }
      bug.a += steer * dt;
      bug.x += Math.cos(bug.a) * bug.speed * dt;
      bug.y += Math.sin(bug.a) * bug.speed * dt;

      const [px, py] = bug.points[bug.points.length - 1];
      if (Math.hypot(bug.x - px, bug.y - py) > 5) {
        bug.points.push([bug.x, bug.y]);
        if (bug.points.length > 16) bug.points.shift();  // short trail, about 80 px
        bug.trail.setAttribute('d', 'M' + bug.points.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
      }

      const flip = Math.cos(bug.a) < 0 ? -1 : 1;  // never fly upside down
      bug.el.style.transform = `translate(${bug.x}px, ${bug.y}px) translate(-50%, -50%) rotate(${bug.a}rad) scaleY(${flip})`;

      // Speech bubble: speak when due and on screen, hide after TALK_FOR, follow the bug.
      const onScreen = bug.x > 30 && bug.x < w - 30 && bug.y > 60 && bug.y < h - 20;
      if (now >= bug.nextTalk && !bug.leaving) {
        if (onScreen) say(bug, now); else bug.nextTalk = now + 400;
      }
      if (bug.bubble) {
        if (now > bug.talkUntil) bug.bubble.classList.remove('show');
        const bw = bug.bubble.offsetWidth;
        const bx = Math.max(8 + bw / 2, Math.min(w - 8 - bw / 2, bug.x));  // keep it on screen
        bug.bubble.style.transform = `translate(${bx}px, ${bug.y - 26}px) translate(-50%, -100%)`;
        bug.bubble.style.setProperty('--tail', `${Math.max(14, Math.min(bw - 14, bw / 2 + bug.x - bx))}px`);
      }

      if (bug.leaving && (bug.x < -120 || bug.x > w + 120 || bug.y < -120 || bug.y > h + 120)) remove(bug);
    }
    if (bugs.size) requestAnimationFrame(tick);
  }

  let caught = 0;
  function catchBug(bug) {
    if (!bugs.has(bug)) return;
    remove(bug);
    caught += 1;
    burst(bug.x, bug.y);
  }

  function burst(x, y) {
    const box = document.createElement('div');
    box.className = 'bug-burst';
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 360 + rand(-10, 10);
      const piece = document.createElement('span');
      piece.innerHTML = `<svg viewBox="-4 -12 32 24">${PIECES[Math.floor(Math.random() * PIECES.length)]}</svg>`;
      box.append(piece);
      const r0 = rand(8, 14), r1 = rand(34, 58), s = rand(0.6, 0.9);
      piece.animate([
        { transform: `rotate(${angle}deg) translateX(${r0}px) scale(.3)`, opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
        { transform: `rotate(${angle}deg) translateX(${r0 + (r1 - r0) * 0.55}px) scale(${s})`, opacity: 1, offset: 0.3 },
        { transform: `rotate(${angle}deg) translateX(${r0 + (r1 - r0) * 0.85}px) scale(${s})`, opacity: 1, offset: 0.7, easing: 'ease-in' },
        { transform: `rotate(${angle}deg) translateX(${r1}px) scale(${s * 0.9})`, opacity: 0 },
      ], { duration: rand(800, 1050), fill: 'forwards' });
    }

    const label = document.createElement('b');
    const vi = document.documentElement.lang === 'vi';
    label.textContent = (vi ? 'Bắt được bug! ×' : 'Bug caught! ×') + caught;
    box.append(label);
    label.animate([
      { transform: 'translate(-50%, 0) scale(.8)', opacity: 0 },
      { transform: 'translate(-50%, -18px) scale(1)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -40px) scale(1)', opacity: 0 },
    ], { duration: 1300, easing: 'ease-out', fill: 'forwards' });

    layer.append(box);
    setTimeout(() => box.remove(), 1400);
  }

  function schedule([a, b]) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Usually one bug, sometimes a small group of two or three.
      const r = Math.random();
      const group = r < 0.7 ? 1 : r < 0.9 ? 2 : 3;
      for (let i = 0; i < group; i++) setTimeout(spawn, i * 700);
      schedule(NEXT_DELAY);
    }, rand(a, b));
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });
  schedule(FIRST_DELAY);

  // Easter egg: double-click the location pin in the hero to summon a bug.
  const pin = document.querySelector('.based svg');
  if (pin) {
    pin.addEventListener('mousedown', (e) => { if (e.detail > 1) e.preventDefault(); });  // no text selection
    pin.addEventListener('dblclick', (e) => { e.preventDefault(); spawn(); });
  }
})();
