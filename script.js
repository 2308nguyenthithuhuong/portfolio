// Nav state, active section, reveal on scroll, mobile menu and "copy e-mail".
const nav = document.getElementById('nav');
const menu = document.getElementById('links');
const burger = document.getElementById('burger');
const links = [...menu.querySelectorAll('a')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 8);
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
