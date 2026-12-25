const themeButtons = document.querySelectorAll('.theme-switch button');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'night' ? '#080e15' : '#ffffff';
  themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === theme)));
}
applyTheme(document.documentElement.dataset.theme);
themeButtons.forEach(button => button.addEventListener('click', () => {
  const theme = button.dataset.mode;
  applyTheme(theme);
  try { localStorage.setItem('pl50-theme', theme); } catch {}
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    const url = new URL(location.href);
    url.searchParams.delete('design');
    url.searchParams.set('theme', theme);
    history.replaceState(history.state, '', url);
  }
}));

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function toggleMenu(show) {
  nav.classList.toggle('open', show);
  menu.setAttribute('aria-expanded', String(show));
  menu.setAttribute('aria-label', show ? 'Закрыть меню' : 'Открыть меню');
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
function trackSection() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const current = end ? links.length - 1 : sections.findLastIndex(s => s.getBoundingClientRect().top <= Math.max(innerHeight * 0.34, document.querySelector("header").offsetHeight + 4));
  links.forEach((link, index) => {
    if (index === Math.max(0, current)) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', trackSection, {passive:true});
window.addEventListener('resize', trackSection);
trackSection();

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
});
document.querySelector('.photo').addEventListener('click', () => document.querySelector('#zoomed').showModal());

const videos = {
  overview: ['PL50 в работе', '59d4441f-6321-4c7b-be9b-1c1d2b636f90'],
  weld: ['Наплавка', '7835d936-50e9-42e3-946c-e7e970fe83e7'],
  turn: ['Точение', '4c617b4f-3c7f-4486-8463-d1ad5cdf4ef3'],
  thread: ['Нарезка резьбы', '83df2f82-49e9-473c-b43f-d638bc78e254']
};
const video = document.querySelector('#video');
const screenBox = video.querySelector('.screen');
document.querySelectorAll('[data-video]').forEach(button => {
  button.addEventListener('click', () => {
    const [title, id] = videos[button.dataset.video];
    const url = 'https://kinescope.io/embed/' + id;
    video.querySelector('h2').textContent = title;
    video.querySelector('.external').href = url;
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.src = url + '?autoplay=1';
    screenBox.replaceChildren(frame);
    video.showModal();
  });
});
video.addEventListener('close', () => screenBox.replaceChildren());


const motion = matchMedia('(prefers-reduced-motion: no-preference)');
document.querySelectorAll('.copy,.spec-list,.faq,address').forEach(group => {
  [...group.children].forEach((item,index) => item.style.setProperty('--seq',index));
});
if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if (!isIntersecting) return;
      target.classList.add('entered');
      reveals.unobserve(target);
    });
  }, {rootMargin:'0px 0px -4% 0px'});
  document.querySelectorAll('.hero,.lead,.stage,.block').forEach(el => reveals.observe(el));
}

// The jaw spacing and the digital reading use the same millimetre scale.
const gauge = document.querySelector('.caliper');
const marker = gauge.querySelector('.scale-marker');
const reading = marker.querySelector('text');
if ('IntersectionObserver' in window) {
  const meter = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    meter.disconnect();
    gauge.classList.add("measuring");
    if (!motion.matches) return;
    const start = performance.now() + 550;
    function measure(now) {
      const t = motion.matches ? Math.max(0, Math.min(1, (now - start) / 1500)) : 1;
      const diameter = 50 + 180 * t*t*(3 - 2*t);
      marker.setAttribute('transform', 'translate(' + (diameter - 230) + ' 0)');
      reading.textContent = Math.round(diameter);
      if (t < 1) requestAnimationFrame(measure);
    }
    measure(performance.now());
  }, {threshold:.28});
  meter.observe(gauge);
}

// Both the compact and the enlarged view use the same video and position.
const mountPanel = document.querySelector('.film');
const install = document.getElementById('install');
const player = install.closest('.installation');
const run = player.querySelector('.run');
const seek = player.querySelector('input');
const phase = player.querySelector('.phase');
const large = document.getElementById('mount-large');
const stage = large.querySelector('.large-stage');
const expand = player.querySelector('.expand');
const cover = player.querySelector('.film-start');
const chapters = [...document.querySelectorAll('[data-frame]')];
const frameCount = Number(seek.max);
const fps = 24;
// The slider starts at zero, Blender frame numbers start at one.
const stages = [
  [0, 'Совмещение'], [40, 'Установка на ось'], [96, 'Подвод резца'],
  [114, 'Станок на оси'], [120, 'Точение'], [219, 'Резец крупно'],
  [268, 'Точение'], [328, 'Проход завершён']
];
let atEnd = false;
function showFrame(frame) {
  seek.value = frame;
  const current = chapters.findLast(ch => frame >= Number(ch.dataset.frame));
  for (const ch of chapters) {
    if (ch === current && !player.classList.contains('previewing') && !atEnd) ch.setAttribute('aria-current','true');
    else ch.removeAttribute('aria-current');
  }
  phase.textContent = stages.findLast(([start]) => frame >= start)[1];
  seek.setAttribute('aria-valuetext', phase.textContent + ', ' + Math.round(frame * 100 / frameCount) + '%');
}
function buttonState() {
  const running = !install.paused && !install.ended;
  const title = running ? 'Приостановить анимацию' : atEnd ? 'Повторить установку и точение' : 'Запустить анимацию';
  run.setAttribute('aria-label', title);
  run.title = title;
  run.querySelector('use').setAttribute('href', running ? '#pause' : atEnd ? '#restart' : '#play');
}
function playMount() {
  if (atEnd || install.ended) install.currentTime = 0;
  atEnd = false;
  install.play().catch(buttonState);
}
function togglePlayback() {
  if (install.paused || install.ended) playMount();
  else install.pause();
}
function frameUpdate() {
  showFrame(atEnd ? frameCount : Math.min(frameCount, Math.floor(install.currentTime * fps + 1e-6)));
}
install.addEventListener('timeupdate', frameUpdate);
install.addEventListener('play', buttonState);
install.addEventListener('pause', buttonState);
install.addEventListener('ended', () => { atEnd = true;showFrame(frameCount);buttonState(); });
seek.addEventListener('input', () => {
  install.pause();
  const frame = Number(seek.value);
  atEnd = frame === frameCount;
  install.currentTime = Math.min(frameCount - 1, frame) / fps;
  showFrame(frame);
  buttonState();
});
run.addEventListener('click',togglePlayback);
install.addEventListener('click',togglePlayback);
function startAt(frame) {
  atEnd = false;
  if (player.classList.contains('previewing')) {
    player.classList.remove('previewing');
    if (document.activeElement === cover) run.focus({preventScroll:true});
  }
  install.currentTime = frame / fps;
  showFrame(frame);
  playMount();
}
cover.addEventListener('click',()=>startAt(0));
chapters.forEach(ch => ch.addEventListener('click',()=>startAt(Number(ch.dataset.frame))));
motion.addEventListener('change',()=>{if (!motion.matches) install.pause()});
const studioPhoto = document.querySelector('.machine-studio');
studioPhoto.parentElement.style.setProperty('--studio-photo', 'url("' + studioPhoto.src + '")');
document.querySelector('.enlarge-machine').addEventListener('click',()=>{
  install.pause();
  const night = document.documentElement.dataset.theme === 'night';
  const image = document.querySelector(night ? '.machine .machine-studio' : '.machine img:first-of-type');
  const picture = image.cloneNode();
  picture.removeAttribute('class');
  stage.replaceChildren(picture);
  large.showModal();
});
function movePlayer(parent) {
  const playing = !install.paused;
  if (parent.moveBefore) parent.moveBefore(player,null);
  else parent.append(player);
  if (playing && install.paused) playMount();
}
expand.addEventListener('click', () => {
  if (large.open) {large.close();return}
  stage.replaceChildren();
  large.showModal();
  movePlayer(stage);
  expand.setAttribute('aria-label','Свернуть анимацию');
});
large.addEventListener('close', () => {
  if (stage.contains(player)) {
    movePlayer(mountPanel);
    expand.setAttribute('aria-label','Развернуть анимацию');
    expand.focus({preventScroll:true});
  }
  stage.replaceChildren();
});
showFrame(0);
buttonState();
