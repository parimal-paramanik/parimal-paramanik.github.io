const root = document.documentElement;
const themeBtn = document.getElementById('theme-toggle');
const menuBtn = document.getElementById('menu-btn');
const menu = document.getElementById('menu');

// theme
const paintThemeIcon = () => {
  themeBtn.firstElementChild.className = root.dataset.theme === 'light' ? 'bx bx-moon' : 'bx bx-sun';
};
const applyTheme = (next) => {
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}
  paintThemeIcon();
};

// a roller shutter comes down, the theme changes behind it, then it rolls back up
let shutting = false;

// pull rope: drag it down and let go, or just click it
let startY = null;
let pulled = 0;
const setPull = (px) => themeBtn.style.setProperty('--pull', px + 'px');
const release = () => {
  startY = null;
  themeBtn.classList.remove('dragging');
  setPull(0);
};
themeBtn.addEventListener('pointerdown', (e) => {
  startY = e.clientY;
  pulled = 0;
  themeBtn.setPointerCapture(e.pointerId);
  themeBtn.classList.add('dragging');
});
themeBtn.addEventListener('pointermove', (e) => {
  if (startY === null) return;
  pulled = Math.max(0, Math.min(70, e.clientY - startY));
  setPull(pulled);
});
themeBtn.addEventListener('pointerup', release);
themeBtn.addEventListener('pointercancel', release);

themeBtn.addEventListener('click', async (e) => {
  const distance = e.detail === 0 ? 0 : pulled; // 0 for keyboard
  pulled = 0;
  if (shutting || (distance > 4 && distance < 28)) return; // not pulled far enough
  if (distance <= 4) {
    setPull(32);
    await new Promise((done) => setTimeout(done, 180));
    setPull(0);
  }
  if (shutting) return;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  if (!Element.prototype.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    applyTheme(next);
    return;
  }
  shutting = true;
  const shutter = document.createElement('div');
  shutter.className = 'shutter ' + next;
  shutter.setAttribute('aria-hidden', 'true');
  shutter.innerHTML = `<i class="bx ${next === 'light' ? 'bx-sun' : 'bx-moon'}"></i>`;
  document.body.append(shutter);
  const slide = (from, to, easing) => shutter.animate(
    [{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }],
    { duration: 520, easing, fill: 'forwards' }
  ).finished;
  try {
    await slide('-100%', '0%', 'cubic-bezier(.6, 0, .8, .4)');
    applyTheme(next);
    await new Promise((done) => setTimeout(done, 180));
    await slide('0%', '-100%', 'cubic-bezier(.2, .6, .4, 1)');
  } finally {
    shutter.remove();
    shutting = false;
  }
});
paintThemeIcon();

// mobile menu
const setMenu = (open) => {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.firstElementChild.className = open ? 'bx bx-x' : 'bx bx-menu';
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

// reveal on scroll and active nav link
const reveal = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    reveal.unobserve(entry.target);
  });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    menu.querySelectorAll('a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section').forEach((s) => spy.observe(s));

// no hover on touch screens, so the project shutters open as you scroll to them
if (window.matchMedia('(hover: none)').matches) {
  const shutters = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.parentElement.classList.toggle('open', entry.intersectionRatio >= 0.7));
  }, { threshold: [0, 0.7] });
  document.querySelectorAll('.work-shot').forEach((el) => shutters.observe(el));
}

// typing effect
const words = ['MERN / MEAN', 'Agentic AI', 'Payment Integrations', 'ERP Automation'];
const typed = document.getElementById('typed');
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let word = 0, length = words[0].length, deleting = true;
  const tick = () => {
    length += deleting ? -1 : 1;
    typed.textContent = words[word].slice(0, length) || '\u00a0';
    let wait = deleting ? 45 : 90;
    if (deleting && length === 0) { deleting = false; word = (word + 1) % words.length; }
    else if (!deleting && length === words[word].length) { deleting = true; wait = 1800; }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 1800);
}

// gliding scroll for wheel, trackpad and menu links; touch screens keep their native scrolling
if (window.Lenis && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, lerp: 0.09 });
}

document.getElementById('year').textContent = new Date().getFullYear();
