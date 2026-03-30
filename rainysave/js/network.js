// RainySave — Network Graph Visualization

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('networkCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // Node positions (relative % of container)
  const nodes = [
    { id: 'hub',       x: 0.50, y: 0.50, color: '#3b82f6', label: 'Hub' },
    { id: 'marketing', x: 0.50, y: 0.12, color: '#f97316', label: 'ARIA' },
    { id: 'analytics', x: 0.83, y: 0.30, color: '#06b6d4', label: 'NOVA' },
    { id: 'email',     x: 0.83, y: 0.70, color: '#a78bfa', label: 'ECHO' },
    { id: 'social',    x: 0.50, y: 0.88, color: '#ec4899', label: 'FLUX' },
    { id: 'sales',     x: 0.17, y: 0.70, color: '#22c55e', label: 'VEGA' },
    { id: 'ops',       x: 0.17, y: 0.30, color: '#fbbf24', label: 'CORE' },
  ];

  // Packets moving along edges
  const packets = [];
  let lastPacket = 0;

  function resize() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
  }

  function getPos(node) {
    return {
      x: node.x * canvas.width,
      y: node.y * canvas.height
    };
  }

  function spawnPacket() {
    const agents = nodes.slice(1);
    const agent = agents[Math.floor(Math.random() * agents.length)];
    const toHub = Math.random() > 0.5;
    packets.push({
      from: toHub ? agent : nodes[0],
      to:   toHub ? nodes[0] : agent,
      progress: 0,
      color: agent.color,
      speed: 0.006 + Math.random() * 0.006
    });
  }

  function draw(ts) {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const hub = getPos(nodes[0]);

    // Draw edges
    for (let i = 1; i < nodes.length; i++) {
      const pos = getPos(nodes[i]);
      const grad = ctx.createLinearGradient(hub.x, hub.y, pos.x, pos.y);
      grad.addColorStop(0, 'rgba(59,130,246,0.35)');
      grad.addColorStop(1, nodes[i].color + '55');

      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Spawn packets
    if (ts - lastPacket > 600) {
      spawnPacket();
      lastPacket = ts;
    }

    // Draw & update packets
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      const fromPos = getPos(p.from);
      const toPos   = getPos(p.to);
      p.progress += p.speed;

      if (p.progress >= 1) {
        packets.splice(i, 1);
        continue;
      }

      const x = fromPos.x + (toPos.x - fromPos.x) * p.progress;
      const y = fromPos.y + (toPos.y - fromPos.y) * p.progress;

      // Glow trail
      const trail = ctx.createRadialGradient(x, y, 0, x, y, 8);
      trail.addColorStop(0, p.color + 'cc');
      trail.addColorStop(1, p.color + '00');
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = trail;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
});
