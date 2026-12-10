/* ============================================================
   SpeedRadio · welcome modal options (preview)
   - One virtual clock drives every sequence and every CSS/WAAPI animation,
     so Pause and 0.25×–2× work on all directions.
   - Pressing the CTA starts the real clip immediately (inside the tap),
     then the modal artwork transitions into the feed card.
   - Cookie bar only appears after Play or dismiss. Neither counts as consent.
   ============================================================ */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CL = window.CLIPS;
const stage = $('#stage'), frame = $('#frame'), host = $('#host'), scrim = $('#scrim'), cookieEl = $('#cookie'), card = $('#card');
const PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
const PLAYR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#EA1C25"><path d="M7 4.5v15l13-7.5z"/></svg>';
const PLAYW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M7 4.5v15l13-7.5z"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mmss = d => { const s = Math.round(d); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const st = id => `../media/st${id}.jpg`;

/* ---------- deterministic randomness (same artwork every load) ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bars = (n, base = 1.3) => Array.from({length:n}, () => `<i style="--d:${(base * (.75 + rnd() * .6)).toFixed(2)}s;--dl:-${(rnd() * 2).toFixed(2)}s"></i>`).join('');

/* ---------- clock: speed + pause for sequences and animations ---------- */
const clock = {t:0, rate:1, paused:false, q:[], gen:0, last:performance.now()};
const after = (ms, fn) => { const g = clock.gen; clock.q.push({at:clock.t + ms, fn, g}); };
function tick(now) {
  const dt = Math.min(100, now - clock.last); clock.last = now;
  if (!clock.paused) {
    clock.t += dt * clock.rate;
    const due = clock.q.filter(e => e.at <= clock.t); clock.q = clock.q.filter(e => e.at > clock.t);
    due.forEach(e => { if (e.g === clock.gen) e.fn(); });
  }
  for (const a of stage.getAnimations({subtree:true})) {
    if (a.playbackRate !== clock.rate) a.updatePlaybackRate ? a.updatePlaybackRate(clock.rate) : (a.playbackRate = clock.rate);
    if (clock.paused && a.playState === 'running') a.pause();
    else if (!clock.paused && a.playState === 'paused') a.play();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
/* ---------- brand textures generated once: starburst outlines + crumpled paper ---------- */
function burstPath(R = 50, r = 27, n = 12, s0 = 5) { let sd = s0; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rad = i % 2 ? r * (.85 + rr() * .3) : R * (.82 + rr() * .3); pts.push(`${(Math.cos(a) * rad).toFixed(1)},${(Math.sin(a) * rad).toFixed(1)}`); }
  return 'M' + pts.join('L') + 'Z'; }
const svgUrl = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
stage.style.setProperty('--crumple', svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='c' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.011' numOctaves='5' seed='8'/><feDiffuseLighting lighting-color='#fff' surfaceScale='9' diffuseConstant='1.15'><feDistantLight azimuth='225' elevation='34'/></feDiffuseLighting></filter><rect width='400' height='400' filter='url(#c)'/></svg>`));
const torn = (sd, j = 1.4) => { const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const P = [];
  for (let x = 0; x <= 100; x += 6) P.push(`${x}% ${(rr() * j).toFixed(1)}%`); for (let y = 6; y <= 100; y += 8) P.push(`${(100 - rr() * j).toFixed(1)}% ${y}%`);
  for (let x = 100; x >= 0; x -= 6) P.push(`${x}% ${(100 - rr() * j).toFixed(1)}%`); for (let y = 94; y > 0; y -= 8) P.push(`${(rr() * j).toFixed(1)}% ${y}%`);
  return `clip-path:polygon(${P.join(',')})`; };
const rmOn = () => stage.classList.contains('rm') || (matchMedia('(prefers-reduced-motion: reduce)').matches && !stage.classList.contains('motion'));
const stageScale = () => stage.getBoundingClientRect().width / stage.offsetWidth || 1;

/* fly one element onto another (shared-element transition) */
function flyTo(el, target, {dur = 520, fit = 'contain', fade = false, scale} = {}) {
  if (!el || !target) return Promise.resolve();
  const k = stageScale(), a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / k, dy = (b.top + b.height / 2 - (a.top + a.height / 2)) / k;
  const s = scale ?? (fit === 'cover' ? Math.max(b.width / a.width, b.height / a.height) : Math.min(b.width / a.width, b.height / a.height));
  return el.animate([{transform:'translate(0,0) scale(1)', opacity:1}, {transform:`translate(${dx}px,${dy}px) scale(${s})`, opacity:fade ? 0 : 1}],
    {duration:dur, easing:'cubic-bezier(.65,0,.25,1)', fill:'forwards', composite:'add'}).finished.catch(() => {});
}
const anim = (el, kf, o) => el ? el.animate(kf, {fill:'forwards', easing:'cubic-bezier(.6,0,.3,1)', ...o}).finished.catch(() => {}) : Promise.resolve();

/* ---------- sound effects: only after a tap, only if switched on ---------- */
let snd = false, actx = null;
function sfx(type) {
  if (!snd) return;
  actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume();
  const t = actx.currentTime, g = actx.createGain(); g.connect(actx.destination);
  if (type === 'impact') {
    const o = actx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .32);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .4); o.connect(g); o.start(t); o.stop(t + .42);
  } else if (type === 'tap') {
    const o = actx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(440, t + .06);
    g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g); o.start(t); o.stop(t + .1);
  } else if (type === 'whoosh') {
    const b = actx.createBuffer(1, actx.sampleRate * .45, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = actx.createBufferSource(); s.buffer = b; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3200, t + .4); g.gain.setValueAtTime(.35, t);
    s.connect(f); f.connect(g); s.start(t);
  }
}

/* ---------- the feed card behind the modal (real clip, real captions) ---------- */
const A = new Audio(); A.preload = 'auto';
let cueList = [], cardId = 14713;
const parseVtt = v => v.split(/\n\n+/).map(b => { const m = b.match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->.*\n([\s\S]+)/); return m ? {a:+m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000, x:m[5].replace(/\n/g, ' ').trim()} : null; }).filter(Boolean);
function loadCard(id) {
  cardId = id; const c = CL[id]; cueList = parseVtt(c.vtt);
  card.innerHTML = `<div class="c-head"><div class="c-tt"><h2>${esc(c.title)}</h2><div class="tags">${c.tags.map(esc).join('  ')}</div></div><button class="c-more" aria-label="More"><img src="../media/fig/more.svg" alt=""></button></div>
    <div class="c-body"><div class="lyr"><div class="caps"><img class="ai" src="../media/audio-indicator.gif" alt=""><div class="win"><p class="l2"></p><p class="l1"></p><p class="l0">${esc(cueList[0] ? cueList[0].x : '')}</p></div></div>
      <div class="creator"><i></i><span><b>by</b> ${esc(c.creator)}</span></div></div>
      <div class="acts"><div><img src="../media/fig/heart.svg" alt="">1.2K</div><div><img src="../media/fig/response.svg" alt="">60</div><div><img src="../media/fig/whatsapp.svg" alt="">20</div></div></div>
    <div class="player"><div class="trk"><i></i></div><button class="spd">1x</button></div>
    <div class="station"><div class="si"><b>${esc(c.station)}</b><span>${esc(c.stationDesc)}</span></div><img class="sti" src="${st(id)}" alt=""></div>
    <div class="tapz"></div><button class="pbtn" aria-label="Play">${PLAY.replace('18', '34').replace('18', '34').replace('currentColor', '#fff')}</button>`;
  if (!A.src.endsWith(`/${id}.mp3`)) A.src = `../media/${id}.mp3`;
  A.currentTime = 0; card.classList.add('paused'); card.classList.remove('playing');
  $('.pbtn', card).onclick = () => playCard(); $('.tapz', card).onclick = () => A.paused ? playCard() : (A.pause(), card.classList.add('paused'));
}
function playCard() { A.play().catch(() => {}); card.classList.remove('paused'); card.classList.add('playing'); }
A.addEventListener('timeupdate', () => {
  const tr = $('.trk i', card); if (tr) tr.style.width = (A.currentTime / (A.duration || CL[cardId].dur) * 100) + '%';
  let k = -1; for (let j = 0; j < cueList.length; j++) if (A.currentTime >= cueList[j].a) k = j;
  const l0 = $('.l0', card); if (!l0 || k < 0 || l0.dataset.k == k) return;
  l0.dataset.k = k; l0.style.opacity = 0;
  setTimeout(() => { l0.textContent = cueList[k].x; $('.l1', card).textContent = k > 0 ? cueList[k - 1].x : ''; $('.l2', card).textContent = k > 1 ? cueList[k - 2].x : ''; l0.style.opacity = 1; }, 120);
});
A.addEventListener('ended', () => card.classList.add('paused'));

/* ---------- real content used by the directions (caption lines from live clips) ---------- */
const LINES = [
  {id:14713, x:'My journaling practice is I DM with my soul every morning.'},
  {id:8632, x:'Sound directors love using vegetables to create horror movie noises.'},
  {id:14627, x:'The tragedy of the commons is where you have a commons…'},
  {id:719, x:'It’s truly empty calories.'},
  {id:3822, x:'It feels really good and it works both my upper and lower abs.'}
];
const meta = id => `${esc(CL[id].station)} · ${mmss(CL[id].dur)}`;
const ctaRed = (label = 'Play this clip') => `<button class="vplay cta ctaIn">${PLAY}<span>${label}</span></button>`;
const signIn = '<button class="lnk">Already have an account? <u>Sign in</u></button>';
const X = '<button class="x" aria-label="Close">×</button>';

/* ---------- the seven directions ---------- */
const V = [
{ id:'orig', tag:'Live', name:'Original', line:'What speedradio.com shows today.',
  why:'<p><b>Today’s modal.</b> Clear and quick, but static. It says what SpeedRadio is without showing it.</p>',
  html:() => `<div class="m-orig"><img class="lg" src="logo.png" alt=""><h3>Spoken clips. Under a minute.</h3><p>Short audio clips from real people and Stations.</p>${ctaRed()}${signIn}</div>` },

{ id:'d1', tag:'D1', name:'Live voices', line:'The burst talks; real caption lines type in.',
  why:'<p><b>Show, don’t tell.</b> The logo pulses like a speaker while real lines from live clips appear word by word, with the creator and Station. Without any sound it already reads as “real people talking”.</p><p><b>Extends to:</b> ads and stories (rotating real quotes), email headers.</p>',
  html:() => `<div class="m-d1">${X}<div class="d1-spk"><span class="rip"></span><span class="rip"></span><span class="rip"></span><img class="burst" src="logo.png" alt=""></div>
    <div class="d1-live"><i></i>Real voices on SpeedRadio</div><div class="d1-tick" aria-live="polite"></div>
    <h3>Spoken clips. Under a minute.</h3><p class="sub">Short audio clips from real people and Stations.</p>${ctaRed()}${signIn}</div>`,
  enter(h) {
    const box = $('.d1-tick', h); let i = 0;
    const show = () => {
      const L = LINES[i % LINES.length], c = CL[L.id]; const old = $('.d1-sl:not(.gone)', box); if (old) { old.classList.add('gone'); setTimeout(() => old.remove(), 600); }
      const words = L.x.split(' ');
      const sl = document.createElement('div'); sl.className = 'd1-sl';
      sl.innerHTML = `<p class="d1-ln">“${words.map((w, k) => `<span style="animation-delay:${(k * .075).toFixed(3)}s">${esc(w)}</span>`).join(' ')}”</p>
        <div class="d1-who" style="animation-delay:${(words.length * .075 + .1).toFixed(2)}s"><img src="${st(L.id)}" alt=""><div><b>${esc(c.creator)}</b><small>${meta(L.id)}</small></div><span class="wv">${bars(9, 1.1)}</span></div>`;
      box.appendChild(sl); i++;
      if (!rmOn()) after(3900, show);
    };
    show();
  },
  exit(h) { return Promise.all([flyTo($('.burst', h), $('.ai', card), {dur:560}), anim($('.m-d1', h), [{opacity:1}, {opacity:0, transform:'scale(.96)'}], {duration:480, delay:120})]); } },

{ id:'d2', tag:'D2', name:'Email-style kinetic', line:'Comic bubble, words slam in, like our emails.',
  why:'<p><b>Our campaign look, live.</b> Same colour wash, halftone and comic bubble as the lifecycle emails. The tagline slams in word by word, so the first visit feels like the brand people saw in their inbox or an ad.</p><p><b>Extends to:</b> every email, social posts, App Store art.</p>',
  html:() => `<div class="m-d2 shake">${X}<div class="d2-art">
      <div class="d2-bw"><div class="d2-sh"></div><div class="d2-bub"><span class="d2-w" style="animation-delay:.35s">Spoken.</span><span class="d2-w" style="animation-delay:.68s">Clips.</span><span class="d2-w r" style="animation-delay:1.0s">Under a minute.</span>
        <svg class="d2-tail" viewBox="0 0 52 38"><path d="M2 0 L48 36 L30 0 Z" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/><rect x="0" y="-6" width="34" height="8" fill="#fff"/></svg></div></div>
      <img class="d2-burst" src="logo.png" alt="">
      <svg class="d2-spark" style="right:6px;top:0;animation-delay:1.3s" viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill="#FFD23C"/></svg>
      <svg class="d2-spark" style="left:30px;bottom:6px;width:14px;height:14px;animation-delay:1.7s" viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill="#FFD23C"/></svg>
      <svg class="d2-spark" style="right:30px;bottom:0;width:12px;height:12px;animation-delay:2.1s" viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill="#fff"/></svg>
    </div><p class="sub">Short audio clips from real people and Stations.</p>
    <button class="wcta cta ctaIn">${PLAY}<span>Play this clip</span></button>${signIn}</div>`,
  exit(h) { return Promise.all([flyTo($('.d2-bw', h), $('.win', card), {dur:560, fade:true}), anim($('.m-d2', h), [{opacity:1}, {opacity:0}], {duration:420, delay:160})]); } },

{ id:'d3', tag:'D3', name:'Clip deck preview', line:'Real clip cards fan out and auto-swipe.',
  why:'<p><b>Preview the product.</b> A small deck of real clips swipes on its own, so people see what the feed is (title, Station, duration) before they tap. Play opens the clip that’s on top.</p><p><b>Extends to:</b> App Store screenshots, carousel ads.</p>',
  deck:[14713, 8632, 3822, 14627, 719],
  html() { return `<div class="m-d3">${X}<div class="d3-chip">${PLAYW.replace('#fff', '#bdbdbd')} Swipe through real voices</div>
    <div class="d3-deck">${this.deck.map((id, k) => `<div class="d3-c p${Math.min(k, 3)} deal" data-id="${id}" style="animation-delay:${(.08 + (3 - Math.min(k, 3)) * .09).toFixed(2)}s"><img src="${st(id)}" alt="">
      <div class="top"><span>${esc(CL[id].station)}</span><em>${mmss(CL[id].dur)}</em></div><div class="bot"><b>${esc(CL[id].title)}</b><small>by ${esc(CL[id].creator)}</small><span class="wv">${bars(14, 1.1)}</span></div></div>`).join('')}
      <div class="d3-hand"><svg width="18" height="18" viewBox="0 0 24 24" fill="#111"><path d="M12 4l6 7h-4v9h-4v-9H6z"/></svg></div></div>
    <h3>Spoken clips. Under a minute.</h3><p class="sub">Short audio clips from real people and Stations.</p>${ctaRed()}${signIn}</div>`; },
  enter(h) {
    if (rmOn()) return;
    const cycle = () => {
      const cs = $$('.d3-c', h); const top = cs.find(c => c.classList.contains('p0')); if (!top) return;
      top.classList.remove('deal'); top.classList.add('away');
      setTimeout(() => { const deck = $('.d3-deck', h); if (!deck) return; top.classList.remove('away'); top.style.transition = 'none'; deck.insertBefore(top, deck.firstChild); restack(h); requestAnimationFrame(() => top.style.transition = ''); }, 520);
      const order = cs.filter(c => c !== top); order.forEach((c, k) => { c.className = `d3-c p${Math.min(k, 3)}`; });
      after(2700, cycle);
    };
    after(2400, cycle);
  },
  clip: h => +($('.d3-c.p0', h) || {dataset:{id:14713}}).dataset.id,
  exit(h) { const top = $('.d3-c.p0', h); return Promise.all([flyTo(top, card, {dur:560, fit:'contain'}), anim($('.m-d3', h), [{opacity:1}, {opacity:0}], {duration:420, delay:200})]); } },

{ id:'d4', tag:'D4', name:'3-beat explainer', line:'Story-style: voices, under a minute, swipe.',
  why:'<p><b>Teach the model in 8 seconds.</b> Three story beats auto-advance: real voices → under a minute → swipe for the next. Tap left or right to skip. Play is always there.</p><p><b>Extends to:</b> Instagram story ads, onboarding.</p>',
  html:() => `<div class="m-d4">${X}<div class="d4-bars"><span class="on"><i></i></span><span><i></i></span><span><i></i></span></div>
    <div class="d4-stage"><button class="d4-tap l" aria-label="Previous"></button><button class="d4-tap r" aria-label="Next"></button>
      <div class="d4-beat on"><div class="vis"><div class="d4-voices"><div class="d4-av"><img src="${st(3822)}" alt=""></div><span class="wv">${bars(7)}</span><div class="d4-av"><img src="${st(14713)}" alt=""></div><span class="wv">${bars(7)}</span><div class="d4-av"><img src="${st(8632)}" alt=""></div></div>
        <div class="d4-names">rosetti · sagegadget · pixelpirate7</div></div><h3>Real people. Real voices.</h3><p>Creators and Stations sharing stories, ideas and takes.</p></div>
      <div class="d4-beat"><div class="vis"><div class="d4-timer"><svg viewBox="0 0 150 150"><circle class="tr" cx="75" cy="75" r="65"/><circle class="ta" cx="75" cy="75" r="65"/></svg><b></b><small>OF 1:00</small></div></div><h3>Every clip, under a minute.</h3><p>Get the point, then the next one.</p></div>
      <div class="d4-beat"><div class="vis"><div class="d4-ph"><div class="mc" style="background-image:url(${st(14713)})"></div><div class="mc" style="background-image:url(${st(8632)})"></div><span class="fg"></span></div></div><h3>Swipe up for more.</h3><p>A new voice with every swipe. No sign-up to start.</p></div>
    </div>${ctaRed()}${signIn}</div>`,
  enter(h) {
    let b = 0; const beats = $$('.d4-beat', h), bs = $$('.d4-bars span', h); const BEAT = 2800;
    const go = n => { b = Math.max(0, Math.min(2, n)); beats.forEach((e, k) => { e.classList.toggle('on', k === b); e.classList.toggle('prev', k < b); });
      bs.forEach((e, k) => { e.className = k < b ? 'done' : k === b ? 'on' : ''; const i = e.firstElementChild; i.style.animation = 'none'; i.offsetWidth; i.style.animation = ''; });
      if (b === 2) setTimeout(() => bs[2].className = 'done', BEAT); };
    let token = 0; const auto = () => { const t = ++token; after(BEAT, () => { if (t === token && b < 2) { go(b + 1); auto(); } }); };
    $('.d4-tap.l', h).onclick = () => { go(b - 1); auto(); }; $('.d4-tap.r', h).onclick = () => { go(b + 1); auto(); };
    h.style.setProperty('--beat', BEAT + 'ms');
    if (!rmOn()) auto();
  } },

{ id:'d5', tag:'D5', name:'The 60-Second Universe', line:'A giant 60 becomes a speaking waveform.',
  why:'<p><b>Own the minute.</b> A huge “60” lands with a speaker pulse, real Station art, quotes and durations spin out from behind it, and the ring turns into a talking waveform. The orbit takes exactly 60 seconds to go round once.</p><p><b>Headline:</b> “A little time. A lot to hear.” Play contracts the waveform into the player.</p><p><b>Extends to:</b> a campaign system: the 60 works on billboards, App Store art, video bumpers and email headers.</p>',
  clip:() => 14713, copy:'a',
  html() {
    seed = 11;
    const W = Array.from({length:72}, (_, i) => `<span class="b" style="--a:${i * 5}deg"><i style="--h:${(5 + rnd() * 8).toFixed(1)}cqi;--d:${(.9 + rnd() * .8).toFixed(2)}s;--dl:-${(rnd() * 2).toFixed(2)}s;--bi:${(1.1 + i * .006).toFixed(3)}s"></i></span>`).join('');
    const SP = `<svg class="d5-sp" viewBox="0 0 36 28"><path d="M3 3h30v16H15l-7 7v-7H3z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
    const items = [
      {a:326, r:45, e:.42, z:9, h:`<div class="d5-disc" style="--z:9px"><img src="${st(3822)}" alt=""></div>`},
      {a:0, r:41, e:.62, h:`<span class="d5-cap rot"><span>“I DM with my soul every morning.”<small>${meta(14713)}</small></span><span>“It’s truly empty calories.”<small>${meta(719)}</small></span><span>“The commons gets destroyed.”<small>${meta(14627)}</small></span></span>`},
      {a:36, r:45, e:.5, z:7, h:`<div class="d5-disc" style="--z:7px"><img src="${st(8632)}" alt=""></div>`},
      {a:68, r:40, e:.9, h:`<span class="d5-dur">0:38</span>`},
      {a:102, r:42, e:.75, h:`<span class="d5-tag">#personalgrowth</span>`},
      {a:142, r:45, e:.55, z:11, h:`<div class="d5-disc" style="--z:11px"><img src="${st(14713)}" alt=""></div>`},
      {a:184, r:41, e:1.0, h:`<span class="d5-cap">“Sound directors love using vegetables…”<small>${meta(8632)}</small></span>`},
      {a:226, r:45, e:.45, z:8, h:`<div class="d5-disc" style="--z:8px"><img src="${st(719)}" alt=""></div>`},
      {a:258, r:40, e:.95, h:`<span class="d5-dur">0:12</span>`},
      {a:292, r:42, e:.8, h:`<span class="d5-tag">#science</span>`}
    ].map(o => { const rad = (o.a - 90) * Math.PI / 180, x = 50 + Math.cos(rad) * o.r, y = 50 + Math.sin(rad) * o.r;
      return `<div class="d5-it" style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--e:${o.e}s;--fx:${(50 - x).toFixed(1)}cqi;--fy:${(50 - y).toFixed(1)}cqi"><div class="in"><div class="cr">${o.h}</div></div></div>`; }).join('');
    return `<div class="m-d5">${X}<div class="grid"></div><div class="ht"></div>
      <div class="d5-brand"><img src="logo.png" alt="">SpeedRadio</div>
      <div class="d5-uni"><div class="d5-sq"><span class="d5-pulse"></span><span class="d5-pulse p2"></span><span class="d5-ring"></span>
        <div class="d5-orbit">${items}</div><div class="d5-wave">${W}</div><div class="d5-60"><b>60</b></div></div></div>
      <div class="d5-copy">${this.copy === 'b'
        ? `<h3 class="d5-h"><span class="ln"><span>Spoken clips.</span></span><span class="ln"><span>Under a minute.</span></span></h3><p class="d5-sub">Short audio clips from real people and Stations.</p>`
        : `<h3 class="d5-h"><span class="ln"><span>A little time.</span></span><span class="ln"><span>A lot to hear.</span></span></h3><p class="d5-tl">Spoken clips. Under a minute.</p>`}
        <button class="d5-cta cta ctaIn"><span class="pi">${PLAYR}</span>Press play</button>${signIn}</div>
      <div class="grain"></div></div>`;
  },
  enter(h) {
    const m = $('.m-d5', h);
    const par = (x, y) => { m.style.setProperty('--px', x.toFixed(2)); m.style.setProperty('--py', y.toFixed(2)); };
    m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); par((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
    const ori = e => { if (e.gamma != null && h.isConnected) par(Math.max(-1, Math.min(1, e.gamma / 25)), Math.max(-1, Math.min(1, (e.beta - 40) / 25))); };
    window.addEventListener('deviceorientation', ori); h._cleanup = () => window.removeEventListener('deviceorientation', ori);
    if (rmOn()) return;
    /* countdown 60 → 0: one tick a second, the burst flashes every 5 s, and 0 becomes the spirited logo */
    const sq = $('.d5-sq', h), num = $('.d5-60 b', h), wbars = $$('.d5-wave .b', h); let n = 60;
    const flash = () => { const fl = document.createElement('img'); fl.className = 'd5-flash'; fl.src = 'logo.png'; fl.alt = ''; sq.appendChild(fl); num.classList.add('dim'); after(800, () => { fl.remove(); num.classList.remove('dim'); }); };
    const step = () => {
      if (!h.isConnected) return; n--;
      const off = Math.round((60 - n) / 60 * wbars.length); wbars.forEach((b, k) => b.classList.toggle('off', k < off));
      if (n === 0) { num.style.visibility = 'hidden'; wbars.forEach(b => { b.classList.remove('off'); b.classList.add('hot'); });
        const f = document.createElement('div'); f.className = 'd5-fin'; f.innerHTML = '<span class="rays"></span><img src="logo.png" alt="SpeedRadio">'; sq.appendChild(f); sfx('impact'); return; }
      num.textContent = n; num.classList.remove('tk'); void num.offsetWidth; num.classList.add('tk');
      if (this.flashes !== false && n % 5 === 0) flash();
      after(1000, step);
    };
    if (this.flashes !== false) after(2300, flash); after(3200, step);
  },
  exit(h) {
    const k = stageScale();
    const outs = $$('.d5-it', h).map(it => { const r = it.getBoundingClientRect(), c = $('.d5-sq', h).getBoundingClientRect();
      const dx = (r.left + r.width / 2 - (c.left + c.width / 2)) / k, dy = (r.top + r.height / 2 - (c.top + c.height / 2)) / k;
      return anim(it, [{transform:'translate(0,0)', opacity:1}, {transform:`translate(${dx * 1.6}px,${dy * 1.6}px)`, opacity:0}], {duration:460, composite:'add', easing:'cubic-bezier(.5,0,.75,0)'}); });
    return Promise.all([...outs,
      anim($('.d5-fin', h), [{opacity:1}, {opacity:0, transform:'scale(1.8)'}], {duration:420}),
      anim($('.d5-60 b', h), [{transform:'scale(1)', opacity:1}, {transform:'scale(2.6)', opacity:0}], {duration:480, composite:'add'}),
      flyTo($('.d5-wave', h), $('.ai', card), {dur:600}),
      anim($('.d5-copy', h), [{opacity:1}, {opacity:0, transform:'translateY(20px)'}], {duration:300}),
      anim($('.m-d5', h), [{background:'#0a0a0a'}, {background:'rgba(10,10,10,0)', boxShadow:'none'}], {duration:520, delay:120})]);
  } },

{ id:'d6', tag:'D6', name:'The conversation has already started', line:'A real exchange unfolds on a red collage.',
  why:'<p><b>Walk into a conversation.</b> Two voices from a real clip (Heavy Days Real Talk) trade a question and an answer in comic bubbles, then other real quotes, topics and durations pile into a red editorial collage. It makes people curious, like they’ve just missed something.</p><p><b>Headline:</b> “The world is talking. Hear what it has to say.” Start listening plays that same clip, and the answer bubble moves into the captions.</p><p><b>Extends to:</b> social and out-of-home campaigns, Talkback promos once Talkback content is available.</p>',
  clip:() => 14098,
  html() {
    seed = 23;
    const q = 'You want to know what the diagnosis of narcissistic personality disorder is.'.split(' ');
    const a = 'So it is a stable, persistent pattern of personality functioning…'.split(' ');
    const words = (ws, e) => ws.map((w, k) => `<span style="animation-delay:${(e + .18 + k * .045).toFixed(3)}s">${esc(w)}</span>`).join(' ');
    return `<div class="m-d6">${X}<div class="ht"></div>
      <div class="d6-col">
        <div class="d6-paper" style="left:28cqw;right:2cqw;top:2cqh;height:30cqh;--r:-2.5deg;--r0:-8deg;--e:.05s"></div>
        <div class="d6-paper" style="left:2cqw;right:30cqw;top:35cqh;height:28cqh;--r:2deg;--r0:6deg;--e:.55s;background:#111"></div>
        <div class="d6-spk a talkA" style="--e:.05s"><div class="face"><img src="${st(14098)}" alt=""><span class="wv">${bars(6, 1)}</span></div><span class="lab">Voice 1</span></div>
        <div class="d6-bub a" style="--e:.22s;--se:${(.4 + q.length * .045).toFixed(2)}s">“${words(q, .22)}”<small>${meta(14098)}</small></div>
        <div class="d6-spk b talkB" style="--e:.55s"><div class="face"><img src="${st(14098)}" alt="" style="object-position:30% 20%;transform:scale(1.4)"><span class="wv">${bars(6, 1)}</span></div><span class="lab">Voice 2</span></div>
        <div class="d6-bub b" style="--e:.75s;--se:${(.95 + a.length * .045).toFixed(2)}s">“${words(a, .75)}”<small>Same clip · the answer</small></div>
        <div class="d6-frag drift" style="left:4cqw;top:69cqh;--e:1.25s;--r:-3deg;--r0:-12deg;--fx:-10cqw"><div class="d6-strip">“Sound directors love using vegetables to create horror movie noises.”<small>${meta(8632)}</small></div></div>
        <div class="d6-frag drift" style="right:4cqw;top:72cqh;--e:1.45s;--r:3deg;--r0:10deg;--fx:10cqw"><div class="d6-strip" style="max-width:40cqw">“It’s truly empty calories.”<small>${meta(719)}</small></div></div>
        <div class="d6-frag" style="left:52cqw;top:66cqh;--e:1.6s;--r:-6deg"><span class="d6-dur">${mmss(CL[719].dur)}</span></div>
        <div class="d6-frag" style="left:6cqw;top:91cqh;--e:1.75s;--r:2deg"><span class="d6-tag">#personalgrowth</span></div>
        <div class="d6-frag" style="left:44cqw;top:92cqh;--e:1.85s;--r:-2deg"><span class="d6-tag" style="background:#fff;color:#111">#science</span></div>
        <div class="d6-frag drift" style="right:7cqw;top:89cqh;--e:1.95s"><div class="d6-mini"><img src="${st(8632)}" alt=""></div></div>
      </div>
      <div class="d6-copy"><h3 class="d6-h"><span class="ln"><span style="--e:2.1s">Spoken clips.</span></span></h3>
        <p class="d6-h2"><span class="ln"><span style="--e:2.28s">Under a minute.</span></span></p>
        <p class="d6-tl">Short audio clips from real people and Stations.</p>
        <button class="d6-cta cta ctaIn"><span class="pi">${PLAYW}</span>Start listening</button>${signIn}</div>
      <div class="grain"></div></div>`;
  },
  exit(h) {
    return Promise.all([flyTo($('.d6-bub.b', h), $('.win', card), {dur:600}), flyTo($('.d6-spk.a .face', h), $('.sti', card), {dur:600}),
      anim($('.d6-col', h), [{opacity:1}, {opacity:.0}], {duration:420, delay:200}), anim($('.d6-copy', h), [{opacity:1}, {opacity:0, transform:'translateY(24px)'}], {duration:300}),
      anim($('.m-d6', h), [{background:'#EA1C25'}, {background:'rgba(234,28,37,0)', boxShadow:'none'}], {duration:520, delay:160})]);
  } }
];

/* ---------- round 3: Vishnu's edits + new looks (all kept side by side) ---------- */
{
  const at = id => V.findIndex(v => v.id === id);
  const d5 = V[at('d5')];
  d5.why = '<p><b>Own the minute.</b> A huge “60” lands with a speaker pulse; real Station art, quotes and durations spin out from behind it. Then it <b>counts down 60 → 0</b>: the ring switches off a bar at a time, the burst logo flashes at every 5 seconds, and at 0 the number becomes the spirited SpeedRadio burst.</p><p><b>Your edit:</b> SpeedRadio lockup on top, no corner labels, no “SECONDS”.</p><p><b>Extends to:</b> billboards, App Store art, video bumpers, email headers.</p>';
  d5.line = 'Counts down 60 → 0; logo every 5 s, burst at 0.';
  const d5b = {...d5, id:'d5b', tag:'D5·B', name:'60-Second Universe · tagline', copy:'b', flashes:false, line:'Same countdown, no logo flashes; burst only at 0.',
    why:'<p><b>Your edit (88:13737):</b> the countdown universe with the tagline as the headline and the short description underneath.</p>'};
  V.splice(at('d5') + 1, 0, d5b);

  const D1B = [14627, 8632, 14713, 719, 14870, 3822];   /* person-free Stations only */
  const d1b = { id:'d1b', tag:'D1·B', name:'Live voices · caption card', line:'Your edit: app-style captions on top, dark panel below.',
    why:'<p><b>Your edit (88:11559).</b> The talking burst sits on the feed pattern above a live caption card that scrolls real lines exactly like the app’s lyric captions. The red panel below carries the tagline and Play.</p>',
    clip:h => +($('.d1b-deck .d1b-card:last-of-type', h)?.dataset.id) || D1B[0],
    html() { return `<div class="m-d1b">${X}<div class="d1b-art"><div class="d1-spk"><span class="rip"></span><span class="rip"></span><span class="rip"></span><img class="burst" src="logo.png" alt=""></div>
      <div class="d1-live"><i></i>Real voices on SpeedRadio</div>
      <div class="d1b-deck">${this.deck ? '<span class="d1b-ghost g2"></span><span class="d1b-ghost g1"></span>' : ''}</div></div>
      <div class="d1b-foot"><h3>Spoken clips.<br>Under a minute.</h3><p class="sub">Short audio clips from real people and Stations.</p>${ctaRed()}${signIn}</div></div>`; },
    enter(h) {
      /* a few caption lines per clip, then the card tilts back in 3D and the next real clip swings forward */
      const deck = $('.d1b-deck', h); let ci = 0, cur;
      const chunksOf = id => { const w = parseVtt(CL[id].vtt).map(c => c.x).join(' ').split(' '), out = []; for (let i = 0; i < w.length; i += 4) out.push(w.slice(i, i + 4).join(' ')); return out; };
      const build = id => { const c = document.createElement('div'); c.className = 'd1b-card'; c.dataset.id = id;
        c.innerHTML = `<img class="ai" src="../media/audio-indicator.gif" alt=""><div class="d1b-win" aria-live="polite"><p class="k0">${esc(chunksOf(id)[0])}</p></div><small>${esc(CL[id].creator)} · ${meta(id)}</small>`; deck.appendChild(c); return c; };
      const run = c => { const ch = chunksOf(+c.dataset.id), win = $('.d1b-win', c); let k = 1, n = 0;
        const mk = (cls, t) => { const p = document.createElement('p'); p.className = cls; p.textContent = t; win.appendChild(p); };
        win.innerHTML = ''; mk('k1', ''); mk('k0', ch[0]); mk('kn', ch[1] || '');
        if (rmOn()) return;
        const step = () => { if (!h.isConnected || c !== cur) return;
          const map = {k2:'kx', k1:'k2', k0:'k1', kn:'k0'}; $$('p', win).forEach(p => { if (p.className === 'kx') p.remove(); else p.className = map[p.className]; });
          if (this.deck && ++n >= 4) { after(1300, swap); return; }
          k = (k + 1) % ch.length; mk('kn', ch[k]); after(1500, step); };
        after(1500, step); };
      const swap = () => { if (!h.isConnected) return; const old = cur; ci = (ci + 1) % D1B.length; cur = build(D1B[ci]);
        const ease = 'cubic-bezier(.22,1,.36,1)';
        old.style.zIndex = 2; cur.style.zIndex = 1;
        old.animate([{transform:'none', opacity:1}, {transform:'translate3d(0,8px,30px) rotateX(-8deg)', opacity:1, offset:.2}, {transform:'translate3d(0,30px,60px) rotateX(-20deg)', opacity:0, offset:.5}, {transform:'translate3d(0,70px,90px) rotateX(-34deg)', opacity:0}],
          {duration:560, easing:'cubic-bezier(.45,0,.75,.35)', fill:'forwards'}).finished.then(() => { old.remove(); cur.style.zIndex = 2; }).catch(() => {});
        cur.animate([{transform:'translate3d(0,-14px,-70px)', opacity:.35, filter:'brightness(.55)'}, {transform:'none', opacity:1, filter:'brightness(1)'}],
          {duration:760, delay:200, easing:ease, fill:'backwards'});
        [...cur.children].forEach(el => el.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}], {duration:380, delay:400, easing:ease, fill:'backwards'}));
        $$('.d1b-ghost', h).forEach((g, k) => g.animate([{transform:'translateY(0)', opacity:1}, {transform:`translateY(${6 + k * 4}px)`, opacity:.6}, {transform:'translateY(0)', opacity:1}], {duration:820, delay:80 + k * 70, easing:ease}));
        sfx('whoosh'); after(520, () => run(cur)); };
      cur = build(D1B[0]); run(cur);
    } };
  V.splice(at('d1') + 1, 0, d1b);
  const d1d = {...d1b, id:'d1d', tag:'D1·D', name:'Live voices · 3D clip deck', deck:true, line:'D1·B, but a new clip tilts in every few caption lines.',
    why:'<p><b>D1·B with a deck.</b> The caption card shows a few lines of one real clip, then tilts back into the distance while the next clip swings forward from the stack behind it. Six Stations rotate (no person-named Stations). Play plays whichever clip is on screen.</p>'};
  V.splice(at('d1b') + 1, 0, d1d);

  const FAN = [14713, 3822, 14627, 14870, 719];   /* Weekly Minute email hero order; 4840 swapped for 719 (no person-named Stations) */
  const SPK = '<svg viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill="#fff"/></svg>';
  const d1c = { id:'d1c', tag:'D1·C', name:'Live voices · Station fan', line:'Your edit + the Weekly Minute email fan animation.',
    why:'<p><b>Your edit (88:12174) with the Weekly Minute email animation.</b> Five real Stations sit in a stack, spring out into a fan like a hand of cards, bob while the burst pops onto the centre card, then fold back and go again (2.5 s loop, same timing as the email GIF). Thick outlines and hard shadows match the email art, so the website and the inbox feel like one campaign.</p><p>Play opens the centre Station’s clip.</p>',
    clip:() => 14627,
    html:() => `<div class="m-d1c">${X}<div class="d1-spk"><span class="rip"></span><span class="rip"></span><span class="rip"></span><img class="burst" src="logo.png" alt=""></div>
      <div class="d1-live"><i></i>Real voices on SpeedRadio</div>
      <div class="d1c-fan" aria-hidden="true">${FAN.map((id, k) => { const o = k - 2; return `<div class="ft" style="--x:${o * 54}px;--y:${Math.abs(o) * 9}px;--r:${o * 11}deg"><div style="--bd:${(k * .12).toFixed(2)}s"><img src="${st(id)}" alt=""></div></div>`; }).join('')}
        <div class="fb"><img src="logo.png" alt=""></div>
        <span class="sp" style="left:6%;top:8%;animation-delay:0s">${SPK}</span><span class="sp" style="right:5%;top:2%;animation-delay:1s">${SPK}</span>
        <span class="sp" style="right:8%;bottom:4%;animation-delay:1.75s;width:9px;height:9px">${SPK}</span><span class="sp" style="left:9%;bottom:6%;animation-delay:.6s;width:8px;height:8px">${SPK}</span></div>
      <h3>Spoken clips. Under a minute.</h3><p class="sub">Short audio clips from real people and Stations.</p>${ctaRed()}${signIn}</div>` };
  V.splice(at('d1b') + 1, 0, d1c);

  /* D6·B editions: every line is a real caption from the clip it is credited to */
  const D6E = [
    {top:{id:14098, q:'You want to know what the diagnosis of narcissistic personality disorder is.'}, dk:{id:14098, q:'So it is a stable, persistent pattern of personality functioning…', src:'Same clip · the answer'},
     s1:{id:8632, q:'Sound directors love using vegetables to create horror movie noises.'}, s2:{id:719, q:'It’s truly empty calories.'}},
    {top:{id:14627, q:'The tragedy of the commons is where you have a commons…'}, dk:{id:8632, q:'This can sound just like bones breaking.'},
     s1:{id:14870, q:'…equal levels of all frequencies audible to the human ear.'}, s2:{id:719, q:'It doesn’t provide any vitamins.'}},
    {top:{id:14713, q:'And gratitude is one of the most scientifically backed ways to have a better life.'}, dk:{id:14870, q:'And that sounds like this.'},
     s1:{id:3822, q:'My goal is to get my abs to pop just a little bit…'}, s2:{id:14713, q:'Just get it out, word vomit, right?'}}];
  const PW = (t, e) => t.split(' ').map((w, k) => `<span style="animation-delay:${(e + .2 + k * .04).toFixed(3)}s">${esc(w)}</span>`).join(' ');
  const P = (o, e) => `<q>${PW(o.q, e)}</q><span class="src">${o.src ? '' : '<i></i>'}${o.src ? esc(o.src) : meta(o.id)}</span>`;
  const d6b = { id:'d6b', tag:'D6·B', name:'Crumpled paper · newsroom', line:'Crumpled newsprint cards; a fresh edition lands every 5 s.',
    why:'<p><b>Your reference (104:14258), built live.</b> The same real exchange as D6, printed on crumpled newsprint: cards land crumpled and flatten out, the reply sits on a black press card, and a yellow marker underlines “minute”. The newsprint language carries straight over to AI news.</p><p>Paper texture is generated in code (no image files), so it stays sharp and light.</p>',
    clip:() => 14098,
    html() {
      const E0 = D6E[0];
      return `<div class="m-d6b">${X}<div class="ht"></div><div class="strip"></div>
        <div class="d6b-head"><div class="brandL"><img src="logo.png" alt="">SpeedRadio</div>
          <h3 class="d6b-h"><span class="ln"><span style="--e:.12s"><span class="u">Spoken clips<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M3 8 C 28 2, 58 12, 97 4"/></svg></span>.</span></span><span class="ln"><span style="--e:.26s">Under a minute.</span></span></h3>
          <p class="d6b-sub">Short audio clips from real people and Stations.</p></div>
        <div class="d6b-col">
          <div class="d6b-spk" data-s="top" style="left:3cqw;top:5cqh;--e:.45s"><div class="f"><img src="${st(E0.top.id)}" alt=""><span class="wv">${bars(6, 1)}</span></div><span class="lab">VOICE 1</span></div>
          <div class="cpw" data-s="top" style="left:27cqw;right:3cqw;top:1cqh;--r:-2deg;--e:.55s"><div class="cp" style="${torn(11)}">${P(E0.top, .55)}</div></div>
          <div class="cpw" data-s="dk" style="left:3cqw;right:25cqw;top:38cqh;--r:-1.5deg;--e:1.0s"><div class="cp dk" style="${torn(29)}">${P(E0.dk, 1.0)}</div></div>
          <div class="d6b-spk" data-s="dk" style="right:3cqw;top:35cqh;--e:1.05s"><div class="f"><img src="${st(E0.dk.id)}" alt="" style="object-position:30% 20%;transform:scale(1.35)"><span class="wv">${bars(6, 1)}</span></div><span class="lab">VOICE 2</span></div>
          <div class="cpw sm" data-s="s1" style="left:3cqw;width:47cqw;top:64cqh;--r:-3deg;--e:1.4s"><div class="cp" style="${torn(41)}">${P(E0.s1, 1.4)}</div></div>
          <div class="cpw sm" data-s="s2" style="right:3cqw;width:42cqw;top:69cqh;--r:2.5deg;--e:1.55s"><div class="cp" style="${torn(57)}">${P(E0.s2, 1.55)}</div></div>
          <span class="d6b-tag" style="right:4cqw;top:62cqh;--e:1.7s">${mmss(CL[E0.s2.id].dur)}</span>
        </div>
        <div class="d6b-copy"><button class="d6b-cta cta ctaIn"><span class="pi">${PLAYW}</span>Start listening</button>${signIn}</div></div>`;
    },
    enter(h) {
      if (rmOn()) return;
      let ed = 0;
      const turn = () => { if (!h.isConnected) return;
        ed = (ed + 1) % D6E.length; const E = D6E[ed];
        ['top', 'dk', 's1', 's2'].forEach((s, k) => after(k * 160, () => {
          const w = $(`.cpw[data-s="${s}"]`, h), cp = $('.cp', w), r = getComputedStyle(w).getPropertyValue('--r') || '0deg';
          w.style.animation = 'none'; w.style.opacity = 1;
          w.animate([{transform:`rotate(${r})`, opacity:1}, {transform:`scale(.3) rotate(calc(${r} + 30deg))`, opacity:0, filter:'brightness(.5)'}], {duration:300, easing:'cubic-bezier(.5,0,.8,.4)', fill:'forwards'})
            .finished.then(() => { cp.innerHTML = P(E[s], -.2);
              w.animate([{transform:`scale(.35) rotate(calc(${r} - 25deg))`, opacity:0, filter:'brightness(.6)'}, {transform:`scale(1.04) rotate(calc(${r} + 2deg))`, opacity:1, offset:.6}, {transform:`rotate(${r})`, opacity:1, filter:'none'}], {duration:520, easing:'cubic-bezier(.2,1.2,.3,1)', fill:'forwards'}); }).catch(() => {});
          const sp = $(`.d6b-spk[data-s="${s}"] img`, h);
          if (sp) { const im = sp; im.animate([{opacity:1}, {opacity:0}], {duration:220, fill:'forwards'}).finished.then(() => { im.src = st(E[s].id); im.animate([{opacity:0}, {opacity:1}], {duration:300, fill:'forwards'}); }).catch(() => {}); }
          if (s === 's2') { const tg = $('.d6b-tag', h); tg.textContent = mmss(CL[E.s2.id].dur); tg.animate([{transform:'scale(.4)'}, {transform:'scale(1.15)'}, {transform:'scale(1)'}], {duration:420, easing:'cubic-bezier(.2,1.6,.4,1)'}); }
        }));
        after(5200, turn); };
      after(5200, turn);
    },
    exit(h) { return Promise.all([flyTo($('.cp.dk', h), $('.win', card), {dur:600}), anim($('.d6b-col', h), [{opacity:1}, {opacity:0}], {duration:420, delay:180}),
      anim($('.d6b-head', h), [{opacity:1}, {opacity:0, transform:'translateY(-20px)'}], {duration:320}), anim($('.d6b-copy', h), [{opacity:1}, {opacity:0, transform:'translateY(24px)'}], {duration:300}),
      anim($('.m-d6b', h), [{opacity:1}, {opacity:0}], {duration:520, delay:160})]); } };
  V.splice(at('d6') + 1, 0, d6b);

  /* ---------- D6·C · less noisy D6 (Vishnu's Figma 111:7006, after Satish: "a less noisy version of D6") ---------- */
  /* every line is a real caption from the clip it is credited to; hashtags are that clip's own tags */
  const D6C = [
    {b1:{id:14098, q:'You want to know what the diagnosis of narcissistic personality disorder is.'}, b2:{id:14713, q:'Just get it out, word vomit, right?'},
     s1:{id:8632, q:'Sound directors love using vegetables to create horror movie noises.'}, s2:{id:719, q:'It’s truly empty calories.'}, t1:'#toxicbehavior', t2:'#gratitudebenefits'},
    {b1:{id:14627, q:'The tragedy of the commons is where you have a commons…'}, b2:{id:719, q:'It doesn’t provide any vitamins.'},
     s1:{id:14870, q:'…equal levels of all frequencies audible to the human ear.'}, s2:{id:3822, q:'My goal is to get my abs to pop just a little bit…'}, t1:'#sustainability', t2:'#emptycalories'},
    {b1:{id:3822, q:'It feels really good and it works both my upper and lower abs.'}, b2:{id:8632, q:'This can sound just like bones breaking.'},
     s1:{id:14713, q:'And gratitude is one of the most scientifically backed ways to have a better life.'}, s2:{id:14627, q:'The commons gets destroyed.'}, t1:'#corework', t2:'#movieeffects'}];
  /* damped spring sampled into keyframes: real overshoot and settle instead of a bezier guess */
  const springVals = (k = 180, c = 13, n = 46, T = 1.0) => { const out = []; let x = 0, v = 0; const dt = 1 / 600, steps = Math.round(T / dt), every = Math.max(1, Math.floor(steps / n));
    for (let i = 0; i <= steps; i++) { if (i % every === 0) out.push(x); const a = -k * (x - 1) - c * v; v += a * dt; x += v * dt; } out.push(1); return out; };
  const TF = s => `translate(${s.x || 0}px,${s.y || 0}px) rotate(${s.r || 0}deg) rotateX(${s.rx || 0}deg) rotateY(${s.ry || 0}deg) scale(${s.s ?? 1})`;
  const mix = (a, b, p) => { const o = {}; for (const key of ['x', 'y', 'r', 'rx', 'ry', 's']) { const A = a[key] ?? (key === 's' ? 1 : 0), B = b[key] ?? (key === 's' ? 1 : 0); o[key] = A + (B - A) * p; } return o; };
  const physics = (el, from, o = {}) => { if (!el) return Promise.resolve(); const to = {}; const vals = springVals(o.k, o.c, 46, o.T || 1.0);
    const kf = vals.map((p, i) => ({transform: TF(mix(from, to, p)), opacity: Math.min(1, (o.op0 ?? 0) + i / (vals.length * (o.fade || .18)))}));
    return el.animate(kf, {duration: (o.T || 1.0) * 1000, delay: o.delay || 0, easing: 'linear', fill: 'both'}).finished.catch(() => {}); };
  const away = (el, to, ms = 220) => el ? el.animate([{transform: 'none', opacity: 1}, {transform: TF(to), opacity: 0}], {duration: ms, easing: 'cubic-bezier(.5,0,.8,.3)', fill: 'forwards'}).finished.catch(() => {}) : Promise.resolve();
  const c6 = (px, axis) => `${(px / (axis === 'h' ? 4.44 : 3.62)).toFixed(2)}%`;
  const it = (cls, x, y, r, body, extra = '') => `<div class="d6c-it ${cls}" style="left:${c6(x)};top:${c6(y, 'h')};--r:${r}deg;${extra}"><div class="d6c-ph"><div class="d6c-fl">${body}</div></div></div>`;
  const bubQ = o => `<q>${esc(o.q)}</q><small>${esc(CL[o.id].station)}</small>`;
  const stripQ = o => `<q>${esc(o.q)}</q><small>${esc(CL[o.id].station)}</small>`;
  /* D6·D layouts (362x444 Figma basis): [x, y, rotate, anchorRight] + bubble look per arrangement */
  const D6L = [
    {pos:{d1:[18,40,0], b1:[116,20,0], d2:[270,186,0], b2:[18,169,0], s1:[14,325,3], s2:[204,315,-3], m1:[150,360,0], m2:[310,358,0], u1:[307,15,6], u2:[14,279,6], g1:[355,157,-2,1], g2:[172,283,-2]},
     look:{b1:'a', b2:'b dk'}, tag:{g1:'k', g2:'w'}},
    {pos:{d1:[257,40,0], b1:[18,20,0], d2:[18,186,0], b2:[116,169,0], s1:[181,325,-3], s2:[13,315,3], m1:[306,360,0], m2:[118,358,0], u1:[18,15,-6], u2:[311,279,-6], g1:[7,157,2], g2:[88,283,2]},
     look:{b1:'b dk', b2:'a'}, tag:{g1:'w', g2:'k'}},
    {pos:{s1:[14,18,-3], s2:[204,10,3], m1:[150,52,0], m2:[310,50,0], d1:[18,150,0], b1:[116,130,0], u1:[307,125,6], g1:[355,267,-2,1], d2:[270,296,0], b2:[18,279,0], u2:[14,389,6], g2:[172,393,-2]},
     look:{b1:'a dk', b2:'b'}, tag:{g1:'w', g2:'k'}}];
  const d6Layout = (h, i) => { const L = D6L[i % D6L.length];
    Object.entries(L.pos).forEach(([sel, [x, y, r, ar]]) => { const el = $(`.d6c-it.${sel}`, h); if (!el) return;
      el.style.left = (x / 3.62).toFixed(2) + '%'; el.style.top = (y / 4.44).toFixed(2) + '%'; el.style.right = 'auto';
      el.style.transform = `translateX(${ar ? -100 : 0}%) rotate(${r}deg)`; }); };
  const d6Look = (h, i, sel) => { const L = D6L[i % D6L.length]; const el = $(`.d6c-it.${sel} .d6c-bub`, h); if (el && L.look[sel]) el.className = 'd6c-bub ' + L.look[sel]; };
  const d6Tag = (h, i, sel) => { const L = D6L[i % D6L.length]; const el = $(`.d6c-it.${sel} .d6c-tag`, h); if (el && L.tag[sel]) el.className = 'd6c-tag ' + L.tag[sel]; };
  const d6c = { id:'d6c', tag:'D6·C', name:'Conversation · less noisy', line:'Satish’s “less noisy D6”, from your Figma edit; captions change in sets.',
    why:'<p><b>Satish: “Can you try a less noisy version of D6.”</b> Built from your edit (111:7006): voice labels, disc bars, cream paper, #science and grain are gone; each bubble gets the audio icon, its duration and a hashtag; each paper strip gets its Station disc.</p><p><b>Motion:</b> everything lands on real spring physics (overshoot and settle), then floats gently. The audio icon and a ring on the disc show who is talking, switching between the two voices. Every 6 s the whole set changes: bubbles flip, discs spin, durations and hashtags drop in with the new clip’s own values.</p>',
    clip: h => (h && h._d6c != null ? D6C[h._d6c].b1.id : D6C[0].b1.id),
    html() { const E = D6C[0];
      return `<div class="m-d6 m-d6c">${X}<div class="ht"></div>
      <div class="d6c-col"><div class="d6c-art">
        ${it('disc d1', 18, 40, 0, `<div class="d6c-disc"><img src="${st(E.b1.id)}" alt=""></div>`, 'width:24cqw')}
        ${it('bub b1', 116, 20, 0, `<div class="d6c-bub a"><svg class="ai" viewBox="0 0 96 96" aria-hidden="true"><line class="l1" x1="24" y1="76" x2="24" y2="19.75" pathLength="100"/><line class="l2" x1="40" y1="76" x2="40" y2="19.75" pathLength="100"/><line class="l3" x1="56" y1="76" x2="56" y2="19.75" pathLength="100"/><line class="l4" x1="72" y1="76" x2="72" y2="19.75" pathLength="100"/></svg>${bubQ(E.b1)}</div>`, 'width:63cqw')}
        ${it('disc d2', 270, 186, 0, `<div class="d6c-disc"><img src="${st(E.b2.id)}" alt=""></div>`, 'width:20.4cqw')}
        ${it('bub b2', 18, 169, 0, `<div class="d6c-bub b dk"><svg class="ai" viewBox="0 0 96 96" aria-hidden="true"><line class="l1" x1="24" y1="76" x2="24" y2="19.75" pathLength="100"/><line class="l2" x1="40" y1="76" x2="40" y2="19.75" pathLength="100"/><line class="l3" x1="56" y1="76" x2="56" y2="19.75" pathLength="100"/><line class="l4" x1="72" y1="76" x2="72" y2="19.75" pathLength="100"/></svg>${bubQ(E.b2)}</div>`, 'width:63cqw')}
        ${it('strip s1', 14, 325, 3, `<div class="d6c-strip">${stripQ(E.s1)}</div>`, 'width:46.1cqw')}
        ${it('strip s2', 204, 315, -3, `<div class="d6c-strip">${stripQ(E.s2)}</div>`, 'width:40cqw')}
        ${it('mini m1', 150, 360, 0, `<div class="d6c-mini"><img src="${st(E.s1.id)}" alt=""></div>`, 'width:13cqw')}
        ${it('mini m2', 310, 358, 0, `<div class="d6c-mini"><img src="${st(E.s2.id)}" alt=""></div>`, 'width:13cqw')}
        ${it('dur u1', 307, 15, 6, `<span class="d6c-dur">${mmss(CL[E.b1.id].dur)}</span>`)}
        ${it('dur u2', 14, 279, 6, `<span class="d6c-dur">${mmss(CL[E.b2.id].dur)}</span>`)}
        ${it('tag g1', 276, 157, -2, `<span class="d6c-tag k">${esc(E.t1)}</span>`, 'left:auto;right:2cqw')}
        ${it('tag g2', 172, 283, -2, `<span class="d6c-tag w">${esc(E.t2)}</span>`)}
      </div></div>
      <div class="d6-copy"><h3 class="d6-h"><span class="ln"><span style="--e:1.9s">Spoken clips.</span></span></h3>
        <p class="d6-h2"><span class="ln"><span style="--e:2.04s">Under a minute.</span></span></p>
        <p class="d6-tl">Short audio clips from real people and Stations.</p>
        <button class="d6-cta cta ctaIn"><span class="pi">${PLAYW}</span>Start listening</button>${signIn}</div></div>`; },
    enter(h) {
      h._d6c = 0;
      if (this.layouts) { const its = $$('.d6c-it', h); its.forEach(e => e.style.transition = 'none'); d6Layout(h, 0); void h.offsetWidth; its.forEach(e => e.style.transition = ''); }
      const ph = sel => $(`.d6c-it.${sel} .d6c-ph`, h);
      const talk = who => { ['b1', 'd1'].forEach(s => $(`.d6c-it.${s}`, h).classList.toggle('talk', who === 1)); ['b2', 'd2'].forEach(s => $(`.d6c-it.${s}`, h).classList.toggle('talk', who === 2)); };
      if (rmOn()) { $$('.d6c-ph', h).forEach(p => p.style.opacity = 1); talk(1); return; }
      /* entrance: each piece arrives with its own spring */
      physics(ph('d1'), {s: .2, r: -25}, {delay: 80, k: 220, c: 12});
      physics(ph('b1'), {x: -34, s: .55, r: -7}, {delay: 260, k: 190, c: 13});
      physics(ph('u1'), {y: -70, r: 30}, {delay: 720, k: 300, c: 11, T: 1.1});
      physics(ph('g1'), {x: 40, r: -28, s: .7}, {delay: 820, k: 210, c: 11});
      physics(ph('d2'), {s: .2, r: 25}, {delay: 900, k: 220, c: 12});
      physics(ph('b2'), {x: 34, s: .55, r: 7}, {delay: 1060, k: 190, c: 13});
      physics(ph('u2'), {y: -70, r: -30}, {delay: 1480, k: 300, c: 11, T: 1.1});
      physics(ph('g2'), {x: -40, r: 28, s: .7}, {delay: 1580, k: 210, c: 11});
      physics(ph('s1'), {y: 90, r: -16, s: .9}, {delay: 1680, k: 160, c: 13});
      physics(ph('s2'), {y: 90, r: 16, s: .9}, {delay: 1800, k: 160, c: 13});
      physics(ph('m1'), {x: 46, r: 220}, {delay: 2020, k: 170, c: 14});
      physics(ph('m2'), {x: 46, r: 220}, {delay: 2120, k: 170, c: 14});
      /* who is talking: the audio icon plays and the disc rings, swapping between the two voices */
      let who = 1; after(1200, () => talk(1));
      const flipTalk = () => { if (!h.isConnected) return; who = who === 1 ? 2 : 1; talk(who); after(2600, flipTalk); };
      after(3800, flipTalk);
      /* every 6 s the whole set changes to the next real clips */
      const swapText = (sel, html, from) => { const p = ph(sel); if (!p) return; away(p, from).then(() => { const box = $('.d6c-fl > *', p); box.innerHTML = html; physics(p, from, {k: 200, c: 14, T: .9, op0: 0}); }); };
      const turn = () => { if (!h.isConnected) return; h._d6c = (h._d6c + 1) % D6C.length; const E = D6C[h._d6c];
        if (this.layouts) after(140, () => d6Layout(h, h._d6c));
        const bub = $('.d6c-it.b1 .d6c-bub', h), bub2 = $('.d6c-it.b2 .d6c-bub', h);
        [['b1', E.b1, bub, 0], ['b2', E.b2, bub2, 110]].forEach(([sel, o, el, d]) => after(d, () => { const p = ph(sel);
          away(p, {rx: 75, s: .92}, 200).then(() => { $('q', el).textContent = o.q; $('small', el).textContent = CL[o.id].station; if (this.layouts) d6Look(h, h._d6c, sel); physics(p, {rx: -60, s: .92}, {k: 210, c: 15, T: .9, op0: .2}); }); }));
        [['d1', E.b1.id, 40], ['d2', E.b2.id, 150], ['m1', E.s1.id, 300], ['m2', E.s2.id, 360]].forEach(([sel, id, d]) => after(d, () => { const p = ph(sel);
          away(p, {ry: 90, s: .8}, 180).then(() => { $('img', p).src = st(id); physics(p, {ry: -90, s: .8}, {k: 230, c: 14, T: .8, op0: .3}); }); }));
        after(220, () => swapText('s1', stripQ(E.s1), {y: 30, r: -8, s: .9}));
        after(320, () => swapText('s2', stripQ(E.s2), {y: 30, r: 8, s: .9}));
        [['u1', mmss(CL[E.b1.id].dur), 420], ['u2', mmss(CL[E.b2.id].dur), 520]].forEach(([sel, t, d]) => after(d, () => { const p = ph(sel);
          away(p, {y: -26, r: 20}, 170).then(() => { $('.d6c-dur', p).textContent = t; physics(p, {y: -60, r: 26}, {k: 300, c: 11, T: 1.0}); }); }));
        [['g1', E.t1, 560], ['g2', E.t2, 640]].forEach(([sel, t, d]) => after(d, () => { const p = ph(sel);
          away(p, {x: 20, r: -16, s: .8}, 170).then(() => { $('.d6c-tag', p).textContent = t; if (this.layouts) d6Tag(h, h._d6c, sel); physics(p, {x: 30, r: -24, s: .7}, {k: 220, c: 11}); }); }));
        sfx('whoosh'); after(6000, turn); };
      after(6200, turn);
    },
    exit(h) { return Promise.all([anim($('.d6c-col', h), [{opacity:1}, {opacity:0, transform:'scale(.96)'}], {duration:380}),
      anim($('.d6-copy', h), [{opacity:1}, {opacity:0, transform:'translateY(20px)'}], {duration:300}),
      anim($('.m-d6c', h), [{opacity:1}, {opacity:0}], {duration:480, delay:140})]); } };
  V.splice(at('d6b') + 1, 0, d6c);
  const d6d = {...d6c, id:'d6d', tag:'D6·D', name:'Conversation · rearranging', layouts:true,
    line:'D6·C, but the layout rearranges every time the clips change.',
    why:'<p><b>D6·C plus a moving layout.</b> Each time a new set of clips lands, the whole arrangement changes too, cycling through three: as D6·C (white bubble on top), mirrored with the colours swapped (black on top, photos on the other side), and paper strips on top with the bubbles below. Cards glide to their new spots on a springy curve; bubble colour, pointer side and hashtag colour switch while each card is flipped.</p>',
    html() { const out = d6c.html.call(this).replace('class="m-d6 m-d6c"', 'class="m-d6 m-d6c m-d6d"');
      return this.logo ? out.replace('<div class="d6-copy"><h3 class="d6-h">', '<div class="d6-copy"><div class="brandL d6d-brand"><img src="lockup.png" alt="SpeedRadio"></div><h3 class="d6-h">') : out; } };
  V.splice(at('d6c') + 1, 0, d6d);
  const d6e = {...d6d, id:'d6e', tag:'D6·E', name:'Conversation · rearranging + logo', logo:true,
    line:'D6·D with the SpeedRadio logo just above the headline.',
    why:'<p><b>D6·D plus the brand.</b> Same rearranging layout and motion; the SpeedRadio lockup sits left-aligned right above “Spoken clips.”</p>'};
  V.splice(at('d6d') + 1, 0, d6e);
  const d6f = {...d6e, id:'d6f', tag:'D6·F', name:'Conversation · full screen', logo:true,
    line:'D6·E as a full-screen takeover that covers the header too.',
    why:'<p><b>Full-screen takeover.</b> The same rearranging conversation, but it fills the whole screen, header included, so nothing competes with it. Logo sits right above “Spoken clips.”; Start listening or Sign in leaves it.</p>',
    html() { return d6e.html.call(this).replace('class="m-d6 m-d6c m-d6d"', 'class="m-d6 m-d6c m-d6d m-d6f"'); },
    /* outro: button presses, cards scatter outward with spin, copy drops, then the red screen irises shut onto the play button */
    exit(h) {
      const m = $('.m-d6f', h), cta = $('.d6-cta', h), pi = $('.d6-cta .pi', h);
      const mr = m.getBoundingClientRect(), k = mr.width / m.offsetWidth || 1;
      const pr = (pi || cta).getBoundingClientRect(), cx = (pr.left + pr.width / 2 - mr.left) / k, cy = (pr.top + pr.height / 2 - mr.top) / k;
      const ease = 'cubic-bezier(.55,0,.75,.2)';
      const jobs = [
        anim(cta, [{transform:'scale(1)'}, {transform:'scale(.94)', offset:.3}, {transform:'scale(1.04)'}], {duration:300, easing:'cubic-bezier(.3,1.4,.4,1)'}),
        pi ? anim(pi, [{boxShadow:'0 0 0 0 rgba(234,28,37,.7)'}, {boxShadow:'0 0 0 18px rgba(234,28,37,0)'}], {duration:520, easing:'ease-out'}) : null];
      const ccx = m.offsetWidth / 2, ccy = m.offsetHeight * .38;
      $$('.d6c-it', h).forEach((it, i) => { const r = it.getBoundingClientRect(), x = (r.left + r.width / 2 - mr.left) / k, y = (r.top + r.height / 2 - mr.top) / k;
        const dx = x - ccx, dy = y - ccy, len = Math.hypot(dx, dy) || 1, push = 260 + (i % 3) * 40, spin = (i % 2 ? 1 : -1) * (18 + (i * 7) % 25);
        jobs.push(anim($('.d6c-ph', it), [{transform:'none', opacity:1}, {transform:`translate(${dx / len * push}px,${dy / len * push - 40}px) rotate(${spin}deg) scale(.7)`, opacity:0}],
          {duration:480, delay:60 + (i % 6) * 28, easing:ease, composite:'add'})); });
      jobs.push(anim($('.d6-copy', h), [{opacity:1, transform:'none'}, {opacity:0, transform:'translateY(30px)'}], {duration:300, delay:160, easing:ease}));
      jobs.push(anim(m, [{clipPath:`circle(150% at ${cx}px ${cy}px)`}, {clipPath:`circle(0px at ${cx}px ${cy}px)`}], {duration:620, delay:330, easing:'cubic-bezier(.7,0,.3,1)'}));
      return Promise.all(jobs); } };
  V.splice(at('d6e') + 1, 0, d6f);

  const BP = burstPath(52, 28, 12, 5);
  const d7 = { id:'d7', tag:'D7', name:'Liquid glass', scrim:.32, line:'Frosted glass over the feed; a liquid burst glows through it.',
    why:'<p><b>Transparent, glossy, alive.</b> The modal is frosted glass, so the feed stays visible behind it. A liquid SpeedRadio burst wobbles and glows through the glass, a lens of light drifts across it, and a gloss sweep runs over the edge. The starburst pattern is etched faintly into the glass.</p><p><b>Extends to:</b> app splash, App Store art, the header (see “Header: glass”).</p>',
    clip:() => 14713,
    html:() => `<div class="m-d7">${X}<div class="d7-liq"><span class="blob"></span>
        <svg viewBox="-62 -62 124 124" aria-hidden="true"><defs><radialGradient id="lg7" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFE27A"/><stop offset=".45" stop-color="#FF8A1F"/><stop offset="1" stop-color="#E3141F"/></radialGradient>
          <filter id="liq7" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="4"><animate attributeName="baseFrequency" dur="8s" values=".016;.03;.016" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="8"/></filter>
          <filter id="glo7"><feGaussianBlur stdDeviation="6"/></filter></defs>
          <g class="rot"><path d="${BP}" fill="#FF6A1F" opacity=".7" filter="url(#glo7)"/><path d="${BP}" fill="url(#lg7)" stroke="#3a0d00" stroke-width="2.6" stroke-linejoin="round" filter="url(#liq7)"/>
          <path d="${BP}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.3" transform="scale(.8)" filter="url(#liq7)"/></g></svg>
        <span class="d7-lens"></span></div>
      <div class="brandL" style="margin:-6px 0 10px"><img src="logo.png" alt="">SpeedRadio</div>
      <h3 class="d7-h"><span class="ln"><span style="--e:.25s">Spoken clips.</span></span><span class="ln"><span style="--e:.38s">Under a minute.</span></span></h3>
      <p class="d7-sub">Short audio clips from real people and Stations.</p><span class="wv d7-wave">${bars(26, 1.2)}</span>
      <button class="d7-cta cta ctaIn">${PLAY}<span>Play this clip</span></button>${signIn}</div>`,
    exit(h) { return Promise.all([flyTo($('.d7-liq svg', h), $('.ai', card), {dur:560}), anim($('.m-d7', h), [{opacity:1}, {opacity:0, transform:'scale(.96)'}], {duration:460, delay:120})]); } };
  /* D7 and D4 removed from the list (6 Dec review); code kept for reference */
  V.splice(at('d4'), 1);
}

/* ---------- round 4 · Instagram-simple (Satish call, 7 Dec) ----------
   Small light popups, like Instagram's "X shared this reel with you", plus a little more:
   a real person, friends, a like count. The app UI behind is untouched. */
{
  const AV = {P:'linear-gradient(135deg,#ff8a3d,#EA1C25)', R:'#3d7bfd', M:'#f5a524', A:'#12b886', S:'#9b5de5'};
  const av = (n, cls = '') => `<img class="ig-av ${cls}" src="ppl/${n.toLowerCase()}.jpg" alt="">`;  /* AI-generated fictional people */
  const friends = `<span class="ig-stack">${av('R')}${av('M')}${av('A')}</span>`;
  const clipRow = id => `<div class="ig-clip"><img src="${st(id)}" alt=""><div><b>${esc(CL[id].title)}</b><span>${esc(CL[id].station)} · ${mmss(CL[id].dur)} · ♥ 1.2K</span></div><span class="ig-pl">${PLAYW}</span></div>`;
  const no = '<button class="x ig-no">Not now</button>';
  const base = {scrim:.6, exit(h) { const m = h.firstElementChild;
    return Promise.all([flyTo($('.ig-clip img, .ig-q', h), $('.win', card), {dur:520, fade:true}),
      anim(m, [{opacity:1, transform:'none'}, {opacity:0, transform:m.classList.contains('ig-sheet') ? 'translateY(110%)' : 'scale(.92)'}], {duration:380, delay:80})]); } };

  const ig1 = {...base, id:'ig1', tag:'I1', sec:'Round 4 · Instagram-simple (Satish, 7 Dec)', name:'Shared clip · Instagram card',
    line:'“Priya shared this clip with you.” Small card, real person, friends.',
    why:'<p><b>Satish, 7 Dec:</b> “It needs to feel exactly like somebody has shared something from Instagram, with a little bit more.” Small, light, and it can’t be a full page.</p><p><b>Instagram part:</b> the sharer’s face and name, “Follow each other”, mutual friends, Follow back / Not now.</p><p><b>A little more:</b> the clip itself (title, Station, length, likes) as a tappable row.</p><p><b>Fixes sharing:</b> uses the sharer’s real name, never the “BrokenSquirrel16” handle. Names and counts here are placeholders.</p>',
    clip:() => 14713,
    html:() => `<div class="m-ig m-ig1">${av('P', 'big ring')}<h3><b>Priya</b> shared this clip with you</h3><p>Follow each other to hear what friends share.</p>
      <div class="ig-mut">${friends}<span><b>Rahul, Meera</b> and 4 others follow Priya</span></div>${clipRow(14713)}
      <button class="ig-btn cta">Follow back</button>${no}</div>` };

  const ig1b = {...ig1, id:'ig1b', tag:'I1·B', sec:'', name:'Shared clip · bottom sheet',
    line:'Same, as a sheet that slides up after the clip is already on screen.',
    why:'<p><b>Instagram’s other pattern.</b> The page opens on the shared clip first; a beat later a short sheet slides up from the bottom. The top half of the screen (the clip and its captions) stays fully visible.</p><p>One thumb reach for Follow back. Not now drops the sheet and leaves you on the clip.</p>',
    html:() => `<div class="m-ig ig-sheet"><span class="ig-grab"></span><div class="ig-row">${av('P', 'mid ring')}<div><h3><b>Priya</b> shared this clip with you</h3><p>Follow each other to hear what friends share.</p></div></div>
      <div class="ig-mut">${friends}<span><b>Rahul, Meera</b> and 4 others follow Priya</span></div>${clipRow(14713)}
      <div class="ig-btns"><button class="ig-btn cta">Follow back</button>${no}</div></div>` };

  const ig2 = {...base, id:'ig2', tag:'I2', sec:'', name:'Welcome · Instagram card',
    line:'Landing on speedradio.com: says what it is, the benefit, and who’s listening.',
    why:'<p><b>Same card, landing on speedradio.com.</b> Satish: “If you fuck it up here, this defines everything”, so the welcome, the shared link and the ad all use this one card.</p><p><b>What it is first:</b> “Spoken clips. Under a minute.” <b>Then the benefit, not the feature:</b> learn something in the time a reel takes. <b>Then people:</b> friends’ faces and how many listened today.</p><p>Light card. Not dark, not a full page, no collage. Counts are placeholders.</p>',
    clip:() => 14627,
    html:() => `<div class="m-ig m-ig2"><div class="ig-brand"><img src="lockup-dark.png" alt="SpeedRadio"></div><h3 class="ig-h">Spoken clips.<br>Under a minute.</h3>
      <p>Short audio clips from real people and Stations.</p>
      <div class="ig-mut">${friends}<span><b>2,400 people</b> in Sydney listened today</span></div>
      <button class="ig-btn cta">${PLAYW}<span>Start listening</span></button>${no}</div>` };

  const ig3 = {...base, id:'ig3', tag:'I3', sec:'', name:'From an ad · Instagram card',
    line:'Paid-ad landing: the clip you tapped, its Station, and its likes.',
    why:'<p><b>Same card, arriving from a paid ad.</b> It picks up the exact clip from the ad: the Station (with a Follow, like a creator on Instagram), the line you saw, and how many people liked it.</p><p>One button plays it. Swiping on to the next clip is the feed itself, so the card doesn’t need to explain it.</p>',
    clip:() => 8632,
    html:() => `<div class="m-ig m-ig3"><div class="ig-row">${`<img class="ig-st ring" src="${st(8632)}" alt="">`}<div><h3><b>${esc(CL[8632].station)}</b></h3><p>Station · 3.1K</p></div><button class="ig-fol">Follow</button></div>
      <blockquote class="ig-q">“Sound directors love using vegetables to create horror movie noises.”</blockquote>
      <div class="ig-mut">${friends}<span><b>1.2K people</b> liked this clip · ${mmss(CL[8632].dur)}</span></div>
      <button class="ig-btn cta">${PLAYW}<span>Play the clip</span></button>${no}</div>` };

  /* dark twins: same popups on an Instagram-dark card */
  const dk = (o, tag, name) => ({...o, id:o.id + 'd', tag, sec:'', name, line:'Dark version of ' + o.tag + '.',
    why:'<p><b>Dark version of ' + o.tag + '.</b> Same popup and copy on a dark card (Instagram dark mode), white lockup. The app behind is unchanged.</p>' + o.why,
    html() { return o.html.call(this).replace('class="m-ig', 'class="m-ig ig-dk').replace('lockup-dark.png', 'lockup.png'); } });
  V.push(ig1, ig1b, ig2, ig3, dk(ig1, 'I1·D', 'Shared clip · dark'), dk(ig1b, 'I1·BD', 'Shared clip · bottom sheet · dark'), dk(ig2, 'I2·D', 'Welcome · dark'), dk(ig3, 'I3·D', 'From an ad · dark'));
  /* Vishnu's Figma edit 127:9894: dark welcome split in two panels, no Not now */
  const ig2e = {...ig2, id:'ig2e', tag:'I2·E', sec:'', name:'Welcome · dark split', line:'Your Figma edit: dark top with faint burst, social row + CTA below.',
    why:'<p><b>Your edit (127:9894).</b> The dark welcome card split in two: a near-black top with a faint burst holds the lockup, headline and benefit; a lighter bottom holds the friends row and Start listening. No “Not now”. Close it with Escape or by tapping outside.</p>',
    html:() => `<div class="m-ig ig-dk ig-split"><div class="ig-top"><div class="ig-brand"><img src="lockup.png" alt="SpeedRadio"></div><h3 class="ig-h">Spoken clips.<br>Under a minute.</h3>
      <p>Short audio clips from real people and Stations.</p></div>
      <div class="ig-bot"><div class="ig-mut">${friends}<span><b>2,400 people</b> in Sydney listened today</span></div>
      <button class="ig-btn cta">${PLAYW}<span>Start listening</span></button></div></div>` };
  const ig2f = {...ig2e, id:'ig2f', tag:'I2·F', name:'Welcome · light split', line:'White copy of the dark split.',
    why:'<p><b>White copy of I2·E.</b> The same two-panel card: a white top with the faint burst, a light grey bottom with the friends row and Start listening. No “Not now”.</p>',
    html() { return ig2e.html().replace('m-ig ig-dk ig-split', 'm-ig ig-split ig-lt').replace('lockup.png', 'lockup-dark.png'); } };
  /* the same split for the shared clip and the ad landing, dark and light */
  const split = (top, bot, light) => `<div class="m-ig ig-split ${light ? 'ig-lt' : 'ig-dk'}"><div class="ig-top">${top}</div><div class="ig-bot">${bot}</div></div>`;
  const s1top = () => `${av('P', 'big ring')}<h3><b>Priya</b> shared this clip with you</h3><p>Follow each other to hear what friends share.</p>${clipRow(14713)}`;
  const s1bot = `<div class="ig-mut">${friends}<span><b>Rahul, Meera</b> and 4 others follow Priya</span></div><button class="ig-btn cta">Follow back</button>`;
  /* sharer not signed in: no name or face to show (never the guest handle), so lead with SpeedRadio and the clip */
  const s1gtop = () => `<div class="ig-brand"><img src="lockup.png" alt="SpeedRadio"></div><h3 class="ig-h">Spoken clips.<br>Under a minute.</h3>
      <p>Short audio clips from real people and Stations.</p>${clipRow(14713)}`;
  const s1gbot = `<div class="ig-mut">${friends}<span><b>2,400 people</b> in Sydney listened today</span></div><button class="ig-btn cta">${PLAYW}<span>Play the clip</span></button>`;
  const s3top = () => `<div class="ig-row"><img class="ig-st ring" src="${st(8632)}" alt=""><div><h3><b>${esc(CL[8632].station)}</b></h3><p>Station · 3.1K</p></div><button class="ig-fol">Follow</button></div>
      <blockquote class="ig-q">“Sound directors love using vegetables to create horror movie noises.”</blockquote>`;
  const s3bot = `<div class="ig-mut">${friends}<span><b>1.2K people</b> liked this clip · ${mmss(CL[8632].dur)}</span></div><button class="ig-btn cta">${PLAYW}<span>Play the clip</span></button>`;
  const sw = (o, id, tag, name, line, top, bot, light) => ({...o, id, tag, sec:'', name, line,
    why:`<p><b>${line}</b> Same two-panel split as I2·E/F: who and what on top, people and the one button below. No “Not now”. Escape or tapping outside closes it.</p>` + o.why,
    html:() => { const s = split(top(), bot, light); return light ? s.replace('lockup.png', 'lockup-dark.png') : s; }});
  V.push(ig2e, ig2f,
    sw(ig1, 'ig1e', 'I1·E', 'Shared clip · dark split', 'Shared clip in the dark split.', s1top, s1bot, false),
    sw(ig1, 'ig1f', 'I1·F', 'Shared clip · light split', 'Shared clip in the light split.', s1top, s1bot, true),
    sw(ig1, 'ig1g', 'I1·G', 'Shared by a guest · dark split', 'Sharer not signed in: no name, the clip leads.', s1gtop, s1gbot, false),
    sw(ig1, 'ig1h', 'I1·H', 'Shared by a guest · light split', 'Sharer not signed in, light.', s1gtop, s1gbot, true),
    sw(ig3, 'ig3e', 'I3·E', 'From an ad · dark split', 'Ad landing in the dark split.', s3top, s3bot, false),
    sw(ig3, 'ig3f', 'I3·F', 'From an ad · light split', 'Ad landing in the light split.', s3top, s3bot, true));
}

/* ---------- round 5 · welcome copy (Satish call, 7 Dec pm) ----------
   He liked the light split. What he didn't like: the card re-advertises the product to someone who's
   already here ("a banner ad for your product on your product"). The welcome should be personal and say
   what's about to happen. Also: no "2,400 people in Sydney", one action only, and sit higher on the screen. */
{
  const av = (n, cls = '') => `<img class="ig-av ${cls}" src="ppl/${n.toLowerCase()}.jpg" alt="">`;
  const clipRow = id => `<div class="ig-clip"><img src="${st(id)}" alt=""><div><b>${esc(CL[id].title)}</b><span>${esc(CL[id].station)} · ${mmss(CL[id].dur)}</span></div><span class="ig-pl">${PLAYW}</span></div>`;
  const brand = '<div class="ig-brand"><img src="lockup-dark.png" alt="SpeedRadio"></div>';
  const mk = (top, cta, hint = '') => `<div class="m-ig ig-split ig-lt ig-up"><div class="ig-top">${top}</div><div class="ig-bot">${hint ? `<div class="ig-mut"><span class="ig-stack">${av('R')}${av('M')}${av('A')}</span><span>${hint}</span></div>` : ''}<button class="ig-btn cta">${PLAYW}<span>${cta}</span></button></div></div>`;
  const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : 'Good evening.'; };
  const base = {scrim:.6, clip:() => 14627, exit(h) { const m = h.firstElementChild;
    return Promise.all([flyTo($('.ig-clip img, .ig-q', h), $('.win', card), {dur:520, fade:true}),
      anim(m, [{opacity:1, transform:'none'}, {opacity:0, transform:'scale(.92)'}], {duration:380, delay:80})]); } };
  /* social row: the people you're about to hear, or likes on the clip. Never a location head-count. */
  const MUT = {r5a:'<b>Rahul, Meera</b> and Arun are up first', r5b:'<b>Rahul and Meera</b> posted today',
    r5c:'<b>1.2K people</b> liked this one', r5d:'Swipe for <b>Rahul, Meera</b> and more', r5e:'<b>Rahul and Meera</b> are first in line',
    r5f:'<b>Meera</b> goes first. It’s a good one.', r5h:'<b>People near you</b> loved this. You might too.', r5s:'<b>Rahul, Meera</b> and 4 others follow Priya', r5g:'<b>1.2K people</b> liked this clip', r5ad:'<b>1.2K people</b> liked this clip'};
  const W = (id, tag, name, line, why, top, cta, hint, o = {}) => ({...base, id, tag, sec:'', name, line,
    why:why + '<p class="r5-note"><b>All Round 5 cards:</b> the light split Satish liked, sitting higher on the screen. No tagline, no “2,400 people in Sydney”, one button. Close with Escape or a tap outside.</p>',
    html:() => mk(typeof top === 'function' ? top() : top, cta, MUT[id] || hint), ...o});

  const r5 = [
    W('r5a', 'W1', 'Welcome · “Welcome in”', 'Warm hello, then exactly what happens when you press play.',
      '<p><b>The thinking:</b> a good host doesn’t tell you what the party is. They take your coat and hand you a drink. This hands you the first clip and tells you what to do if it’s not for you.</p>',
      `${brand}<h3 class="ig-h">Hey, welcome in.</h3><p>We’ve lined up a clip to get you started. Not your thing? Swipe, and there’s another one right behind it.</p>`,
      'Play my first clip'),
    W('r5b', 'W2', 'Welcome · time of day', '“Good evening.” Changes with the clock, so it feels said to you.',
      '<p><b>The thinking:</b> the smallest personal touch there is, and it works. The greeting follows the visitor’s clock (morning, afternoon, evening). It reads like someone noticed you walked in.</p><p>Then one plain, practical line: your first clip is ready.</p>',
      () => `${brand}<h3 class="ig-h">${hello()}</h3><p>Grab your headphones. Your first clip is cued up and ready when you are.</p>`,
      'I’m ready'),
    W('r5c', 'W3', 'Welcome · “Here’s your first one”', 'Shows the actual clip that’s about to play.',
      '<p><b>The thinking:</b> don’t describe the product, show it. The card names the very clip that will play, with its Station and length, so “what’s about to happen” is right there.</p>',
      () => `${brand}<h3 class="ig-h">Hi. Here’s your first one.</h3>${clipRow(14713)}`,
      'Play it', '', {clip:() => 14713}),
    W('r5d', 'W4', 'Welcome · “Here’s how this works”', 'Pure utility: play, heart, swipe. Nothing else.',
      '<p><b>The thinking:</b> Satish asked for “the utility of here’s what’s about to happen”. This is that, in three moves. No adjectives, no selling.</p>',
      `${brand}<h3 class="ig-h">Here’s how this works.</h3><p>Press play. Like what you hear? Tap the heart. Want something else? Swipe up.</p>`,
      'Let’s go'),
    W('r5e', 'W5', 'Welcome · “Let’s find what you’re into”', 'Makes it about them: we learn what you like.',
      '<p><b>The thinking:</b> the most personal thing a welcome can promise is that the app will get to know you. It turns the first few clips into a quick, easy game: listen, heart the good ones.</p>',
      `${brand}<h3 class="ig-h">Let’s find what you’re into.</h3><p>Listen to a few clips and tap the heart on the good ones. We’ll take it from there.</p>`,
      'Start listening'),
    W('r5f', 'W6', 'Welcome · curiosity', '“Someone’s about to tell you something you didn’t know.”',
      '<p><b>The thinking:</b> a promise, not a description. It sets up the very next thing they’ll hear, and the button answers in a Sydney voice.</p>',
      `${brand}<h3 class="ig-h">Someone’s about to tell you something you didn’t know.</h3>`,
      'Go on then'),
  ];
  r5[0].sec = 'Round 5 · Welcome copy, no re-advertising (Satish, 7 Dec pm)';

  const clipRow2 = id => clipRow(id).replace(/<span class="ig-pl">.*?<\/span><\/div>$/, '</div>').replace('class="ig-clip"', 'class="ig-clip ig-clip2"');
  const shared = W('r5s', 'S1', 'Shared clip · one action', '“Priya thought you’d like this.” One button: listen.',
    '<p><b>Satish:</b> “I want to listen to the clip, but the action I have is Follow back. How do I listen to the clip?” So the one button plays it. Follow back comes after the clip ends, when it makes sense.</p><p><b>Copy:</b> “thought you’d like this” is warmer than “shared this clip with you”, and it’s what a friend would actually say.</p>',
    () => `${av('P', 'big ring')}<h3><b>Priya</b> thought you’d like this</h3>${clipRow2(14713)}`, 'Listen', '', {clip:() => 14713});
  const guest = W('r5g', 'S2', 'Shared by a guest · one action', '“Someone sent you this.” No name to show, so the clip leads.',
    '<p><b>Sharer not signed in</b> (Copy link while signed out). There’s no name, and never the guest handle. Satish called this the rarer case, so it stays simple: a human line, the clip, one button.</p>',
    () => `${brand}<h3 class="ig-h">Someone sent you this.</h3><p>Have a listen. It won’t take long.</p>${clipRow(14713)}`, 'Listen', '', {clip:() => 14713});
  const ad = W('r5ad', 'S3', 'From an ad · one action', '“Here’s the one you tapped.” The ad’s clip, one button.',
    '<p><b>Lower priority:</b> Satish said get the welcome right first. This carries the same rules: no tagline, it picks up the exact clip from the ad, one button.</p>',
    `${brand}<h3 class="ig-h">Here’s the one you tapped.</h3><blockquote class="ig-q">“Sound directors love using vegetables to create horror movie noises.”</blockquote>`,
    'Play it', '', {clip:() => 8632});
  /* W7: W6's curiosity headline + the clip snippet (no play icon, the button plays it) + an interest line */
  const w7 = W('r5h', 'W7', 'Welcome · curiosity + the clip', 'W6’s headline, the clip that’s coming, and “people near you loved this”.',
    '<p><b>Your mix:</b> W6’s headline does the hooking, the clip snippet shows who’s about to tell you, and the button plays it (so no second play icon on the snippet).</p><p><b>Social line:</b> instead of a head-count (“2,400 people in Sydney”), it says the clip was loved nearby and that you might like it too. It’s about shared taste, not about strangers watching.</p>',
    () => `${brand}<h3 class="ig-h">Someone’s about to tell you something you didn’t know.</h3>${clipRow(14713).replace(/<span class="ig-pl">.*?<\/span><\/div>$/, '</div>')}`,
    'Play it', '', {clip:() => 14713});
  r5.push(w7);
  shared.sec = 'Round 5 · Shared clip and ad, same rules';
  /* every S1 card: No sign-up needed under Listen */
  { const h0 = shared.html; shared.html = () => h0().replace(/<\/button><\/div><\/div>$/, '</button><p class="r6-note">No sign-up needed</p></div></div>'); }
  /* S1 follower-count states: none, and lots */
  const MROW = /<div class="ig-mut">[\s\S]*?<\/span><\/div>/;
  const s1v = (id, tag, name, line, why, row) => ({...shared, id, tag, sec:'', name, line,
    why:why + shared.why, html:() => shared.html().replace(MROW, row)});
  const s1n = s1v('r5s2', 'S1·A', 'Shared clip · no followers, No sign-up needed', 'No people row; “No sign-up needed” under Listen.',
    '<p><b>No followers, and no mutual friends to show.</b> A zero count looks sad, so the row goes, and the space under the button says what matters more: you can listen without an account.</p>',
    '');

  const s1x = s1v('r5s3', 'S1·B', 'Shared clip · no followers, no row', 'The same case with the row simply left out.',
    '<p><b>The quietest fix:</b> with nothing to show, the bottom panel is just the button.</p>', '');
  const s1m = s1v('r5s4', 'S1·C', 'Shared clip · 50+ followers', '“Rahul, Meera and 57 others follow Priya.”',
    '<p><b>Lots of followers.</b> Lead with friends you know, then the count, the way Instagram does. Once the count passes 999 it reads “1.2K others”.</p>',
    `<div class="ig-mut"><span class="ig-stack">${av('R')}${av('M')}${av('A')}</span><span><b>Rahul, Meera</b> and 57 others follow Priya</span></div>`);
  /* launch reality: almost no users yet, so no big counts. Proof comes from Priya herself, or from the clip. */
  const HEART = '<svg class="r8-h" width="14" height="14" viewBox="0 0 24 24"><path fill="#EA1C25" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>';
  const LR = '<p><b>Launch-day realistic:</b> we’re starting with very few users, so no follower or like counts. The proof comes from the one person the viewer already trusts (Priya), or from the clip itself. Both work with one user.</p>';
  const s1k = s1v('r5s5', 'S1·D', 'Shared clip · Priya hearted it', '“Priya loved this one.” Her own ♥ is the proof.',
    '<p><b>Replaces “Followed by 1.2K people”</b>, which can’t be true at launch. Priya hearting the clip is real data from day one, and a friend’s taste beats a stranger count.</p>' + LR,
    `<div class="ig-mut">${av('P')}<span>${HEART} <b>Priya</b> loved this one</span></div>`);
  const s1e = s1v('r5s6', 'S1·E', 'Shared clip · Priya replayed it', '“Priya played this 3 times” + “24 people liked this clip this week”.',
    '<p><b>A replay count from one person</b> says more than a big number. If your friend listened three times, there’s something in it. Show it from 2 plays up.</p><p><b>Second line, the clip’s likes:</b> a small, honest number for launch. Show it once a clip has 10+ likes, otherwise drop the line.</p>' + LR,
    `<div class="ig-mut">${av('P')}<span><b>Priya</b> played this 3 times</span></div><div class="ig-mut r8-2"><span>${HEART} <b>24 people</b> liked this clip this week</span></div>`);
  const s1f = s1v('r5s7', 'S1·F', 'Shared clip · Priya’s note', 'Her own words on the share: “Made me rethink my mornings.”',
    '<p><b>Needs an optional note at share time</b> (like Instagram’s message box when you send a reel). A line in your friend’s own words is the strongest social proof there is. If she adds no note, fall back to S1·D or S1·E.</p>' + LR,
    `<div class="ig-mut">${av('P')}<span><b>Priya:</b> “Made me rethink my mornings.”</span></div>`);
  const s1g = s1v('r5s8', 'S1·G', 'Shared clip · top in its topic', '“Most-played in #journaling this week.” Proof from the clip.',
    '<p><b>Clip-level proof that still works small:</b> ranking within a topic only needs a handful of plays to be true. Use it when Priya hasn’t hearted or replayed it.</p>' + LR,
    `<div class="ig-mut"><span>${HEART} <b>Most-played</b> in #journaling this week</span></div>`);
  V.push(...r5, shared, s1n, s1x, s1m, s1k, s1e, s1f, s1g, guest, ad);

  /* ---------- round 6 · Satish, 7 Dec eve: "Here's something worth listening to", length on the button,
     "No sign-up needed" under it, no clip-title snippet (he couldn't read it, so it told him nothing) ---------- */
  const dur = mmss(CL[14713].dur);
  const mk6 = (h, sub = '', mut = '<b>People near you</b> loved this. You might too.') => `<div class="m-ig ig-split ig-lt ig-up"><div class="ig-top">${brand}<h3 class="ig-h">${h}</h3>${sub ? `<p>${sub}</p>` : ''}</div>
    <div class="ig-bot">${mut ? `<div class="ig-mut"><span class="ig-stack">${av('R')}${av('M')}${av('A')}</span><span>${mut}</span></div>` : ''}
    <button class="ig-btn cta">${PLAYW}<span>Play it</span><span class="r6-dur">· ${dur}</span></button><p class="r6-note">No sign-up needed</p></div></div>`;
  const X = (id, tag, name, line, why, h, sub, mut) => ({...base, id, tag, sec:'', name, line, clip:() => 14713,
    why:why + '<p class="r5-note"><b>All Round 6 cards</b> (Satish, 7 Dec eve): the clip’s length on the button (“Play it · 0:38”), “No sign-up needed” under it, and no clip-title row. He said he couldn’t read the full title, so it didn’t tell him anything.</p>',
    html:() => mk6(h, sub || 'Short clips of 1 min or less, delivered in a swipeable feed.', mut)});
  const r6 = [
    X('r6a', 'X1', '“Here’s something worth listening to”', 'Satish’s pick. The people row, Play it · 0:38, No sign-up needed.',
      '<p><b>Satish liked this line.</b> It’s an offer, not a tagline. It hands you one good thing, and the button tells you exactly what it costs: 38 seconds and no account.</p>',
      'Here’s something worth listening to.'),
    X('r6b', 'X2', '“Hear something worth listening to”', 'The same as X1, but the headline is an invitation.',
      '<p><b>The imperative version.</b> It reads like an invitation rather than a hand-over. Same structure as X1.</p>',
      'Hear something worth listening to.', '', '<b>People near you</b> loved this.'),
    X('r6c', 'X3', '“Here’s something worth listening to” · no people row', 'The shortest card: headline, button, no sign-up line.',
      '<p><b>Stripped back.</b> No people row at all, just the offer and the button. This is the closest to Instagram’s own small popups.</p>',
      'Here’s something worth listening to.', '', ''),
    X('r6d', 'X4', 'Curiosity headline + Round 6 button', 'W6/W7’s “Someone’s about to tell you…” with the new button.',
      '<p><b>For comparison:</b> the curiosity headline you liked, with Satish’s button changes (the length, and No sign-up needed) and no clip snippet.</p>',
      'Someone’s about to tell you something you didn’t know.'),
  ];
  r6[0].sec = 'Round 6 · “Worth listening to” (Satish, 7 Dec eve)';
  V.push(...r6);

  /* ---------- round 6 · from an ad (Instagram / Meta video ad, or a Google listing) ----------
     They heard a few seconds in the ad and tapped. Pick that thread straight back up, then promise more like it. */
  const AD = 8632, ad6 = mmss(CL[AD].dur), adQ = '“Sound directors love using vegetables to create horror movie noises.”';
  const q = (txt, lbl = '') => `<blockquote class="ig-q r7-q">${lbl ? `<em class="r7-lbl">${lbl}</em>` : ''}${txt}<cite><img src="${st(AD)}" alt="">${esc(CL[AD].station)}</cite></blockquote>`;
  const mk7 = (top, cta = 'Play it', mut = '<b>1.2K people</b> liked this clip', cls = '') => `<div class="m-ig ig-split ig-lt ig-up ${cls}"><div class="ig-top">${top}</div>
    <div class="ig-bot">${mut ? `<div class="ig-mut"><span class="ig-stack">${av('R')}${av('M')}${av('A')}</span><span>${mut}</span></div>` : ''}
    <button class="ig-btn cta">${PLAYW}<span>${cta}</span><span class="r6-dur">· ${ad6}</span></button><p class="r6-note">No sign-up needed</p></div></div>`;
  const eye = t => `<span class="r7-eye">${t}</span>`;
  const A = (id, tag, name, line, why, html) => ({...base, id, tag, sec:'', name, line, clip:() => AD,
    why:why + '<p class="r5-note"><b>All ad cards:</b> they’ve already heard a few seconds in the ad, so the card picks that thread straight back up. Then it promises more like it. Same button as Round 6 (length + No sign-up needed). The Part 2 line, counts and names are placeholders.</p>',
    html});
  const r7 = [
    A('r7a', 'A1', 'Ad · “Here’s the one you tapped”', 'Kept as asked. Station credit on the quote, Round 6 button.',
      '<p><b>Kept, tightened.</b> The headline you liked, the exact line from the ad, and now who said it (the Station), so it feels like a person and not a slogan.</p>',
      () => mk7(`${brand}<h3 class="ig-h">Here’s the one you tapped.</h3>${q(adQ)}`)),
    A('r7b', 'A2', 'Ad · Part 2', '“You heard part one. Here’s how it ends.” The ad was the hook; the site finishes it.',
      '<p><b>Part 1 in the ad, Part 2 here.</b> The ad ends on a question, and the site answers it. It’s the oldest trick in serial storytelling, and the strongest reason to tap.</p>',
      () => mk7(`${brand}${eye('Part 2')}<h3 class="ig-h">You heard part one. Here’s how it ends.</h3>${q('“So which vegetable sounds exactly like a bone snapping?”', 'Part 2')}`, 'Play part 2')),
    A('r7c', 'A3', 'Ad · “There’s more where that came from”', 'The ad clip, then what plays after it. Sells the feed, not the app.',
      '<p><b>The real promise of the landing:</b> not this one clip, but the next one, and the one after. The card shows the ad’s clip and the next one queued behind it, which is the feed’s whole idea in one glance.</p>',
      () => mk7(`${brand}<h3 class="ig-h">Liked that? There’s more where it came from.</h3>${q(adQ, 'From the ad')}
        <div class="r7-next"><img src="${st(14870)}" alt=""><span><em>Up next</em>${esc(CL[14870].title)}</span></div>`, 'Play it', '<b>Picked</b> to match this one')),
    A('r7d', 'A4', 'Ad · “Here’s the full clip”', 'The ad only had room for a few seconds. Here’s the rest.',
      '<p><b>Plain and honest.</b> The ad was a teaser, and this is the full thing. No cleverness needed. The tap was already a yes.</p>',
      () => mk7(`${brand}<h3 class="ig-h">Here’s the full clip.</h3><p>The ad only had room for the first few seconds.</p>${q(adQ)}`, 'Play the full clip')),
    A('r7e', 'A5', 'Google listing · “Good find”', 'For people arriving from a search result rather than an ad.',
      '<p><b>From Google, not an ad.</b> A searcher chose this result, so congratulate the find and get out of the way. “Good find” is what a friend says when you show them something.</p>',
      () => mk7(`${brand}<h3 class="ig-h">Good find.</h3><p>Hit play to hear it, then swipe for more like it.</p>${q(adQ)}`)),
    A('r7f', 'A6', 'Ad · red, publicity feel', 'Brand-red top with the burst. Louder, more like the ad itself.',
      '<p><b>The vibrant one.</b> The top panel goes SpeedRadio red with the burst, so the landing looks like a continuation of the ad they just saw. The quote sits on a white card, so the line stays the hero.</p>',
      () => mk7(`<div class="ig-brand"><img src="lockup.png" alt="SpeedRadio"></div><h3 class="ig-h">You’ve got good taste.</h3><p>Here’s the clip from the ad, and more like it right after.</p>${q(adQ)}`, 'Play it', '<b>1.2K people</b> liked this clip', 'r7-red')),
  ];
  r7[0].sec = 'Round 6 · From an ad or a Google listing';
  V.push(...r7);
  /* SpeedRadio's own ad on Instagram (a brand ad, not a clip ad): they tapped Play or the link and landed here */
  const B = (id, tag, name, line, why, h, sub, eyeTxt) => ({...base, id, tag, sec:'', name, line, clip:() => 14713,
    why:why + '<p class="r5-note"><b>SpeedRadio brand ad:</b> they saw an ad for SpeedRadio itself on Instagram and tapped Play or the link. They’ve already been sold the idea, so the card doesn’t repeat it. It just delivers what the ad promised. Round 6 button (length + No sign-up needed).</p>',
    html:() => { const s = mk6(h, sub); return eyeTxt ? s.replace(brand, brand + eye(eyeTxt)) : s; }});
  V.push(
    B('r7g', 'A7', 'Brand ad · “You made it”', 'Delivers the first clip the ad promised.',
      '<p><b>The ad made a promise, and this keeps it.</b> “You made it” is a warm hello that assumes they came on purpose, which they did. Then straight to the first clip.</p>',
      'You made it.', 'Here’s your first clip. Swipe whenever you fancy something new.'),
    B('r7h', 'A8', 'Brand ad · “Welcome over from Instagram”', 'Names where they came from, and says there’s no app to download.',
      '<p><b>Source-aware.</b> People tapping an Instagram ad often expect an app store. Telling them it plays right here, with nothing to download, removes the biggest reason to bounce.</p>',
      'Welcome over from Instagram.', 'No app to download. Your first clip plays right here.', 'From Instagram'),
    B('r7i', 'A9', 'Brand ad · “That was the ad”', '“That was the ad. Here’s the real thing.” Confident and short.',
      '<p><b>The confident one.</b> It admits the ad was an ad and hands over the real thing. That bit of honesty is disarming, and it makes the first clip feel like the payoff.</p>',
      'That was the ad. Here’s the real thing.'));

  /* ---------- round 7 · the Sydney "decision fatigue" ad (Instagram / Meta, Listen now button) ----------
     The ad: 6pm, train home from Town Hall, "what's for dinner?", toast again. Baumeister, decision fatigue,
     2 in 3 Australians. It ends on two open questions ("are you running on decision fatigue? how do you get
     your evenings back?") and the end card "Listen now · Free to use. No sign-up needed."
     So the landing answers the question, keeps the comic art, and asks them to decide nothing. */
  const art = (name, alt, c = '') => `<div class="r9-art ${c}"><img src="ad/df-${name}.jpg" alt="${alt}"><span class="r9-chip"><img src="lockup-dark.png" alt="SpeedRadio"></span></div>`;
  const mk9 = (top, cta = 'Play it', cls = '', note = 'No sign-up needed', btn = '') => `<div class="m-ig ig-split ig-lt ig-up r9 ${cls}"><div class="ig-top">${top}</div>
    <div class="ig-bot">${btn || `<button class="ig-btn cta">${PLAYW}<span>${cta}</span><span class="r6-dur">· ${dur}</span></button>`}<p class="r6-note">${note}</p></div></div>`;
  const F = (id, tag, name, line, why, html) => ({...base, id, tag, sec:'', name, line, clip:() => 14713,
    why:why + '<p class="r5-note"><b>All Round 7 cards</b> come from the Sydney “decision fatigue” ad. The art is cut from the ad itself, so the tap feels like the next panel of the same comic. The ad ends on a question (“how do you get your evenings back?”), so every card answers it rather than re-selling SpeedRadio. And because the ad is about having too many choices, every card asks for exactly one: press play. <b>Dev:</b> people arriving from this ad (utm_campaign) should land on a decision-fatigue clip, e.g. “Stop Decision Overload” from the ad’s end shots. The prototype plays a stand-in clip.</p>',
    html});
  const r9 = [
    F('r9a', 'F1', 'Ad · “Here’s how you get your evenings back”', 'Answers the question the ad ends on. Art: her on the balcony, tea in hand.',
      '<p><b>The ad’s last question is the hook.</b> “How do you get your evenings back?” is left hanging on purpose, and the tap is them asking it. The card’s only job is to say: the answer is right here, and it’s short.</p>',
      () => mk9(`${art('evenings', 'A woman on her balcony at dusk with a cup of tea')}<h3 class="ig-h">Here’s how you get your evenings back.</h3><p>The ad asked the question. This clip answers it.</p>`)),
    F('r9b', 'F2', 'Ad · “One less decision tonight”', 'We picked it for you. The only card that literally removes a choice.',
      '<p><b>The idea from the ad, used on the ad.</b> They’ve just been told their brain is out of decisions. So don’t give them a feed to choose from, a topic picker, or a sign-up. Give them one thing, already chosen. The button says “Just press play” because that’s all there is to it.</p>',
      () => mk9(`${art('brain', 'A tangled brain with a low battery, labelled decision fatigue', 'top')}<h3 class="ig-h">One less decision tonight.</h3><p>We’ve already picked your first clip. All you do is press play.</p>`, 'Just press play')),
    F('r9c', 'F3', 'Ad · “Toast again?”', 'A wink at the ad’s funniest beat. Light, human, Sydney-dry.',
      '<p><b>Humour lands harder than a promise.</b> “Toast again?” is the line people will remember from the ad, and quoting it back shows we were in the room with them. The sub-line turns the joke into a reason to listen.</p>',
      () => mk9(`${art('toast', 'A plate of toast on a red table')}<h3 class="ig-h">Toast again?</h3><p>Same. Here’s why dinner is the hardest call of the day, in under a minute.</p>`)),
    F('r9d', 'F4', 'Ad · “Running on decision fatigue?” · two taps', 'Their answer is the play button. Either answer plays the clip.',
      '<p><b>A tiny yes.</b> The ad asked “are you running on decision fatigue?”. Letting them answer it is more engaging than a headline, and both buttons start the same clip, so it isn’t really a choice (which suits the topic). Later, the answer can tune the next few clips.</p>',
      () => mk9(`${art('tangle', 'A woman with a tangle of scribbles above her head')}<h3 class="ig-h">So, are you running on decision fatigue?</h3><p>Tap either. Your first clip plays straight after.</p>`, '', 'r9-two', 'No sign-up needed',
        `<div class="r9-btns"><button class="ig-btn cta">Most nights</button><button class="ig-btn cta r9-alt">Now and then</button></div>`)),
    F('r9e', 'F5', 'Ad · “On the train home?”', 'Talks to the exact moment the ad opens on: 6pm, Town Hall, phone out.',
      '<p><b>Meets them where they are.</b> The ad opens on the train home, and that’s where a lot of these taps will happen. A clip that ends before the next stop is the most useful thing we can offer on a commute. Show it in the evening commute window (4–8pm Sydney time); outside it, use F1.</p>',
      () => mk9(`${art('train', 'A woman on a Sydney train looking at her phone')}<h3 class="ig-h">On the train home?</h3><p>This one’s ${dur}. Done before your stop.</p>`)),
    F('r9f', 'F6', 'Ad · “Every choice has a little psychology behind it”', 'Finishes the ad’s own line, then hands over the first one.',
      '<p><b>Continuity of voice.</b> The ad’s turning point is “every choice you make has a little psychology behind it”. The card picks up mid-thought, as if the narrator kept talking. No art, so it’s the calmest of the set.</p>',
      () => mk9(`${brand}<h3 class="ig-h">Every choice has a little psychology behind it.</h3><p>Here’s the first one. Short clips, one minute or less.</p>`)),
    F('r9g', 'F7', 'Ad · end card, continued', 'Looks exactly like the ad’s red end card, so the tap feels seamless.',
      '<p><b>Message match.</b> The last thing they saw was a red screen with the burst, “Listen now” and “Free to use. No sign-up needed.” The popup opens on that same screen, and the same button now actually plays. It’s the least surprising landing possible, which is why ad teams love it.</p>',
      () => `<div class="m-ig r9-end"><img class="r9-burst" src="logo.png" alt=""><div class="r9-word">SpeedRadio</div><p>Spoken clips. Under a minute.</p>
        <button class="cta r9-wbtn">${PLAYW.replace('#fff', '#EA1C25')}<span>Listen now</span><span class="r6-dur">· ${dur}</span></button><small>Free to use. No sign-up needed.</small></div>`),
    F('r9h', 'F8', 'Ad · comic bubble “What’s for dinner?”', 'Her line from the ad as a speech bubble. We answer with the clip.',
      '<p><b>The comic, one panel on.</b> She asks the ad’s question in a speech bubble over the toast. The headline answers for us: we can’t do dinner, but we can take one decision off your plate (the pun is the point).</p>',
      () => mk9(`<div class="r9-art">${'<img src="ad/df-toast.jpg" alt="A plate of toast on a red table">'}<span class="r9-chip"><img src="lockup-dark.png" alt="SpeedRadio"></span><span class="r9-bub">What’s for dinner?</span></div><h3 class="ig-h">Let’s take one decision off your plate.</h3><p>Press play. We’ve picked the first clip for you.</p>`)),
  ];
  r9[0].sec = 'Round 7 · From the Sydney “decision fatigue” ad';
  V.push(...r9);
}

/* ---------- run a direction ---------- */
let cur = 0, busy = false;
function show(i, {sound = false} = {}) {
  cur = (i + V.length) % V.length; clock.gen++; clock.q = []; busy = false;
  if (host._cleanup) host._cleanup(); host._cleanup = null;
  const v = V[cur]; seed = 7;
  A.pause(); loadCard(14713);
  cookieEl.classList.remove('on'); $('#fab').classList.remove('up');
  scrim.getAnimations().forEach(a => a.cancel()); scrim.classList.add('on'); scrim.style.background = v.scrim ? `rgba(0,0,0,${v.scrim})` : '';
  host.innerHTML = ''; host.offsetWidth; host.innerHTML = v.html(); host.style.display = '';
  if (v.enter) v.enter(host);
  $$('.cta', host).forEach(b => b.onclick = () => start(true));
  $$('.x', host).forEach(b => b.onclick = () => start(false));
  $$('.lnk', host).forEach(b => b.onclick = e => e.preventDefault());
  const first = $('.cta', host); if (first && matchMedia('(min-width:601px)').matches) first.focus({preventScroll:true, focusVisible:false});
  if (sound && V[cur].id === 'd5') after(60, () => sfx('impact'));
  paint();
}
/* play = true: CTA (start the clip now, inside the tap). play = false: close / Escape. Neither is cookie consent. */
async function start(play) {
  if (busy || !host.firstElementChild) return; busy = true;
  const v = V[cur], g = clock.gen;
  if (play) { const id = v.clip ? v.clip(host) : 14713; if (id !== cardId) loadCard(id); playCard(); sfx('whoosh'); }
  const fadeScrim = anim(scrim, [{opacity:1}, {opacity:0}], {duration:420, delay:play ? 140 : 0});
  if (play && v.exit && !rmOn()) await v.exit(host);
  else await anim(host.firstElementChild, [{opacity:1, transform:'none'}, {opacity:0, transform:'scale(.96)'}], {duration:rmOn() ? 1 : 260});
  await fadeScrim;
  if (g !== clock.gen) return;
  host.innerHTML = ''; scrim.classList.remove('on'); scrim.getAnimations().forEach(a => a.cancel());
  if (host._cleanup) host._cleanup(); host._cleanup = null;
  after(450, () => { cookieEl.classList.add('on'); $('#fab').classList.add('up'); });
  busy = false;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && host.firstElementChild) start(false); });
$$('#cookie [data-ck]').forEach(b => b.onclick = () => { cookieEl.classList.remove('on'); $('#fab').classList.remove('up'); });

/* ---------- preview controls ---------- */
const vlist = $('#vlist');
vlist.innerHTML = V.map((v, i) => `${v.sec ? `<h5 class="vsec">${esc(v.sec)}</h5>` : ''}<button data-i="${i}"><i>${v.tag}</i><div><b>${esc(v.name)}</b><span>${esc(v.line)}</span></div></button>`).join('');
$$('button', vlist).forEach(b => b.onclick = () => { show(+b.dataset.i, {sound:true}); setHash(); closePanel(); });
function paint() {
  $$('button', vlist).forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === cur));
  $('#why').innerHTML = `<h4>${V[cur].tag} · ${esc(V[cur].name)}</h4>${V[cur].why}`;
  $('#fabN').textContent = V[cur].tag === 'Live' ? 'O' : V[cur].tag;
  $$('#speed button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === clock.rate));
  $('#pause').innerHTML = clock.paused ? '▶ Resume' : '❚❚ Pause'; $('#pause').setAttribute('aria-pressed', clock.paused);
  $$('#viewseg button').forEach(b => b.setAttribute('aria-pressed', frame.classList.contains(b.dataset.view)));
  $('#rmBtn').setAttribute('aria-pressed', rmOn()); $('#sndBtn').setAttribute('aria-pressed', snd);
}
const prefs = {h:'glass', f:'solid'};
const qs = new URLSearchParams(location.search); if (qs.get('h')) prefs.h = qs.get('h'); if (qs.get('f')) prefs.f = qs.get('f');
function applyLook() {
  stage.classList.toggle('hdr-glass', prefs.h === 'glass'); stage.classList.toggle('hdr-live', prefs.h === 'live');
  stage.classList.toggle('glassy', prefs.f === 'glass'); $('.signin .sl').textContent = prefs.h === 'live' ? 'Sign In' : 'Sign in';
  $$('#hdrseg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === prefs.h)); $$('#finseg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === prefs.f));
}
$$('#hdrseg button').forEach(b => b.onclick = () => { prefs.h = b.dataset.h; applyLook(); });
$$('#finseg button').forEach(b => b.onclick = () => { prefs.f = b.dataset.f; applyLook(); });
applyLook();
const setHash = () => history.replaceState(null, '', '#' + V[cur].id);
$('#replay').onclick = () => { show(cur, {sound:true}); };
$('#pause').onclick = () => { clock.paused = !clock.paused; paint(); };
$$('#speed button').forEach(b => b.onclick = () => { clock.rate = +b.dataset.r; paint(); });
$$('#viewseg button').forEach(b => b.onclick = () => { frame.className = 'frame ' + b.dataset.view; stage.classList.toggle('desk', b.dataset.view === 'desk'); fit(); show(cur); });
$('#rmBtn').onclick = () => { const on = !rmOn(); stage.classList.toggle('rm', on); stage.classList.toggle('motion', !on); show(cur); };
$('#sndBtn').onclick = () => { snd = !snd; if (snd) sfx('tap'); paint(); };
$('#copy').onclick = () => { const u = location.origin + location.pathname + `?h=${prefs.h}&f=${prefs.f}#` + V[cur].id; navigator.clipboard.writeText(u).then(() => { $('#copy').textContent = 'Link copied'; setTimeout(() => $('#copy').textContent = 'Copy link to this version', 1500); }).catch(() => prompt('Copy this link', u)); };
const panel = $('#panel');
const closePanel = () => panel.classList.remove('open');
$('#fab').onclick = () => panel.classList.add('open'); $('#pclose').onclick = closePanel;
/* the system controls (entry, visitor, cookies, content) are wired in the next iteration */
['#grpseg', '#visseg', '#ckseg', '#cgrp'].forEach(s => { const e = $(s); if (e) (e.closest('.pgrp') || e).style.display = 'none'; });

/* fit the device frame into the window (desktop review) */
function fit() {
  if (matchMedia('(max-width:600px)').matches) { frame.style.transform = ''; return; }
  const vp = $('#viewport').getBoundingClientRect(); const fw = frame.offsetWidth, fh = frame.offsetHeight;
  frame.style.transform = `scale(${Math.min(1, (vp.width - 48) / fw, (vp.height - 48) / fh)})`;
}
addEventListener('resize', fit);

const start0 = Math.max(0, V.findIndex(v => '#' + v.id === location.hash || new URLSearchParams(location.search).get('v') === v.id));
fit(); show(start0);
})();
