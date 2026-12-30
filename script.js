/* ============================================================
   1. light / dark theme, remembered between visits
   2. the live node network drawn on the background canvas
   3. the reading progress bar and sticky nav
   4. fade-up reveals as sections come into view
   No libraries.
   ============================================================ */

var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------
   1. THEME
   Order of preference: a choice saved from last visit, then the
   operating system setting, then dark.
   ------------------------------------------------------------ */

var root = document.documentElement;

function saved() {
  try { return localStorage.getItem('theme'); } catch (e) { return null; }
}

function remember(value) {
  try { localStorage.setItem('theme', value); } catch (e) { /* private mode */ }
}

function apply(theme) {
  root.setAttribute('data-theme', theme);
  var btn = document.querySelector('.theme');
  if (btn) {
    btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
  }
}

var systemLight = window.matchMedia('(prefers-color-scheme: light)').matches;
apply(saved() || (systemLight ? 'light' : 'dark'));

var toggle = document.querySelector('.theme');
if (toggle) {
  toggle.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    apply(next);
    remember(next);
    if (net) net.recolour();
  });
}

// Follow the operating system if the visitor never chose for themselves.
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
  if (saved()) return;
  apply(e.matches ? 'light' : 'dark');
  if (net) net.recolour();
});

/* ------------------------------------------------------------
   2. LIVE BACKGROUND
   Slow-drifting nodes, joined by a line when they come close.
   Reads its colour from the --net CSS variable, so it changes
   with the theme.
   ------------------------------------------------------------ */

var net = null;

(function () {
  var canvas = document.getElementById('bg');
  if (!canvas || reduce) return;

  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var nodes = [];
  var w = 0, h = 0;
  var sat = '82%', light = '68%';
  var alpha = 0.34;
  var running = true;
  var t = 0;

  // The four hues of the palette: violet, pink, amber, emerald.
  var HUES = [272, 330, 42, 160];

  function readColour() {
    var cs = getComputedStyle(root);
    sat = (cs.getPropertyValue('--net-s') || '82%').trim();
    light = (cs.getPropertyValue('--net-l') || '68%').trim();
    alpha = parseFloat(cs.getPropertyValue('--net-alpha')) || 0.34;
  }

  function hsl(hue, a) {
    return 'hsla(' + (((hue + t) % 360) + 360) % 360 + ',' + sat + ',' + light + ',' + a + ')';
  }

  function size() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Node count scales with the window, capped so phones stay smooth.
    var count = Math.min(68, Math.max(22, Math.round((w * h) / 26000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.26,
        vy: (Math.random() - 0.5) * 0.26,
        r: Math.random() * 1.6 + 1,
        h: HUES[i % HUES.length] + (Math.random() - 0.5) * 18
      });
    }
  }

  function frame() {
    if (!running) return;

    ctx.clearRect(0, 0, w, h);

    // The whole network drifts slowly around the colour wheel.
    t += 0.035;

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      // Wrap around the edges rather than bouncing, so the drift reads as continuous.
      if (n.x < -20) n.x = w + 20;
      if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20;
      if (n.y > h + 20) n.y = -20;

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = hsl(n.h, alpha * 1.7);
      ctx.fill();
    }

    // Join the pairs that are close, fading the line out with distance.
    for (var a = 0; a < nodes.length; a++) {
      for (var b = a + 1; b < nodes.length; b++) {
        var dx = nodes[a].x - nodes[b].x;
        var dy = nodes[a].y - nodes[b].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 150) continue;

        ctx.beginPath();
        ctx.moveTo(nodes[a].x, nodes[a].y);
        ctx.lineTo(nodes[b].x, nodes[b].y);
        // The line takes the average hue of the two nodes it joins.
        ctx.strokeStyle = hsl((nodes[a].h + nodes[b].h) / 2, alpha * (1 - dist / 150) * 0.8);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    requestAnimationFrame(frame);
  }

  readColour();
  size();
  frame();

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(size, 180);
  });

  // Stop drawing while the tab is in the background.
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden;
    if (running) frame();
  });

  net = { recolour: readColour };
})();

/* ------------------------------------------------------------
   3. PROGRESS BAR AND STICKY NAV
   ------------------------------------------------------------ */

var bar = document.querySelector('.progress span');
var nav = document.querySelector('.nav');
var toTop = document.querySelector('.totop');
var ticking = false;

function onScroll() {
  var scrolled = window.scrollY;
  var height = document.documentElement.scrollHeight - window.innerHeight;
  var pct = height > 0 ? (scrolled / height) * 100 : 0;

  if (bar) bar.style.width = pct + '%';
  if (nav) nav.classList.toggle('stuck', scrolled > 40);
  if (toTop) toTop.classList.toggle('show', scrolled > 700);

  ticking = false;
}

window.addEventListener('scroll', function () {
  if (!ticking) {
    requestAnimationFrame(onScroll);
    ticking = true;
  }
}, { passive: true });

onScroll();

/* ------------------------------------------------------------
   4. SCROLL REVEALS
   ------------------------------------------------------------ */

var targets = document.querySelectorAll('.card, .timeline li, .chips li, .cols > div, .about-side, .stats');

if (reduce || !('IntersectionObserver' in window)) {
  targets.forEach(function (el) { el.classList.add('in'); });
} else {
  targets.forEach(function (el) { el.classList.add('reveal'); });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  targets.forEach(function (el, i) {
    el.style.transitionDelay = (i % 4) * 70 + 'ms';
    io.observe(el);
  });
}

/* ------------------------------------------------------------
   5. Counting up the hero stats when they come into view
   ------------------------------------------------------------ */

var figures = document.querySelectorAll('[data-count]');

function countUp(el) {
  var target = parseInt(el.getAttribute('data-count'), 10);
  if (reduce || !target) { el.textContent = target; return; }

  var started = null;
  var span = 900;

  function step(now) {
    if (!started) started = now;
    var t = Math.min((now - started) / span, 1);
    // ease out, so it slows as it lands
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

if (!('IntersectionObserver' in window)) {
  figures.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
} else {
  var countObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      countObserver.unobserve(entry.target);
    });
  }, { threshold: 0.6 });

  figures.forEach(function (el) { countObserver.observe(el); });
}

/* ------------------------------------------------------------
   6. Highlighting the nav link for the section you're reading
   ------------------------------------------------------------ */

var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
var sections = navLinks
  .map(function (a) { return document.querySelector(a.getAttribute('href')); })
  .filter(Boolean);

if ('IntersectionObserver' in window && sections.length) {
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach(function (sec) { spy.observe(sec); });
}

/* ------------------------------------------------------------
   7. Back to top
   ------------------------------------------------------------ */

if (toTop) {
  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}

/* ------------------------------------------------------------
   8. One write-up open at a time
   ------------------------------------------------------------ */

var panels = document.querySelectorAll('#work details');

panels.forEach(function (d) {
  d.addEventListener('toggle', function () {
    var card = d.closest('.card');
    if (card) card.classList.toggle('expanded', d.open);
    if (!d.open) return;

    panels.forEach(function (other) {
      if (other === d) return;
      other.open = false;
      var c = other.closest('.card');
      if (c) c.classList.remove('expanded');
    });
  });
});
