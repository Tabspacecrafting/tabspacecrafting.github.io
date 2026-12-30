// The portfolio's JavaScript (with timeline-showcase.js): the filmed tour on Ranked Cinema's card, and how many people
// are online on each site. The page works without it: the tour is a still picture with all its texts under it.

// ---------- The tour of Ranked Cinema ----------
// One short film per page of the site (videos/rc-<clip>.mp4, and -phone.mp4 for narrow windows), each with a button and a
// text. They play one after another while the card is on screen; a button or a swipe goes to another. Only the film on
// show is loaded, and the next one shortly before its turn. With reduced motion or data saving on, nothing plays until
// the visitor presses play.

for (const tour of document.querySelectorAll('.tour')) {
  const film = tour.querySelector('.tour-film');
  const url = tour.querySelector('.url');
  const tabs = [...tour.querySelectorAll('.tour-tab')];
  const texts = [...tour.querySelectorAll('.tour-text > div')];
  const pause = tour.querySelector('.tour-pause');
  const narrow = matchMedia('(max-width: 600px)');
  const site = url.textContent;

  let current = 0;
  let onScreen = false;
  let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  let video = null; // (the film on show, or about to be)
  let ahead = null; // (the next film, loading)

  const make = (i) => {
    const name = `videos/rc-${tabs[i].dataset.clip}${narrow.matches ? '-phone' : ''}`;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: stopped ? 'none' : 'auto', src: `${name}.mp4` });
    if (stopped) v.poster = `${name}.webp`;
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    v.dataset.i = i;
    v.addEventListener('ended', () => { if (v === video) show((i + 1) % tabs.length); });
    return v;
  };

  const run = () => {
    if (!video) return;
    if (onScreen && !document.hidden && !stopped) video.play().catch(() => {}); // (refused: the still stays, the button plays it)
    else video.pause();
    pause.classList.toggle('stopped', stopped);
    pause.setAttribute('aria-label', stopped ? 'Play the tour' : 'Pause the tour');
  };

  function show(i) {
    const old = video;
    current = i;
    const v = video = ahead && +ahead.dataset.i === i ? ahead : make(i);
    ahead = null;
    film.append(v);
    // The old film stays under the new one until there's something to see
    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      v.classList.add('on');
      setTimeout(() => { for (const o of film.querySelectorAll('video')) if (o !== video && o !== v) o.remove(); if (v !== video) v.remove(); }, 400);
    };
    if (stopped || v.readyState >= 2) requestAnimationFrame(reveal);
    else v.addEventListener('loadeddata', reveal, { once: true });
    old?.pause();
    tabs.forEach((t, n) => {
      t.setAttribute('aria-pressed', n === i);
      t.lastElementChild.style.transform = '';
    });
    texts.forEach((t, n) => t.classList.toggle('on', n === i));
    url.textContent = site + tabs[i].dataset.url;
    // (on phones the buttons are a row that scrolls sideways: keep this one in view, without moving the page)
    const row = tabs[i].parentElement;
    if (row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: tabs[i].offsetLeft - row.offsetLeft - (row.clientWidth - tabs[i].offsetWidth) / 2, behavior: 'smooth' });
    }
    run();
  }

  // The line under the button, and loading the next film in time
  let ticking = 0;
  const tick = () => {
    if (video && video.duration) {
      tabs[current].lastElementChild.style.transform = `scaleX(${video.currentTime / video.duration})`;
      if (!ahead && !video.paused && video.duration - video.currentTime < 5) {
        ahead = make((current + 1) % tabs.length);
        ahead.load();
      }
    }
    ticking = onScreen && !stopped ? requestAnimationFrame(tick) : 0;
  };
  const startTicking = () => { if (!ticking) ticking = requestAnimationFrame(tick); };

  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  pause.addEventListener('click', () => {
    stopped = !stopped;
    run();
    startTicking();
  });

  // Swiping the film goes to the next or the one before; a swipe isn't a press on the link
  let from = null;
  let swiped = false;
  film.addEventListener('touchstart', (e) => {
    swiped = false;
    from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  film.addEventListener('touchend', (e) => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped = true;
    show((current + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length);
  });
  tour.querySelector('.shot').addEventListener('click', (e) => {
    if (swiped) e.preventDefault();
    swiped = false;
  });

  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && !video) show(0);
    run();
    startTicking();
  }, { threshold: 0.3 }).observe(film);
  document.addEventListener('visibilitychange', run);
  narrow.addEventListener('change', () => {
    ahead = null;
    if (video) show(current);
  });

  tour.classList.add('ready');
  texts[0].classList.add('on');
  tabs[0].setAttribute('aria-pressed', 'true');
  tour.querySelector('.tour-tabs').hidden = false;
  pause.hidden = false;
  run();
}

// ---------- People online ----------
// Each of the sites keeps a connection open to a small counter while its page is on screen (ranked-cinema's
// cloudflare/online); this page's own connection also gets the counts, whenever they change. Opened from its folder,
// the page gets the counts without being counted.

const COUNTER = 'wss://rankedcinema.com/live-count?site=portfolio';

// (no counts, because there's no connection: no numbers)
function showCounts(counts) {
  for (const el of document.querySelectorAll('[data-online]')) {
    const n = counts?.[el.dataset.online];
    el.hidden = n === undefined;
    el.classList.toggle('nobody', n === 0);
    el.textContent = el.dataset.online === 'portfolio'
      ? `${n} ${n === 1 ? 'person' : 'people'} on this page now`
      : `${n} online now`;
  }
}

{
  let socket = null;
  let wait = 2000;
  let timer;
  const open = () => {
    clearTimeout(timer);
    if (socket || document.hidden) return;
    const ws = socket = new WebSocket(COUNTER);
    const ping = setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send('ping'); }, 30000);
    ws.onmessage = (e) => {
      if (e.data === 'pong') return;
      wait = 2000;
      showCounts(JSON.parse(e.data));
    };
    ws.onclose = () => {
      clearInterval(ping);
      socket = null;
      showCounts(null);
      if (document.hidden) return;
      timer = setTimeout(open, wait); // (lost: try again, less and less often)
      wait = Math.min(wait * 2, 300000);
    };
  };
  // A page in the background for 15 seconds no longer counts
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    if (document.hidden) timer = setTimeout(() => socket?.close(), 15000);
    else open();
  });
  open();
}
