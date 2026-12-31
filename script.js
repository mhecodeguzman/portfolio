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
    /* A positive bottom margin starts the reveal just BEFORE the element
       scrolls into view, so it has finished by the time you can see it.
       A negative one, which is what this used to have, makes you watch an
       empty gap first. threshold 0 fires on the first pixel, which matters
       for cards taller than a phone screen. */
  }, { rootMargin: '0px 0px 15% 0px', threshold: 0 });

  /* The stagger only reads well across a row. In one column it just delays
     each card for no reason, so it is dropped on narrow screens. */
  var stagger = window.innerWidth > 640 ? 70 : 0;

  targets.forEach(function (el, i) {
    el.style.transitionDelay = (i % 4) * stagger + 'ms';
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

if (sections.length) {
  /* Pick the section whose top has most recently passed a line a third of the
     way down the viewport. Deterministic: on every scroll exactly one section
     wins, so the highlight can never be left behind on the previous link. */
  var spyTicking = false;

  function markActive() {
    spyTicking = false;
    var line = window.scrollY + window.innerHeight * 0.33;
    var current = null;

    sections.forEach(function (sec) {
      if (sec.offsetTop <= line) current = sec;
    });

    // at the very bottom the last section may never reach the line
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }

    var id = current ? '#' + current.id : null;
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === id);
    });
  }

  function onSpyScroll() {
    if (spyTicking) return;
    spyTicking = true;
    window.requestAnimationFrame(markActive);
  }

  window.addEventListener('scroll', onSpyScroll, { passive: true });
  window.addEventListener('resize', onSpyScroll);
  markActive();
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


/* ---------- project documentation carousel ----------
   Arrows, keyboard and touch swipe. Each project ships four slides; a slide
   whose file is not in images/ yet shows the filename it is waiting for, so
   pictures can be added without touching the markup. Set HIDE_EMPTY_SLOTS
   to true to drop empty slides instead — a gallery with none left removes
   itself, so a project with no documentation shows nothing at all. */
var HIDE_EMPTY_SLOTS = false;

document.querySelectorAll('.gal').forEach(function (gal) {
  var view  = gal.querySelector('.gal-view');
  var track = gal.querySelector('.gal-track');
  var count = gal.querySelector('.gal-count');
  var prev  = gal.querySelector('.gal-prev');
  var next  = gal.querySelector('.gal-next');
  var index = 0;

  function slides() { return track.querySelectorAll('figure'); }

  /* The frame starts 16:9 so it has height before anything loads, then
     takes the shape of its own pictures: a near-square dashboard capture
     would otherwise sit letterboxed inside a widescreen frame, rendering
     barely half as wide. Clamped so nothing becomes a tower. */
  var ratio = null;
  function fitFrame(img) {
    if (!img.naturalWidth || !img.naturalHeight) return;
    var r = img.naturalWidth / img.naturalHeight;
    if (ratio === null || r < ratio) {
      ratio = Math.min(Math.max(r, 0.85), 2.2);
      view.style.aspectRatio = ratio.toFixed(4) + ' / 1';
    }
  }

  function show(i) {
    var n = slides().length;
    if (!n) return;
    index = (i + n) % n;                       // wraps both ways
    track.style.transform = 'translateX(' + (-index * 100) + '%)';
    count.textContent = (index + 1) + ' / ' + n;
    var one = n < 2;
    prev.disabled = one;
    next.disabled = one;
    gal.querySelector('.gal-nav').style.display = one ? 'none' : '';
  }

  /* A slide with no file behind it. Once every slide has settled, a
     gallery that got at least one real picture drops its empty slots: a
     project part-way through documenting shows only what exists, while a
     project with nothing yet still shows the filenames it is waiting for. */
  var pending = slides().length;
  var anyLoaded = false;

  function settle() {
    pending -= 1;
    if (pending > 0) return;
    if (anyLoaded) {
      track.querySelectorAll('figure.empty').forEach(function (f) { f.remove(); });
    }
    if (!slides().length) { gal.remove(); return; }
    show(0);
  }

  slides().forEach(function (fig) {
    var img = fig.querySelector('img');
    if (!img) { settle(); return; }

    /* .png is the default name; a .jpg of the same name is tried before
       the slot is called empty, so either format can be dropped in */
    var triedJpg = false;

    function empty() {
      if (!triedJpg && /\.png$/i.test(img.getAttribute('src') || '')) {
        triedJpg = true;
        var jpg = img.getAttribute('src').replace(/\.png$/i, '.jpg');
        fig.setAttribute('data-file', jpg);
        img.setAttribute('src', jpg);
        return;
      }
      if (HIDE_EMPTY_SLOTS) { fig.remove(); settle(); return; }
      fig.classList.add('empty');
      fig.innerHTML = '<span><b>Documentation</b>' + (fig.getAttribute('data-file') || '') + '</span>';
      settle();
    }

    function ok() { anyLoaded = true; fitFrame(img); settle(); }

    img.addEventListener('error', empty);
    img.addEventListener('load', ok);
    if (img.complete) { img.naturalWidth ? ok() : empty(); }
  });

  prev.addEventListener('click', function () { show(index - 1); });
  next.addEventListener('click', function () { show(index + 1); });

  gal.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft')  { show(index - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(index + 1); e.preventDefault(); }
  });

  /* Swipe. 40px is past an accidental drag but short of a deliberate scroll.
     The distance is measured from the last pointermove rather than from the
     coordinates on pointerup, because a browser that decides mid-gesture that
     it owns the drag sends pointercancel and no pointerup at all. Reading only
     pointerup meant those swipes were swallowed in silence. Settling on cancel
     and on leave as well is what makes it fire every time; a vertical scroll
     still cannot trigger it, because the horizontal distance has to be the
     larger of the two. */
  var x0 = null, y0 = null, lx = null, ly = null;

  track.addEventListener('pointerdown', function (e) {
    x0 = lx = e.clientX;
    y0 = ly = e.clientY;
  });

  track.addEventListener('pointermove', function (e) {
    if (x0 === null) return;
    lx = e.clientX;
    ly = e.clientY;
  });

  function endSwipe() {
    if (x0 === null) return;
    var dx = lx - x0, dy = ly - y0;
    x0 = y0 = lx = ly = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      show(index + (dx < 0 ? 1 : -1));
    }
  }

  track.addEventListener('pointerup', endSwipe);
  track.addEventListener('pointercancel', endSwipe);
  track.addEventListener('pointerleave', endSwipe);

  show(0);
});

/* ---------- technology chips ----------
   Chips ship as plain text. For each one we look for images/icons/<slug>.svg
   and then .png, off-DOM, and only insert the logo once it has actually
   loaded, so a missing file can never leave a broken-image box on the page.
   Drop a logo named after the chip's data-ico value into images/icons/ and
   it appears; chips with no file stay text-only. */
document.querySelectorAll('.tech[data-ico]').forEach(function (chip) {
  var base = 'images/icons/' + chip.getAttribute('data-ico');
  var exts = ['.svg', '.png'];
  (function tryNext(i) {
    if (i >= exts.length) return;
    var src = base + exts[i];
    var probe = new Image();
    probe.onload = function () {
      if (!probe.naturalWidth) { tryNext(i + 1); return; }
      var img = document.createElement('img');
      img.className = 'tech-ico';
      img.src = src;
      img.alt = '';
      chip.insertBefore(img, chip.firstChild);
      chip.classList.add('has-ico');
    };
    probe.onerror = function () { tryNext(i + 1); };
    probe.src = src;
  })(0);
});
