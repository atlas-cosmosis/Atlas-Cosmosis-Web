// Atlas Cosmosis shared NodeWebKit (v5.0 genre micro-engine)
// Reusable Canvas node-link graph and wave evaluation helper for trophic/system-web games.
window.AtlasNodeWebKit = (function () {
  function edgeKey(a, b) {
    return a + '->' + b;
  }

  function createGraph(nodes, validEdges) {
    const validSet = new Set((validEdges || []).map(e => edgeKey(e[0], e[1])));
    const links = new Map();

    function hasLink(a, b) {
      return links.has(edgeKey(a, b));
    }

    function toggleLink(a, b) {
      if (a === b) return { action: 'none' };
      const k = edgeKey(a, b);
      if (links.has(k)) {
        links.delete(k);
        return { action: 'removed', key: k };
      }
      links.set(k, { from: a, to: b, pulse: 0 });
      return { action: 'added', key: k };
    }

    function removeLink(a, b) {
      return links.delete(edgeKey(a, b));
    }

    function clearLinks() {
      links.clear();
    }

    function evaluate() {
      let correct = 0;
      let wrong = 0;
      for (const k of links.keys()) {
        if (validSet.has(k)) correct++;
        else wrong++;
      }
      const totalValid = validSet.size;
      const missing = Math.max(0, totalValid - correct);
      return {
        correct,
        wrong,
        missing,
        totalValid,
        count: links.size,
        allCorrect: wrong === 0 && correct === totalValid
      };
    }

    function hitNode(x, y, radius) {
      const r2 = (radius || 28) * (radius || 28);
      for (const n of nodes) {
        const dx = x - n.x;
        const dy = y - n.y;
        if (dx * dx + dy * dy <= r2) return n;
      }
      return null;
    }

    function drawArrow(ctx, x1, y1, x2, y2, opts) {
      const o = opts || {};
      const pad = o.pad || 24;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < pad * 2 + 4) return;
      const ux = dx / dist;
      const uy = dy / dist;
      const sx = x1 + ux * pad;
      const sy = y1 + uy * pad;
      const ex = x2 - ux * pad;
      const ey = y2 - uy * pad;

      ctx.save();
      ctx.strokeStyle = o.color || '#38bdf8';
      ctx.lineWidth = o.width || 2.5;
      if (o.dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      const head = o.headSize || 9;
      const ang = Math.atan2(dy, dx);
      ctx.fillStyle = o.color || '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - head * Math.cos(ang - 0.42), ey - head * Math.sin(ang - 0.42));
      ctx.lineTo(ex - head * Math.cos(ang + 0.42), ey - head * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.fill();

      if (typeof o.pulse === 'number') {
        const px = sx + (ex - sx) * (o.pulse % 1);
        const py = sy + (ey - sy) * (o.pulse % 1);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    return {
      nodes,
      links,
      validSet,
      hasLink,
      toggleLink,
      removeLink,
      clearLinks,
      evaluate,
      hitNode,
      drawArrow
    };
  }

  return Object.freeze({ createGraph, edgeKey });
})();
