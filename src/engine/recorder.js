// One-click screen recording of the current tab → downloads .mp4 (Chrome 126+) or .webm.
// cropEl (optional): record only that element's area (Region Capture, Chrome) — used by reel mode.

const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

export async function captureTab({ cropEl, fps = 60 } = {}) {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: fps }, displaySurface: 'browser', cursor: 'never' },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
  });
  const [track] = stream.getVideoTracks();
  if (cropEl && window.CropTarget && track.cropTo) {
    try { await track.cropTo(await CropTarget.fromElement(cropEl)); } catch (e) { console.warn('crop failed', e); }
  }
  const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 16_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  return {
    start() { rec.start(250); },
    stop(name = 'site-build') {
      return new Promise((resolve) => {
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${name}.${(rec.mimeType || '').includes('mp4') ? 'mp4' : 'webm'}`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          resolve();
        };
        if (rec.state !== 'inactive') rec.stop();
      });
    },
  };
}

/** Shows a "Start recording" button; resolves with a ready (not yet started) recorder, or null. */
export function recordGate({ cropEl, label = 'Start recording' } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'sb-rec';
    wrap.innerHTML = `<div><button type="button"><i></i>${label}</button>
      <p>choose “This tab” → Share · recording stops by itself and downloads</p></div>`;
    const params = new URLSearchParams(location.search);
    const [,dir,id] = location.pathname.match(/^\/(web|crowd|phone)\/([\w-]+)\.html$/) || [];
    const site = id || params.get('site') || 'noir';
    if (site !== 'all' && !site.includes(',') && (dir || /\/(reel|device)\.html$/.test(location.pathname))) {
      const mode = dir === 'crowd' ? 'crowd' : location.pathname === '/device.html' ? 'device'
        : params.get('format') === 'reel' || params.get('v') === 'web' ? 'reel' : dir === 'web' ? 'desktop' : 'app';
      const link = document.createElement('a');
      link.href = '/studio.html?' + new URLSearchParams({site,mode,speed:params.get('speed')||'1'});
      link.className = 'sb-studio';
      link.textContent = 'Open 4K Recorder · MP4 ↗';
      wrap.firstElementChild.append(link);
    }
    (document.body || document.documentElement).appendChild(wrap);
    wrap.querySelector('button').addEventListener('click', async () => {
      let rec = null;
      try { rec = await captureTab({ cropEl }); } catch (e) { console.warn('recording cancelled', e); }
      wrap.remove();
      document.documentElement.classList.add('is-recording');
      await new Promise((r) => setTimeout(r, 900)); // let the "sharing this tab" bar settle
      resolve(rec);
    }, { once: true });
  });
}
