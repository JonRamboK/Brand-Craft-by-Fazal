/* ---- part 1 ---- */
(function(){
try{
(function () {
  var stage = document.getElementById('stage');
  var knob = document.getElementById('knob');
  var line = document.getElementById('divLine');
  var SLANT = 10, MIN = 8, MAX = 92;
  var p = 50, raf = 0, introDone = false;

  function set(v) {
    p = Math.max(MIN, Math.min(MAX, v));
    stage.style.setProperty('--p', p);
    line.setAttribute('x1', p + SLANT);
    line.setAttribute('x2', p - SLANT);
    knob.setAttribute('aria-valuenow', Math.round(p));
  }
  function stopIntro() { introDone = true; if (raf) cancelAnimationFrame(raf); }
  function fromEvent(e) {
    var r = stage.getBoundingClientRect();
    set((e.clientX - r.left) / r.width * 100);
  }

  var dragging = false;
  stage.addEventListener('pointerdown', function (e) {
    stopIntro(); dragging = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    fromEvent(e);
  });
  stage.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
    stage.addEventListener(t, function () { dragging = false; });
  });
  knob.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 15 : 5, used = true;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') set(p - step);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') set(p + step);
    else if (e.key === 'Home') set(MIN);
    else if (e.key === 'End') set(MAX);
    else used = false;
    if (used) { e.preventDefault(); stopIntro(); }
  });

  // One intro moment: the divider sweeps in from the right, then rests at 50%
  set(50);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    set(MAX);
    var start = null, from = MAX, to = 50, dur = 1500;
    setTimeout(function () {
      if (introDone) return;
      function tick(t) {
        if (introDone) return;
        if (start === null) start = t;
        var k = Math.min(1, (t - start) / dur);
        var eased = 1 - Math.pow(1 - k, 3);
        set(from + (to - from) * eased);
        if (k < 1) raf = requestAnimationFrame(tick); else introDone = true;
      }
      raf = requestAnimationFrame(tick);
    }, 500);
  }

  // Scroll progress
  var bar = document.getElementById('progress');
  function prog() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--s', h > 0 ? Math.min(1, window.scrollY / h) : 0);
  }
  window.addEventListener('scroll', prog, { passive: true });
  prog();

  // Star switch
  var sb = document.getElementById('starBtn'), cv = document.getElementById('stars');
  if (sb && cv) sb.addEventListener('click', function () {
    var off = cv.style.display !== 'none';
    cv.style.display = off ? 'none' : '';
    sb.setAttribute('aria-pressed', off ? 'false' : 'true');
    sb.style.opacity = off ? '.5' : '';
  });

  // 3D tilt on poster frames
  if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    document.querySelectorAll('.mat').forEach(function (m) {
      m.addEventListener('pointermove', function (e) {
        var r = m.getBoundingClientRect();
        m.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 10) + 'deg');
        m.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - .5) * 10) + 'deg');
      });
      m.addEventListener('pointerleave', function () { m.style.removeProperty('--rx'); m.style.removeProperty('--ry'); });
    });
  }

  // Theme switch
  var root = document.documentElement;
  document.getElementById('themeBtn').addEventListener('click', function () {
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
  });

  // Copy palette codes
  document.querySelectorAll('.sw').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = b.querySelector('em'), old = l.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.hex).catch(function () {});
      l.textContent = 'Copied';
      setTimeout(function () { l.textContent = old; }, 1400);
    });
  });

  // Cursor glow in the hero
  var hero = document.querySelector('.hero');
  if (hero && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  // Colour stars behind the page: they drift, move away from the mouse, leave a trail, and burst on click
  (function () {
    var c = document.getElementById('stars');
    if (!c || !c.getContext) return;
    var x = c.getContext('2d'), W = 0, H = 0, stars = [], sparks = [], mx = -999, my = -999, lx = -999, ly = -999;
    var cols = ['#E5177B', '#FFD21F', '#0A3CE6', '#0E8A4B', '#FF5CAA'];
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pick() { return cols[Math.random() * cols.length | 0]; }
    function make() {
      return { x: Math.random() * W, y: Math.random() * H, r: 5 + Math.random() * 9, a: Math.random() * 6.28,
        v: (Math.random() - .5) * .012, dx: (Math.random() - .5) * .28, dy: (Math.random() - .5) * .28, c: pick(), o: .35 + Math.random() * .35 };
    }
    function size() {
      var d = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.max(24, Math.min(70, Math.round(W * H / 22000)));
      while (stars.length < n) stars.push(make());
      stars.length = n;
      if (reduce) draw();
    }
    function star(px, py, r, rot) {
      x.beginPath();
      for (var i = 0; i < 10; i++) {
        var rr = i % 2 ? r * .45 : r, t = rot + i * Math.PI / 5 - Math.PI / 2;
        x.lineTo(px + Math.cos(t) * rr, py + Math.sin(t) * rr);
      }
      x.closePath(); x.fill();
    }
    function burst(px, py, n) {
      for (var i = 0; i < n && sparks.length < 160; i++) {
        var t = Math.random() * 6.28, sp = .6 + Math.random() * 2.2;
        sparks.push({ x: px, y: py, vx: Math.cos(t) * sp, vy: Math.sin(t) * sp, r: 3 + Math.random() * 6, a: t, life: 1, c: pick() });
      }
    }
    function draw() {
      x.clearRect(0, 0, W, H);
      stars.forEach(function (s) {
        var near = 0;
        if (!reduce) {
          s.x += s.dx; s.y += s.dy; s.a += s.v;
          var ox = s.x - mx, oy = s.y - my, d = Math.sqrt(ox * ox + oy * oy);
          if (d < 150 && d > 0) { near = (150 - d) / 150; s.x += ox / d * near * 5; s.y += oy / d * near * 5; }
          if (s.x < -20) s.x = W + 20; else if (s.x > W + 20) s.x = -20;
          if (s.y < -20) s.y = H + 20; else if (s.y > H + 20) s.y = -20;
        }
        x.globalAlpha = Math.min(1, s.o + near * .5); x.fillStyle = s.c;
        star(s.x, s.y, s.r * (1 + near * .7), s.a);
      });
      for (var i = sparks.length - 1; i >= 0; i--) {
        var p = sparks[i];
        p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy *= .96; p.a += .06; p.life -= .022;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        x.globalAlpha = p.life * .9; x.fillStyle = p.c;
        star(p.x, p.y, p.r * (.5 + p.life * .5), p.a);
      }
      x.globalAlpha = 1;
    }
    function loop() { if (c.style.display !== 'none') draw(); requestAnimationFrame(loop); }
    size();
    window.addEventListener('resize', size);
    if (!reduce) {
      window.addEventListener('pointermove', function (e) {
        mx = e.clientX; my = e.clientY;
        var dx = mx - lx, dy = my - ly;
        if (dx * dx + dy * dy > 260) { burst(mx, my, 1); lx = mx; ly = my; }
      }, { passive: true });
      window.addEventListener('pointerdown', function (e) { burst(e.clientX, e.clientY, 14); }, { passive: true });
      document.addEventListener('pointerleave', function () { mx = my = -999; });
      loop();
    }
  })();

  // Movable panda: drag it anywhere, arrow keys nudge it, double-click sends it home
  (function () {
    var hi = document.getElementById('hi'), slot = document.getElementById('hiSlot'), pd = document.getElementById('panda');
    if (!hi || !slot || !pd) return;
    var ox = 0, oy = 0, sx = 0, sy = 0, down = false, moved = false;
    function clamp() {
      var r = hi.getBoundingClientRect();
      hi.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, r.left)) + 'px';
      hi.style.top = Math.max(8, Math.min(window.innerHeight - r.height - 8, r.top)) + 'px';
    }
    function detach() {
      if (hi.classList.contains('moved')) return;
      var r = hi.getBoundingClientRect();
      slot.style.height = r.height + 'px';
      document.body.appendChild(hi);
      hi.classList.add('moved');
      hi.style.left = r.left + 'px'; hi.style.top = r.top + 'px';
    }
    pd.addEventListener('pointerdown', function (e) {
      var r = hi.getBoundingClientRect();
      down = true; moved = false; sx = e.clientX; sy = e.clientY; ox = e.clientX - r.left; oy = e.clientY - r.top;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 5) return;
      moved = true; detach(); hi.classList.add('grabbing');
      hi.style.left = (e.clientX - ox) + 'px'; hi.style.top = (e.clientY - oy) + 'px';
      clamp();
    });
    function up() { down = false; hi.classList.remove('grabbing'); }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    pd.addEventListener('dblclick', function () {
      hi.classList.remove('moved', 'grabbing');
      hi.style.left = hi.style.top = '';
      slot.appendChild(hi); slot.style.height = '';
    });
    pd.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!d) return;
      e.preventDefault(); detach();
      var r = hi.getBoundingClientRect();
      hi.style.left = (r.left + d[0]) + 'px'; hi.style.top = (r.top + d[1]) + 'px';
      clamp();
    });
    window.addEventListener('resize', function () { if (hi.classList.contains('moved')) clamp(); });
    // Clicking the panda (without dragging) changes what it says
    var bub = hi.querySelector('.bubble'), say = ["", 'Need a poster? ', "Let's build your brand! ", 'Drag me around! '], k = 0;
    pd.addEventListener('click', function () {
      if (moved) return;
      k = (k + 1) % say.length;
      bub.firstChild.nodeValue = say[k];
    });
  })();

  // Quote form opens WhatsApp with the message filled in
  var qf = document.getElementById('quote');
  if (qf) qf.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = 'Hi Fazal, I am ' + document.getElementById('qName').value.trim() +
      '. I need ' + document.getElementById('qService').value.toLowerCase() + '.' +
      (document.getElementById('qMsg').value.trim() ? ' About my business: ' + document.getElementById('qMsg').value.trim() : '') +
      (document.getElementById('qPhone').value ? ' Phone: ' + document.getElementById('qPhone').value : '') +
      (document.getElementById('qBudget').value ? ' Budget: ' + document.getElementById('qBudget').value : '') +
      ' Can you send a quote?';
    window.open('https://wa.me/923132589676?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  // Poster gallery lightbox: open any poster, then browse the rest
  var dlg = document.getElementById('lightbox');
  var items = [].slice.call(document.querySelectorAll('[data-open]'));
  var cur = 0;
  function show(i) {
    cur = (i + items.length) % items.length;
    var b = items[cur], im = b.querySelector('img'), big = dlg.querySelector('img');
    big.src = im.src; big.alt = im.alt;
    document.getElementById('lbCap').textContent = (b.dataset.title || '') + ' (' + (cur + 1) + ' of ' + items.length + ')';
  }
  if (dlg && typeof dlg.showModal === 'function') {
    items.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); dlg.showModal(); });
    });
    document.getElementById('lbPrev').addEventListener('click', function () { show(cur - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { show(cur + 1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === 'ArrowRight') show(cur + 1);
    });
    document.getElementById('lbClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
})();
}catch(e){console.error(e)}
})();

/* ---- part 2 ---- */
(function(){
try{
/* Share files + saved notes. Files go in IndexedDB, notes in localStorage; both stay in this browser only. */
(function () {
  var MAX = 50 * 1024 * 1024;
  var drop = document.getElementById('drop');
  if (!drop) return;
  var fileIn = document.getElementById('fileIn'), fileList = document.getElementById('fileList'), fileMsg = document.getElementById('fileMsg');
  var tTitle = document.getElementById('noteTitle'), tText = document.getElementById('noteText'), noteList = document.getElementById('noteList'), noteMsg = document.getElementById('noteMsg');
  var dbp = null;

  function say(el, text, err) { el.textContent = text; el.className = 'smsg' + (err ? ' err' : ''); }
  function size(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function when(t) { try { return new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } }
  function btn(label, cls, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mbtn' + (cls ? ' ' + cls : ''); b.textContent = label;
    b.addEventListener('click', fn); return b;
  }
  function emptyLi(text) { var li = document.createElement('li'); li.className = 'empty'; li.textContent = text; return li; }

  /* ---------- Files (IndexedDB) ---------- */
  function openDb() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no idb')); return; }
      var r = indexedDB.open('brandcraft-share', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('files', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function store(mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction('files', mode), s = t.objectStore('files'), out = fn(s);
        t.oncomplete = function () { res(out && out.result); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  function listFiles() { return store('readonly', function (s) { return s.getAll(); }); }

  function renderFiles() {
    listFiles().then(function (files) {
      files.sort(function (a, b) { return b.added - a.added; });
      fileList.textContent = '';
      if (!files.length) { fileList.appendChild(emptyLi('No files yet.')); return; }
      files.forEach(function (f) {
        var li = document.createElement('li'); li.className = 'item';
        var nm = document.createElement('div'); nm.className = 'nm';
        nm.appendChild(document.createTextNode(f.name));
        var sm = document.createElement('small'); sm.textContent = size(f.size) + ' \u00B7 ' + when(f.added);
        nm.appendChild(sm);
        var acts = document.createElement('div'); acts.className = 'acts';
        acts.appendChild(btn('Download', '', function () {
          var url = URL.createObjectURL(f.blob), a = document.createElement('a');
          a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        }));
        acts.appendChild(btn('Delete', 'del', function () {
          store('readwrite', function (s) { return s.delete(f.id); }).then(function () { say(fileMsg, 'Deleted ' + f.name + '.'); renderFiles(); });
        }));
        li.appendChild(nm); li.appendChild(acts); fileList.appendChild(li);
      });
    }).catch(function () {
      fileList.textContent = '';
      say(fileMsg, 'Saving files is not available in this browser (private mode can block it).', true);
    });
  }

  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return;
    var ok = 0, big = 0;
    var jobs = files.map(function (f) {
      if (f.size > MAX) { big++; return Promise.resolve(); }
      var rec = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), name: f.name, size: f.size, type: f.type, added: Date.now(), blob: f };
      return store('readwrite', function (s) { return s.put(rec); }).then(function () { ok++; });
    });
    Promise.all(jobs).then(function () {
      var m = ok ? 'Added ' + ok + (ok === 1 ? ' file.' : ' files.') : '';
      if (big) m += (m ? ' ' : '') + big + (big === 1 ? ' file was' : ' files were') + ' over 50 MB and skipped.';
      say(fileMsg, m, !ok && big > 0);
      renderFiles();
    }).catch(function () {
      say(fileMsg, 'Could not save the files. Your browser may be out of space or blocking storage.', true);
    });
  }

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer && e.dataTransfer.files); });
  fileIn.addEventListener('change', function () { addFiles(fileIn.files); fileIn.value = ''; });
  /* A file dropped just outside the box should not make the browser open it and leave the page */
  window.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1) e.preventDefault(); });
  window.addEventListener('drop', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1) e.preventDefault(); });

  /* ---------- Notes (localStorage) ---------- */
  var NK = 'brandcraft-notes', DK = 'brandcraft-draft', editing = null;
  function loadNotes() { try { return JSON.parse(localStorage.getItem(NK)) || []; } catch (e) { return []; } }
  function saveNotes(n) { try { localStorage.setItem(NK, JSON.stringify(n)); return true; } catch (e) { return false; } }

  function renderNotes() {
    var notes = loadNotes();
    noteList.textContent = '';
    if (!notes.length) { noteList.appendChild(emptyLi('No saved notes yet.')); return; }
    notes.sort(function (a, b) { return b.t - a.t; });
    notes.forEach(function (n) {
      var li = document.createElement('li'); li.className = 'item';
      var nt = document.createElement('div'); nt.className = 'nt';
      var b = document.createElement('b'); b.textContent = n.title || 'Untitled note';
      var p = document.createElement('p'); p.textContent = n.text;
      var sm = document.createElement('small'); sm.textContent = when(n.t);
      nt.appendChild(b); nt.appendChild(p); nt.appendChild(sm);
      var acts = document.createElement('div'); acts.className = 'acts';
      acts.appendChild(btn('Edit', '', function () {
        tTitle.value = n.title || ''; tText.value = n.text; editing = n.id;
        say(noteMsg, 'Editing. Press Save note to update it.'); tText.focus();
      }));
      acts.appendChild(btn('Copy', '', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(n.text).then(function () { say(noteMsg, 'Copied.'); }, function () { say(noteMsg, 'Could not copy.', true); });
      }));
      acts.appendChild(btn('Delete', 'del', function () {
        saveNotes(loadNotes().filter(function (x) { return x.id !== n.id; }));
        if (editing === n.id) editing = null;
        say(noteMsg, 'Note deleted.'); renderNotes();
      }));
      li.appendChild(nt); li.appendChild(acts); noteList.appendChild(li);
    });
  }

  document.getElementById('noteSave').addEventListener('click', function () {
    var text = tText.value.trim(), title = tTitle.value.trim();
    if (!text) { say(noteMsg, 'Write something first.', true); tText.focus(); return; }
    var notes = loadNotes(), i;
    if (editing && (i = notes.findIndex(function (x) { return x.id === editing; })) > -1) {
      notes[i].title = title; notes[i].text = text; notes[i].t = Date.now();
    } else {
      notes.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), title: title, text: text, t: Date.now() });
    }
    if (!saveNotes(notes)) { say(noteMsg, 'Could not save. Your browser may be blocking storage.', true); return; }
    editing = null; tTitle.value = ''; tText.value = '';
    try { localStorage.removeItem(DK); } catch (e) {}
    say(noteMsg, 'Saved.'); renderNotes();
  });
  document.getElementById('noteClear').addEventListener('click', function () {
    tTitle.value = ''; tText.value = ''; editing = null;
    try { localStorage.removeItem(DK); } catch (e) {}
    say(noteMsg, '');
  });

  /* Keep the unsaved draft so a refresh does not lose it */
  try {
    var d = JSON.parse(localStorage.getItem(DK) || 'null');
    if (d) { tTitle.value = d.title || ''; tText.value = d.text || ''; }
  } catch (e) {}
  function keepDraft() {
    try { localStorage.setItem(DK, JSON.stringify({ title: tTitle.value, text: tText.value })); } catch (e) {}
  }
  tTitle.addEventListener('input', keepDraft); tText.addEventListener('input', keepDraft);

  renderFiles(); renderNotes();
})();
}catch(e){console.error(e)}
})();

/* ---- part 3 ---- */
(function(){
try{
document.documentElement.classList.add('js');
var io=new IntersectionObserver(function(l){l.forEach(function(e){if(e.isIntersecting)e.target.classList.add('in')})});
document.querySelectorAll('.rv').forEach(function(e){io.observe(e)});
}catch(e){console.error(e)}
})();

/* ---- headings ---- */
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
gsap.registerPlugin(ScrollTrigger);
gsap.utils.toArray('main h2').forEach(function(e){gsap.from(e,{scrollTrigger:{trigger:e,start:'top 88%'},y:50,clipPath:'inset(0 0 100% 0)',duration:.8,clearProps:'all'})});
})();

/* ---- part 5 ---- */
(function(){
try{
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var q=gsap.utils.toArray;
if(matchMedia('(hover:hover)').matches){
  var g=document.createElement('div');g.className='glow';document.body.append(g);
  var x=gsap.quickTo(g,'x',{duration:.5}),y=gsap.quickTo(g,'y',{duration:.5});
  addEventListener('pointermove',function(e){x(e.clientX);y(e.clientY)});
  q('.browser,.pj-img,.revs blockquote').forEach(function(c){
    c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();gsap.to(c,{rotationY:((e.clientX-r.left)/r.width-.5)*10,rotationX:-((e.clientY-r.top)/r.height-.5)*10,transformPerspective:900,duration:.4})});
    c.addEventListener('pointerleave',function(){gsap.to(c,{rotationX:0,rotationY:0,duration:.8,ease:'elastic.out(1,.4)'})});
  });
  q('.btn').forEach(function(b){
    b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.25,y:(e.clientY-r.top-r.height/2)*.4,duration:.3})});
    b.addEventListener('pointerleave',function(){gsap.to(b,{x:0,y:0,duration:.7,ease:'elastic.out(1,.3)'})});
  });
}
gsap.from('.top .nav > *',{y:-40,opacity:0,stagger:.07,duration:.6,ease:'back.out(2)',clearProps:'all'});
gsap.to('.mq',{scrollTrigger:{trigger:'.mq',scrub:1},skewY:-3,scale:1.05});
gsap.from('.rform > *',{scrollTrigger:{trigger:'.rform',start:'top 85%'},y:40,opacity:0,stagger:.1,clearProps:'all'});
gsap.from('.quote > *',{scrollTrigger:{trigger:'.quote',start:'top 85%'},y:40,opacity:0,stagger:.08,clearProps:'all'});
addEventListener('load',function(){ScrollTrigger.refresh()});
})();
}catch(e){console.error(e)}
})();

/* ---- part 6 ---- */
(function(){
try{
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var o=document.createElement('div');o.className='intro';o.setAttribute('aria-hidden','true');
o.innerHTML='<svg class="ilogo" viewBox="0 -4 82 66" aria-hidden="true"><path fill="#2F6BFF" d="M2 4H14V52H2Z M14 27 34 4H49L26 31Z M20 33 49 52H34L14 40Z"/><path fill="#fff" d="M54 4H80V15H66V23H77V33H66V52H54Z"/><path class="slash" stroke="#E5177B" stroke-width="3" fill="none" stroke-linecap="round" d="M0 57 63 1"/></svg><div>BrandCraft</div><div class="nm">by Fazal Ul Rehman</div>';
document.body.append(o);
gsap.timeline({onComplete:function(){o.remove()}})
  .from(o.children,{y:60,opacity:0,rotation:20,stagger:.05,ease:'back.out(2)'})
  .to(o,{yPercent:-100,duration:.7,ease:'power4.inOut'},'+=.25');
ScrollTrigger.create({onUpdate:function(t){
  var v=Math.min(Math.abs(t.getVelocity())/300,5);
  document.querySelector('.mq div').getAnimations().forEach(function(a){a.playbackRate=1+v;clearTimeout(a.t);a.t=setTimeout(function(){a.playbackRate=1},200)});
}});
ScrollTrigger.sort();ScrollTrigger.refresh();
})();
}catch(e){console.error(e)}
})();

/* ---- part 8 ---- */
(function(){
try{
(function(){
if(!window.gsap||!window.DrawSVGPlugin||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
gsap.registerPlugin(SplitText,DrawSVGPlugin);
var t={trigger:'.me',start:'top 70%'};
gsap.from('.melogo path:not(.slash)',{scrollTrigger:t,scale:0,transformOrigin:'50% 50%',stagger:.2,ease:'back.out(2)',duration:.8});
gsap.from('.melogo .slash',{scrollTrigger:t,drawSVG:0,delay:.5,duration:.8});
document.fonts.ready.then(function(){SplitText.create('.myname',{type:'words,chars',onSplit:function(x){return gsap.from(x.chars,{scrollTrigger:t,y:80,opacity:0,rotation:25,stagger:.05,ease:'back.out(2)'})}})});
gsap.to('.fab',{y:-10,duration:1.2,yoyo:true,repeat:-1,ease:'sine.inOut'});
})();
}catch(e){console.error(e)}
})();

/* ---- 3D gallery ---- */
(function(){
var ring=document.querySelector('.ring'),box=document.querySelector('.ringbox'),items=[].slice.call(ring.children);
var radius,rot=0,x=null,moved=0,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(){ring.style.transform='translateZ(-'+radius+'px) rotateY('+rot+'deg)';
  var step=360/items.length,f=((Math.round(-rot/step)%items.length)+items.length)%items.length;
  items.forEach(function(a,i){a.classList.toggle('front',i===f)})}
function turn(d){var step=360/items.length,to=(Math.round(rot/step)-d)*step;
  if(!window.gsap||calm){rot=to;draw();return}
  hold=true;var o={r:rot};gsap.to(o,{r:to,duration:.8,ease:'back.out(1.4)',overwrite:true,onUpdate:function(){rot=o.r;draw()}});
  clearTimeout(wait);wait=setTimeout(function(){hold=false},2500)}
var hold=false,wait;
document.querySelectorAll('.rbtn').forEach(function(b){b.onclick=function(){turn(+b.dataset.d)}})
function place(){radius=Math.min(340,innerWidth*.4);items.forEach(function(a,i){a.style.transform='rotateY('+i*360/items.length+'deg) translateZ('+radius+'px)'});draw()}
place();addEventListener('resize',place);
box.addEventListener('pointerdown',function(e){x=e.clientX;moved=0});
addEventListener('pointermove',function(e){if(x===null)return;var d=e.clientX-x;x=e.clientX;moved+=Math.abs(d);rot+=d*.4;draw()});
['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){x=null})});
box.addEventListener('click',function(e){if(moved>6)e.preventDefault()});
box.addEventListener('dragstart',function(e){e.preventDefault()});
if(window.gsap&&!calm){
  gsap.ticker.add(function(){if(x===null&&!hold){rot+=.14;draw()}});
  gsap.from('#gallery h2',{scrollTrigger:{trigger:'#gallery',start:'top 75%'},scale:1.8,opacity:0,duration:1,ease:'power4.out'});
  gsap.to('.floor',{scale:1.15,opacity:.5,duration:2,yoyo:true,repeat:-1,ease:'sine.inOut'});
}
})();

/* ---- part 10 ---- */
(function(){
try{
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
document.querySelectorAll('.hero,.me').forEach(function(sec){
  for(var i=0;i<2;i++){var b=document.createElement('i');b.className='blob';sec.prepend(b)}
  gsap.to(sec.querySelectorAll('.blob'),{x:'random(-40,40)',y:'random(-40,60)',scale:'random(0.8,1.25)',duration:5,repeat:-1,repeatRefresh:true,ease:'sine.inOut'});
});
ScrollTrigger.sort();ScrollTrigger.refresh();
})();
}catch(e){console.error(e)}
})();

/* ---- part 11 ---- */
(function(){
try{
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
function each(sel,from){gsap.utils.toArray(sel).forEach(function(e,i){
  gsap.from(e,Object.assign({scrollTrigger:{trigger:e,start:'top 88%'},duration:1,ease:'power3.out',clearProps:'transform,opacity,clipPath'},from(i)));
})}
// Landscape posters: curtain opens, side panel slides in
each('#landscape .mat',function(){return{clipPath:'inset(0 50% 0 50%)',scale:1.15,duration:1.3}});
each('#landscape .feature-cap, #landscape .land-side > *',function(){return{x:80,opacity:0}});
// Selected work and concept projects: cards flip up one after another
each('#work .tile',function(i){return{y:90,rotationY:i%2?35:-35,transformPerspective:900,opacity:0,delay:(i%3)*.15}});
each('#work h3.sub',function(){return{x:-60,opacity:0}});
addEventListener('load',function(){ScrollTrigger.refresh()});
})();
}catch(e){console.error(e)}
})();

/* ---- part 12 ---- */
(function(){
try{
(function(){
var sel=document.getElementById('rStars'),pick=document.createElement('div');pick.className='pick';
var can=window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
function paint(n){[].forEach.call(pick.children,function(b,i){b.classList.toggle('on',i<n);b.setAttribute('aria-pressed',i+1===n)})}
[1,2,3,4,5].forEach(function(n){var b=document.createElement('button');b.type='button';b.textContent='★';b.setAttribute('aria-label',n+' star rating');
  b.onclick=function(){sel.value=n;paint(n);if(can)gsap.fromTo([].slice.call(pick.children,0,n),{scale:1.7,rotation:72},{scale:1,rotation:0,stagger:.07,ease:'back.out(3)'})};
  pick.append(b)});
sel.after(pick);paint(+sel.value);
document.getElementById('rform').addEventListener('reset',function(){setTimeout(function(){paint(+sel.value)})});
if(!can)return;
var t={trigger:'#reviews',start:'top 70%'};
gsap.from('#avg',{scrollTrigger:t,scale:.5,opacity:0,duration:.8,ease:'back.out(2)'});
gsap.from(pick.children,{scrollTrigger:{trigger:'#rform',start:'top 85%'},y:-40,opacity:0,stagger:.1,ease:'bounce.out'});
new MutationObserver(function(list){list.forEach(function(m){m.addedNodes.forEach(function(c,i){
  gsap.from(c,{scrollTrigger:{trigger:'#revs',start:'top 90%'},rotationX:-90,y:60,opacity:0,duration:.9,delay:i*.15,ease:'back.out(1.5)'});
})});ScrollTrigger.refresh()}).observe(document.getElementById('revs'),{childList:true});
gsap.from('.ringbox',{scrollTrigger:{trigger:'.ringbox',start:'top 85%'},scale:.2,opacity:0,duration:1.4,ease:'power3.out'});
})();
}catch(e){console.error(e)}
})();

/* ---- project types ---- */
(function(){
var cards=[].slice.call(document.querySelectorAll('.ty')),btns=document.querySelectorAll('.tbar button');
var can=window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
btns.forEach(function(b){b.onclick=function(){
  btns.forEach(function(x){x.classList.toggle('on',x===b)});
  cards.forEach(function(c){c.hidden=b.dataset.t!=='all'&&c.dataset.g!==b.dataset.t});
  if(can)gsap.fromTo(cards,{y:40,opacity:0},{y:0,opacity:1,stagger:.05,clearProps:'all'});
  if(window.ScrollTrigger)ScrollTrigger.refresh();
}});
if(can)gsap.from(cards,{scrollTrigger:{trigger:'.tys',start:'top 85%'},y:80,opacity:0,stagger:.1,duration:.7,clearProps:'all'});
})();


/* ---- My projects ---- */
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
gsap.utils.toArray('#projects .pj').forEach(function(card,i){
  var tl=gsap.timeline({scrollTrigger:{trigger:card,start:'top 80%'}});
  tl.from(card,{y:90,opacity:0,duration:.7,ease:'power3.out',clearProps:'all'})
    .from(card.querySelector('.pj-img img'),{scale:1.4,duration:1,clearProps:'all'},0)
    .from(card.querySelectorAll('h3, p, .btn'),{x:i%2?-40:40,opacity:0,stagger:.1,clearProps:'all'},.3)
    .from(card.querySelectorAll('.tags span'),{scale:0,stagger:.08,ease:'back.out(3)',clearProps:'all'},.6);
});
})();

/* ---- phone menu ---- */
(function(){
var btn=document.querySelector('.burger'),top=document.querySelector('.top');
function set(open){top.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);btn.innerHTML=open?'&#10005;':'&#9776;'}
btn.onclick=function(){set(!top.classList.contains('open'))};
top.querySelector('.subnav').addEventListener('click',function(e){if(e.target.closest('a'))set(false)});
addEventListener('keydown',function(e){if(e.key==='Escape')set(false)});
})();

/* ---- scroll reveals: contact banner, services, reasons, steps, packages, FAQ ---- */
(function(){
if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
function show(sel,from){gsap.utils.toArray(sel).forEach(function(e,i){
  gsap.from(e,Object.assign({scrollTrigger:{trigger:e,start:'top 92%'},duration:.7,ease:'back.out(1.4)',clearProps:'transform,opacity'},from(i)));
})}
show('.cta h2',function(){return{scale:.3,opacity:0,duration:1,ease:'elastic.out(1,.5)'}});
show('.svc-list .svc',function(i){return{x:i%2?60:-60,opacity:0}});
show('.why-grid li',function(i){return{rotationY:90,transformPerspective:800,opacity:0,delay:(i%2)*.15}});
show('.steps li',function(){return{y:50,scale:.9,opacity:0}});
show('#packages .pkg',function(i){return{y:60,opacity:0,delay:(i%3)*.12}});
show('#faq details',function(){return{x:40,opacity:0}});
})();

/* ---- tap ripple ---- */
(function(){
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
document.addEventListener('pointerdown',function(e){
  if(!e.target.closest('.btn,.mbar a,.fbar button,.rbtn,.ty,.pick button'))return;
  var d=document.createElement('i');d.className='ripple';d.setAttribute('aria-hidden','true');
  d.style.left=e.clientX+'px';d.style.top=e.clientY+'px';document.body.append(d);
  setTimeout(function(){d.remove()},650);
});
})();

/* ---- close the phone menu on an outside tap or click ---- */
document.addEventListener('click', function (e) {
  var top = document.querySelector('.top'), btn = document.querySelector('.burger');
  if (top && btn && top.classList.contains('open') && !top.contains(e.target)) btn.click();
});

/* ---- project types: auto carousel on phones ---- */
(function () {
  var row = document.querySelector('.tys');
  if (!row) return;
  var nav = document.createElement('div'), seen = false, wait = 0;
  nav.className = 'cnav';
  nav.innerHTML = '<button type="button" aria-label="Previous project">&#8249;</button><span aria-hidden="true"></span><button type="button" aria-label="Next project">&#8250;</button>';
  row.after(nav);
  var count = nav.querySelector('span'), b = nav.querySelectorAll('button');
  function cards() { return [].filter.call(row.children, function (c) { return !c.hidden; }); }
  function mid(el) { var r = el.getBoundingClientRect(); return r.left + r.width / 2; }
  function current(list) {
    var m = mid(row), best = 0;
    list.forEach(function (c, i) { if (Math.abs(mid(c) - m) < Math.abs(mid(list[best]) - m)) best = i; });
    return best;
  }
  function label() { var l = cards(); if (l.length) count.textContent = (current(l) + 1) + ' / ' + l.length; }
  function go(step) {
    var l = cards(); if (!l.length) return;
    var i = (current(l) + step + l.length) % l.length;
    row.scrollBy({ left: mid(l[i]) - mid(row), behavior: 'smooth' });
  }
  function hold() { wait = Date.now() + 6000; }
  b[0].onclick = function () { hold(); go(-1); };
  b[1].onclick = function () { hold(); go(1); };
  ['pointerdown', 'touchstart', 'focusin'].forEach(function (t) { row.addEventListener(t, hold, { passive: true }); });
  row.addEventListener('scroll', label, { passive: true });
  document.querySelectorAll('.tbar button').forEach(function (x) {
    x.addEventListener('click', function () { setTimeout(function () { row.scrollLeft = 0; label(); }, 50); });
  });
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: .3 }).observe(row);
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(function () {
    if (seen && !still.matches && matchMedia('(max-width: 700px)').matches && Date.now() > wait) go(1);
  }, 3000);
  label();
})();
