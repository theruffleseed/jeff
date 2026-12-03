(() => {
  const status = document.getElementById('status');
  const text = document.getElementById('status-text');

  async function check() {
    try {
      const response = await fetch('./health?t=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) throw new Error('health ' + response.status);
      const data = await response.json();
      if (!data.ok) throw new Error('not ok');
      status.className = 'status online';
      text.textContent = 'online';
    } catch (error) {
      status.className = 'status offline';
      text.textContent = 'offline';
    }
  }

  check();
  setInterval(check, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
})();
