// Timeline Maker's moving showcase: the animated preview of the examples from its home screen, brought over from
// timeline-maker's app.js ("The home screen's preview of the examples"). Differences: pressing it opens the site instead of
// an example, and it only plays while it's on screen. Its pictures come from the live site. When the showcase changes there,
// bring the change over here (the styling is under "Timeline Maker's showcase" in styles.css).
//
// A small animated sketch of each kind of timeline, one after the other (every 10 seconds, or pick one with the tabs below).
// Each is made of a few "views" of an axis: moving on to the next one is a zoom, like zooming in on the real thing.
(() => {
  const APP_URL = 'https://tabspacecrafting.github.io/timeline-maker/';
  const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Labels on the axis are shortened for years (10,000,000,000 BC -> "10B BC")
  // and for unitless numbers (400,000,000 -> "400M"), with 2,500,000 -> "2.5M"
  // and 3,000 -> "3K". The unit is picked once for all the labels on screen,
  // from the step between them and how big they get, so they never mix
  // ("2500, 3K, 3500" never happens; it's "2.5K, 3K, 3.5K").
  // The biggest unit that suits is used: the labels reach at least one of it,
  // every label needs at most 2 decimals in it, and the step isn't so fine
  // that the plain numbers read better. Otherwise the plain numbers are shown.
  const ABBREVIATIONS = [
    { size: 1e12, letter: 'T', minStep: 1e10 },
    { size: 1e9, letter: 'B', minStep: 1e7 },
    { size: 1e6, letter: 'M', minStep: 1e4 },
    { size: 1e3, letter: 'K', minStep: 100 },
  ];
  // The unit for labels `step` apart that reach up to `biggest` in size, or null
  function pickAbbreviation(step, biggest) {
    return ABBREVIATIONS.find((u) => biggest >= u.size
      && step >= u.minStep && Number.isInteger(step / (u.size / 100))) || null;
  }
  const numberAbbreviation = (step, v0, v1) => pickAbbreviation(step, Math.max(Math.abs(v0), Math.abs(v1)));
  // A value in that unit: 2,500,000 -> "2.5M"
  const inUnit = (v, unit) => (v === 0 ? '0'
    : (v / unit.size).toLocaleString('en', { maximumFractionDigits: 2 }) + unit.letter);

  //   v / end        where an event is (and where a period ends) on the view's
  //                  axis, between min and max
  //   id             an event that is in several views keeps the same dot through
  //                  the zoom (the first view to have it decides when it appears)
  //   fan            (with an id) a crowd of dots at one spot on a wide view spread out in
  //                  order, this many steps to the right, and close up again as it zooms
  //                  (the scene's fanRange: the widths in view where it has closed / is wide open)
  //   zoomV          where on the axis the zoom to the next view heads
  //   side, when, name   an event with these gets a card (up or down from the axis)
  //   img            a picture on the card (with the scene's imgDir and imgExt: a file name;
  //                  imgRatio, width over height, shows it whole in that shape, else it's a square;
  //                  an event's own imgRatio is for a picture whose shape differs from the rest)
  //   keepLeft       the card's left edge stays at its dot even near the right end (where a
  //                  card otherwise hangs to the left of its dot, and could cover another)
  //   at             when (ms into the scene) the zoom into the view starts
  //   rulerUnit      (with 'num') show the ticks in this unit: 1e6 for 500M, 1,000M, ...
  //   ruler          'num' | 'year' | 'time': the scene's ticks are made for the part in
  //                  view, so they keep changing as it zooms (without it, a view's
  //                  own `ticks`: [value, label, hide on narrow screens?] stay put)
  const utc = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);
  const SC_BLUE = '#2563eb', SC_ORANGE = '#ea580c', SC_RED = '#dc2626', SC_GREEN = '#16a34a';
  const SC_DARKRED = '#b91c1c', SC_PURPLE = '#9333ea', SC_PINK = '#db2777', SC_GOLD = '#ca8a04', SC_INDIGO = '#4f46e5';
  const monthTicks = Array.from({ length: 12 }, (_, i) => [utc(2000, i + 1, 1), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i], i % 2 === 1]);
  const SHOWCASE = [
    {
      key: 'datetime', kind: 'Date & time', title: 'Apollo 11', ruler: 'time', fanRange: [5e7, 2e8],
      imgDir: 'examples/apollo/', imgExt: '.jpg', // (each picture is shown whole, in its own shape)
      views: [
        {
          // the whole mission, nine days; the landing and the moonwalk are all in one small stretch of it
          at: 0, start: 300, step: 500, min: utc(1969, 7, 15, 18), max: utc(1969, 7, 25, 6), zoomV: utc(1969, 7, 21, 2, 56),
          events: [
            { id: 'launch', v: utc(1969, 7, 16, 13, 32), color: SC_BLUE, side: 'up', when: '16 Jul', name: 'Launch', img: 'launch', imgRatio: 0.8 },
            { id: 'undock', v: utc(1969, 7, 20, 17, 44), color: SC_BLUE },
            { id: 'landing', v: utc(1969, 7, 20, 20, 17), color: SC_ORANGE, fan: 1, side: 'down', when: '20 Jul', name: 'Eagle lands', img: 'lands' },
            { id: 'moonwalk', v: utc(1969, 7, 21, 2, 39), end: utc(1969, 7, 21, 5, 11), color: SC_DARKRED, fan: 2 },
            { id: 'step', v: utc(1969, 7, 21, 2, 56), color: SC_ORANGE, fan: 3 },
            { id: 'aldrin', v: utc(1969, 7, 21, 3, 15), color: SC_ORANGE, fan: 4 },
            { id: 'liftoff', v: utc(1969, 7, 21, 17, 54), color: SC_GREEN },
            { id: 'splash', v: utc(1969, 7, 24, 16, 50), color: SC_GREEN, side: 'up', when: '24 Jul', name: 'Splashdown', img: 'splashdown', imgRatio: 1.3 },
          ],
        },
        {
          // the landing day
          at: 3200, start: 300, step: 400, min: utc(1969, 7, 20, 16, 30), max: utc(1969, 7, 21, 6, 0), zoomV: utc(1969, 7, 21, 2, 56),
          events: [
            { id: 'undock', v: utc(1969, 7, 20, 17, 44), color: SC_BLUE, side: 'up', when: '17:44', name: 'Eagle undocks', img: 'undock', imgRatio: 1.11 },
            { id: 'landing', v: utc(1969, 7, 20, 20, 17), color: SC_ORANGE, fan: 1, side: 'down', when: '20:17', name: 'Eagle lands', img: 'lands' },
            { id: 'moonwalk', v: utc(1969, 7, 21, 2, 39), end: utc(1969, 7, 21, 5, 11), color: SC_DARKRED, fan: 2, side: 'down', when: '02:39 – 05:11', name: 'Moonwalk', img: 'moonwalk', imgRatio: 1 },
            { id: 'step', v: utc(1969, 7, 21, 2, 56), color: SC_ORANGE, fan: 3, side: 'up', when: '02:56', name: 'First step', img: 'first-step', imgRatio: 1 },
            { id: 'aldrin', v: utc(1969, 7, 21, 3, 15), color: SC_ORANGE, fan: 4 },
          ],
        },
        {
          // the moonwalk, minute by minute
          at: 6800, start: 300, step: 550, min: utc(1969, 7, 21, 2, 20), max: utc(1969, 7, 21, 5, 30),
          events: [
            { id: 'moonwalk', v: utc(1969, 7, 21, 2, 39), end: utc(1969, 7, 21, 5, 11), color: SC_DARKRED, fan: 2 },
            { id: 'step', v: utc(1969, 7, 21, 2, 56), color: SC_ORANGE, fan: 3, side: 'up', when: '02:56', name: 'First step', img: 'first-step', imgRatio: 1 },
            { id: 'aldrin', v: utc(1969, 7, 21, 3, 15), color: SC_ORANGE, fan: 4, side: 'down', when: '03:15', name: 'Aldrin follows', img: 'aldrin' },
          ],
        },
      ],
    },
    {
      key: 'year', kind: 'Years', title: 'A brief history', ruler: 'year',
      imgDir: 'examples/history/', imgExt: '.jpg',
      views: [
        {
          at: 0, start: 300, step: 550, min: -14.5e9, max: 2e9, zoomV: 0,
          events: [
            { v: -13.8e9, color: SC_PURPLE, side: 'up', when: '13.8 billion years ago', name: 'Big Bang', img: 'big-bang', imgRatio: 2 },
            { v: -4.54e9, color: SC_PURPLE, side: 'down', when: '4.5 billion years ago', name: 'Earth forms', img: 'earth', imgRatio: 1 },
            { v: -66e6, color: SC_PURPLE, side: 'up', when: '66 million years ago', name: 'Dinosaurs go extinct', img: 'dinosaurs', imgRatio: 1.25 },
            // (the rest of history is already there, all in the last sliver of the axis, waiting to be zoomed into)
            { id: 'egypt', v: -3099, end: -28, color: SC_ORANGE, fan: 1 },
            { id: 'rome', v: -26, end: 477, color: SC_ORANGE, fan: 2 },
            { id: 'ww1', v: 1914, end: 1919, color: SC_RED, fan: 3 },
            { id: 'ww2', v: 1939, end: 1946, color: SC_RED, fan: 4 },
            { id: 'moon', v: 1969, color: SC_BLUE, fan: 5 },
            { id: 'net', v: 1983, color: SC_BLUE, fan: 6 },
          ],
        },
        {
          at: 3100, start: 300, step: 550, min: -3400, max: 2300, zoomV: 1969,
          events: [
            { id: 'egypt', v: -3099, end: -28, color: SC_ORANGE, side: 'up', when: '3100 – 30 BC', name: 'Ancient Egypt', img: 'egypt', imgRatio: 1.5 },
            { id: 'rome', v: -26, end: 477, color: SC_ORANGE, side: 'down', when: '27 BC – AD 476', name: 'Roman Empire', img: 'rome', imgRatio: 1.28 },
            { id: 'ww1', v: 1914, end: 1919, color: SC_RED },
            { id: 'ww2', v: 1939, end: 1946, color: SC_RED },
            { id: 'moon', v: 1969, color: SC_BLUE },
            { id: 'net', v: 1983, color: SC_BLUE },
          ],
        },
        {
          at: 6300, start: 300, step: 500, min: 1890, max: 2030,
          events: [
            { id: 'ww1', v: 1914, end: 1919, color: SC_RED, side: 'up', when: '1914 – 1918', name: 'World War I', img: 'ww1', imgRatio: 1.31 },
            { id: 'ww2', v: 1939, end: 1946, color: SC_RED, side: 'down', when: '1939 – 1945', name: 'World War II', img: 'ww2', imgRatio: 1.24 },
            { id: 'moon', v: 1969, color: SC_BLUE, side: 'up', when: '1969', name: 'Moon landing', img: 'moon-landing', imgRatio: 1 },
            { id: 'net', v: 1983, color: SC_BLUE, side: 'down', when: '1983', name: 'The internet is born', img: 'internet', imgRatio: 0.75, keepLeft: true },
          ],
        },
      ],
    },
    {
      key: 'calendar', kind: 'Calendar year', title: 'A year in the sky',
      imgDir: 'examples/sky/', imgExt: '.jpg', // (the seasons are drawings: .svg, set on them)
      views: [
        {
          at: 0, step: 900, min: utc(2000, 1, 1), max: utc(2000, 12, 31, 23, 59),
          ticks: monthTicks,
          events: [
            { v: utc(2000, 3, 20), color: SC_GOLD, side: 'up', when: '20 Mar', name: 'March equinox', img: 'march-equinox.svg', imgRatio: 4 / 3 },
            { v: utc(2000, 6, 21), color: SC_GOLD, side: 'down', when: '21 Jun', name: 'Summer solstice', opt: true, img: 'summer-solstice.svg', imgRatio: 4 / 3 },
            { v: utc(2000, 7, 17), end: utc(2000, 8, 24), color: SC_INDIGO, side: 'up', when: '17 Jul – 24 Aug', name: 'Perseid meteors', img: 'perseids', imgRatio: 1 },
            { v: utc(2000, 9, 22), color: SC_GOLD },
            { v: utc(2000, 10, 2), end: utc(2000, 11, 7), color: SC_INDIGO },
            { v: utc(2000, 12, 4), end: utc(2000, 12, 17), color: SC_INDIGO },
            { v: utc(2000, 12, 21), color: SC_GOLD, side: 'down', when: '21 Dec', name: 'Winter solstice', img: 'winter-solstice.svg', imgRatio: 4 / 3 },
          ],
        },
      ],
    },
    {
      key: 'number', kind: 'Unitless', title: 'Countries population', ruler: 'num', rulerUnit: 1e6,
      imgDir: 'examples/flags/', imgExt: '.svg', imgRatio: 4 / 3, // (the pictures are shown whole)
      views: [
        {
          at: 0, start: 300, step: 500, min: -60e6, max: 1600e6, zoomV: 60e6,
          events: [
            { id: 'vatican', v: 501 }, { id: 'liechtenstein', v: 39e3 },
            { id: 'iceland', v: 0.4e6 }, { id: 'norway', v: 5.5e6 }, { id: 'australia', v: 26.5e6 },
            { id: 'uk', v: 68e6 }, { id: 'japan', v: 123e6 }, { id: 'brazil', v: 216e6 },
            { id: 'usa', v: 335e6, side: 'down', when: '335 million', name: 'United States', img: 'us' },
            { id: 'india', v: 1428e6, side: 'up', when: '1,428 million', name: 'India', img: 'in' },
          ],
        },
        {
          at: 3400, start: 300, step: 450, min: -8e6, max: 140e6, zoomV: 501,
          events: [
            { id: 'iceland', v: 0.4e6 },
            { id: 'norway', v: 5.5e6, side: 'down', when: '5.5 million', name: 'Norway', img: 'no' },
            { id: 'australia', v: 26.5e6, side: 'up', when: '26.5 million', name: 'Australia', img: 'au' },
            { id: 'uk', v: 68e6, side: 'down', when: '68 million', name: 'United Kingdom', img: 'gb' },
            { id: 'japan', v: 123e6, side: 'up', when: '123 million', name: 'Japan', img: 'jp' },
          ],
        },
        {
          at: 6500, start: 300, step: 500, min: -6000, max: 60000,
          events: [
            { id: 'vatican', v: 501, side: 'up', when: '501 people', name: 'Vatican City', img: 'va' },
            { id: 'liechtenstein', v: 39e3, side: 'down', when: '39,000 people', name: 'Liechtenstein', img: 'li' },
          ],
        },
      ],
    },
    {
      key: 'custom', kind: 'Custom', title: 'Famous people\'s heights',
      imgDir: 'examples/people/', imgExt: '.jpg', imgRatio: 0.77, // (portraits, about 3:4)
      views: [
        {
          at: 0, step: 800, min: 46, max: 112,
          ticks: [[48, '4\''], [60, '5\''], [72, '6\''], [84, '7\''], [96, '8\''], [108, '9\'']],
          events: [
            { v: 53, color: SC_PINK, side: 'up', when: '4\'5"', name: 'Peter Dinklage', img: 'dinklage' },
            { v: 60, color: SC_PINK },
            { v: 67, color: SC_PINK, side: 'down', when: '5\'7"', name: 'Tom Cruise', img: 'cruise' },
            { v: 73, color: SC_INDIGO },
            { v: 78, color: SC_GREEN, side: 'up', when: '6\'6"', name: 'Michael Jordan', opt: true, img: 'jordan', imgRatio: 0.75 },
            { v: 85, color: SC_GREEN, side: 'down', when: '7\'1"', name: 'Shaquille O\'Neal', img: 'oneal' },
            { v: 107, color: SC_GOLD, side: 'up', when: '8\'11"', name: 'Robert Wadlow', img: 'wadlow', imgRatio: 0.61 },
          ],
        },
      ],
    },
  ];

  (() => {
    const root = document.querySelector('.showcase');
    const card = root.querySelector('.shot'); // (a link to the site)
    const stack = root.querySelector('.sc-stack');
    const tabsBox = root.querySelector('.sc-tabs');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const CYCLE = 10000;
    const pct = (view, v) => ((v - view.min) / (view.max - view.min)) * 100;

    // Where things are drawn depends on the part of the axis in view, which
    // moves from one view's range to the next as the scene zooms in. Anything
    // far outside is kept near the edge: it can't be seen, and huge numbers
    // would only upset the layout.
    const far = (p) => Math.max(-500, Math.min(1500, p));
    function place(item, vp) {
      const w = vp.max - vp.min;
      const x = far(((item.v - vp.min) / w) * 100);
      item.node.style.setProperty('--x', `${x}%`);
      // A crowd of things that are all at the same spot at this scale (the whole
      // of history on a 14-billion-year axis) is fanned out a little, in order, so
      // each can be seen; the fan closes as the zoom brings them apart for real
      if (item.fan) {
        const [gone, full] = item.fanRange || [3e4, 1e7]; // (the widths in view at which the fan has closed, and is wide open)
        const f = Math.max(0, Math.min(1, (Math.log10(w) - Math.log10(gone)) / (Math.log10(full) - Math.log10(gone))));
        item.node.style.setProperty('--fan', `${item.fan * 8 * f}px`);
      }
      if (item.end !== undefined) item.node.style.setProperty('--w', `${far(((item.end - vp.min) / w) * 100) - x}%`);
    }
    // The range in view part-way (e from 0 to 1) through a zoom from view a to
    // view b that heads for the value z: the width changes by the same factor
    // each moment (like zooming the real thing), while z slides to where it
    // ends up in b.
    function viewportBetween(a, b, z, e) {
      const wa = a.max - a.min;
      const wb = b.max - b.min;
      const w = wa * (wb / wa) ** e;
      const fa = (z - a.min) / wa;
      const fb = (z - b.min) / wb;
      const min = z - (fa + (fb - fa) * e) * w;
      return { min, max: min + w };
    }

    // --- The ruler of a zooming scene ---
    // The ticks along the axis are made for whatever part of it is in view, so
    // as the scene zooms they keep changing, like the real timeline's: coarser
    // ones fade out as finer ones fade in. kind: 'num' (plain numbers), 'year'
    // (years, BC and AD) or 'time' (dates and times, UTC).
    const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const TIME_UNITS = [
      { ms: 5 * MIN }, { ms: 15 * MIN }, { ms: 30 * MIN }, { ms: HOUR }, { ms: 3 * HOUR }, { ms: 6 * HOUR }, { ms: 12 * HOUR },
      { ms: DAY }, { ms: 2 * DAY }, { ms: 7 * DAY }, { months: 1, ms: 30.4 * DAY }, { months: 3, ms: 91 * DAY }, { months: 6, ms: 182 * DAY },
    ];
    // The first 1, 2, 5 or 10 times a power of ten that's at least `raw`
    const niceStep = (raw) => {
      const p = 10 ** Math.floor(Math.log10(raw));
      return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999);
    };
    const shortYears = (n) => {
      if (n >= 1e9) return `${+(n / 1e9).toFixed(2)}B`;
      if (n >= 1e6) return `${+(n / 1e6).toFixed(2)}M`;
      return n < 10000 ? String(n) : n.toLocaleString('en');
    };
    const pad2 = (n) => String(n).padStart(2, '0');

    // -> [{ key, v, label }] (a key says which tick it is, so it can stay as the view moves)
    function rulerTicks(kind, vp, inUnitOf) {
      const w = vp.max - vp.min;
      const out = [];
      if (kind === 'num') {
        const step = niceStep(w / 6);
        for (let k = Math.ceil(vp.min / step); k * step <= vp.max; k++) {
          const v = k * step;
          // (a scene can ask for its numbers in millions: 500M, 1,000M; otherwise they're shortened as on the real axis)
          const unit = inUnitOf && step >= inUnitOf / 10 ? { size: inUnitOf, letter: 'M' } : numberAbbreviation(step, vp.min, vp.max);
          out.push({ key: `n${step}:${k}`, v, label: unit ? inUnit(v, unit) : (+v.toFixed(6)).toLocaleString('en') });
        }
      } else if (kind === 'year') {
        // (years as people say them: no year 0, so the numbers either side of it are shifted)
        const toS = (v) => (v <= 0 ? v - 1 : v);
        const step = niceStep((toS(vp.max) - toS(vp.min)) / 6);
        for (let k = Math.ceil(toS(vp.min) / step); k * step <= toS(vp.max); k++) {
          const s = k * step;
          if (s === 0) continue;
          out.push({ key: `y${step}:${k}`, v: s < 0 ? s + 1 : s, label: s < 0 ? `${shortYears(-s)} BC` : s < 1000 ? `AD ${s}` : shortYears(s) });
        }
      } else if (kind === 'time') {
        let ui = TIME_UNITS.findIndex((u) => w / u.ms <= 7); // (the smallest unit that gives at most seven ticks)
        if (ui < 0) ui = TIME_UNITS.length - 1;
        const unit = TIME_UNITS[ui];
        if (unit.months) {
          const d = new Date(vp.min);
          let y = d.getUTCFullYear();
          let m = Math.floor(d.getUTCMonth() / unit.months) * unit.months;
          for (let t = Date.UTC(y, m, 1); t <= vp.max; t = Date.UTC(y, m, 1)) {
            if (t >= vp.min) out.push({ key: `t${ui}:${t}`, v: t, label: `${MONTH_NAMES[m]} ${y}` });
            m += unit.months;
            if (m >= 12) { y += Math.floor(m / 12); m %= 12; }
          }
        } else {
          for (let k = Math.ceil(vp.min / unit.ms); k * unit.ms <= vp.max; k++) {
            const t = k * unit.ms;
            const d = new Date(t);
            let label = '';
            if (t % DAY === 0) label = `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
            else if (unit.ms >= HOUR || t % HOUR === 0) label = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
            out.push({ key: `t${ui}:${t}`, v: t, label });
          }
        }
      }
      return out;
    }

    // Brings a scene's ruler up to date with the part in view: new ticks fade
    // in (when `fade`; otherwise they wait to be shown), ticks that have gone
    // fade out, and all of them sit where they belong
    function syncRuler(scene, vp, fade) {
      if (!scene.ruler) return;
      const wanted = new Map(rulerTicks(scene.ruler, vp, scene.rulerUnit).map((t) => [t.key, t]));
      for (const [key, tick] of scene.tickMap) {
        if (wanted.has(key) || tick.dying) continue;
        tick.dying = true;
        tick.node.classList.remove('on');
        tick.timer = setTimeout(() => { tick.node.remove(); scene.tickMap.delete(key); }, 500);
      }
      for (const [key, t] of wanted) {
        let tick = scene.tickMap.get(key);
        if (!tick) {
          const node = el('span', 'sc-tick');
          if (t.label) node.append(el('span', 'sc-tick-label', t.label));
          scene.rulerEl.append(node);
          tick = { node, v: t.v, dying: false, key };
          scene.tickMap.set(key, tick);
          if (fade) { void node.offsetWidth; node.classList.add('on'); }
        } else if (tick.dying) {
          clearTimeout(tick.timer);
          tick.dying = false;
          if (fade) tick.node.classList.add('on');
        }
      }
      for (const tick of scene.tickMap.values()) place(tick, vp);
    }

    // Every scene is built once, and played by switching classes on and off
    const scenes = SHOWCASE.map((scene) => {
      const sceneEl = el('span', 'sc-scene');
      const head = el('span', 'sc-head');
      head.append(el('span', 'sc-kind', scene.kind), el('span', 'sc-title', scene.title));
      const stage = el('span', 'sc-stage');
      const frame = el('span', 'sc-frame'); // (the axis and what's on it, in from the edges)
      const axis = el('span', 'sc-axis');
      const rulerEl = el('span', 'sc-ruler');
      // An event with an id keeps its dot (or bar) through the zoom: it's drawn
      // once, here, where it never fades out, and appears with the first view
      // that has it (later views just add their cards)
      const marksEl = el('span', 'sc-marks');
      const sharedMarks = new Map();
      const sharedItems = [];
      const thumbs = []; // the pictures on the scene's cards
      frame.append(axis, rulerEl, marksEl);
      const views = scene.views.map((view, vi) => {
        const layer = el('span', 'sc-view');
        const parts = []; // what appears, in order: { node, delay (ms after the view comes in) }
        const items = []; // what moves with the zoom: { node, v, end? }
        const add = (node, delay, v, end, fan) => {
          layer.append(node);
          parts.push({ node, delay });
          items.push({ node, v, end, fan, fanRange: scene.fanRange });
        };
        (view.ticks || []).forEach(([v, label, minor], i) => {
          const tick = el('span', minor ? 'sc-tick minor' : 'sc-tick');
          if (label) tick.append(el('span', 'sc-tick-label', label));
          add(tick, 120 + i * 50, v);
        });
        let t = view.start || 500;
        for (const e of view.events) {
          const x = pct(view, e.v);
          let mark = e.id ? sharedMarks.get(e.id) : null;
          const isNew = !mark;
          if (isNew) {
            mark = el('span', e.end === undefined ? 'sc-dot' : 'sc-band');
            if (e.color) mark.style.setProperty('--ev', e.color);
            if (e.id) {
              sharedMarks.set(e.id, mark);
              marksEl.append(mark);
              parts.push({ node: mark, delay: t });
              sharedItems.push({ node: mark, v: e.v, end: e.end, fan: e.fan, fanRange: scene.fanRange });
            } else {
              add(mark, t, e.v, e.end);
            }
          }
          if (e.name) {
            // (opt: a card that can go on a narrow screen, where there isn't room for them all)
            // (a card near the right edge hangs to the left of its dot, unless it says otherwise: keepLeft)
            const card = el('span', `sc-mini sc-${e.side}${x > 66 && !e.keepLeft ? ' sc-right' : ''}${e.opt ? ' sc-opt' : ''}`);
            if (e.color) card.style.setProperty('--ev', e.color);
            card.append(el('span', 'sc-when', e.when), el('span', 'sc-name', e.name));
            if (e.img) {
              // The picture, under the name; it's only fetched when the scene is about to play
              const thumb = el('img', 'sc-thumb');
              thumb.alt = '';
              thumb.decoding = 'async';
              const ratio = e.imgRatio || scene.imgRatio;
              if (ratio) {
                thumb.classList.add('fit');
                thumb.style.setProperty('--ar', String(ratio));
              }
              thumb.dataset.src = new URL(`${scene.imgDir || ''}${e.img}${e.img.includes('.') ? '' : scene.imgExt || ''}`, APP_URL).href; // (a name with its own extension keeps it)
              card.append(thumb);
              thumbs.push(thumb);
            }
            add(card, t + 250, e.v, undefined, e.fan); // (a card goes with its dot, fanned or not)
            t += view.step || 800;
          } else if (isNew) {
            t += 120;
          }
        }
        frame.append(layer);
        // How long the zoom into this view takes: longer the further it goes
        const before = vi ? scene.views[vi - 1] : null;
        const zoomMs = before ? Math.max(900, Math.min(1800, 500 + 90 * Math.log((before.max - before.min) / (view.max - view.min)))) : 0;
        return { layer, parts, items, at: view.at, zoomMs, def: view };
      });
      frame.append(marksEl); // (on top of the views, so a crowd of dots that carry on is seen over the ones that fade away)
      stage.append(frame);
      sceneEl.append(head, stage);
      stack.append(sceneEl);
      const built = { el: sceneEl, views, axis, rulerEl, ruler: scene.ruler, rulerUnit: scene.rulerUnit, tickMap: new Map(), thumbs };
      // (scenes without a ruler of their own keep the ticks they were given)
      // Draws everything for the part of the axis in view (`fade`: new ticks fade in)
      built.show = (vp, fade = true) => {
        views.forEach((v) => v.items.forEach((item) => place(item, vp)));
        sharedItems.forEach((item) => place(item, vp));
        syncRuler(built, vp, fade);
      };
      views.forEach((v) => v.items.forEach((item) => place(item, scene.views[0])));
      sharedItems.forEach((item) => place(item, scene.views[0]));
      return built;
    });

    const tabs = SHOWCASE.map((scene, i) => {
      const b = el('button', 'sc-tab');
      b.type = 'button';
      b.append(el('span', null, scene.kind), el('span', 'sc-progress'));
      b.addEventListener('click', () => show(i));
      tabsBox.append(b);
      return b;
    });

    let index = 0;
    let running = false;   // the preview is on screen
    let paused = false;    // the pointer (or the keyboard) is on the preview
    let timers = [];       // what's still to appear in this scene
    let cycleTimer = 0;    // the move on to the next scene
    let cycleLeft = CYCLE;
    let cycleStart = 0;
    let zoomFrame = 0;     // the zoom that's under way
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
      cancelAnimationFrame(zoomFrame);
      zoomFrame = 0;
    };

    // Zooms the scene from one view to the next, moving everything along
    function zoomTo(scene, to) {
      const a = scene.views[to - 1];
      const b = scene.views[to];
      const start = performance.now();
      const step = (now) => {
        const p = Math.max(0, Math.min(1, (now - start) / b.zoomMs));
        scene.show(p >= 1 ? b.def : viewportBetween(a.def, b.def, a.def.zoomV, easeInOut(p)), true);
        zoomFrame = p < 1 ? requestAnimationFrame(step) : 0;
      };
      zoomFrame = requestAnimationFrame(step);
    }

    function arm() {
      clearTimeout(cycleTimer);
      cycleStart = Date.now();
      cycleTimer = setTimeout(() => show((index + 1) % scenes.length), cycleLeft);
    }
    function pause() {
      if (paused) return;
      paused = true;
      root.classList.add('paused');
      if (!running) return;
      clearTimeout(cycleTimer);
      cycleLeft = Math.max(1500, cycleLeft - (Date.now() - cycleStart));
    }
    function resume() {
      if (!paused) return;
      paused = false;
      root.classList.remove('paused');
      if (running && !reduced.matches) arm();
    }

    function play(scene) {
      // Back to the start, without anything animating on the way
      scene.el.classList.add('sc-reset');
      scene.axis.classList.remove('on');
      scene.views.forEach((v) => {
        v.layer.classList.remove('leaving');
        v.parts.forEach((p) => p.node.classList.remove('on'));
      });
      scene.tickMap.forEach((tick) => { clearTimeout(tick.timer); tick.node.remove(); });
      scene.tickMap.clear();
      scene.show(scene.views[0].def, false); // (its ruler waits to be shown)
      void scene.el.offsetWidth;
      scene.el.classList.remove('sc-reset');
      if (reduced.matches) { // no motion: the first view, complete
        scene.axis.classList.add('on');
        scene.tickMap.forEach((tick) => tick.node.classList.add('on'));
        scene.views[0].parts.forEach((p) => p.node.classList.add('on'));
        return;
      }
      later(() => scene.axis.classList.add('on'), 30);
      [...scene.tickMap.values()].forEach((tick, i) => later(() => tick.node.classList.add('on'), 150 + i * 50));
      scene.views.forEach((v, vi) => {
        let base = 0;
        if (vi > 0) {
          // The next view: the last one fades out as the scene zooms in on
          // the spot, and this one's things appear as they come into sight
          later(() => {
            scene.views[vi - 1].layer.classList.add('leaving');
            zoomTo(scene, vi);
          }, v.at);
          base = v.at + 0.6 * v.zoomMs;
        }
        v.parts.forEach((p) => later(() => p.node.classList.add('on'), base + p.delay));
      });
    }

    function show(i) {
      index = i;
      clearTimers();
      scenes.forEach((s, k) => s.el.classList.toggle('active', k === i));
      tabs.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.classList.remove('run'); });
      void root.offsetWidth; // (so the progress bar starts again from the left)
      if (!reduced.matches) tabs[i].classList.add('run');
      // (this scene's pictures are fetched now, and the next one's, so they're there when it comes)
      [scenes[i], scenes[(i + 1) % scenes.length]].forEach((s) => s.thumbs.forEach((img) => {
        if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      }));
      play(scenes[i]);
      cycleLeft = CYCLE;
      clearTimeout(cycleTimer);
      if (running && !paused && !reduced.matches) arm();
    }

    // (if the setting changes while the page is open, the preview follows it)
    reduced.addEventListener('change', () => { if (running) show(index); });
    card.addEventListener('pointerenter', pause);
    card.addEventListener('pointerleave', resume);
    card.addEventListener('focus', pause);
    card.addEventListener('blur', resume);

    // Only runs while it's on screen (it starts again from the scene it was at)
    function setActive(on) {
      if (on === running) return;
      running = on;
      paused = false;
      root.classList.remove('paused');
      if (on) {
        show(index);
      } else {
        clearTimers();
        clearTimeout(cycleTimer);
        tabs.forEach((b) => b.classList.remove('run'));
      }
    }
    let inView = false;
    const check = () => setActive(inView && !document.hidden);
    new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      check();
    }, { threshold: 0.2 }).observe(card);
    document.addEventListener('visibilitychange', check);
  })();
})();
