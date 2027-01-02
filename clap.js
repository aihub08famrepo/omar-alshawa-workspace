/* fäm assistant: clap to call the robot.
   Listens to the microphone ON THIS DEVICE ONLY for a double clap (two sharp claps within about half a second).
   Nothing is recorded, stored or sent anywhere: each 10 ms of sound is measured (how loud, how sudden) and thrown away.
   A clap is loud, starts suddenly and dies away within a tenth of a second; talking, music, a door or a single knock do not pass.
   FAM_CLAP.start(onDoubleClap) / FAM_CLAP.stop() / FAM_CLAP.on / FAM_CLAP.paused = fn returning true while it must not listen. */
(function (root) {
  'use strict';
  let stream = null, ctx = null, reader = null, timer = null, running = false, onDouble = null;
  let bg = 0.004, bgPeak = 0.02, pending = null, lastClap = -1e9, cool = 0, refractory = 0;
  const api = { on: false, paused: () => false, mode: '', test: null };

  // one block of samples (about 10 ms) at time t (ms)
  function block(buf, t) {
    let peak = 0, sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > peak) peak = v; sum += v * v; }
    const rms = Math.sqrt(sum / buf.length);
    if (api.paused()) { bg = bg * 0.95 + rms * 0.05; bgPeak = bgPeak * 0.95 + peak * 0.05; pending = null; return; }
    if (pending) {
      const age = t - pending.t;
      if (age > 25) pending.max = Math.max(pending.max, rms - pending.base);
      if (age >= 90) { // a clap has died away by now; a voice, music or a slam is still going
        const p = pending, rise = p.rms - p.base; pending = null;
        if (p.max < 0.6 * rise && rms - p.base < 0.45 * rise) clap(p.t);
      }
      return;
    }
    if (t > refractory && peak > 0.3 && peak > bgPeak * 2.2 && rms > bg * 1.8 && rms - bg > 0.04) {
      pending = { t, rms, base: bg, max: 0 }; refractory = t + 130; return;
    }
    bg = bg * 0.95 + rms * 0.05; bgPeak = bgPeak * 0.95 + peak * 0.05; // the normal level over the last fifth of a second
  }
  function clap(t) {
    if (t < cool) return;
    const gap = t - lastClap;
    if (gap > 160 && gap < 800) { lastClap = -1e9; cool = t + 2500; try { onDouble && onDouble(); } catch (e) {} }
    else lastClap = t;
  }
  api.test = (buf, t, cb) => { if (cb) onDouble = cb; block(buf, t); }; // for the checks

  async function start(cb) {
    onDouble = cb || onDouble;
    if (running) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    running = true; api.on = true;
    const track = stream.getAudioTracks()[0];
    // Chrome can read the microphone without a tap first this way; everywhere else the sound engine below is used
    if (root.MediaStreamTrackProcessor) {
      try {
        api.mode = 'frames';
        reader = new root.MediaStreamTrackProcessor({ track }).readable.getReader();
        const t0 = performance.now();
        (async () => {
          let buf = new Float32Array(0), at = 0;
          while (running) {
            const { value, done } = await reader.read(); if (done || !value) break;
            try {
              const n = value.numberOfFrames, rate = value.sampleRate || 48000;
              if (buf.length !== n) buf = new Float32Array(n);
              value.copyTo(buf, { planeIndex: 0, format: 'f32-planar' });
              const step = Math.max(64, Math.round(rate / 100));
              for (let i = 0; i < n; i += step) { block(buf.subarray(i, Math.min(n, i + step)), at); at += 1000 * Math.min(step, n - i) / rate; }
            } catch (e) { } finally { value.close(); }
          }
        })();
        return true;
      } catch (e) { reader = null; }
    }
    api.mode = 'audio';
    const AC = root.AudioContext || root.webkitAudioContext;
    ctx = new AC();
    const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 512; src.connect(an);
    const buf = new Float32Array(an.fftSize), rateMs = 1000 * an.fftSize / ctx.sampleRate;
    let at = 0;
    timer = setInterval(() => { if (ctx.state !== 'running') return; an.getFloatTimeDomainData(buf); block(buf, at); at += Math.max(rateMs, 10); }, 10);
    const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume(); };
    wake(); ['pointerdown', 'keydown', 'touchstart'].forEach(e => root.addEventListener(e, wake, { passive: true }));
    return true;
  }
  function stop() {
    running = false; api.on = false;
    try { reader && reader.cancel(); } catch (e) {} reader = null;
    clearInterval(timer); timer = null;
    try { ctx && ctx.close(); } catch (e) {} ctx = null;
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  }
  api.start = start; api.stop = stop;
  if (typeof module !== 'undefined') module.exports = api; else root.FAM_CLAP = api;
})(typeof window !== 'undefined' ? window : globalThis);
