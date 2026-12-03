import { background, swell } from 'asciify-engine/kit';

const host = document.getElementById('asciify-bg');
const clear = document.getElementById('login-card');

let bg = null;

if (host) {
  try {
    bg = background(host, {
      preset: swell,
      clear: clear || undefined,
      palette: '#8fd3c7',
      cellSize: 11,
      speed: 1.45,
      opacity: 0.2,
      mark: 'dot',
      cursor: 'lantern',
      // `renderStyle: dots` is the dot mark above. The selected dither
      // strength is 0, so the Bayer algorithm is inert. `scene` and `word`
      // are Studio-only fields; the Swell preset's own scene is what keeps
      // this the Swell pattern rather than a generic flow field.
      dither: 0,
    });
  } catch (error) {
    console.warn('Asciify background unavailable:', error);
  }
}

if (bg) {
  document.addEventListener('visibilitychange', () => {
    if (!bg) return;
    if (document.hidden) bg.pause();
    else bg.play();
  });

  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) {
      bg?.destroy();
      bg = null;
    }
  });
}
