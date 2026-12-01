/* Buka Ya Matshwao — study app for the Botswana learner's licence theory book.
   Plain script (no modules) so it runs from file:// in an Edge app window as well as over http. */
(function () {
'use strict';

/* ---------------- data ---------------- */
var Q = window.BYM_QUESTIONS || [];
var BY = {}; Q.forEach(function (q) { BY[q.id] = q; });
var CAT = Q.filter(function (q) { return q.l > 0; });   // the lesson catalogue
var SHEET = Q.filter(function (q) { return q.l === 0; }); // the 80-question test sheet
var PICS = Q.filter(function (q) { return q.img; });

var LESSONS = {
  1:  { t: 'Fitness to drive', f: 'Personal requirements: fitness to drive', c: '#24479b' },
  2:  { t: 'Driver personality & the Road Traffic Act', f: "Driver personality (reaction to risks) · Botswana's Road Traffic Act: basic rules", c: '#e0a100', dark: 1 },
  3:  { t: 'Statutory regulations', f: 'Statutory regulations', c: '#3d7d77' },
  4:  { t: 'Traffic routes', f: 'Traffic routes: use, risks and importance', c: '#d7402b' },
  5:  { t: 'Speed, distance & warning signals', f: 'Speed · Distance · Warning signals', c: '#5f9e2f' },
  6:  { t: 'Right of way & traffic control', f: 'Right of way · Traffic control by lights · Traffic control by police officers · Special situations', c: '#e5731c' },
  7:  { t: 'Road signs & level crossings', f: 'Road signs · Traffic facilities · Level crossings', c: '#8c3a27' },
  8:  { t: 'Different road users', f: 'Different road users', c: '#2b7cc4' },
  9:  { t: 'Driving manoeuvres', f: 'Driving manoeuvres', c: '#34913a' },
  10: { t: 'Parking, securing & towing', f: 'Parked vehicles · Getting in and out · Securing the vehicle · Securing broken-down vehicles · Towing', c: '#c4202b' },
  11: { t: 'Special situations & infringements', f: 'Behaviour in special situations · Consequences of infringements of traffic regulations', c: '#7b3a90' },
  12: { t: 'After the driving test', f: 'After the driving test', c: '#7a828c' },
  13: { t: 'Technical conditions & transport', f: 'Technical conditions · Passenger and goods transport', c: '#26292e' },
  14: { t: 'Environment & vehicle combinations', f: 'Using motor vehicles in an environmentally-sensitive manner · Driving with single vehicles and combinations', c: '#df8526', dark: 1 }
};
var LNUMS = Object.keys(LESSONS).map(Number);

/* ---------------- state ---------------- */
var KEY = 'bym2-state';
var DAY = 864e5;
var INTERVAL = [0, 1, 3, 7, 14, 30]; // days per Leitner box
var S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
  S.p = S.p || {}; S.log = S.log || {}; S.tests = S.tests || []; S.exam = S.exam || ''; S.theme = S.theme || 'auto';
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function today() { return new Date().toLocaleDateString('en-CA'); }

function status(id) {
  var p = S.p[id];
  if (!p) return 'new';
  if (p.last === 'w') return 'missed';
  if (p.b >= 3) return 'mastered';
  return 'learning';
}
function isDue(id) { var p = S.p[id]; return !!p && p.due <= Date.now(); }
// g: 'w' wrong/again · 'p' partly · 'r' right/good · 'e' easy
function grade(id, g) {
  var p = S.p[id] || (S.p[id] = { b: 0, due: 0, r: 0, w: 0 });
  var now = Date.now();
  if (g === 'w') { p.b = 0; p.due = now + 10 * 60e3; p.w++; }
  else if (g === 'p') { p.b = Math.max(0, p.b - 1); p.due = now + DAY; }
  else { p.b = Math.min(5, p.b + (g === 'e' ? 2 : 1)); p.due = now + INTERVAL[p.b] * DAY; p.r++; }
  p.last = g === 'e' ? 'r' : g;
  p.t = now;
  var d = today(); S.log[d] = (S.log[d] || 0) + 1;
  save();
}
function counts(list) {
  var c = { new: 0, learning: 0, missed: 0, mastered: 0, due: 0, total: list.length };
  list.forEach(function (q) { c[status(q.id)]++; if (isDue(q.id)) c.due++; });
  c.seen = c.total - c.new;
  return c;
}
function streak() {
  var n = 0, d = new Date();
  if (!S.log[today()]) d.setDate(d.getDate() - 1);
  while (S.log[d.toLocaleDateString('en-CA')]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function daysLeft() {
  if (!S.exam) return null;
  return Math.round((new Date(S.exam + 'T00:00:00') - new Date(today() + 'T00:00:00')) / DAY);
}

/* ---------------- helpers ---------------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function answers(q) { return q.o ? q.c.map(function (i) { return q.o[i]; }) : q.a; }
function ref(q) { return (q.l ? 'Lesson ' + q.l + (q.s ? ' · ' + q.s : '') : 'Test sheet') + ' · book p.' + q.p + ' · Q' + q.n; }
function lnum(l) { var L = LESSONS[l]; return '<span class="lnum' + (L.dark ? ' dark-ink' : '') + '" style="--lc:' + L.c + '">' + l + '</span>'; }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }

function bar(c, thin) {
  function w(n) { return (n / Math.max(1, c.total) * 100).toFixed(2) + '%'; }
  return '<div class="bar' + (thin ? ' thin' : '') + '" role="img" aria-label="' + c.mastered + ' mastered, ' + c.learning + ' learning, ' + c.missed + ' missed, ' + c.new + ' not seen"><i class="c-mastered" style="width:' + w(c.mastered) + '"></i><i class="c-learning" style="width:' + w(c.learning) + '"></i><i class="c-missed" style="width:' + w(c.missed) + '"></i></div>';
}
function legend(c) {
  return '<div class="legend"><span style="--c:var(--good)">Mastered ' + c.mastered + '</span><span style="--c:var(--yellow)">Learning ' + c.learning + '</span><span style="--c:var(--bad)">Missed ' + c.missed + '</span><span style="--c:var(--track)">Not seen ' + c.new + '</span></div>';
}
function fig(q, big) { return q.img ? '<img class="fig" src="img/q' + q.id + '.jpg" alt="Picture for this question"' + (big ? '' : ' loading="lazy"') + '>' : ''; }
function pills(q) {
  var st = status(q.id), h = '';
  if (st !== 'new') h += '<span class="pill ' + st + '">' + st + '</span>';
  if (q.inf) h += '<span class="pill inf" title="The book does not print this answer; it was worked out from the question">answer inferred</span>';
  return h;
}
function ansList(q) {
  if (q.o) return '<ul class="ans">' + q.o.map(function (o, i) { return '<li' + (q.c.indexOf(i) < 0 ? ' class="wrong"' : '') + '>' + esc(o) + '</li>'; }).join('') + '</ul>';
  return '<ul class="ans">' + q.a.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>';
}
function qCard(q, opts) {
  opts = opts || {};
  return '<article class="q' + (opts.big ? ' q-big' : '') + '" data-qid="' + q.id + '"><div class="q-meta"><span>' + esc(ref(q)) + '</span>' + pills(q) + '</div>' +
    '<h3 class="q-text">' + esc(q.q) + '</h3>' + fig(q, opts.big) +
    (opts.noAns ? '' : ansList(q) + '<button class="btn sm reveal" data-act="reveal1">Show answer</button>') + '</article>';
}
function lessonCard(l) {
  var L = LESSONS[l], list = CAT.filter(function (q) { return q.l === l; }), c = counts(list);
  return '<a class="card lesson" href="#/learn/' + l + '" style="--lc:' + L.c + '"><span class="tab"></span><span class="body">' +
    '<span class="row" style="gap:10px;flex-wrap:nowrap">' + lnum(l) + '<h3>' + esc(L.t) + '</h3></span>' +
    '<span class="small muted">' + plural(list.length, 'question') + ' · ' + pct(c.seen, c.total) + '% seen · ' + c.mastered + ' mastered</span>' + bar(c, true) + '</span></a>';
}

/* ---------------- multiple choice ---------------- */
function tok(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; }); }
function jac(a, b) {
  var A = {}, B = {}, i = 0, na = 0, nb = 0;
  tok(a).forEach(function (w) { if (!A[w]) { A[w] = 1; na++; } });
  tok(b).forEach(function (w) { if (!B[w]) { B[w] = 1; nb++; } });
  if (!na || !nb) return 0;
  Object.keys(A).forEach(function (w) { if (B[w]) i++; });
  return i / (na + nb - i);
}
var mcCache = {};
function makeMC(q) {
  if (q.o) return { opts: shuffle(q.o.map(function (t, i) { return { t: t, c: q.c.indexOf(i) >= 0 }; })), real: true };
  if (mcCache[q.id] === null) return null;
  var A = q.a;
  if (A.length > 4 || A.some(function (a) { return a.length < 8; })) { mcCache[q.id] = null; return null; }
  var need = Math.min(6, Math.max(4, A.length + 2)) - A.length, cand = [];
  function take(list, weight) {
    list.forEach(function (o) {
      if (o.id === q.id || !o.a) return;
      if (!!q.img !== !!o.img) return;           // picture answers only make sense next to pictures
      if (jac(o.q, q.q) > 0.45) return;           // too similar a question: its answers might also be right here
      o.a.forEach(function (t) {
        if (t.length < 10 || A.indexOf(t) >= 0 || /^traffic sign \d$/i.test(t)) return; // "Traffic sign 2" only means something next to its own picture
        for (var k = 0; k < A.length; k++) if (jac(t, A[k]) > 0.45) return;
        cand.push({ t: t, s: weight + Math.random() });
      });
    });
  }
  take(CAT.filter(function (o) { return o.l === q.l && o.s === q.s; }), 2);
  take(CAT.filter(function (o) { return o.l === q.l && o.s !== q.s; }), 1);
  if (cand.length < need * 2) take(CAT.filter(function (o) { return o.l !== q.l; }), 0);
  cand.sort(function (a, b) { return b.s - a.s; });
  var seen = {}, out = [];
  for (var i = 0; i < cand.length && out.length < need; i++) if (!seen[cand[i].t]) { seen[cand[i].t] = 1; out.push(cand[i].t); }
  if (out.length < need) { mcCache[q.id] = null; return null; }
  return { opts: shuffle(A.map(function (t) { return { t: t, c: true }; }).concat(out.map(function (t) { return { t: t, c: false }; }))), real: false };
}

/* ---------------- routing ---------------- */
var sess = null;      // active quiz / test / card session
var learnSearch = '', learnHide = false, signLesson = 'all', resetArmed = false;
function route() { var h = location.hash.replace(/^#\/?/, '').split('/'); return { v: h[0] || 'home', a: h[1] }; }
function render() {
  var r = route(), view = $('#view');
  document.querySelectorAll('#nav a[data-nav]').forEach(function (a) { if (a.dataset.nav === r.v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (sess && sess.view !== r.v) sess = null;
  var fn = { home: vHome, learn: vLearn, cards: vCards, quiz: vQuiz, test: vTest, signs: vSigns, progress: vProgress }[r.v] || vHome;
  view.innerHTML = fn(r.a);
  if (r.v === 'learn') bindLearn();
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; window.scrollTo(0, 0); }

/* ---------------- home ---------------- */
function vHome() {
  var c = counts(CAT), dl = daysLeft(), sh = counts(SHEET), st = streak(), best = S.tests.reduce(function (m, t) { return Math.max(m, pct(t.score, t.total)); }, 0);
  var cd = dl === null ? '<div class="label">Test date</div><div class="small" style="color:#c9d3de;margin:4px 0 6px">Set it for a countdown</div>'
    : '<div class="label">' + (dl > 0 ? 'Days to your test' : dl === 0 ? 'Your test is' : 'Test date passed') + '</div><div class="num">' + (dl > 0 ? dl : dl === 0 ? 'Today' : '—') + '</div>';
  var h = '<section class="hero"><div><h1>Learner\'s licence theory</h1><p>Every question from <em>Buka Ya Matshwao</em>: ' + CAT.length + ' questions in 14 lessons, the 80-question test sheet and ' + PICS.length + ' pictures. Works offline.</p></div>' +
    '<div class="count">' + cd + '<input type="date" id="examDate" aria-label="Test date" value="' + esc(S.exam) + '"></div></section>';
  h += '<div class="grid" style="margin-top:14px">' +
    tile('Flashcards due', c.due ? c.due : (c.seen ? 0 : '—'), c.due ? 'Review the cards that are due now.' : (c.seen ? 'Nothing due. Learn some new cards.' : 'Start with new cards from lesson 1.'), c.due ? '<button class="btn pri" data-act="cards" data-deck="due">Review ' + c.due + '</button>' : '<button class="btn pri" data-act="cards" data-deck="new">Learn 15 new cards</button>') +
    tile('Quick quiz', '10', 'Ten mixed multiple-choice questions from all lessons.', '<button class="btn" data-act="quickquiz">Start quiz</button>') +
    tile('Test sheet', best ? best + '%' : sh.seen + '<small>/' + SHEET.length + '</small>', best ? 'Your best score on a test so far.' : 'The book\'s own practice test, with its real wrong answers.', '<a class="btn" href="#/test">Take a test</a>') +
    '</div>';
  h += '<div class="card" style="margin-top:14px"><div class="row spread"><div><div class="label">Book coverage</div><div class="num" style="margin-top:6px">' + pct(c.seen, c.total) + '%<small> seen</small></div></div>' +
    '<div class="row" style="gap:22px"><div><div class="label">Streak</div><div class="num" style="font-size:1.6rem;margin-top:6px">' + plural(st, 'day') + '</div></div><div><div class="label">Today</div><div class="num" style="font-size:1.6rem;margin-top:6px">' + (S.log[today()] || 0) + '<small> answers</small></div></div></div></div>' +
    '<div style="margin-top:14px">' + bar(c) + '</div>' + legend(c) + '<div class="actions" style="margin-top:12px"><a class="btn ghost sm" href="#/progress" style="flex:0 0 auto">See progress by lesson →</a></div></div>';
  h += '<div class="head section-gap"><h2>Lessons</h2></div><div class="grid">' + LNUMS.map(lessonCard).join('') + '</div>';
  return h;
}
function tile(label, num, text, btn) {
  return '<div class="card tile"><div class="label">' + label + '</div><div class="num">' + num + '</div><p class="small muted">' + text + '</p>' + btn + '</div>';
}

/* ---------------- learn ---------------- */
function vLearn(a) {
  var l = +a;
  if (!LESSONS[l]) {
    return '<div class="head"><div><h1>Learn</h1><p>Read the book lesson by lesson, with every answer shown. Or search all ' + Q.length + ' questions.</p></div></div>' +
      '<div class="toolbar"><input type="search" id="lsearch" placeholder="Search questions and answers, e.g. alcohol, overtaking, pedestrian" value="' + esc(learnSearch) + '" aria-label="Search all questions"></div>' +
      '<div id="lresults"></div><div id="lgrid" class="grid" style="margin-top:12px">' + LNUMS.map(lessonCard).join('') +
      '<a class="card lesson" href="#/test" style="--lc:var(--accent)"><span class="tab"></span><span class="body"><h3>Test sheet</h3><span class="small muted">80 questions with the book\'s own options · book pp.131–138</span></span></a></div>';
  }
  var L = LESSONS[l], list = CAT.filter(function (q) { return q.l === l; }), c = counts(list), h = '', sec = null;
  h += '<div class="head"><div><div class="row" style="gap:10px">' + lnum(l) + '<span class="label">Lesson ' + l + ' of 14</span></div><h1 style="margin-top:8px">' + esc(L.t) + '</h1><p>' + esc(L.f) + ' · ' + plural(list.length, 'question') + ' · ' + c.mastered + ' mastered</p></div>' +
    '<div class="row">' + (l > 1 ? '<a class="btn sm" href="#/learn/' + (l - 1) + '" aria-label="Previous lesson">←</a>' : '') + '<a class="btn sm" href="#/learn">All lessons</a>' + (l < 14 ? '<a class="btn sm" href="#/learn/' + (l + 1) + '" aria-label="Next lesson">→</a>' : '') + '</div></div>';
  h += '<div class="toolbar"><input type="search" id="lsearch" placeholder="Search this lesson" value="' + esc(learnSearch) + '" aria-label="Search this lesson">' +
    '<div class="seg" role="group" aria-label="Answers"><button data-act="hide" data-v="0" aria-pressed="' + !learnHide + '">Show answers</button><button data-act="hide" data-v="1" aria-pressed="' + learnHide + '">Hide answers</button></div>' +
    '<button class="btn sm" data-act="cards" data-deck="L' + l + '">Flashcards</button><button class="btn sm" data-act="quizlesson" data-l="' + l + '">Quiz</button></div>';
  h += '<div id="lbody" class="' + (learnHide ? 'hide-ans' : '') + '">';
  list.forEach(function (q) {
    if (q.s !== sec) { sec = q.s; h += '<div class="sec-h"><h2>' + esc(sec) + '</h2></div>'; }
    h += qCard(q);
  });
  return h + '</div><div class="actions" style="margin-top:24px">' + (l < 14 ? '<a class="btn pri" href="#/learn/' + (l + 1) + '">Next: Lesson ' + (l + 1) + ' · ' + esc(LESSONS[l + 1].t) + ' →</a>' : '<a class="btn pri" href="#/test">Finished the book. Take the test sheet →</a>') + '</div>';
}
function bindLearn() {
  var inp = $('#lsearch'); if (!inp) return;
  inp.addEventListener('input', function () { learnSearch = inp.value; filterLearn(); });
  filterLearn();
}
function matches(q, t) { return (q.q + ' ' + (q.a || q.o).join(' ') + ' ' + q.s).toLowerCase().indexOf(t) >= 0; }
function filterLearn() {
  var t = learnSearch.trim().toLowerCase(), l = +route().a;
  if (LESSONS[l]) {
    var shown = 0;
    document.querySelectorAll('#lbody .q').forEach(function (el) { var ok = !t || matches(BY[el.dataset.qid], t); el.hidden = !ok; if (ok) shown++; });
    document.querySelectorAll('#lbody .sec-h').forEach(function (h) {
      var n = h.nextElementSibling, any = false;
      while (n && !n.classList.contains('sec-h')) { if (!n.hidden) any = true; n = n.nextElementSibling; }
      h.hidden = !any;
    });
    return;
  }
  var res = $('#lresults'), grid = $('#lgrid');
  if (!t) { res.innerHTML = ''; grid.hidden = false; return; }
  var hits = Q.filter(function (q) { return matches(q, t); });
  grid.hidden = true;
  res.innerHTML = hits.length ? '<p class="muted small" style="margin:8px 0 12px">' + hits.length + (hits.length === 1 ? ' match' : ' matches') + (hits.length > 60 ? ' · showing the first 60' : '') + '</p>' + hits.slice(0, 60).map(function (q) { return qCard(q); }).join('') : '<p class="empty">No matches.</p>';
}

/* ---------------- flashcards ---------------- */
function deckIds(deck, n) {
  var L;
  if (deck === 'due') L = shuffle(Q.filter(function (q) { return isDue(q.id); }));
  else if (deck === 'new') L = CAT.filter(function (q) { return status(q.id) === 'new'; });
  else if (deck === 'missed') L = shuffle(Q.filter(function (q) { return status(q.id) === 'missed'; }));
  else if (deck === 'pics') L = shuffle(PICS.filter(function (q) { return signLesson === 'all' || q.l === +signLesson; }));
  else if (deck === 'sheet') L = shuffle(SHEET);
  else if (deck.charAt(0) === 'L') { var l = +deck.slice(1); L = CAT.filter(function (q) { return q.l === l; }); L = L.filter(function (q) { return isDue(q.id) || status(q.id) === 'new'; }).concat(L.filter(function (q) { return !isDue(q.id) && status(q.id) !== 'new'; })); }
  else L = shuffle(CAT);
  return L.slice(0, n || 9999).map(function (q) { return q.id; });
}
function startCards(deck, n) { sess = { view: 'cards', kind: 'cards', ids: deckIds(deck, n), i: 0, flip: false, tally: { w: 0, r: 0, e: 0 }, again: {} }; go('#/cards'); }
function vCards() {
  if (sess && sess.kind === 'cards') return cardSession();
  var c = counts(Q), opt = LNUMS.map(function (l) { return '<option value="L' + l + '">Lesson ' + l + ' · ' + esc(LESSONS[l].t) + '</option>'; }).join('');
  return '<div class="head"><div><h1>Flashcards</h1><p>See the question, answer it in your head, flip, then rate yourself. Cards you know come back less often; cards you miss come back soon.</p></div></div>' +
    '<div class="grid">' +
    tile('Due now', c.due, 'Cards whose review time has come.', '<button class="btn pri" data-act="cards" data-deck="due"' + (c.due ? '' : ' disabled') + '>Review due</button>') +
    tile('New cards', CAT.length - counts(CAT).seen, 'Next unseen questions, in book order.', '<button class="btn" data-act="cards" data-deck="new"' + (counts(CAT).new ? '' : ' disabled') + '>Learn 15 new</button>') +
    tile('Missed', c.missed, 'Questions you got wrong last time.', '<button class="btn" data-act="cards" data-deck="missed"' + (c.missed ? '' : ' disabled') + '>Practise missed</button>') +
    '</div><div class="card" style="margin-top:14px"><h2>Build a deck</h2><div class="row" style="margin-top:12px;align-items:flex-end">' +
    '<label class="field">Cards from<select id="cdeck"><option value="all">All lessons (shuffled)</option>' + opt + '<option value="pics">Picture questions only</option><option value="sheet">Test sheet</option></select></label>' +
    '<label class="field" style="flex:0 1 140px">How many<select id="ccount"><option>10</option><option selected>20</option><option>40</option><option value="9999">All</option></select></label>' +
    '<button class="btn pri" data-act="cardsform" style="flex:0 0 auto">Start</button></div></div>';
}
function cardSession() {
  var s = sess;
  if (!s.ids.length) return emptySess('No cards in this deck right now.', '#/cards');
  if (s.i >= s.ids.length) {
    var t = s.tally;
    return '<div class="card" style="max-width:680px;margin:0 auto"><div class="label">Deck finished</div><h1 style="margin-top:6px">' + plural(t.r + t.e + t.w, 'review') + '</h1><p class="muted" style="margin-top:6px">' + (t.r + t.e) + ' known · ' + t.w + ' again. Missed cards are due again in 10 minutes.</p>' +
      '<div class="actions"><button class="btn pri" data-act="cardsend">Back to flashcards</button><a class="btn" href="#/">Home</a></div></div>';
  }
  var q = BY[s.ids[s.i]];
  return '<div class="sess-top" style="max-width:680px;margin:0 auto 10px"><button class="btn ghost sm" data-act="cardsend">← End</button><span class="small muted">' + (s.i + 1) + ' / ' + s.ids.length + '</span></div>' +
    '<div class="track" style="max-width:680px;margin:0 auto 16px"><i style="width:' + pct(s.i, s.ids.length) + '%"></i></div>' +
    '<div class="flash' + (s.flip ? ' flipped' : '') + '" id="flash"><div class="flash-in" data-act="flip" role="button" tabindex="0" aria-label="' + (s.flip ? 'Answer side. Press to see the question' : 'Question side. Press to see the answer') + '">' +
    '<div class="face front" aria-hidden="' + s.flip + '"><div class="q-meta">' + esc(ref(q)) + pills(q) + '</div><h2 class="q-text" style="font-size:1.3rem">' + esc(q.q) + '</h2>' + fig(q, true) + '<div class="hint">Tap or press <kbd>Space</kbd> to flip</div></div>' +
    '<div class="face back" aria-hidden="' + !s.flip + '"><div class="q-meta">' + esc(q.q) + '</div><div class="label">' + (answers(q).length > 1 ? 'Correct answers' : 'Correct answer') + '</div>' + ansList(q) + '</div>' +
    '</div></div><div id="rate">' + rateHTML() + '</div>';
}
function rateHTML() {
  return (sess.flip ? '<div class="rate"><button class="btn bad" data-act="rate" data-g="w">Again<small>missed it · <kbd>1</kbd></small></button><button class="btn good" data-act="rate" data-g="r">Good<small>knew it · <kbd>2</kbd></small></button><button class="btn" data-act="rate" data-g="e">Easy<small>too easy · <kbd>3</kbd></small></button></div>'
      : '<div class="rate" style="grid-template-columns:1fr"><button class="btn pri" data-act="flip">Show answer <kbd>Space</kbd></button></div>');
}
// flip in place so the card animates instead of being redrawn
function flip() {
  var f = $('#flash'); sess.flip = !sess.flip;
  if (!f) { render(); return; }
  f.classList.toggle('flipped', sess.flip);
  $('.front', f).setAttribute('aria-hidden', String(sess.flip)); $('.back', f).setAttribute('aria-hidden', String(!sess.flip));
  $('#rate').innerHTML = rateHTML();
}
function rateCard(g) {
  var s = sess, id = s.ids[s.i];
  grade(id, g); s.tally[g]++;
  if (g === 'w' && (s.again[id] || 0) < 2) { s.again[id] = (s.again[id] || 0) + 1; s.ids.splice(Math.min(s.ids.length, s.i + 4), 0, id); }
  s.i++; s.flip = false; render();
}

/* ---------------- quiz ---------------- */
function quizIds(scope, n) {
  var L;
  if (scope === 'all') L = shuffle(CAT);
  else if (scope === 'pics') L = shuffle(PICS.filter(function (q) { return q.l > 0; }));
  else if (scope === 'missed') L = shuffle(Q.filter(function (q) { return status(q.id) === 'missed'; }));
  else if (scope === 'new') L = shuffle(CAT.filter(function (q) { return status(q.id) === 'new'; }));
  else if (scope === 'weak') L = shuffle(CAT.filter(function (q) { var s = status(q.id); return s === 'missed' || s === 'learning'; }));
  else if (scope.charAt(0) === 'L') L = shuffle(CAT.filter(function (q) { return q.l === +scope.slice(1); }));
  else L = [];
  // prefer questions that can be multiple choice, keep recall ones too but fewer
  var mc = L.filter(function (q) { return makeMC(q); }), rc = L.filter(function (q) { return !makeMC(q); });
  return mc.concat(rc).slice(0, n).map(function (q) { return q.id; });
}
function startQuiz(ids, back) { sess = { view: 'quiz', kind: 'quiz', ids: shuffle(ids), i: 0, res: [], back: back || '#/quiz' }; prepQ(); go('#/quiz'); }
function prepQ() { var s = sess, q = BY[s.ids[s.i]]; if (!q) return; s.mc = makeMC(q); s.sel = {}; s.step = 'ask'; }
function vQuiz() {
  if (sess && sess.kind === 'quiz') return quizSession();
  var opt = LNUMS.map(function (l) { return '<option value="L' + l + '">Lesson ' + l + ' · ' + esc(LESSONS[l].t) + '</option>'; }).join('');
  return '<div class="head"><div><h1>Quiz</h1><p>Multiple choice: tick every correct option. Questions with very short answers are asked as recall instead: answer in your head, reveal, rate yourself.</p></div></div>' +
    '<div class="card"><div class="row" style="align-items:flex-end">' +
    '<label class="field">Questions from<select id="qscope"><option value="all">All lessons</option><option value="weak">Learning and missed</option><option value="missed">Missed only</option><option value="new">Not seen yet</option><option value="pics">Picture questions</option><optgroup label="One lesson">' + opt + '</optgroup></select></label>' +
    '<label class="field" style="flex:0 1 140px">How many<select id="qcount"><option>10</option><option selected>20</option><option>40</option><option value="9999">All</option></select></label>' +
    '<button class="btn pri" data-act="quizform" style="flex:0 0 auto">Start quiz</button></div>' +
    '<p class="note">The book only prints correct answers, so outside the test sheet the wrong options are borrowed from other questions. If a "wrong" option also looks right, trust the book\'s answer.</p></div>' +
    '<div class="grid" style="margin-top:14px">' + tile('Quick 10', '10', 'Random questions from all lessons.', '<button class="btn" data-act="quickquiz">Go</button>') +
    tile('Signs & pictures', PICS.filter(function (q) { return q.l; }).length, 'Questions that come with a road sign or traffic picture.', '<button class="btn" data-act="quizscope" data-scope="pics">Quiz 20 pictures</button>') + '</div>';
}
function quizSession() {
  var s = sess;
  if (!s.ids.length) return emptySess('No questions match that choice yet.', '#/quiz');
  if (s.i >= s.ids.length) return quizDone();
  var q = BY[s.ids[s.i]], n = s.ids.length, h = '';
  h += '<div class="sess-top"><button class="btn ghost sm" data-act="quitsess">← Exit</button><span class="small muted">Question ' + (s.i + 1) + ' of ' + n + '</span></div><div class="track"><i style="width:' + pct(s.i, n) + '%"></i></div>';
  if (s.mc) {
    var done = s.step === 'done', nc = s.mc.opts.filter(function (o) { return o.c; }).length;
    h += '<article class="q q-big"><div class="q-meta"><span>' + esc(ref(q)) + '</span>' + pills(q) + '</div><h2 class="q-text">' + esc(q.q) + '</h2>' + fig(q, true) + '<div class="label" style="margin-top:12px">Tick ' + nc + ' ' + (nc > 1 ? 'answers' : 'answer') + '</div>' + optsHTML(s.mc.opts, s.sel, done) + (done ? verdict(s.last) : '') + '</article>';
    h += '<div class="actions">' + (done ? '<button class="btn pri" data-act="qnext">' + (s.i + 1 < n ? 'Next' : 'See results') + ' <kbd>Enter</kbd></button>' : '<button class="btn pri" data-act="qcheck">Check <kbd>Enter</kbd></button>') + '</div>';
  } else {
    var rev = s.step === 'rev';
    h += '<article class="q q-big"><div class="q-meta"><span>' + esc(ref(q)) + '</span>' + pills(q) + '</div><h2 class="q-text">' + esc(q.q) + '</h2>' + fig(q, true) + (rev ? '<div class="label" style="margin-top:12px">Book answer</div>' + ansList(q) : '<p class="note">Say the answer to yourself, then reveal it.</p>') + '</article>';
    h += rev ? '<div class="actions"><button class="btn good" data-act="qgrade" data-g="r">Got it <kbd>1</kbd></button><button class="btn warn" data-act="qgrade" data-g="p">Partly <kbd>2</kbd></button><button class="btn bad" data-act="qgrade" data-g="w">Missed <kbd>3</kbd></button></div>'
      : '<div class="actions"><button class="btn pri" data-act="qreveal">Show answer <kbd>Space</kbd></button></div>';
  }
  return h;
}
function optsHTML(opts, sel, done) {
  return opts.map(function (o, i) {
    var cls = 'opt', mk = '';
    if (done) {
      cls += ' locked';
      if (o.c && sel[i]) { cls += ' ok'; mk = '<span class="mk" style="color:var(--good)">Correct</span>'; }
      else if (o.c) { cls += ' miss'; mk = '<span class="mk" style="color:var(--warn)">Missed</span>'; }
      else if (sel[i]) { cls += ' no'; mk = '<span class="mk" style="color:var(--bad)">Wrong</span>'; }
    } else if (sel[i]) cls += ' sel';
    return '<label class="' + cls + '"><input type="checkbox" data-act="pick" data-i="' + i + '"' + (sel[i] ? ' checked' : '') + (done ? ' disabled' : '') + '><span class="k">' + (i + 1) + '</span><span>' + esc(o.t) + '</span>' + mk + '</label>';
  }).join('');
}
function judge(opts, sel) {
  var ok = true, any = false, wrong = false;
  opts.forEach(function (o, i) { var s = !!sel[i]; if (s && o.c) any = true; if (s && !o.c) { wrong = true; ok = false; } if (!s && o.c) ok = false; });
  return ok ? 'r' : (any && !wrong ? 'p' : 'w');
}
function verdict(g) { return g === 'r' ? '<div class="verdict ok">Correct.</div>' : g === 'p' ? '<div class="verdict part">Partly right: you missed at least one correct option.</div>' : '<div class="verdict no">Not quite. The green and amber options are the book\'s answers.</div>'; }
function quizCheck() { var s = sess; s.last = judge(s.mc.opts, s.sel); s.step = 'done'; render(); }
function quizAdvance(g) { var s = sess; s.res.push({ id: s.ids[s.i], g: g }); grade(s.ids[s.i], g); s.i++; prepQ(); render(); window.scrollTo(0, 0); }
function quizDone() {
  var s = sess, r = s.res, ok = r.filter(function (x) { return x.g === 'r'; }).length, part = r.filter(function (x) { return x.g === 'p'; }).length;
  var miss = r.filter(function (x) { return x.g !== 'r'; }).map(function (x) { return x.id; });
  s.retry = miss;
  return '<div class="card"><div class="label">Quiz result</div><div class="num" style="margin-top:6px">' + ok + '<small> / ' + r.length + '</small></div><p class="muted" style="margin-top:6px">' + pct(ok, r.length) + '% fully right · ' + part + ' partly · ' + (r.length - ok - part) + ' missed</p>' +
    '<div class="actions">' + (miss.length ? '<button class="btn pri" data-act="retry">Retry the ' + miss.length + ' not fully right</button>' : '') + '<button class="btn" data-act="quitsess">Done</button></div></div>' +
    (miss.length ? '<div class="head section-gap"><h2>Go over these</h2></div>' + miss.map(function (id) { return qCard(BY[id]); }).join('') : '');
}
function emptySess(msg, back) { sess = null; return '<div class="card empty"><p>' + msg + '</p><div class="actions" style="justify-content:center"><a class="btn" href="' + back + '" style="flex:0 0 auto">Back</a></div></div>'; }

/* ---------------- test sheet ---------------- */
function startTest(n) {
  var ids = shuffle(SHEET).slice(0, n).map(function (q) { return q.id; });
  if (n >= SHEET.length) ids = SHEET.map(function (q) { return q.id; });
  var opts = {}; ids.forEach(function (id) { opts[id] = makeMC(BY[id]).opts; });
  sess = { view: 'test', kind: 'test', ids: ids, opts: opts, sel: {}, i: 0, start: Date.now(), done: false };
  go('#/test');
}
function vTest() {
  if (sess && sess.kind === 'test') return sess.done ? testResult() : testSession();
  var hist = S.tests.slice(-8).reverse();
  return '<div class="head"><div><h1>Test sheet</h1><p>The book ends with an 80-question test (pp.131–138) that has its own wrong options. Answer everything, then submit to see your score and every mistake.</p></div></div>' +
    '<div class="grid">' + tile('Full test', '80', 'Every test-sheet question in book order.', '<button class="btn pri" data-act="test" data-n="80">Start full test</button>') +
    tile('Short test', '25', '25 random test-sheet questions.', '<button class="btn" data-act="test" data-n="25">Start short test</button>') + '</div>' +
    '<div class="card" style="margin-top:14px"><h2>Your attempts</h2>' + (hist.length ? '<div class="tablewrap"><table><thead><tr><th>Date</th><th class="n">Questions</th><th class="n">Score</th><th class="n">Time</th></tr></thead><tbody>' +
      hist.map(function (t) { return '<tr><td>' + esc(t.date) + '</td><td class="n">' + t.total + '</td><td class="n">' + t.score + ' (' + pct(t.score, t.total) + '%)</td><td class="n">' + Math.round(t.secs / 60) + ' min</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<p class="muted small" style="margin-top:6px">No attempts yet.</p>') + '</div>';
}
function testSession() {
  var s = sess, id = s.ids[s.i], q = BY[id], n = s.ids.length, sel = s.sel[id] || {}, answered = Object.keys(s.sel).filter(function (k) { return Object.keys(s.sel[k]).some(function (j) { return s.sel[k][j]; }); }).length;
  var nc = q.c.length;
  return '<div class="sess-top"><button class="btn ghost sm" data-act="quitsess">← Abandon</button><span class="small muted">Question ' + (s.i + 1) + ' of ' + n + ' · ' + answered + ' answered</span></div><div class="track"><i style="width:' + pct(answered, n) + '%"></i></div>' +
    '<article class="q q-big"><div class="q-meta"><span>Test sheet · Q' + q.n + '</span></div><h2 class="q-text">' + esc(q.q) + '</h2>' + fig(q, true) + '<div class="label" style="margin-top:12px">Tick ' + nc + ' ' + (nc > 1 ? 'answers' : 'answer') + '</div>' + optsHTML(s.opts[id], sel, false) + '</article>' +
    '<div class="actions"><button class="btn" data-act="tprev"' + (s.i ? '' : ' disabled') + '>← Previous</button>' + (s.i + 1 < n ? '<button class="btn pri" data-act="tnext">Next <kbd>Enter</kbd></button>' : '') + '<button class="btn' + (s.i + 1 < n ? '' : ' pri') + '" data-act="tsubmit">Submit test</button></div>';
}
function testSubmit() {
  var s = sess, score = 0;
  s.ids.forEach(function (id) { var g = judge(s.opts[id], s.sel[id] || {}); s.sel[id] = s.sel[id] || {}; s.grade = s.grade || {}; s.grade[id] = g; if (g === 'r') score++; grade(id, g); });
  s.score = score; s.secs = Math.round((Date.now() - s.start) / 1000); s.done = true;
  S.tests.push({ date: today(), total: s.ids.length, score: score, secs: s.secs }); save(); render(); window.scrollTo(0, 0);
}
function testResult() {
  var s = sess, wrong = s.ids.filter(function (id) { return s.grade[id] !== 'r'; });
  return '<div class="card"><div class="label">Test result</div><div class="num" style="margin-top:6px">' + s.score + '<small> / ' + s.ids.length + '</small></div><p class="muted" style="margin-top:6px">' + pct(s.score, s.ids.length) + '% fully right · ' + Math.round(s.secs / 60) + ' min. A question only counts as right when every correct option is ticked and no wrong one.</p>' +
    '<div class="actions">' + (wrong.length ? '<button class="btn pri" data-act="testretry">Quiz me on the ' + wrong.length + ' I got wrong</button>' : '') + '<button class="btn" data-act="quitsess">Done</button></div></div>' +
    (wrong.length ? '<div class="head section-gap"><h2>Your mistakes</h2></div>' + wrong.map(function (id) { var q = BY[id]; return '<article class="q"><div class="q-meta">Test sheet · Q' + q.n + '</div><h3 class="q-text">' + esc(q.q) + '</h3>' + fig(q) + optsHTML(s.opts[id], s.sel[id], true) + '</article>'; }).join('') : '');
}

/* ---------------- signs gallery ---------------- */
function vSigns() {
  var list = PICS.filter(function (q) { return signLesson === 'all' || q.l === +signLesson; });
  var withPics = LNUMS.filter(function (l) { return PICS.some(function (q) { return q.l === l; }); });
  var dot = { mastered: 'var(--good)', learning: 'var(--yellow)', missed: 'var(--bad)' };
  return '<div class="head"><div><h1>Signs & pictures</h1><p>All ' + PICS.length + ' pictures from the book. Tap one to see its question and answer.</p></div></div>' +
    '<div class="toolbar"><label class="field" style="flex:0 1 340px">Lesson<select id="slesson"><option value="all">All lessons</option>' + withPics.map(function (l) { return '<option value="' + l + '"' + (String(l) === String(signLesson) ? ' selected' : '') + '>Lesson ' + l + ' · ' + esc(LESSONS[l].t) + '</option>'; }).join('') + '<option value="0"' + (signLesson === '0' ? ' selected' : '') + '>Test sheet</option></select></label>' +
    '<button class="btn sm" data-act="cards" data-deck="pics" style="align-self:flex-end">Flashcards for these ' + list.length + '</button></div>' +
    '<div class="gallery">' + list.map(function (q) { var st = status(q.id); return '<button data-act="open" data-id="' + q.id + '" aria-label="' + esc(q.q) + '"><img src="img/q' + q.id + '.jpg" alt="" loading="lazy">' + (dot[st] ? '<span class="dot" style="background:' + dot[st] + '"></span>' : '') + '</button>'; }).join('') + '</div>';
}

/* ---------------- progress ---------------- */
function vProgress() {
  var c = counts(CAT), rows = LNUMS.map(function (l) {
    var k = counts(CAT.filter(function (q) { return q.l === l; }));
    return '<tr><td><a href="#/learn/' + l + '" style="color:inherit;text-decoration:none" class="row">' + lnum(l) + ' ' + esc(LESSONS[l].t) + '</a></td><td class="n">' + k.total + '</td><td class="n">' + k.seen + '</td><td class="n">' + k.mastered + '</td><td class="n">' + k.missed + '</td><td style="min-width:110px">' + bar(k, true) + '</td></tr>';
  }).join('');
  var heat = Q.map(function (q) { var st = status(q.id); return '<button class="s-' + st + '" data-act="open" data-id="' + q.id + '" title="' + esc(ref(q)) + '" aria-label="' + esc(ref(q)) + ', ' + st + '"></button>'; }).join('');
  return '<div class="head"><div><h1>Progress</h1><p>Saved in this browser only. Download a backup to move it to another device.</p></div>' +
    '<div class="seg" role="group" aria-label="Theme">' + ['auto', 'light', 'dark'].map(function (t) { return '<button data-act="theme" data-t="' + t + '" aria-pressed="' + (S.theme === t) + '">' + t[0].toUpperCase() + t.slice(1) + '</button>'; }).join('') + '</div></div>' +
    '<div class="card"><div class="row spread"><div class="label">All ' + CAT.length + ' lesson questions</div><span class="small muted">' + pct(c.seen, c.total) + '% seen · ' + pct(c.mastered, c.total) + '% mastered</span></div><div style="margin-top:12px">' + bar(c) + '</div>' + legend(c) + '</div>' +
    '<div class="card"><h2>By lesson</h2><div class="tablewrap"><table><thead><tr><th>Lesson</th><th class="n">Qs</th><th class="n">Seen</th><th class="n">Mastered</th><th class="n">Missed</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    '<div class="card"><h2>Every question</h2><p class="small muted" style="margin-top:4px">One square per question in book order; the last 80 are the test sheet. Tap a square to open it.</p><div class="heat">' + heat + '</div></div>' +
    '<div class="card"><h2>Backup</h2><div class="actions"><button class="btn" data-act="export">Download backup</button><label class="btn" style="flex:1 1 140px">Restore from file<input type="file" id="importf" accept="application/json,.json" hidden></label><button class="btn bad" data-act="reset">' + (resetArmed ? 'Tap again to erase everything' : 'Reset progress') + '</button></div></div>';
}

/* ---------------- modal ---------------- */
function openQ(id) {
  var m = $('#modal');
  m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="Question"><div class="close"><button class="btn sm" data-act="close">Close <kbd>Esc</kbd></button></div>' + qCard(BY[id], { big: true }) + '</div>';
  m.hidden = false; $('button', m).focus();
}
function closeModal() { var m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

/* ---------------- events ---------------- */
document.addEventListener('click', function (e) {
  if (e.target.id === 'modal') { closeModal(); return; }
  var t = e.target.closest('[data-act]'); if (!t) return;
  var a = t.dataset.act;
  if (a === 'pick') return; // handled by change
  switch (a) {
    case 'cards': startCards(t.dataset.deck, t.dataset.deck === 'new' ? 15 : t.dataset.deck === 'due' ? 50 : 30); break;
    case 'cardsform': startCards($('#cdeck').value, +$('#ccount').value); break;
    case 'cardsend': sess = null; render(); break;
    case 'flip': flip(); break;
    case 'rate': rateCard(t.dataset.g); break;
    case 'quickquiz': startQuiz(quizIds('all', 10), '#/'); break;
    case 'quizlesson': startQuiz(quizIds('L' + t.dataset.l, 20)); break;
    case 'quizscope': startQuiz(quizIds(t.dataset.scope, 20)); break;
    case 'quizform': startQuiz(quizIds($('#qscope').value, +$('#qcount').value)); break;
    case 'qcheck': quizCheck(); break;
    case 'qnext': quizAdvance(sess.last); break;
    case 'qreveal': sess.step = 'rev'; render(); break;
    case 'qgrade': quizAdvance(t.dataset.g); break;
    case 'retry': startQuiz(sess.retry); break;
    case 'quitsess': sess = null; render(); window.scrollTo(0, 0); break;
    case 'test': startTest(+t.dataset.n); break;
    case 'tnext': sess.i++; render(); window.scrollTo(0, 0); break;
    case 'tprev': sess.i--; render(); window.scrollTo(0, 0); break;
    case 'tsubmit': {
      var left = sess.ids.filter(function (id) { var s = sess.sel[id]; return !s || !Object.keys(s).some(function (k) { return s[k]; }); }).length;
      if (left && t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = left + ' unanswered · tap again to submit'; break; }
      testSubmit(); break;
    }
    case 'testretry': { var w = sess.ids.filter(function (id) { return sess.grade[id] !== 'r'; }); startQuiz(w); break; }
    case 'hide': learnHide = t.dataset.v === '1'; $('#lbody').classList.toggle('hide-ans', learnHide); document.querySelectorAll('[data-act=hide]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); document.querySelectorAll('#lbody .q.show').forEach(function (q) { q.classList.remove('show'); }); break;
    case 'reveal1': t.closest('.q').classList.add('show'); break;
    case 'open': openQ(+t.dataset.id); break;
    case 'close': closeModal(); break;
    case 'theme': S.theme = t.dataset.t; save(); applyTheme(); render(); break;
    case 'export': {
      var blob = new Blob([JSON.stringify(S)], { type: 'application/json' }), u = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = u; link.download = 'buka-ya-matshwao-backup-' + today() + '.json'; document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
      break;
    }
    case 'reset':
      if (!resetArmed) { resetArmed = true; render(); setTimeout(function () { resetArmed = false; }, 5000); break; }
      resetArmed = false; S = { p: {}, log: {}, tests: [], exam: S.exam, theme: S.theme }; save(); render(); toast('Progress erased.'); break;
  }
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.id === 'examDate') { S.exam = t.value; save(); render(); }
  else if (t.id === 'slesson') { signLesson = t.value; render(); }
  else if (t.id === 'importf' && t.files[0]) {
    var rd = new FileReader();
    rd.onload = function () {
      try { var d = JSON.parse(rd.result); if (!d || typeof d.p !== 'object') throw 0; localStorage.setItem(KEY, JSON.stringify(d)); load(); applyTheme(); render(); toast('Progress restored.'); }
      catch (err) { toast('That file is not a backup from this app.'); }
    };
    rd.readAsText(t.files[0]);
  }
  else if (t.dataset.act === 'pick' && sess) {
    var i = t.dataset.i;
    if (sess.kind === 'quiz') sess.sel[i] = t.checked;
    else if (sess.kind === 'test') { var id = sess.ids[sess.i]; (sess.sel[id] = sess.sel[id] || {})[i] = t.checked; }
    t.closest('.opt').classList.toggle('sel', t.checked);
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !$('#modal').hidden) { closeModal(); return; }
  if (!sess || e.ctrlKey || e.metaKey || e.altKey) return;
  var tag = e.target.tagName;
  if (/INPUT|SELECT|TEXTAREA/.test(tag) && e.target.type !== 'checkbox') return;
  var k = e.key, s = sess;
  function toggle(n) { var box = document.querySelector('.opt input[data-i="' + n + '"]'); if (box && !box.disabled) { box.checked = !box.checked; box.dispatchEvent(new Event('change', { bubbles: true })); } }
  if (s.kind === 'cards' && s.i < s.ids.length) {
    if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!s.flip) flip(); else if (k === 'Enter') rateCard('r'); else flip(); }
    else if (s.flip && { '1': 'w', '2': 'r', '3': 'e' }[k]) rateCard({ '1': 'w', '2': 'r', '3': 'e' }[k]);
  } else if (s.kind === 'quiz' && s.i < s.ids.length) {
    if (s.mc) {
      if (k === 'Enter') { e.preventDefault(); s.step === 'done' ? quizAdvance(s.last) : quizCheck(); }
      else if (s.step !== 'done' && /^[1-9]$/.test(k)) toggle(+k - 1);
    } else if (s.step === 'ask' && (k === ' ' || k === 'Enter')) { e.preventDefault(); s.step = 'rev'; render(); }
    else if (s.step === 'rev' && { '1': 'r', '2': 'p', '3': 'w' }[k]) quizAdvance({ '1': 'r', '2': 'p', '3': 'w' }[k]);
  } else if (s.kind === 'test' && !s.done) {
    if (/^[1-9]$/.test(k)) toggle(+k - 1);
    else if ((k === 'Enter' || k === 'ArrowRight') && s.i + 1 < s.ids.length) { e.preventDefault(); s.i++; render(); }
    else if (k === 'ArrowLeft' && s.i > 0) { s.i--; render(); }
  }
});
window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });

function applyTheme() { var r = document.documentElement; if (S.theme === 'auto') delete r.dataset.theme; else r.dataset.theme = S.theme; }

/* ---------------- boot ---------------- */
load(); applyTheme();
if (!Q.length) { $('#view').innerHTML = '<p class="empty">The question data did not load. Reload the page.</p>'; return; }
render();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
