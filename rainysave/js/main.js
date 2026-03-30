// RainySave — Main JS

// Live clock
function updateClock() {
  const el = document.getElementById('systemTime');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-US', { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

// Animate stat bars on load
window.addEventListener('DOMContentLoaded', () => {
  const fills = document.querySelectorAll('.stat-fill');
  fills.forEach(f => {
    const w = f.style.width;
    f.style.width = '0';
    setTimeout(() => { f.style.width = w; }, 100);
  });
});
