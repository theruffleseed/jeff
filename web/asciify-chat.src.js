import { background, drift } from 'asciify-engine/kit';

const host = document.getElementById('chat-field');
const pane = document.getElementById('pane-chat');

let bg = null;
let paneObserver = null;

if (host) {
  try {
    bg = background(host, {
      preset: drift,
      cellSize: 9,
      speed: 1.65,
      mark: 'dot',
      opacity: 0.55,
      palette: 'var(--muted, #8b9188)',
      cursor: false,
    });
  } catch (error) {
    console.warn('Asciify chat background unavailable:', error);
  }
}

if (bg) {
  if (pane) {
    paneObserver = new MutationObserver(() => {
      if (!bg) return;
      if (pane.classList.contains('hidden')) bg.pause();
      else bg.play();
    });
    paneObserver.observe(pane, { attributes: true, attributeFilter: ['class'] });
  }

  document.addEventListener('visibilitychange', () => {
    if (!bg) return;
    if (document.hidden) bg.pause();
    else bg.play();
  });

  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    paneObserver?.disconnect();
    bg?.destroy();
    bg = null;
  });
}
