// Sticky nav shadow, active section highlight, reveal on scroll, mobile menu,
// project details, "View All Projects" toggle and a mailto contact form.
const nav = document.querySelector('.nav');
const toTop = document.querySelector('.to-top');
const links = [...document.querySelectorAll('#links a')];
const sections = links.map(a => document.querySelector(a.getAttribute('href')));

const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 10);
  toTop.classList.toggle('show', scrollY > 600);
  const mid = scrollY + innerHeight * 0.35;
  let current = sections[0];
  for (const s of sections) if (s && s.offsetTop <= mid) current = s;
  links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const menu = document.getElementById('links');
document.getElementById('burger').addEventListener('click', () => menu.classList.toggle('open'));
links.forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));

document.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', e => {
  e.preventDefault();
  btn.closest('.proj').classList.toggle('open');
}));

const work = document.querySelector('.work');
const toggle = document.getElementById('toggleWork');
toggle.addEventListener('click', () => {
  const all = work.classList.toggle('all');
  toggle.firstChild.textContent = all ? 'Show Less ' : 'View All Projects ';
  work.querySelectorAll('.extra').forEach(el => el.classList.add('in'));
});

document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = encodeURIComponent('Hello from ' + f.get('name'));
  const body = encodeURIComponent(f.get('msg') + '\n\n' + f.get('name') + ' · ' + f.get('email'));
  location.href = `mailto:2308nguyenthithuhuong@gmail.com?subject=${subject}&body=${body}`;
});
