{
/* ============================================================
   SpeedRadio web: guest journey prototype (Sydney launch)
   Screens are the approved Figma frames (see FRAME refs).
   Prompt logic = RULES + evaluate(). Copy that; the rest is UI.
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CL = window.CLIPS;

const RULES = { heardSeconds:10, firstPromptAt:5, repeatEvery:4, appAfterSignin:3, appCooldownDays:3 };
// guest sign-in prompts land on clips 5, 9, 13, 17 … (5 = topics + sign-in, the rest = sign-in sheet)
const promptDue = n => n >= RULES.firstPromptAt && (n - RULES.firstPromptAt) % RULES.repeatEvery === 0;

/* Figma frame references shown in the inspector */
const FRAME = {
  welcome:'M11 · Welcome card, no sender · uL41… 268:58392 (Play button: V1 356:62295)',
  shared:'M1 · Welcome card with sender · uL41… 268:58374',
  returning:'M10 · Returning · uL41… 270:60595 (card variant)',
  feed:'M2 · First listen · uL41… 266:62513 (card 266:62553)',
  topics:'Clip 5 · M6 half sheet 269:58430 + Topic chip 42:2164 (jyvMEz…)',
  signin10:'Clips 9, 13, 17 … · M6 half sheet · uL41… 269:58430',
  nudge:'M4 · Guest bar · uL41… 269:58381',
  google:'W02 · Google account chooser · jyvMEz… 30:1518',
  handoff:'Section 25 · S10–S12 Chrome hand-off · uL41… 324:59720',
  age:'W04 · Age · jyvMEz… 30:6014', gender:'W06 · Gender · jyvMEz… 30:6650',
  otopics:'T7 · Topics, guest history order · jyvMEz… 54:6184',
  profile:'W09 · Profile (name asked here) · jyvMEz… 30:8092', setup:'W10 · Setting up · jyvMEz… 30:8435',
  oapp:'M9 · App card, inside onboarding · uL41… 270:58415',
  signedin:'M8 · Signed in toast · uL41… 270:58406', app:'M9 · Get the app card · uL41… 270:58415',
  menu:'Menu · Vishnu’s mock-up (4 Dec)', out:'M6 half sheet · Out of clips (new, M6 pattern)', cookie:'M1 · Cookie bar · uL41… 268:58385'
};

/* 36 backend topics in the T7 order (Topics / List 53:15162), icon files from Figma */
const TOPICS = [['Mindfulness','mindfulness',214],['Mental health & wellbeing','mental',305],['Self care','selfcare',188],['Positive vibes','positive',241],['Sports','sports',402],['Comedy','comedy',436],['Finance','finance',229],['Travel','travel',173],['Music','music',190],['Startups & business','startups',264],['Tech & gadgets','tech',207],['Culture','culture',248],['Life hacks & fun facts','lifehacks',233],['Relationships','relationships',331],['Parenting','parenting',122],['Work','work',139],['Celebrities','celebrities',358],["Men's health",'menshealth',117],["Women's health",'womenshealth',121],['Podcasts','podcasts',286],['Events','events',64],['Dating','dating',152],['Fashion','fashion',98],['Beauty','beauty',87],['Product reviews','reviews',76],['Influencers','influencers',143],['Space','space',112],['Airplanes','airplanes',58],['Architecture & design','architecture',61],['Art & literature','art',96],['Poetry','poetry',49],['Military & war','military',71],['Pranks','pranks',83],['Religion','religion',68],['Politics','politics',157],['Conspiracy theories','conspiracy',74]];
const TI = Object.fromEntries(TOPICS.map(t => [t[0], t]));
const TOPIC = {719:'Self care',3822:"Men's health",4840:'Positive vibes',5276:'Celebrities',7689:'Culture',8632:'Life hacks & fun facts',11010:'Politics',14098:'Mental health & wellbeing',14627:'Life hacks & fun facts',14713:'Mindfulness',14870:'Mindfulness'};
const DIRECT = [14713,719,4840,8632,5276,14098,7689,3822,14627,14870,11010];
const SENDER = 'Arjun';
const GOOGLE_NAME = 'Vishnu';

const fresh = () => ({entry:'direct', os:'ios', name:'', signedIn:false, heard:0, heardAfter:0, picks:[], ht:{}, shown:{}, appDone:false, cookie:false, pos:0, visits:1, demo:false, likes:0, followed:'', pool:0});
let S = fresh();
try { const s = JSON.parse(localStorage.getItem('sr-proto2') || 'null'); if (s) S = Object.assign(fresh(), s); } catch (e) {}
const save = () => { try { localStorage.setItem('sr-proto2', JSON.stringify(S)); } catch (e) {} paint(); };

let queue = [], cur = -1, counted = new Set(), started = false;
const A = new Audio(); A.preload = 'auto';

const PLAY = '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M5 3.5v13l11-6.5z" fill="#fff"/></svg>';
const PLAYK = '<svg width="34" height="34" viewBox="0 0 20 20"><path d="M5 3.5v13l11-6.5z" fill="#fff"/></svg>';
const LOGO = 'media/logo.svg';

/* ---------- captions: split cues into lyric lines that fit 2 lines at 32/40 ---------- */
const cueCache = {};
function cues(id) {
  if (cueCache[id]) return cueCache[id];
  const out = [];
  CL[id].vtt.split(/\n\n+/).forEach(b => {
    const m = b.match(/(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)\n([\s\S]+)/); if (!m) return;
    const t = (h, mi, s, ms) => +h * 3600 + +mi * 60 + +s + +ms / 1000;
    const a = t(m[1],m[2],m[3],m[4]), z = t(m[5],m[6],m[7],m[8]);
    const words = m[9].trim().split(/\s+/), chunks = []; let c = '';
    words.forEach(w => { if ((c + ' ' + w).trim().length > 30) { chunks.push(c.trim()); c = w; } else c += ' ' + w; });
    if (c.trim()) chunks.push(c.trim());
    const total = chunks.reduce((n, x) => n + x.length, 0); let acc = a;
    chunks.forEach(x => { const d = (z - a) * x.length / total; out.push({a:acc, b:acc + d, x}); acc += d; });
  });
  return cueCache[id] = out;
}

/* ---------- inspector ---------- */
const logEl = $('#log');
function log(ev, data) {
  const d = document.createElement('div'); const t = new Date();
  d.innerHTML = `<span>${String(t.getMinutes()).padStart(2,'0')}:${String(t.getSeconds()).padStart(2,'0')}</span> ${esc(ev)}${data ? ' <span>' + esc(JSON.stringify(data)) + '</span>' : ''}`;
  logEl.prepend(d);
}
function frame(k) { $('#fref').textContent = 'Figma: ' + FRAME[k]; }
function nextPrompt() {
  if (S.signedIn) return S.appDone ? 'App card shown (3-day cooldown)' : `App card after ${Math.max(0, RULES.appAfterSignin - S.heardAfter)} more clip(s)`;
  if (!S.shown.p5) return `Topics + sign-in sheet at clip ${RULES.firstPromptAt} (${Math.max(0, RULES.firstPromptAt - S.heard)} to go)`;
  let n = S.heard + 1; while (!promptDue(n)) n++;
  return `Sign-in sheet at clip ${n}`;
}
function paint() {
  $('#st').innerHTML = [['Entry', {direct:'Direct / QR', shared:'Shared link', insta:'Instagram in-app'}[S.entry]], ['Signed in', S.signedIn ? `Yes · ${S.name}` : 'No (guest)'],
    ['Clips heard', S.signedIn ? `${S.heard} as guest · ${S.heardAfter} since sign-in` : S.heard], ['Topics', S.picks.length ? S.picks.join(', ') : '—'], ['Hearts', S.likes], ['Visit', S.visits]]
    .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  $('#next').textContent = 'Next: ' + nextPrompt();
  $$('[data-entry]').forEach(b => b.setAttribute('aria-pressed', b.dataset.entry === S.entry));
  $$('[data-os]').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === S.os));
  $$('[data-thr]').forEach(b => b.setAttribute('aria-pressed', (+b.dataset.thr === 3) === S.demo));
  $$('[data-pool]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pool === (S.pool || 0)));
  $('#hdrR').innerHTML = S.signedIn
    ? `<button class="hpill red" id="hdrCta"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Get the app</button>`
    : `<button class="hpill" id="hdrCta">Sign in</button>`;
  $('#hdrCta').onclick = () => S.signedIn ? openApp('header') : startSignin('header');
}

/* ---------- feed ---------- */
const feed = $('#feed');
function buildQueue() {
  let ids = DIRECT.slice();
  if (S.picks.length) ids.sort((a, b) => (S.picks.includes(TOPIC[b]) ? 1 : 0) - (S.picks.includes(TOPIC[a]) ? 1 : 0));
  queue = [];
  if (S.entry === 'shared') queue.push({id:5276, shared:true});
  // pool = how many clips the backend curated for this guest (0 = no limit). When it runs out, the feed ends on an end card.
  if (!S.signedIn && S.pool) { ids.filter(id => !(S.entry === 'shared' && id === 5276)).slice(0, S.pool).forEach(id => queue.push({id})); queue.push({end:true}); return; }
  for (let r = 0; r < 4; r++) ids.forEach(id => { if (!(S.entry === 'shared' && r === 0 && id === 5276)) queue.push({id}); });
}
/* after sign-in, the end card is replaced by an unlimited feed */
function extendFeed() {
  const at = queue.findIndex(q => q.end); if (at < 0) return;
  const old = $(`.slot[data-i="${at}"]`, feed); if (old) { io.unobserve(old); old.remove(); }
  queue.splice(at);
  for (let r = 0; r < 3; r++) DIRECT.forEach(id => queue.push({id}));
  for (let i = at; i < queue.length; i++) { const t = document.createElement('div'); t.innerHTML = cardHTML(queue[i], i); const n = t.firstElementChild; feed.appendChild(n); io.observe(n); primeCaps(i); }
  log('feed_extended', {from:at, clips:queue.length - at});
}
function endCardHTML(i) {
  return `<div class="slot" data-i="${i}"><article class="card endc" aria-label="No more clips">
    <img class="elogo" src="${LOGO}" alt=""><h2>You’re all caught up</h2><p>You’ve heard every clip we picked for you. Sign in for fresh clips every day.</p>
    <button class="gbtn" data-signin="end_card"><b>G</b>Continue with Google</button><button class="tbtn" data-replay>Listen again from the start</button>
  </article></div>`;
}
function cardHTML(q, i) {
  if (q.end) return endCardHTML(i);
  const c = CL[q.id];
  return `<div class="slot" data-i="${i}"><article class="card" aria-label="${esc(c.title)}">
    <div class="c-head"><div class="c-tt"><h2>${esc(c.title)}</h2><div class="tags">${c.tags.map(esc).join('  ')}</div></div><button class="c-more" aria-label="More"><img src="media/fig/more.svg" alt=""></button></div>
    <div class="c-body">
      <div class="lyr"><div class="caps"><img class="ai" src="media/audio-indicator.gif" alt=""><div class="win"><p class="l2"></p><p class="l1"></p><p class="l0"></p></div></div>
        <div class="creator"><i></i><span><b>by</b> ${esc(c.creator)}</span></div></div>
      <div class="acts"><button class="hrt" data-like aria-label="Like"><img src="media/fig/heart.svg" alt=""><span>${(1.2 + i * .3).toFixed(1)}K</span></button>
        <button data-cmt aria-label="Responses"><img src="media/fig/response.svg" alt=""><span>${60 + i * 13}</span></button>
        <button data-share aria-label="Share on WhatsApp"><img src="media/fig/whatsapp.svg" alt=""><span>${20 + i * 9}</span></button></div>
    </div>
    <div class="player"><div class="trk"><i></i></div><button class="spd" data-spd>1x</button></div>
    <div class="station"><div class="si"><b>${esc(c.station)}</b><span>${esc(c.stationDesc)}</span></div>
      <button class="fol" data-fol aria-label="Follow ${esc(c.station)}"><img class="st" src="${c.img}" alt=""><span class="badge"><img src="media/fig/follow.svg" alt=""></span></button></div>
    <div class="tap" data-tap></div><button class="pbtn" data-tap aria-label="Play">${PLAYK}</button><div class="dim"></div>
  </article></div>`;
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(+e.target.dataset.i); }), {root:feed, threshold:.6});
function renderFeed() {
  buildQueue(); counted = new Set(); cur = -1;
  feed.innerHTML = queue.map(cardHTML).join('');
  $$('.slot', feed).forEach(s => io.observe(s));
  queue.forEach((q, i) => primeCaps(i));
}
function primeCaps(i) { const card = cardAt(i); if (!card || queue[i].end) return; const cs = cues(queue[i].id); $('.l0', card).textContent = cs[0] ? cs[0].x : ''; $('.l1', card).textContent = ''; $('.l2', card).textContent = ''; }
const cardAt = i => $(`.slot[data-i="${i}"] .card`, feed);
function setActive(i) {
  if (i === cur) return;
  const prev = cur; cur = i; S.pos = i; save();
  if (prev >= 0 && cardAt(prev)) cardAt(prev).classList.remove('paused');
  if (queue[i] && queue[i].end) { A.pause(); if (started) outOfClips(); return; }
  if (!started) return;
  play(); evaluate();
}
function play() {
  const q = queue[cur]; if (!q || q.end) return;
  const src = `media/${q.id}.mp3`;
  if (!A.src.endsWith(src)) { A.src = src; A.currentTime = 0; }
  A.play().catch(() => { started = false; showWelcome(); });
  cardAt(cur) && cardAt(cur).classList.remove('paused');
  log('clip_play', {clip:q.id, index:cur});
}
A.addEventListener('timeupdate', () => {
  const q = queue[cur]; if (!q || q.end) return; const c = CL[q.id], card = cardAt(cur); if (!card) return;
  $('.trk i', card).style.width = (A.currentTime / (A.duration || c.dur) * 100) + '%';
  const cs = cues(q.id); let k = -1; for (let j = 0; j < cs.length; j++) if (A.currentTime >= cs[j].a) k = j;
  const l0 = $('.l0', card);
  if (k >= 0 && l0.dataset.k != k) {
    l0.dataset.k = k; l0.style.opacity = 0;
    setTimeout(() => { l0.textContent = cs[k].x; $('.l1', card).textContent = k > 0 ? cs[k - 1].x : ''; $('.l2', card).textContent = k > 1 ? cs[k - 2].x : ''; l0.style.opacity = 1; }, 120);
  }
  const need = Math.min(S.demo ? 3 : RULES.heardSeconds, (A.duration || c.dur) - 1.5);
  if (!counted.has(cur) && A.currentTime >= need) {
    counted.add(cur);
    if (q.shared) return log('clip_heard', {clip:q.id, counted:false, reason:'shared entry clip'});
    if (S.signedIn) S.heardAfter++; else S.heard++;
    const t = TOPIC[q.id]; S.ht[t] = (S.ht[t] || 0) + 1; save();
    log('clip_heard', {clip:q.id, guest_count:S.heard, after_signin:S.heardAfter});
  }
});
A.addEventListener('ended', () => { const n = $(`.slot[data-i="${cur + 1}"]`, feed); n && n.scrollIntoView({behavior:'smooth'}); });

/* ---------- PROMPT ENGINE ---------- */
function evaluate() {
  if (sheetOn || $('#onb').classList.contains('on') || $('#drawer').classList.contains('on')) return;
  if (S.signedIn) { if (S.heardAfter >= RULES.appAfterSignin && !S.appDone) openApp('auto_after_3'); return; }
  if (S.heard < RULES.firstPromptAt) return;
  if (!S.shown.p5) return openTopics();
  // latest due milestone (5, 9, 13 …) not yet shown
  const m = S.heard - ((S.heard - RULES.firstPromptAt) % RULES.repeatEvery);
  if (m > RULES.firstPromptAt && !S.shown['p' + m]) return openSignin(m);
}

/* ---------- welcome card (M1 / M11 / returning) ---------- */
function showWelcome() {
  const w = $('#wc'), first = queue[0], c = CL[(queue[cur < 0 ? 0 : cur] || first).id];
  const dur = `0:${String(Math.round(c.dur) % 60).padStart(2,'0')}`.replace('0:0', '0:0');
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
  const back = S.visits > 1 && (S.signedIn || S.heard > 0);
  let html;
  if (back) {
    frame('returning');
    html = `<img class="lg" src="${LOGO}" alt=""><h3>Welcome back${S.signedIn ? ', ' + esc(S.name) : ''}</h3>
      <p class="b">${S.signedIn ? 'Your feed is ready. Pick up where you left off.' : `You’ve heard ${S.heard} clips. Pick up where you left off.`}</p>
      <div class="vring"><button class="vplay" id="wPlay"><span>${PLAY} Continue</span></button></div>
      ${S.signedIn ? '' : '<button class="lnk" data-signin="welcome">Already have an account? <u>Sign in</u></button>'}`;
  } else if (first.shared) {
    frame('shared');
    html = `<div class="av">${SENDER[0]}</div><h3>${SENDER} sent you this</h3><p class="q">${esc(c.title)}</p><p class="m">${esc(c.creator)} · ${esc(c.station)} · ${mmss(c.dur)}</p>
      <div class="vring"><button class="vplay" id="wPlay"><span>${PLAY} Play</span></button></div><button class="lnk" tabindex="-1">No account needed to listen</button>`;
  } else {
    frame('welcome');
    html = `<img class="lg" src="${LOGO}" alt=""><h3>Spoken clips. Under a minute.</h3>
      <p class="b">Short audio clips from real people and Stations.</p>
      <div class="vring"><button class="vplay" id="wPlay"><span>${PLAY} Play this clip</span></button></div>
      <button class="lnk" data-signin="welcome">Already have an account? <u>Sign in</u></button>`;
  }
  w.innerHTML = html; w.classList.remove('gone');
  const ci = cur < 0 ? 0 : cur; cardAt(ci) && cardAt(ci).classList.add('dimmed');
  $('#wPlay').onclick = () => {
    w.classList.add('gone'); $$('.card.dimmed').forEach(x => x.classList.remove('dimmed'));
    started = true; if (cur < 0) cur = 0; log('first_play_tap', {variant: back ? 'returning' : first.shared ? 'shared' : 'direct'}); frame('feed'); play();
  };
}

/* ---------- sheets ---------- */
let sheetOn = false, sheetKind = '';
const sheet = $('#sheet'), scrim = $('#scrim');
function openSheet(kind, html) {
  sheetOn = true; sheetKind = kind;
  sheet.innerHTML = `<div class="hd"></div>${html}`;
  sheet.classList.add('on'); scrim.classList.add('on');
  log('prompt_shown', {type:kind, guest_count:S.heard});
}
function closeSheet(via) { if (!sheetOn) return; sheet.classList.remove('on'); scrim.classList.remove('on'); if (via) log('prompt_dismissed', {type:sheetKind, via}); sheetOn = false; frame(S.signedIn ? 'feed' : 'feed'); }
scrim.onclick = () => closeSheet('tap_outside');
const stillPlaying = () => { const q = queue[cur]; return q ? `<button class="sp" id="spT"><img src="media/fig/note.svg" alt=""><span>Next clip playing · ${esc(CL[q.id].title)}</span></button>` : ''; };
const heardSorted = () => Object.entries(S.ht).sort((a, b) => b[1] - a[1]);
const tile = (name, sub, on, h) => { const t = TI[name]; return `<button class="tchip" data-topic="${esc(name)}" aria-pressed="${on}"><span class="ti"><img src="media/fig/topics/${t[1]}.svg" alt=""></span><span class="tl">${esc(name)}<small class="${h ? 'h' : ''}">${sub}</small></span></button>`; };

function openTopics() {
  S.shown.p5 = 1; frame('topics');
  const heard = heardSorted();
  if (!S.picks.length) S.picks = heard.slice(0, 4).map(x => x[0]);
  save();
  const hn = heard.map(x => x[0]);
  openSheet('signin_topics_at_5', `${stillPlaying()}<h4>You’ve heard 5 clips.<br>Here’s what you’re into.</h4><p class="sub">Pick more and we’ll tune your feed to them.</p>
    <div class="tgrid">${heard.map(([t, n]) => tile(t, `You heard ${n} · ${TI[t][2]} clips`, S.picks.includes(t), 1)).join('')}${TOPICS.filter(t => !hn.includes(t[0])).map(t => tile(t[0], `${t[2]} clips`, S.picks.includes(t[0]))).join('')}</div>
    <div class="selc"><span id="selN"></span><span id="selC"></span></div>
    <button class="gbtn" data-signin="signin_topics_at_5"><b>G</b>Continue with Google</button><button class="tbtn" id="keep">Keep listening with these</button>`);
  const upd = () => { $('#selN').textContent = `${S.picks.length} picked`; $('#selC').textContent = `${S.picks.reduce((a, t) => a + TI[t][2], 0).toLocaleString()} clips in your mix`; };
  upd();
  $$('.tchip', sheet).forEach(ch => ch.onclick = () => { const t = ch.dataset.topic, on = S.picks.includes(t); S.picks = on ? S.picks.filter(x => x !== t) : [...S.picks, t]; ch.setAttribute('aria-pressed', !on); upd(); save(); });
  $('#keep').onclick = () => { closeSheet('keep_listening'); log('topics_saved_on_device', {topics:S.picks}); retune(); };
}
function retune() {
  if (!S.picks.length) return;
  const ahead = queue.slice(cur + 1).sort((a, b) => (S.picks.includes(TOPIC[b.id]) ? 1 : 0) - (S.picks.includes(TOPIC[a.id]) ? 1 : 0));
  queue = queue.slice(0, cur + 1).concat(ahead);
  $$('.slot', feed).forEach(s => { const i = +s.dataset.i; if (i > cur) { io.unobserve(s); const t = document.createElement('div'); t.innerHTML = cardHTML(queue[i], i); const n = t.firstElementChild; s.replaceWith(n); io.observe(n); primeCaps(i); } });
}
/* guest ran out of curated clips: last prompt, can't be skipped into more clips */
function outOfClips() {
  if (S.signedIn) return;
  if (sheetOn) closeSheet();
  frame('out');
  setTimeout(() => {
    openSheet('out_of_clips', `<div class="appic" style="width:56px;height:56px;border-radius:14px"><img src="${LOGO}" alt="" style="width:34px"></div>
      <h4>That’s all for now</h4><p class="sub">You’ve heard every clip we picked for you. Sign in and we’ll keep them coming.</p>
      <div class="bens">
        <div class="ben"><span class="ic"><img src="media/fig/spark.svg" alt=""></span>Fresh clips every day, picked for you</div>
        <div class="ben"><span class="ic"><img src="media/fig/follow.svg" alt=""></span>Follow the creators and Stations you like</div>
        <div class="ben"><span class="ic"><img src="media/fig/heart-red.svg" alt=""></span>Save every clip you like</div>
      </div>
      <button class="gbtn" data-signin="out_of_clips"><b>G</b>Continue with Google</button><button class="tbtn" data-replay>Listen again from the start</button>`);
  }, sheetOn ? 380 : 0);
}
function replay() { closeSheet('replay'); log('replay_from_start'); const f = $('.slot[data-i="0"]', feed); f && f.scrollIntoView({behavior:'smooth'}); }
document.addEventListener('click', e => { if (e.target.closest('[data-replay]')) replay(); });
function openSignin(m) {
  S.shown['p' + m] = 1; save(); frame('signin10');
  const q = queue[cur] || {id:719}, st = S.followed || CL[q.id].station;
  openSheet('signin_at_' + m, `${stillPlaying()}<h4>You’ve heard ${m} clips.<br>Keep the ones you like.</h4>
    <div class="bens">
      <div class="ben"><span class="ic"><img src="media/fig/follow.svg" alt=""></span>Follow the creators you like</div>
      <div class="ben"><span class="lt">${esc(st[0])}</span>Follow Stations for their newest clips</div>
      <div class="ben"><span class="ic"><img src="media/fig/heart-red.svg" alt=""></span>Save every clip you like</div>
    </div>
    <button class="gbtn" data-signin="signin_at_${m}"><b>G</b>Continue with Google</button><button class="tbtn" id="later">Not now</button>`);
  $('#later').onclick = () => closeSheet('not_now');
}
let nT;
function nudge(m) {
  frame('nudge'); const g = $('#gbar');
  g.innerHTML = `<span>${m} clips as a guest</span><button data-signin="nudge_${m}">Save them →</button>`;
  g.classList.add('on'); log('prompt_shown', {type:'nudge_' + m});
  clearTimeout(nT); nT = setTimeout(() => g.classList.remove('on'), 9000);
}

/* ---------- sign-in ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-signin]'); if (b && b.closest('.screen')) startSignin(b.dataset.signin); });
function startSignin(source) {
  $('#gbar').classList.remove('on'); closeDrawer();
  if (sheetOn) { sheet.classList.remove('on'); sheetOn = false; }
  log('signin_start', {source, entry:S.entry});
  if (S.entry === 'insta') return handoff(source);
  frame('google');
  openSheet('google_signin', `<h4>Continue with Google</h4><p class="sub">Real build: Google’s account chooser opens here (Figma W02). Audio keeps playing underneath.</p>
    <div class="bens"><div class="ben"><span class="lt">${GOOGLE_NAME[0]}</span>${GOOGLE_NAME} R · vishnu@example.com</div></div>
    <button class="gbtn" id="gOk"><b>G</b>Simulate: choose this account</button><button class="tbtn" id="gNo">Simulate: cancel</button>`);
  $('#gOk').onclick = () => signedIn(source);
  $('#gNo').onclick = () => closeSheet('google_cancel');
}
function handoff(source) {
  frame('handoff'); const and = S.os === 'android';
  openSheet('inapp_handoff', `<h4>Sign in with Google in ${and ? 'Chrome' : 'Safari'}</h4><p class="sub">Instagram’s browser blocks Google sign-in. Your ${S.heard} clips and topics come with you.</p>
    ${and ? '' : `<div class="bens"><div class="ben"><span class="lt">1</span>Tap ••• at the top right</div><div class="ben"><span class="lt">2</span>Choose “Open in external browser”</div><div class="ben"><span class="lt">3</span>Tap Continue with Google there</div></div>`}
    <button class="rbtn" id="hGo">${and ? 'Open in Chrome' : 'Copy link'}</button><button class="tbtn" id="hNo">Keep listening here</button>`);
  $('#hGo').onclick = () => { log('inapp_handoff_tap', {os:S.os, source}); S.entry = 'direct'; save(); closeSheet(); setTimeout(() => startSignin(source + '_after_handoff'), 500); };
  $('#hNo').onclick = () => closeSheet('handoff_skip');
}
function signedIn(source) {
  closeSheet(); S.signedIn = true; S.heardAfter = 0; S.appDone = false; S.name = GOOGLE_NAME; save(); extendFeed();
  log('signin_success', {source, carried_clips:S.heard, topics:S.picks, hearts:S.likes});
  onboarding();
}

/* ---------- onboarding W04 → W06 → T7 → W09 → W10 → app ---------- */
function onboarding(startStep) {
  const o = $('#onb'); let step = startStep || 0;
  const ans = {age:'25–34 years', gender:''};
  const heard = heardSorted().map(x => x[0]);
  const pick = new Set(S.picks.length ? S.picks : heard.slice(0, 4));
  const order = [...new Set([...heard, ...TOPICS.map(t => t[0])])];
  const head = n => `<div class="ohd"><button id="oBack" aria-label="Back"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></button><div class="dash">${[0,1,2,3,4,5].map(k => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const opts = (list, val) => list.map(x => `<button class="opt" data-v="${esc(x)}" aria-pressed="${x === val}">${esc(x)}<i></i></button>`).join('');
  const draw = () => {
    if (step === 0) { frame('age'); o.innerHTML = `${head(1)}<h5>How old are you?</h5><p class="os">This helps us shape your feed.</p><div class="obody">${opts(['Below 16','16–24 years','25–34 years','35–44 years','45+ years'], ans.age)}<div class="warn"><b>Enter your real age.</b> SpeedRadio is for ages 16+, as required by Australian law and EU rules that protect minors online. Giving a false age breaks our Terms. We may ask you to verify your age, and under-16 accounts will be removed.</div></div><button class="onext" id="oN">Next</button>`; }
    if (step === 1) { frame('gender'); o.innerHTML = `${head(2)}<h5>What’s your gender?</h5><p class="os">This helps us personalise your feed.</p><div class="obody">${opts(['Male','Female','Non-binary','Prefer not to say'], ans.gender)}</div><button class="onext" id="oN" ${ans.gender ? '' : 'disabled'}>Next</button>`; }
    if (step === 2) { frame('otopics'); o.innerHTML = `${head(3)}<h5>What do you want to hear?</h5><p class="os">Select at least 5 to start your feed. We kept what you listened to.</p><label class="tsearch"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="tq" placeholder="Search 36 topics" aria-label="Search topics"></label><div class="obody"><div class="tgrid" style="max-height:none">${order.map(t => tile(t, `${TI[t][2]} clips`, pick.has(t), 0)).join('')}</div></div><button class="onext" id="oN"></button>`; }
    if (step === 3) { frame('profile'); o.innerHTML = `${head(5)}<h5>Complete your profile</h5><p class="os">Your name and username are ready. You can change them anytime.</p><div class="obody"><div class="oava"></div>
      <div class="fld"><label for="oName">Name</label><div class="in"><input id="oName" value="${esc(S.name)}" maxlength="30" autocomplete="given-name"></div><div class="cnt" id="oCnt">${S.name.length}/30</div></div>
      <div class="fld"><label for="oUser">Username</label><div class="in"><input id="oUser" value="${esc(S.name.toLowerCase())}.r" maxlength="30"></div></div>
      <div class="fld"><div class="hint">We’ll greet you with this name: “Welcome back, ${esc(S.name)}”.</div></div></div><button class="onext" id="oN">Next</button>`; }
    if (step === 4) { frame('setup'); o.innerHTML = `${head(6)}<div class="setup"><b>SETTING THINGS UP</b><span>Tuning your feed to your taste</span><img src="${LOGO}" alt=""></div>`; setTimeout(() => { step = 5; draw(); }, 1500); }
    if (step === 5) { frame('oapp'); o.innerHTML = `${head(6)}<div class="obody" style="display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding-top:10px">
      <div class="appic"><img src="${LOGO}" alt=""></div><h4 style="margin:0;font:700 24px/1.15 Inter">SpeedRadio is on your phone too</h4>
      <div class="rows" style="align-self:stretch;display:flex;flex-direction:column;gap:14px;text-align:left;padding:4px 8px">${appRows()}</div>
      <button class="rbtn" id="oGet">Get the app</button><small style="font:400 12.5px Inter;color:#8f8f8f">Your topics and ${S.heard} clips are already in it</small></div>
      <button class="tbtn" id="oN" style="align-self:center">Continue on the web</button>`;
      $('#oGet').onclick = () => storeClick('onboarding'); }
    const n = $('#oN'), back = $('#oBack');
    if (back) back.onclick = () => { if (step > 0 && step !== 4) { step = step === 5 ? 3 : step - 1; draw(); } };
    $$('.opt', o).forEach(b => b.onclick = () => { $$('.opt', o).forEach(x => x.setAttribute('aria-pressed', x === b)); if (step === 0) ans.age = b.dataset.v; else { ans.gender = b.dataset.v; n.disabled = false; } });
    const lbl = () => { if (step === 2) { n.disabled = pick.size < 5; n.textContent = pick.size < 5 ? `Pick ${5 - pick.size} more` : `Next · ${pick.size} topics`; } };
    $$('.tchip', o).forEach(c => c.onclick = () => { const t = c.dataset.topic; pick.has(t) ? pick.delete(t) : pick.add(t); c.setAttribute('aria-pressed', pick.has(t)); lbl(); });
    lbl();
    const tq = $('#tq'); if (tq) tq.oninput = () => { const v = tq.value.trim().toLowerCase(); $$('.tchip', o).forEach(c => c.style.display = !v || c.dataset.topic.toLowerCase().includes(v) ? '' : 'none'); };
    const nm = $('#oName'); if (nm) nm.oninput = () => $('#oCnt').textContent = `${nm.value.length}/30`;
    if (n) n.onclick = () => {
      if (step === 0 && ans.age === 'Below 16') return ageBlock(o);
      if (step === 2) { S.picks = [...pick]; log('onboarding_topics', {topics:S.picks}); }
      if (step === 3) { S.name = ($('#oName').value.trim() || S.name).slice(0, 30); log('onboarding_profile', {name_from_google:S.name === GOOGLE_NAME}); }
      if (step === 5) { o.classList.remove('on'); save(); finishOnboarding(); return; }
      step++; save(); draw();
    };
  };
  o.classList.add('on'); draw(); log('onboarding_start');
}
/* W04 · Below 16 tapped Next → blocked (age rule, AU law + EU minors rules) */
function ageBlock(o) {
  log('onboarding_age_blocked', {age:'below_16'});
  const m = document.createElement('div'); m.className = 'omodal'; m.setAttribute('role', 'alertdialog'); m.setAttribute('aria-labelledby', 'abT');
  m.innerHTML = `<div class="obox"><span class="oico">!</span><h6 id="abT">You need to be 16 or older</h6>
    <p>SpeedRadio isn’t available for anyone under 16, as required by Australian law and EU rules that protect minors online. You can’t continue with this account.</p>
    <button class="onext" id="abOk">OK</button><button class="tbtn" id="abBack">Change my answer</button></div>`;
  o.appendChild(m);
  const close = () => m.remove();
  m.querySelector('#abOk').onclick = close; m.querySelector('#abBack').onclick = close;
  m.querySelector('#abOk').focus();
}
function finishOnboarding() {
  log('onboarding_done'); retune(); frame('signedin');
  toastCard(`You’re in, ${S.name}`, 'Your likes and follows are saved. Keep listening.', true);
}
let tT;
function toastCard(t, s, ok) { const el = $('#tcard'); el.innerHTML = `${ok ? '<span class="ok"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.5 7.2l2.3 2.3 4.7-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg></span>' : ''}<div class="tx"><b>${esc(t)}</b><span>${esc(s)}</span></div><button class="x" aria-label="Dismiss">×</button>`; el.classList.add('on'); $('.x', el).onclick = () => el.classList.remove('on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 4000); }

/* ---------- app card M9 ---------- */
function appRows() {
  const ic = {phone:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/></svg>', car:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M5 16h14v-4l-2-5H7l-2 5zM5 16v2M19 16v2"/><circle cx="8" cy="13.5" r=".8" fill="#fff"/><circle cx="16" cy="13.5" r=".8" fill="#fff"/></svg>', bell:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg>'};
  return `<div class="row">${ic.phone}Keep listening with the screen off</div><div class="row">${ic.car}In the car with CarPlay and Android Auto</div><div class="row">${ic.bell}New clips from creators and Stations you follow</div>`;
}
function openApp(source) {
  S.appDone = true; save(); frame('app');
  const f = $('#fcard');
  f.innerHTML = `<div class="appic"><img src="${LOGO}" alt=""></div><h4>Welcome to SpeedRadio</h4><p class="asub">It’s even better in the app.</p><div class="rows">${appRows()}</div>
    <button class="rbtn" id="aGet">Get the app</button><small>Free on iPhone and Android. You stay signed in.</small><button class="tbtn" id="aNo">Not now · keep listening here</button>`;
  f.classList.add('on'); log('prompt_shown', {type:'app_card', source});
  $('#aGet').onclick = () => storeClick(source);
  $('#aNo').onclick = () => { f.classList.remove('on'); log('prompt_dismissed', {type:'app_card'}); frame('feed'); };
}
function storeClick(source) {
  const store = S.os === 'ios' ? 'app_store' : 'google_play';
  log('store_click', {store, source, url:`/app?clip=${(queue[cur] || {}).id}`});
  toastCard(S.os === 'ios' ? 'Opening the App Store' : 'Opening Google Play', 'speedradio.com/app picks the store for this phone, then opens this clip', false);
}

/* ---------- card interactions ---------- */
feed.addEventListener('click', e => {
  const card = e.target.closest('.card'); if (!card) return;
  const like = e.target.closest('[data-like]');
  if (like) { const on = !like.classList.contains('on'); like.classList.toggle('on', on); like.querySelector('img').src = on ? 'media/fig/heart-red.svg' : 'media/fig/heart.svg'; S.likes += on ? 1 : -1; save(); return; }
  const fol = e.target.closest('[data-fol]');
  if (fol) { const on = !fol.classList.contains('on'); fol.classList.toggle('on', on); S.followed = on ? CL[queue[+card.parentNode.dataset.i].id].station : ''; save(); return; }
  if (e.target.closest('[data-share]')) return log('share_tap');
  const sp = e.target.closest('[data-spd]'); if (sp) { const r = {"1x":1.25,"1.25x":1.5,"1.5x":2,"2x":1}[sp.textContent]; A.playbackRate = r; sp.textContent = r + 'x'; return; }
  if (e.target.closest('[data-tap]') && started) { if (A.paused) { A.play(); card.classList.remove('paused'); } else { A.pause(); card.classList.add('paused'); } }
});
sheet.addEventListener('click', e => { if (e.target.closest('#spT')) { A.paused ? A.play() : A.pause(); } });

/* ---------- cookie (M1 cookie bar) ---------- */
function cookie() { $('#cookie').classList.toggle('gone', S.cookie); }
$$('#cookie button').forEach(b => b.onclick = () => { if (b.dataset.ck === 'more') return cookieMore(); S.cookie = true; save(); cookie(); log('cookie_choice', {choice:'accept_all'}); });
/* More → cookie settings. Essential is always on; Analytics and Marketing start off. */
function cookieMore() {
  const pref = {analytics:false, marketing:false};
  const row = (k, t, d, lock) => `<div class="ckrow"><div><b>${t}</b><span>${d}</span></div><button class="tg" role="switch" aria-label="${t}" aria-checked="${lock ? 'true' : 'false'}" ${lock ? 'disabled' : `data-k="${k}"`}></button></div>`;
  openSheet('cookie_settings', `<h4>Cookie settings</h4><p class="sub">Choose what SpeedRadio can use. You can change this any time in Terms and Policies.</p>
    ${row('essential', 'Essential', 'Keeps SpeedRadio working: sign-in, playback and your settings. Always on.', true)}
    ${row('analytics', 'Analytics', 'Shows us which clips and screens work, so we can improve them.')}
    ${row('marketing', 'Marketing', 'Measures our ads on other sites, like Instagram.')}
    <div class="ckbtns"><button class="ck0" id="ckReject">Reject all</button><button class="ck1" id="ckSave">Save choices</button></div>`);
  $$('.tg[data-k]', sheet).forEach(t => t.onclick = () => { pref[t.dataset.k] = !pref[t.dataset.k]; t.setAttribute('aria-checked', pref[t.dataset.k]); });
  const done = choice => { S.cookie = true; save(); cookie(); closeSheet(); log('cookie_choice', {choice, ...pref}); };
  $('#ckReject').onclick = () => { pref.analytics = pref.marketing = false; done('reject_all'); };
  $('#ckSave').onclick = () => done('custom');
}
/* ---------- drawer ---------- */
function openDrawer() { frame('menu'); $('#mcta').innerHTML = S.signedIn ? '<button class="rbtn" id="mApp">Get the app</button>' : '<button class="gbtn" data-signin="menu"><b>G</b>Continue with Google</button>'; const m = $('#mApp'); if (m) m.onclick = () => { closeDrawer(); openApp('menu'); }; $('#drawer').classList.add('on'); scrim.classList.add('on'); }
function closeDrawer() { $('#drawer').classList.remove('on'); if (!sheetOn) scrim.classList.remove('on'); }
$('#ham').onclick = openDrawer; $('#dClose').onclick = closeDrawer;
scrim.addEventListener('click', closeDrawer);

/* ---------- inspector controls ---------- */
function hideAll() { closeSheet(); closeDrawer(); $('#onb').classList.remove('on'); $('#fcard').classList.remove('on'); $('#gbar').classList.remove('on'); $('#tcard').classList.remove('on'); }
function resetAll(entry) {
  hideAll(); A.pause(); A.removeAttribute('src'); started = false;
  const os = S.os, demo = S.demo, pool = S.pool; S = fresh(); S.entry = entry || 'direct'; S.os = os; S.demo = demo; S.pool = pool; save();
  renderFeed(); cookie(); showWelcome(); log('reset', {entry:S.entry});
}
function ensurePlaying() { $('#wc').classList.add('gone'); $$('.card.dimmed').forEach(x => x.classList.remove('dimmed')); if (!started) { started = true; if (cur < 0) cur = 0; play(); } }
function seed(n) { S.ht = {}; S.picks = []; ['Mindfulness','Mindfulness','Self care','Positive vibes','Mental health & wellbeing','Life hacks & fun facts','Celebrities','Culture','Mindfulness','Politics'].slice(0, n).forEach(t => S.ht[t] = (S.ht[t] || 0) + 1); }
const GO = {
  welcome() { resetAll(S.entry); },
  j5() { hideAll(); ensurePlaying(); S.signedIn = false; S.heard = 5; S.shown = {}; seed(5); save(); evaluate(); },
  j9() { hideAll(); ensurePlaying(); S.signedIn = false; S.heard = 9; S.shown = {p5:1}; seed(9); if (!S.picks.length) S.picks = ['Mindfulness','Self care','Positive vibes','Mental health & wellbeing']; S.likes = Math.max(S.likes, 2); save(); evaluate(); },
  j13() { hideAll(); ensurePlaying(); S.signedIn = false; S.heard = 13; S.shown = {p5:1, p9:1}; seed(10); if (!S.picks.length) S.picks = ['Mindfulness','Self care','Positive vibes','Mental health & wellbeing']; save(); evaluate(); },
  sign() { hideAll(); ensurePlaying(); if (!S.heard) { S.heard = 10; seed(10); } startSignin('demo'); },
  onb() { hideAll(); ensurePlaying(); if (!S.heard) { S.heard = 10; seed(10); } S.signedIn = true; S.name = GOOGLE_NAME; save(); onboarding(); },
  app() { hideAll(); ensurePlaying(); if (!S.signedIn) { S.signedIn = true; S.name = GOOGLE_NAME; } S.heardAfter = 3; S.appDone = false; save(); evaluate(); },
  ret() { hideAll(); A.pause(); started = false; if (!S.heard) { S.heard = 7; seed(7); } S.visits++; save(); renderFeed(); showWelcome(); log('return_visit', {visit:S.visits, signed_in:S.signedIn}); },
  insta() { resetAll('insta'); },
  cookie() { S.cookie = false; save(); cookie(); frame('cookie'); },
  menu() { openDrawer(); },
  station() { ensurePlaying(); const s = $('.station', cardAt(cur)); s && s.animate([{boxShadow:'inset 0 0 0 2px #EA1C25'},{boxShadow:'inset 0 0 0 0 transparent'}], {duration:1400, iterations:2}); },
  reset() { resetAll('direct'); },
  out() { hideAll(); S.pool = 10; S.signedIn = false; S.heard = 10; S.shown = {p5:1, p9:1}; seed(10); save(); renderFeed(); ensurePlaying(); setTimeout(() => { const e = $('.slot:last-child', feed); e && e.scrollIntoView(); }, 300); }
};
$$('[data-entry]').forEach(b => b.onclick = () => resetAll(b.dataset.entry));
$$('[data-os]').forEach(b => b.onclick = () => { S.os = b.dataset.os; save(); });
$$('[data-thr]').forEach(b => b.onclick = () => { S.demo = +b.dataset.thr === 3; save(); });
$$('[data-pool]').forEach(b => b.onclick = () => { S.pool = +b.dataset.pool; save(); hideAll(); A.pause(); started = false; renderFeed(); showWelcome(); });
$$('[data-j]').forEach(b => b.onclick = () => GO[b.dataset.j]());
$('#demoBtn').onclick = () => $('.inspector').classList.toggle('on');

/* fit the 390×844 screen on small phones */
function fit() {
  const sc = $('.screen'), dv = $('.device');
  if (innerWidth <= 760) { const k = Math.min(innerWidth / 390, (innerHeight - 52) / 844); sc.style.transform = `scale(${k})`; dv.style.zoom = ''; }
  else { sc.style.transform = ''; const k = Math.min(1, (innerHeight - 84) / 864); dv.style.zoom = k < 1 ? k : ''; }
}
addEventListener('resize', fit); fit();

/* ---------- router ---------- */
const VIEWS = ['prototype', 'fixes', 'rules', 'emails', 'seo'];
function route() {
  const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : 'prototype';
  $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  $$('.tabs a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v !== 'prototype') A.pause();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; location.hash = 'prototype'; setTimeout(() => GO[g.dataset.go](), 120); });
$$('.copy').forEach(b => b.onclick = () => navigator.clipboard.writeText($('#' + b.dataset.c).innerText).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1400); }).catch(() => { b.textContent = 'Select and copy'; }));

/* ---------- boot ---------- */
if (S.heard || S.signedIn) S.visits++;
renderFeed(); cookie(); paint(); showWelcome(); route();
log('page_view', {entry:S.entry, visit:S.visits});

/* popup scrim: on whenever the welcome card or the app card is showing */
(() => {
  const ps = $('#pscrim'), wc = $('#wc'), fc = $('#fcard');
  const sync = () => ps.classList.toggle('on', !wc.classList.contains('gone') || fc.classList.contains('on'));
  new MutationObserver(sync).observe(wc, {attributes:true, attributeFilter:['class']});
  new MutationObserver(sync).observe(fc, {attributes:true, attributeFilter:['class']});
  ps.onclick = () => { if (fc.classList.contains('on')) $('#aNo')?.click(); };
  sync();
})();
}
