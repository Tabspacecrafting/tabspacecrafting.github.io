// The portfolio's only JavaScript: the slideshow on Ranked Cinema's card, and how many people are online on each site.
// The page works without it: the pictures can still be swiped, and the numbers just aren't there.

// ---------- Slideshow ----------
// The pictures sit side by side in a row that scrolls sideways and snaps to each one (styles.css), so swiping is the
// browser's own. This adds: moving on every 5 seconds, going round (a copy of the last picture before the first and of
// the first after the last), dragging with a mouse, and the dots. Swiping, dragging or choosing a dot ends the cycling.

const SLIDE_MS = 5000;

for (const show of document.querySelectorAll('.slideshow')) {
  const row = show.querySelector('.slides');
  const dots = [...show.querySelectorAll('.slide-dots input')];
  const count = row.children.length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const copy = (img) => Object.assign(img.cloneNode(), { alt: '' });
  const [first, last] = [copy(row.firstElementChild), copy(row.lastElementChild)];
  row.prepend(last);
  row.append(first);

  let current = 0; // (the picture on show, or on its way)
  let cycling = !reduced.matches;
  let touching = false;
  let drag = null;

  // Place 0 is the copy of the last picture, 1 the first picture, and so on
  const place = () => Math.round(row.scrollLeft / row.clientWidth);
  const scrollTo = (to, smooth) =>
    row.scrollTo({ left: to * row.clientWidth, behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
  const showDot = () => { dots[current].checked = true; };

  // Once the row stands still: from a copy, jump to the real one; and see whether the visitor moved it
  const settle = () => {
    if (drag || touching) return;
    const at = (place() - 1 + count) % count;
    if (place() !== at + 1) scrollTo(at + 1, false);
    if (at !== current) {
      current = at;
      cycling = false;
    }
    showDot();
  };
  let still;
  const settleSoon = () => {
    clearTimeout(still);
    still = setTimeout(settle, 150);
  };
  row.addEventListener('scroll', settleSoon, { passive: true });
  new ResizeObserver(() => scrollTo(current + 1, false)).observe(row);

  let next = Date.now() + SLIDE_MS;
  setInterval(() => {
    const waiting = document.hidden || touching || drag || show.matches(':hover, :focus-within');
    if (!cycling || reduced.matches || waiting) {
      next = Math.max(next, Date.now() + 1500); // (after a pause, the picture stays a moment longer)
      return;
    }
    if (Date.now() < next) return;
    next = Date.now() + SLIDE_MS;
    const to = place() + 1;
    current = (to - 1) % count;
    showDot();
    scrollTo(to, true);
  }, 250);

  dots.forEach((dot, i) => dot.addEventListener('change', () => {
    cycling = false;
    current = i;
    scrollTo(i + 1, true);
  }));
  show.querySelector('.slide-dots').hidden = false;
  showDot();

  // A finger on the picture (the swipe itself is the browser's)
  row.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const end of ['touchend', 'touchcancel']) {
    row.addEventListener(end, () => {
      touching = false;
      settleSoon();
    });
  }

  // Dragging with a mouse; a drag isn't a click on the link
  let dragged = false;
  row.addEventListener('dragstart', (e) => e.preventDefault());
  show.querySelector('.shot').addEventListener('dragstart', (e) => e.preventDefault());
  row.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: row.scrollLeft, from: place() };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const moved = e.clientX - drag.x;
    if (!dragged && Math.abs(moved) < 6) return;
    dragged = true;
    row.classList.add('dragging');
    row.scrollLeft = drag.left - moved;
  });
  const drop = (e) => {
    if (!drag) return;
    const moved = e.clientX - drag.x;
    const { from } = drag;
    drag = null;
    if (!dragged) return;
    // A sixth of the picture is enough to go to the next one
    const step = Math.abs(moved) > row.clientWidth / 6 ? -Math.sign(moved) : 0;
    const to = from + step;
    if (step) {
      cycling = false;
      current = (to - 1 + count) % count;
      showDot();
    }
    scrollTo(to, true);
    setTimeout(() => row.classList.remove('dragging'), reduced.matches ? 0 : 500); // (snapping would cut the glide short)
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  show.querySelector('.shot').addEventListener('click', (e) => {
    if (dragged) e.preventDefault();
    dragged = false;
  });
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
