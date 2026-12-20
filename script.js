// Nav state, active section, reveal on scroll, mobile menu and "copy e-mail".
const nav = document.getElementById('nav');
const menu = document.getElementById('links');
const burger = document.getElementById('burger');
const links = [...menu.querySelectorAll('a')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

const toTop = document.getElementById('toTop');
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 8);
  const past = scrollY > innerHeight * 0.6;
  toTop.classList.toggle('show', past);
  toTop.tabIndex = past ? 0 : -1;
  const mid = scrollY + innerHeight * 0.4;
  let current = null;
  for (const s of sections) if (s.offsetTop <= mid) current = s;
  links.forEach((a) => a.toggleAttribute('aria-current', !!current && a.getAttribute('href') === '#' + current.id));
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Content is visible without JS; the reveal only runs when the observer exists and motion is welcome.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

const setMenu = (open) => {
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', t(open ? 'menu.close' : 'menu.open'));
};
burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const copy = document.getElementById('copyMail');
copy.addEventListener('click', async () => {
  const label = copy.querySelector('span');
  try { await navigator.clipboard.writeText(copy.dataset.copy); label.textContent = t('copied'); } catch { label.textContent = t('ctrlc'); }
  setTimeout(() => { label.textContent = t('copy'); }, 1800);
});

document.addEventListener('langchange', () => setMenu(document.body.classList.contains('menu-open')));
setMenu(false);

// Project cards: open the details of the clicked card in a dialog.
const modal = document.getElementById('projectModal');
if (modal && typeof modal.showModal === 'function') {
  const mImg = modal.querySelector('.pmodal-media img');
  const mTitle = modal.querySelector('#pmodalTitle');
  const mRole = modal.querySelector('.pcard-role');
  const mContent = modal.querySelector('.pmodal-content');
  let opener = null;

  document.querySelectorAll('.pcard').forEach((card) => {
    const btn = card.querySelector('.pcard-open');
    btn.addEventListener('click', () => {
      const img = card.querySelector('.pcard-media img');
      mImg.src = img.currentSrc || img.src;
      mImg.alt = img.alt;
      mTitle.textContent = card.querySelector('h3').textContent;
      mRole.replaceChildren(...[...card.querySelector('.pcard-role').childNodes].map((n) => n.cloneNode(true)));
      mContent.replaceChildren(...[...card.querySelector('.pcard-detail').childNodes].map((n) => n.cloneNode(true)));
      opener = btn;
      document.body.classList.add('modal-open');
      modal.showModal();
      modal.scrollTop = 0;
    });
  });

  modal.querySelector('.pmodal-close').addEventListener('click', () => modal.close());
  // Click on the dark backdrop (outside the dialog box) closes it.
  modal.addEventListener('click', (e) => {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  });
  modal.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    if (opener) opener.focus();
  });
}
