// 나 여기 있어 v2 — 박수 두 번에 대답하는 폰
// 소리는 녹음·저장하지 않습니다. 20ms마다 크기와 높이만 계산하고 버립니다.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  const HERE = ['여기요, 여기!', '네, 여기 있어요!', '여기예요, 소리 나는 쪽!'];
  const FOUND = ['찾았다! 반갑습니다.', '찾아 주셔서 고마워요.'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // 박수 판별 기준
  const GAP_MIN = 180, GAP_MAX = 850;   // 두 박수 사이 간격(ms)
  const DECAY_MS = 160;                 // 이 안에 확 줄어들어야 박수
  const RING_MAX = 60000;               // 최대 1분 대답
  const QUIET_AFTER = 3000;             // 대답이 끝난 뒤 듣지 않는 시간

  let state = 'idle';                   // idle | listen | answer
  let ctx = null, master = null, noise = null;
  let mic = null, an = null, tbuf = null, fbuf = null;
  let tickT = null, guardT = null, ringT = null, ringStart = 0, ringN = 0;
  let lock = null, needRestart = false;
  let floor = 0.003, prev = 0, cand = null, claps = [], refr = 0, quietUntil = 0;
  let onsets = [], pend = 0;           // 짧은 소리가 난 시각들, 확정 대기 시각

  const show = id => ['start', 'listen', 'answer'].forEach(s => $(s).classList.toggle('on', s === id));
  const setL = (t, err) => { $('ltxt').textContent = t; $('ltxt').classList.toggle('err', !!err); };
  let hintT = null;
  const hint = t => { $('lhint').textContent = t; clearTimeout(hintT); hintT = setTimeout(() => { $('lhint').textContent = ''; }, 3500); };

  /* ---------- 소리 ---------- */
  function ensureAudio() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createDynamicsCompressor();
        master.threshold.value = -12; master.ratio.value = 6;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start();
      if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
    } catch (e) { /* 소리 장치가 없어도 화면은 동작 */ }
  }

  // 방향을 찾기 쉬운 "삐빅": 높이가 섞인 짧은 소리 두 번
  function chirp() {
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < 2; i++) {
      const t = t0 + i * 0.17;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(3600, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.13);
      const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 1500;
      ng.gain.setValueAtTime(0.9, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(hp); hp.connect(ng); ng.connect(master); n.start(t);
    }
  }

  function say(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 1.05; u.pitch = 1.05; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------- 시작 · 끝 ---------- */
  async function start() {
    if (state !== 'idle') return;
    $('smsg').textContent = '';
    ensureAudio();
    try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { $('smsg').textContent = '이 브라우저는 마이크를 쓸 수 없어요. Chrome이나 Safari로 열어 주세요.'; return; }
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      $('smsg').textContent = '마이크를 허용해야 박수를 들을 수 있어요. 주소창 옆 자물쇠에서 마이크를 허용해 주세요.';
      return;
    }
    const src = ctx.createMediaStreamSource(mic);
    an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0;
    src.connect(an);
    tbuf = new Float32Array(an.fftSize); fbuf = new Float32Array(an.frequencyBinCount);
    mic.getAudioTracks()[0].addEventListener('ended', () => fail('마이크가 꺼졌어요 · 탭해서 다시 시작'));

    floor = 0.003; prev = 0; cand = null; claps = []; onsets = []; pend = 0; refr = 0; quietUntil = Date.now() + 800; needRestart = false;
    state = 'listen'; show('listen'); setL('듣는 중 · 박수 두 번');
    getLock(); watchBattery();
    tickT = setInterval(tick, 20);
    guardT = setInterval(guard, 4000);
  }

  function stopAll() {
    clearInterval(tickT); clearInterval(guardT); clearInterval(ringT);
    tickT = guardT = ringT = null;
    if (mic) { mic.getTracks().forEach(t => t.stop()); mic = null; }
    if (navigator.vibrate) navigator.vibrate(0);
    try { speechSynthesis.cancel(); } catch (e) {}
    if (lock) { lock.release().catch(() => {}); lock = null; }
    try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {}
    state = 'idle'; show('start');
  }

  function fail(msg) { needRestart = true; setL(msg, true); }

  /* ---------- 박수 판별 ---------- */
  function tick() {
    an.getFloatTimeDomainData(tbuf);
    let sum = 0;
    for (let i = 0; i < tbuf.length; i++) sum += tbuf[i] * tbuf[i];
    const rms = Math.sqrt(sum / tbuf.length), now = performance.now();
    $('dot').style.transform = 'scale(' + (1 + Math.min(2.5, rms * 40)).toFixed(2) + ')';

    if (state !== 'listen' || Date.now() < quietUntil) { prev = rms; cand = null; pend = 0; return; }
    if (pend && now > pend) { pend = 0; claps = []; answer(); return; }  // 두 번 뒤 조용함 = 확정

    if (cand) {
      cand.peak = Math.max(cand.peak, rms);
      const age = now - cand.t;
      if (rms < cand.peak * 0.35 && age <= DECAY_MS) {        // 확 줄었다 = 짧은 충격음
        if (cand.hf) clap(cand.t);
        cand = null; refr = now + 90;
      } else if (age > DECAY_MS) {                            // 오래 이어짐 = 말소리·음악
        cand = null; refr = now + 250;
      }
    } else if (now > refr && rms > Math.max(floor * 7, 0.012) && rms > prev * 2.5) {
      onsets.push(now); onsets = onsets.filter(x => now - x < 3000);
      pend = 0;                                               // 세 번째 소리 = 박수 두 번이 아님(키보드 등)
      an.getFloatFrequencyData(fbuf);                         // 높은 소리 비중 확인
      const hz = ctx.sampleRate / an.fftSize, lo = Math.round(100 / hz), cut = Math.round(2000 / hz);
      let all = 0, high = 0;
      for (let i = lo; i < fbuf.length; i++) { const p = Math.pow(10, fbuf[i] / 10); all += p; if (i >= cut) high += p; }
      cand = { t: now, peak: rms, hf: all > 0 && high / all > 0.25 };
    } else {
      floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 0.995 + rms * 0.005;  // 주변 소음 기준 자동 조정
      if (floor < 0.0008) floor = 0.0008;
    }
    prev = rms;
  }

  function clap(t) {
    const dot = $('dot'); dot.classList.add('hit'); setTimeout(() => dot.classList.remove('hit'), 300);
    claps = claps.filter(x => t - x < 1000);
    const last = claps.length ? claps[claps.length - 1] : null;
    if (last !== null && t - last >= GAP_MIN && t - last <= GAP_MAX) {
      const before = onsets.filter(x => x < last - 5);
      const quietBefore = !before.length || last - before[before.length - 1] > 700;  // 앞도 조용해야 함
      claps = [];
      if (quietBefore) pend = t + 450;                        // 뒤로 0.45초 조용하면 대답
    } else claps.push(t);
  }

  /* ---------- 대답 ---------- */
  function answer() {
    state = 'answer'; show('answer');
    ringStart = Date.now(); ringN = 0;
    cycle(); ringT = setInterval(cycle, 2000);
  }
  function cycle() {
    if (Date.now() - ringStart > RING_MAX) { stopAnswer(false); return; }
    chirp();
    if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
    if (ringN % 2 === 0) setTimeout(() => { if (state === 'answer') say(pick(HERE)); }, 650);
    ringN++;
  }
  function stopAnswer(found) {
    clearInterval(ringT); ringT = null;
    if (navigator.vibrate) navigator.vibrate(0);
    try { speechSynthesis.cancel(); } catch (e) {}
    if (found) say(pick(FOUND));
    quietUntil = Date.now() + QUIET_AFTER + (found ? 1500 : 0);
    claps = []; cand = null; pend = 0;
    state = 'listen'; show('listen');
  }

  /* ---------- 끊기지 않게 지키기 ---------- */
  async function getLock() {
    if (!('wakeLock' in navigator)) { hint('이 브라우저는 화면 유지를 못 해요 · 화면 자동 꺼짐 시간을 늘려 주세요'); return; }
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { hint('화면 유지가 안 돼요 · 화면 자동 꺼짐 시간을 늘려 주세요'); }
  }
  function guard() {
    if (state === 'idle') return;
    if (ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      setTimeout(() => { if (ctx.state !== 'running') fail('소리가 멈췄어요 · 탭해서 다시 시작'); }, 800);
    }
    if (mic && mic.getAudioTracks()[0].readyState === 'ended') fail('마이크가 꺼졌어요 · 탭해서 다시 시작');
    if (!lock && document.visibilityState === 'visible') getLock();
  }
  function watchBattery() {
    if (!navigator.getBattery) return;
    navigator.getBattery().then(b => {
      const f = () => { if (state !== 'idle' && !needRestart) setL(b.charging ? '듣는 중 · 박수 두 번' : '듣는 중 · 충전기에 꽂아 두면 계속 들을 수 있어요'); };
      f(); b.addEventListener('chargingchange', f);
    }).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state !== 'idle') {
      if (ctx) ctx.resume().catch(() => {});
      if (!lock) getLock();
    }
  });

  /* ---------- 탭 ---------- */
  $('start').addEventListener('click', e => { if (e.target.closest('.sm')) return; start(); });
  $('previewBtn').addEventListener('click', () => { ensureAudio(); chirp(); setTimeout(() => say(HERE[0]), 450); });

  // 듣기 화면: 탭 = 안내, 길게 누름(1초) = 끝내기, 오류 상태에서 탭 = 다시 시작
  let pressT = null;
  $('listen').addEventListener('pointerdown', () => { pressT = setTimeout(() => { pressT = null; stopAll(); }, 1000); });
  $('listen').addEventListener('pointerup', () => {
    if (!pressT) return;
    clearTimeout(pressT); pressT = null;
    if (needRestart) { stopAll(); start(); return; }
    ensureAudio();
    hint('듣는 중입니다 · 끝내려면 길게 누르세요');
  });
  $('listen').addEventListener('pointercancel', () => { clearTimeout(pressT); pressT = null; });
  $('answer').addEventListener('click', () => stopAnswer(true));

  /* ---------- 설치 · 오프라인 ---------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  let deferred = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('installBtn').hidden = false; });
  if (isIOS && !standalone) $('installBtn').hidden = false;
  $('installBtn').addEventListener('click', async () => {
    if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; $('installBtn').hidden = true; }
    else if (isIOS) $('smsg').textContent = 'Safari 아래쪽 공유 버튼 → “홈 화면에 추가”를 누르세요.';
  });
  window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });
})();
