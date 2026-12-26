'use strict';
const page = document.body.dataset.page;
const themeButtons = document.querySelectorAll('.theme-switch button');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'night' ? '#080e15' : '#ffffff';
  themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === theme)));
  if (location.protocol === 'file:' || new URL(location.href).searchParams.has('theme')) {
    document.querySelectorAll('a[href*=".html"]').forEach(a => {
      const target = new URL(a.href);
      target.searchParams.set('theme', theme);
      a.href = target.href;
    });
  }
}
applyTheme(document.documentElement.dataset.theme);
themeButtons.forEach(button => button.addEventListener('click', () => {
  const theme = button.dataset.mode;
  try { localStorage.setItem('spower-theme', theme); } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('design');
    url.searchParams.set('theme', theme);
    history.replaceState(history.state, '', url);
  }
  applyTheme(theme);
}));

const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
const sub = document.querySelector('.sub-toggle');
const sections = document.getElementById('sections');
function showMenus(mobile, dropdown) {
  nav.classList.toggle('open', mobile);
  menu.setAttribute('aria-expanded', String(mobile));
  menu.setAttribute('aria-label', mobile ? 'Закрыть меню' : 'Открыть меню');
  sub.setAttribute('aria-expanded', String(dropdown));
  sections.hidden = !dropdown && !mobile;
}
menu.addEventListener('click', () => showMenus(!nav.classList.contains('open'), false));
sub.addEventListener('click', () => showMenus(false, sections.hidden));
function closeMenus() { showMenus(false, false); }
document.addEventListener('click', e => {
  if (!menu.contains(e.target) && !sub.contains(e.target)) closeMenus();
});
document.addEventListener('focusin', e => {
  if (!nav.contains(e.target) && !menu.contains(e.target)) closeMenus();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !sections.hidden) {
    (nav.classList.contains('open') ? menu : sub).focus();
    closeMenus();
  }
});
matchMedia('(max-width:960px)').addEventListener('change',closeMenus);
if (location.hash === '#options') location.replace('#kit');

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
});
const lightbox = document.getElementById('zoomed');
const install = document.getElementById('install');
document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => {
    install?.pause();
    const original = button.querySelector('img');
    const photo = lightbox.querySelector('img');
    photo.src = original.currentSrc || original.src;
    photo.alt = original.alt;
    lightbox.querySelector('.photo-caption').textContent = original.alt;
    lightbox.showModal();
  });
});
if (install) initProduct();

function initProduct() {
  // Отдельные записи работы S50. До получения ID Kinescope плеер и кнопки не показываем.
  const videos = page === 'S50' ? {
    bore: ['Расточка на S50', ''],
    weld: ['Наплавка на S50', '']
  } : {
    overview: ['PL50 в работе', '59d4441f-6321-4c7b-be9b-1c1d2b636f90'],
    weld: ['Наплавка', '7835d936-50e9-42e3-946c-e7e970fe83e7'],
    turn: ['Точение', '4c617b4f-3c7f-4486-8463-d1ad5cdf4ef3'],
    thread: ['Нарезка резьбы', '83df2f82-49e9-473c-b43f-d638bc78e254']
  };
  const video = document.querySelector('#video');
  const screenBox = video?.querySelector('.screen');
  document.querySelectorAll('[data-video]').forEach(button => {
    const [title, id] = videos[button.dataset.video];
    if (!id) return;
    button.hidden = false;
    button.addEventListener('click', () => {
      install.pause();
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
  video?.addEventListener('close', () => screenBox.replaceChildren());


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
        const [min,max] = page === 'S50' ? [35,270] : [50,230];
        const diameter = min + (max - min) * t*t*(3 - 2*t);
        marker.setAttribute('transform', 'translate(' + ((diameter/max - 1) * 230) + ' 0)');
        reading.textContent = Math.round(diameter);
        if (t < 1) requestAnimationFrame(measure);
      }
      measure(performance.now());
    }, {threshold:.28});
    meter.observe(gauge);
  }

  // Both the compact and the enlarged view use the same video and position.
  const mountPanel = document.querySelector('.film');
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
  const stages = page === 'S50' ? [
    [0,'Установка'], [48,'Центровка'], [80,'Фиксация опор'], [108,'Монтаж привода'],
    [168,'Подвод резца'], [214,'Подача'], [279,'Расточка'], [387,'Остановка']
  ] : [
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
    const title = running ? 'Приостановить анимацию' : atEnd ? 'Повторить анимацию' : 'Запустить анимацию';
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
  studioPhoto?.parentElement.style.setProperty('--studio-photo', 'url("' + studioPhoto.src + '")');
  document.querySelector('.enlarge-machine').addEventListener('click',()=>{
    install.pause();
    const night = document.documentElement.dataset.theme === 'night';
    const image = document.querySelector(night && studioPhoto ? '.machine .machine-studio' : '.machine img:first-of-type');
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
  let opener;
  function enlarge(button) {
    opener = button;
    stage.replaceChildren();
    large.showModal();
    movePlayer(stage);
    expand.setAttribute('aria-label','Свернуть анимацию');
  }
  expand.addEventListener('click', () => {
    if (large.open) large.close();
    else { enlarge(expand); expand.focus({preventScroll:true}); }
  });
  document.querySelectorAll('[data-animate]').forEach(button => {
    button.addEventListener('click', () => {
      enlarge(button);
      startAt(Number(button.dataset.animate));
      run.focus({preventScroll:true});
    });
  });
  large.addEventListener('close', () => {
    if (stage.contains(player)) {
      if (opener !== expand) install.pause();
      movePlayer(mountPanel);
      expand.setAttribute('aria-label','Развернуть анимацию');
      opener.focus({preventScroll:true});
    }
    stage.replaceChildren();
  });
  showFrame(0);
  buttonState();}
