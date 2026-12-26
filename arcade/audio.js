// 10 Saniye Sonra • All sounds are local. Audio starts only inside a gesture.
(() => {
  'use strict';

  const scoreURL = new URL('loop.mp3', document.currentScript?.src || location.href);
  const settings = { music: .6, sfx: .75, muted: false };
  let ctx, score, fx, nativeTrack, started = false, hidden = false, loading = false;
  const samples = new Map(), voices = new Set(), lastPlayed = new Map();
  const level = key => (hidden || settings.muted ? 0 : settings[key]);
  const ramp = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds);

  // In a folder opened directly, fetching another file can violate origin
  // restrictions. The native player can play a local MP3 without any fetch.
  function useNativeTrack() {
    if (nativeTrack || !window.Audio) return;
    nativeTrack = new Audio(scoreURL.href);
    nativeTrack.loop = true;
    applyLevels();
  }

  function applyLevels() {
    if (ctx) {
      ramp(score.gain, level('music'), .055);
      ramp(fx.gain, level('sfx'), .018);
    }
    if (!nativeTrack) return;
    const volume = level('music');
    nativeTrack.volume = volume;
    if (!volume) nativeTrack.pause();
    else if (nativeTrack.paused) nativeTrack.play()?.catch(() => {});
  }

  async function loadScore() {
    if (loading || nativeTrack || !settings.music || settings.muted || hidden || navigator.onLine === false) return;
    if (!ctx || scoreURL.protocol === 'file:') return useNativeTrack();
    loading = true;
    try {
      const response = await fetch(scoreURL.href);
      if (!response.ok) return;
      const bytes = await response.arrayBuffer();
      const buffer = await new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(score);
      score.gain.cancelScheduledValues(ctx.currentTime);
      score.gain.setValueAtTime(0, ctx.currentTime);
      ramp(score.gain, level('music'), .17);
      source.start();
    } catch {
      useNativeTrack();
    }
  }

  function unlock() {
    if (hidden) return;
    if (!started) {
      started = true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          ctx = new AudioCtx();
          score = ctx.createGain();
          fx = ctx.createGain();
          score.gain.value = 0;
          fx.gain.value = level('sfx');
          score.connect(ctx.destination);
          fx.connect(ctx.destination);
          // Older iOS versions require an immediate playback on first touch.
          const silent = ctx.createBufferSource();
          silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          silent.connect(ctx.destination);
          silent.start();
        } catch {
          ctx?.close?.().catch(() => {});
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (nativeTrack && level('music') && nativeTrack.paused) applyLevels();
    loadScore();
  }

  function set(next = {}) {
    for (const key of ['music', 'sfx']) {
      if (Number.isFinite(next[key])) settings[key] = Math.max(0, Math.min(1, next[key]));
    }
    if (typeof next.muted === 'boolean') settings.muted = next.muted;
    if (!started) return;
    applyLevels();
    loadScore();
  }

  function suspend(value) {
    if (hidden === Boolean(value)) return;
    hidden = Boolean(value);
    if (!started) return;
    if (hidden) {
      for (const voice of voices) voice.stop();
      lastPlayed.clear();
      ctx?.suspend().catch(() => {});
    } else unlock();
    applyLevels();
  }

  // Soft transient designs. Each layer is a short resonant pitch glide or
  // filtered breath, with a curved attack and a zero-amplitude release.
  // Fields: start, length, Hz from/to, peak amplitude, attack share, air.
  const cues = {
    click: [[0,.066,680,393,.095,.08],[.013,.049,315,198,.06,.08]],
    tick: [[0,.095,521,481,.046,.06],[0,.038,790,622,.025,.16,1]],
    jump: [[0,.16,235,613,.092,.31],[.009,.098,390,701,.025,.4],[0,.129,410,1100,.063,.35,1]],
    land: [[0,.122,204,78,.089,.105],[0,.086,1020,210,.069,.136,1],[.035,.117,614,105,.043,.14,1]],
    plate: [[0,.125,169,101,.12,.06],[.046,.088,548,364,.074,.08],[.017,.078,440,910,.08,.12,1]],
    release: [[0,.088,319,194,.079,.14],[.015,.07,1074,370,.067,.25,1]],
    shard: [[0,.463,821,785,.073,.02],[.007,.319,1220,1177,.035,.045],[.074,.439,1056,1048,.046,.05],[.106,.406,824,784,.033,.13]],
    death: [[0,.39,331,102,.123,.067],[.02,.316,314,70,.056,.15],[.08,.28,721,108,.097,.14,1]],
    rewind: [[0,.428,250,1450,.091,.75,1],[.032,.386,145,480,.071,.71],[.162,.283,305,641,.035,.57],[.316,.359,451,263,.076,.05],[.323,.305,1480,311,.064,.12,1]],
    undo: [[0,.304,683,259,.077,.43],[0,.311,1400,190,.11,.35,1]],
    start: [[0,.325,191,392,.094,.21],[.039,.322,483,523,.051,.084],[0,.35,240,1550,.071,.26,1]],
    win: [[0,.334,208,265,.081,.11],[.025,.481,384,392,.074,.1],[.098,.595,505,523,.061,.084],[.16,.507,801,785,.044,.08],[0,.575,221,1522,.103,.231,1]],
    finish: [[0,.585,245,262,.08,.079],[.027,.734,378,393,.065,.13],[.118,.962,513,525,.048,.11],[.31,.885,736,785,.041,.09],[.44,.97,1106,1047,.026,.1],[0,1.29,218,1410,.095,.4,1]]
  };
  function render(layers) {
    const rate = 24000;
    const length = Math.ceil(rate * Math.max(...layers.map(([t,d]) => t+d))) + 1;
    const sound = ctx.createBuffer(1, length, rate);
    const wave = sound.getChannelData(0);
    const tau = 2 * Math.PI / rate;
    for (const [start, duration, low, high, peak, attack, air] of layers) {
      const n = Math.round(duration * rate);
      const offset = Math.round(start * rate);
      let phase = 0, filtered = 0, bass = 0;
      for (let i = 0; i < n; i++) {
        const t = i / (n-1);
        const hz = low * (high / low) ** t;
        const envelope = t < attack
          ? Math.sin(1.5707963 * t / attack) ** 2
          : ((1-t) / (1-attack)) ** 2;
        let sample;
        if (air) {
          filtered += (Math.random()*2 - 1 - filtered) * Math.min(.7, tau*hz);
          bass += (filtered - bass) * .05;
          sample = filtered - bass;
        } else {
          phase += tau * hz;
          sample = Math.sin(phase) + .061 * Math.sin(phase * 2.005);
        }
        wave[offset+i] += sample * envelope * peak;
      }
    }
    return sound;
  }
  function play(name) {
    if (!ctx || !level('sfx') || !Object.prototype.hasOwnProperty.call(cues, name) || voices.size >= 9) return;
    const now = ctx.currentTime;
    if (now - (lastPlayed.get(name) ?? -1) < (name === 'click' ? .055 : .095)) return;
    lastPlayed.set(name, now);
    if (!samples.has(name)) samples.set(name, render(cues[name]));
    const source = ctx.createBufferSource();
    source.buffer = samples.get(name);
    source.connect(fx);
    source.onended = () => { voices.delete(source); source.disconnect(); };
    voices.add(source);
    source.start();
  }
  globalThis.ArcadeSound = Object.freeze({unlock, play, set, suspend});
})();
