/* YibbYibb app logic */
(function () {
  'use strict';

  const CATS = [
    ['petty', 'Petty Grievances'], ['food', 'Food Crimes'], ['adulting', 'Adulting Is a Scam'],
    ['maincharacter', 'Main Character Energy'], ['office', 'Office Nonsense'], ['family', 'Family Group Chat'],
    ['guilty', 'Guilty Pleasures'], ['questionable', 'Questionable Life Choices'], ['wyr', 'Would You Rather: Unhinged']
  ];
  const DECK = 2; // bump when categories change so saved topic picks reset
  const ORDER_LABEL = { random: 'Random', reviewed: 'Most reviewed', liked: 'Most liked', disliked: 'Most disliked' };
  const DEBATE_SIDES = [
    'Youngest player argues for. Oldest argues against.',
    'Person to your left argues for. Person to your right argues against.',
    'Whoever drew this card argues for. Everyone else argues against.',
    'Next birthday argues for. Most recent birthday argues against.',
    'Left side of the room argues for. Right side argues against.',
    'Tallest player argues for. Shortest player argues against.'
  ];
  const DEF_TEXT = '#22140C', DEF_BG = '#F6EFDD';
  const DESIGNS = window.YAK_DESIGNS, FONTS = window.YAK_FONTS;
  const CFG = window.YAK_CONFIG || {};
  const ONLINE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const KEY = 'yakstack', RKEY = 'yakstack_ratings';

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() :
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  const S = Object.assign({
    design: 'deco', photo: null, font: 0, text: null, bg: null, sound: true,
    family: false, topics: null, order: 'random', votes: {}, synced: {}, tipShown: false, deviceId: null
  }, store.get(KEY, {}));
  if (!S.deviceId) S.deviceId = uuid();
  if (S.deck !== DECK) { S.topics = null; S.deck = DECK; }
  const save = () => store.set(KEY, S);
  save();

  let R = store.get(RKEY, { at: 0, r: {} });   // global ratings cache {pid:[likes,dislikes]}
  let P = [];                                    // prompts [id, cat, kids(0/1), text]
  const byId = new Map();

  /* ---------- helpers ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const design = () => DESIGNS.find(d => d.id === S.design) || DESIGNS[0];
  const frontDesign = () => S.design === 'photo' ? DESIGNS[0] : design();
  const voteVal = v => v === 'like' ? 1 : v === 'dis' ? -1 : 0;

  function applyTheme() {
    const T = window.YAK_THEME_COLORS || {};
    const t = T[S.design] ? S.design : 'deco';
    document.documentElement.setAttribute('data-theme', t);
    const m = document.querySelector('meta[name=theme-color]');
    if (m && T[t]) m.setAttribute('content', T[t]);
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }

  function counts(pid) {
    const base = R.r[pid] || [0, 0];
    let l = base[0], d = base[1];
    const now = voteVal(S.votes[pid]), was = ONLINE ? voteVal(S.synced[pid]) : 0;
    if (now !== was) {
      if (was === 1) l--; if (was === -1) d--;
      if (now === 1) l++; if (now === -1) d++;
    }
    return [Math.max(0, l), Math.max(0, d)];
  }

  /* ---------- sound ---------- */
  let ac = null, noise = null, gestured = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { gestured = true; }, { capture: true, passive: true }));
  function audio() {
    if (!S.sound || !gestured) return null;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      if (!noise) {
        noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
        const ch = noise.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      }
      return ac;
    } catch (e) { return null; }
  }
  function swish(t0, dur, freq, gain) {
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(ac.destination);
    src.start(t0); src.stop(t0 + dur + 0.03);
  }
  function shuffleSound() {
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.02;
    for (let i = 0; i < 11; i++) swish(t + i * 0.034 + Math.random() * 0.01, 0.05, 2200 + Math.random() * 2200, 0.1 + Math.random() * 0.08);
    swish(t + 0.42, 0.09, 900, 0.16);
  }
  function flipSound() { const a = audio(); if (a) swish(a.currentTime + 0.01, 0.13, 1700, 0.14); }
  function slideSound() { const a = audio(); if (a) swish(a.currentTime + 0.01, 0.2, 2600, 0.08); }

  /* ---------- global ratings (Supabase) ---------- */
  async function rpc(fn, body) {
    const res = await fetch(`${CFG.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CFG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CFG.SUPABASE_ANON_KEY}` },
      body: JSON.stringify(body || {})
    });
    if (!res.ok) throw new Error('rpc ' + fn + ' ' + res.status);
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }
  async function fetchRatings(force) {
    if (!ONLINE || !navigator.onLine) return;
    if (!force && Date.now() - R.at < 5 * 60 * 1000) return;
    try {
      const r = await rpc('get_ratings');
      R = { at: Date.now(), r: r || {} };
      store.set(RKEY, R);
    } catch (e) { /* keep cache */ }
  }
  let flushing = false;
  async function flushVotes() {
    if (!ONLINE || flushing || !navigator.onLine) return;
    const pending = [];
    const ids = new Set([...Object.keys(S.votes), ...Object.keys(S.synced)]);
    ids.forEach(pid => {
      const now = voteVal(S.votes[pid]), was = voteVal(S.synced[pid]);
      if (now !== was) pending.push({ p: +pid, v: now });
    });
    if (!pending.length) return;
    flushing = true;
    try {
      for (let i = 0; i < pending.length; i += 200) {
        const batch = pending.slice(i, i + 200);
        await rpc('cast_votes', { p_device: S.deviceId, p_votes: batch });
        batch.forEach(({ p, v }) => {
          const base = R.r[p] || [0, 0], was = voteVal(S.synced[p]);
          if (was === 1) base[0]--; if (was === -1) base[1]--;
          if (v === 1) base[0]++; if (v === -1) base[1]++;
          R.r[p] = [Math.max(0, base[0]), Math.max(0, base[1])];
          if (v === 0) delete S.synced[p]; else S.synced[p] = v === 1 ? 'like' : 'dis';
        });
        save(); store.set(RKEY, R);
      }
    } catch (e) { /* retry later */ }
    flushing = false;
  }
  window.addEventListener('online', () => { flushVotes(); fetchRatings(true); });

  /* ---------- card front ---------- */
  function qSize(text, fontIdx) {
    const n = text.length;
    let s = n <= 45 ? 23 : n <= 80 ? 20 : n <= 120 ? 18 : 16;
    const name = FONTS[fontIdx][0];
    if (name === 'Script') s *= 1.3;
    if (name === 'Abril bold' || name === 'Cinzel') s *= 0.92;
    return Math.round(s) + 'px';
  }
  function styleFront(el) {
    const d = frontDesign();
    const bgc = S.bg || DEF_BG;
    el.style.setProperty('--fr', d.frame);
    el.style.setProperty('--ac', d.accent);
    el.style.setProperty('--bgc', bgc);
    el.style.setProperty('--txt', S.text || DEF_TEXT);
    el.style.setProperty('--ff', FONTS[S.font] ? FONTS[S.font][1] : FONTS[0][1]);
    return bgc;
  }
  function renderFront(el, p, opts = {}) {
    const bgc = styleFront(el);
    const [id, cat, , text] = p;
    let rate = '';
    if (!opts.noRating) {
      const [l, d] = counts(id), t = l + d;
      rate = t
        ? `<div class="cf-rate">${Math.round(l / t * 100)}% liked · ${t.toLocaleString()} vote${t === 1 ? '' : 's'}<div class="cf-bar"><span style="width:${Math.round(l / t * 100)}%"></span></div></div>`
        : `<div class="cf-rate">No votes yet. Be the first.</div>`;
    }
    const side = CATS[cat][0] === 'debate' ? `<div class="cf-side">${esc(DEBATE_SIDES[id % DEBATE_SIDES.length])}</div>` : '';
    const v = S.votes[id];
    const you = opts.noRating ? '' : `<div class="cf-you">${v ? 'Your vote: ' + ({ like: 'Like', dis: 'Dislike', skip: 'Skipped' })[v] + '. Tap a button to change it.' : ''}</div>`;
    el.style.setProperty('--qs', qSize(text, S.font));
    el.innerHTML = `<div class="cf-in">
      <svg class="cf-crest" viewBox="0 0 168 192" style="--cut:${bgc}" aria-hidden="true"><use href="#mk"/></svg>
      <div class="cf-cat">${esc(CATS[cat][1])}</div>${rate}
      <div class="cf-q">${esc(text)}</div>${side}${you}</div>`;
  }
  function backHTML() {
    if (S.design === 'photo' && S.photo) {
      return `<div class="photo-back" style="background-image:url('${S.photo}')"></div>${window.YAK_PHOTO_FRAME}`;
    }
    return design().back;
  }

  /* ---------- splash ---------- */
  function runSplash() {
    const sp = $('splash');
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      show('home');
    };
    sp.classList.add('play');
    setTimeout(shuffleSound, 2600);
    setTimeout(finish, 3900);
    sp.addEventListener('click', () => { audio(); finish(); }, { once: true });
  }

  /* ---------- home ---------- */
  function topicSet() { return S.topics ? new Set(S.topics) : new Set(CATS.map((_, i) => i)); }
  function renderHome() {
    const fam = $('row-family');
    fam.setAttribute('aria-checked', String(S.family));
    const n = topicSet().size;
    $('topics-summary').textContent = n === CATS.length ? `All ${CATS.length} categories` :
      n <= 2 ? [...topicSet()].map(i => CATS[i][1]).join(', ') : `${n} of ${CATS.length} categories`;
    $('sel-order').value = S.order;
    $('home-err').textContent = '';
  }
  $('row-family').addEventListener('click', () => { S.family = !S.family; save(); renderHome(); });
  $('row-topics').addEventListener('click', () => { openTopics(); });
  $('btn-settings').addEventListener('click', () => { openSettings(); });
  $('sel-order').addEventListener('change', e => { S.order = e.target.value; save(); });
  $('btn-deal').addEventListener('click', () => { audio(); deal(); });

  /* ---------- topics ---------- */
  let tmpTopics = null;
  function openTopics() {
    tmpTopics = topicSet();
    $('topics-err').textContent = '';
    $('family-note').hidden = !S.family;
    const chips = $('chips');
    chips.innerHTML = CATS.map((c, i) => `<button data-i="${i}" aria-pressed="false"><svg><use href="#i-check"/></svg>${esc(c[1])}</button>`).join('');
    syncTopics();
    show('topics');
  }
  function syncTopics() {
    $('chips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(tmpTopics.has(+b.dataset.i))));
    $('row-all').setAttribute('aria-checked', String(tmpTopics.size === CATS.length));
    $('topics-count').textContent = `${tmpTopics.size} of ${CATS.length}`;
  }
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i;
    tmpTopics.has(i) ? tmpTopics.delete(i) : tmpTopics.add(i);
    $('topics-err').textContent = '';
    syncTopics();
  });
  $('row-all').addEventListener('click', () => {
    tmpTopics = tmpTopics.size === CATS.length ? new Set() : new Set(CATS.map((_, i) => i));
    $('topics-err').textContent = '';
    syncTopics();
  });
  $('topics-save').addEventListener('click', () => {
    if (!tmpTopics.size) { $('topics-err').textContent = 'Pick at least one topic.'; return; }
    S.topics = tmpTopics.size === CATS.length ? null : [...tmpTopics].sort((a, b) => a - b);
    save(); renderHome(); show('home');
  });
  $('topics-back').addEventListener('click', () => { renderHome(); show('home'); });

  /* ---------- settings ---------- */
  const SAMPLE = [0, 7, 1, "What's your ultimate comfort meal?"];
  function renderDesigns() {
    const tiles = DESIGNS.map(d => `<button class="design" data-id="${d.id}" aria-pressed="${S.design === d.id}">
      <span class="thumb">${d.back}</span>${esc(d.name)}</button>`);
    const photoThumb = S.photo
      ? `<span class="thumb"><span class="photo-back" style="background-image:url('${S.photo}')"></span>${window.YAK_PHOTO_FRAME}</span>`
      : `<span class="thumb"><span class="add"><svg><use href="#i-photo"/></svg>Add your photo</span></span>`;
    tiles.push(`<button class="design" data-id="photo" aria-pressed="${S.design === 'photo'}">${photoThumb}${S.photo ? (S.design === 'photo' ? 'Tap to change' : 'Your photo') : 'Your photo'}</button>`);
    $('designs').innerHTML = tiles.join('');
  }
  function renderPreview() { renderFront($('preview'), SAMPLE, { noRating: true }); }
  function openSettings() {
    renderDesigns();
    $('sel-font').innerHTML = FONTS.map((f, i) => `<option value="${i}" style="font-family:${f[1].replace(/"/g, "'")}">${esc(f[0])}</option>`).join('');
    $('sel-font').value = String(S.font);
    $('in-text').value = (S.text || DEF_TEXT).toLowerCase();
    $('in-bg').value = (S.bg || DEF_BG).toLowerCase();
    $('row-sound').setAttribute('aria-checked', String(S.sound));
    $('photo-err').textContent = '';
    renderPreview();
    show('settings');
  }
  $('designs').addEventListener('click', e => {
    const b = e.target.closest('.design'); if (!b) return;
    const id = b.dataset.id;
    $('photo-err').textContent = '';
    if (id === 'photo') {
      if (!S.photo || S.design === 'photo') { $('photo-input').click(); return; }
    }
    S.design = id; save(); applyTheme(); renderDesigns(); renderPreview();
  });
  $('photo-input').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) { $('photo-err').textContent = 'Choose an image file.'; return; }
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const max = 720, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const data = c.toDataURL('image/jpeg', 0.8);
      const prev = { photo: S.photo, design: S.design };
      S.photo = data; S.design = 'photo';
      if (!save()) { Object.assign(S, prev); save(); $('photo-err').textContent = "That photo is too large to save. Try a smaller one."; return; }
      applyTheme(); renderDesigns(); renderPreview();
    };
    img.onerror = () => { URL.revokeObjectURL(url); $('photo-err').textContent = "That photo couldn't be opened. Try another one."; };
    img.src = url;
  });
  $('sel-font').addEventListener('change', e => { S.font = +e.target.value; save(); renderPreview(); });
  $('in-text').addEventListener('input', e => { S.text = e.target.value; save(); renderPreview(); });
  $('in-bg').addEventListener('input', e => { S.bg = e.target.value; save(); renderPreview(); });
  $('btn-reset-front').addEventListener('click', () => {
    S.font = 0; S.text = null; S.bg = null; save();
    $('sel-font').value = '0'; $('in-text').value = DEF_TEXT.toLowerCase(); $('in-bg').value = DEF_BG.toLowerCase();
    renderPreview();
  });
  $('row-sound').addEventListener('click', () => {
    S.sound = !S.sound; save();
    $('row-sound').setAttribute('aria-checked', String(S.sound));
    syncSoundIcon();
  });
  $('settings-back').addEventListener('click', () => { renderHome(); show('home'); });

  /* ---------- play ---------- */
  let deck = [], pos = 0, maxSeen = 0, busy = false;
  const dirs = {};
  const card = $('card'), inner = card.querySelector('.inner');

  // Strong random numbers (crypto) for the shuffle.
  function rnd(n) {
    if (window.crypto && crypto.getRandomValues) {
      const lim = Math.floor(4294967296 / n) * n, b = new Uint32Array(1);
      do { crypto.getRandomValues(b); } while (b[0] >= lim);
      return b[0] % n;
    }
    return Math.random() * n | 0;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // Remember which cards this phone has already shown, so new cards come first
  // and nothing repeats until the whole pool has been seen.
  function markSeen(id) {
    if (!S.seenIds) S.seenIds = [];
    if (S.seenIds[S.seenIds.length - 1] === id) return;
    const i = S.seenIds.indexOf(id); if (i >= 0) S.seenIds.splice(i, 1);
    S.seenIds.push(id);
    if (S.seenIds.length > 5000) S.seenIds.splice(0, S.seenIds.length - 5000);
    save();
  }
  function buildDeck() {
    const ts = topicSet();
    let pool = P.filter(p => ts.has(p[1]) && (!S.family || p[2] === 1));
    pool = shuffle(pool.slice());
    if (S.order !== 'random') {
      const score = p => {
        const [l, d] = counts(p[0]), t = l + d;
        if (S.order === 'reviewed') return t;
        const pct = (l + 1) / (t + 2);
        return S.order === 'liked' ? pct + t * 1e-7 : (1 - pct) + t * 1e-7;
      };
      const sc = new Map(pool.map(p => [p[0], score(p)]));
      pool.sort((a, b) => sc.get(b[0]) - sc.get(a[0]));
    }
    // Unseen cards first; already-seen cards go to the back, oldest-seen first.
    const seen = new Map((S.seenIds || []).map((id, i) => [id, i]));
    const fresh = pool.filter(p => !seen.has(p[0]));
    if (!fresh.length) { // every card in this pool has been seen: start a new cycle
      const ids = new Set(pool.map(p => p[0]));
      S.seenIds = (S.seenIds || []).filter(id => !ids.has(id)); save();
      return pool;
    }
    const old = pool.filter(p => seen.has(p[0]));
    if (S.order === 'random') old.sort((a, b) => seen.get(a[0]) - seen.get(b[0]));
    return fresh.concat(old);
  }
  function syncSoundIcon() {
    const b = $('play-sound');
    b.querySelector('use').setAttribute('href', S.sound ? '#i-sound' : '#i-mute');
    b.setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off');
  }
  function renderCard() {
    const p = deck[pos];
    markSeen(p[0]);
    renderFront($('card-front'), p);
    document.querySelectorAll('#vote button').forEach(b => b.classList.toggle('sel', S.votes[p[0]] === b.dataset.v));
    $('counter').textContent = `Card ${(pos + 1).toLocaleString()} of ${deck.length.toLocaleString()}`;
    $('btn-prev').setAttribute('aria-disabled', String(pos === 0));
    $('btn-fwd').classList.toggle('hide', !(pos < maxSeen));
  }
  function snap(fn) {
    card.style.transition = 'none'; inner.style.transition = 'none';
    fn(); void card.offsetWidth;
    card.style.transition = ''; inner.style.transition = '';
  }
  function flipIn(delay) {
    setTimeout(() => { flipSound(); card.classList.add('flipped'); setTimeout(() => { busy = false; }, 550); }, delay);
  }
  function deal() {
    if (!P.length) { $('home-err').textContent = "Cards couldn't load. Check your connection and reopen the app."; return; }
    deck = buildDeck();
    if (!deck.length) { $('home-err').textContent = 'No cards match. Pick more topics or turn off Family Mode.'; return; }
    pos = 0; maxSeen = 0; Object.keys(dirs).forEach(k => delete dirs[k]);
    $('card-back').innerHTML = backHTML();
    $('play-order').textContent = ORDER_LABEL[S.order];
    $('done').hidden = true;
    syncSoundIcon();
    busy = true;
    snap(() => { card.classList.remove('out-r', 'out-l', 'out-u', 'flipped'); renderCard(); });
    show('play');
    shuffleSound();
    if (!S.tipShown) { $('tip').hidden = false; return; }
    flipIn(800);
  }
  $('btn-tip').addEventListener('click', () => {
    S.tipShown = true; save();
    $('tip').hidden = true;
    flipIn(300);
  });
  function goNext(dir) {
    slideSound();
    card.classList.add('out-' + dir);
    setTimeout(() => {
      pos++;
      if (pos >= deck.length) { $('done').hidden = false; busy = false; return; }
      const isNew = pos > maxSeen;
      if (isNew) maxSeen = pos;
      snap(() => {
        card.classList.remove('out-r', 'out-l', 'out-u');
        card.classList.toggle('flipped', !isNew);
        renderCard();
      });
      if (isNew) flipIn(250); else busy = false;
    }, 420);
  }
  $('vote').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || busy || !card.classList.contains('flipped')) return;
    busy = true;
    const v = b.dataset.v, pid = deck[pos][0];
    S.votes[pid] = v; save();
    const dir = v === 'like' ? 'r' : v === 'dis' ? 'l' : 'u';
    dirs[pos] = dir;
    renderCard();
    goNext(dir);
    flushVotes();
  });
  $('btn-fwd').addEventListener('click', () => {
    if (busy || !(pos < maxSeen)) return;
    busy = true;
    goNext(dirs[pos] || 'u');
  });
  $('btn-prev').addEventListener('click', () => {
    if (busy || pos === 0) return;
    busy = true;
    $('done').hidden = true;
    pos--;
    const dir = dirs[pos] || 'u';
    slideSound();
    snap(() => {
      card.classList.remove('out-r', 'out-l', 'out-u');
      card.classList.add('flipped', 'out-' + dir);
      renderCard();
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.classList.remove('out-' + dir);
      setTimeout(() => { busy = false; }, 420);
    }));
  });
  $('btn-reshuffle').addEventListener('click', () => { deal(); });
  $('btn-newtopics').addEventListener('click', () => { $('done').hidden = true; openTopics(); });
  $('play-home').addEventListener('click', () => { renderHome(); show('home'); });
  $('play-sound').addEventListener('click', () => { S.sound = !S.sound; save(); syncSoundIcon(); });

  /* ---------- start ---------- */
  async function loadPrompts() {
    try {
      const res = await fetch('prompts.json', { cache: 'no-cache' });
      const data = await res.json();
      P = data.p;
      P.forEach(p => byId.set(p[0], p));
    } catch (e) {
      $('home-err').textContent = "Cards couldn't load. Check your connection and reopen the app.";
    }
  }

  applyTheme();
  renderHome();
  runSplash();
  loadPrompts();
  fetchRatings(false).then(flushVotes);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
