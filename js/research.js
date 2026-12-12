// An illustrative bending field on a cylindrical panel. The two straight
// edges stay clamped. Color represents displacement, not temperature.
const drawResearch = (() => {
  const { PI, sin, cos, exp, asin, min, max } = Math;
  const radius = 222;
  const arc = 1.14;
  const length = 170; // Half the length of the panel.
  const cols = 26, rows = 18;
  const nodes = [], faces = [];
  const clamp = t => max(0, min(1, t));
  function ramp(t) {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  }

  // Stagger the interior vertices to give the mesh near-equilateral triangles.
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const shift = i === 0 || i === cols ? 0 : (j % 2 ? .25 : -.25);
      const u = 2 * (i + shift) / cols - 1;
      const v = 2 * j / rows - 1;
      nodes.push({
        u, v, x: radius * sin(arc * u), y: length * v,
        z: radius * (cos(arc * u) - cos(arc)),
        start: .5 + .35 * u + .15 * v,
      });
      if (!i || !j) continue;
      const c = nodes.length - 1;
      const a = nodes[c - cols - 2], b = nodes[c - cols - 1];
      const d = nodes[c - 1], e = nodes[c];
      if (j % 2) faces.push([a, b, d], [d, b, e]);
      else faces.push([a, b, e], [a, e, d]);
    }
  }

  // Precompute the palette to keep the color scale fixed as the load varies.
  const stops = [[37,70,252], [21,143,255], [3,211,213], [104,224,132],
    [255,227,75], [255,133,44], [237,54,30]];
  const palette = Array.from({ length: 256 }, (_, k) => {
    const t = k / 255 * (stops.length - 1);
    const i = min(stops.length - 2, Math.floor(t));
    const rgb = stops[i].map((c, j) => Math.round(c + (stops[i + 1][j] - c) * (t - i)));
    return 'rgb(' + rgb.join(',') + ')';
  });

  return function drawResearch(ctx, time, pointer, colors) {
    const t = time % 20;
    const phase = t * PI / 10;
    const yaw = .64 + .095 * sin(phase) + .065 * pointer.x;
    const pitch = .69 + .055 * sin(phase * 2) - .055 * pointer.y;
    const ca = cos(yaw), sa = sin(yaw), cb = cos(pitch), sb = sin(pitch);
    const load = ramp((t - 2.7) / 1.8) * ramp((18.8 - t) / 1.55);
    const force = load * (.82 + .18 * cos(phase * 5 - 1.1));
    const travel = 84 * force;

    // Project the pointer back onto the plane through the loaded crown.
    const px = 300 * pointer.x;
    const py = (240 * pointer.y - 20 + cb * (radius * (1 - cos(arc)) - travel)) / sb;
    const uAim = asin(max(-.51, min(.51, (ca * px + sa * py) / radius))) / arc;
    const vAim = max(-.7, min(.7, (sa * px - ca * py) / length));
    const u0 = .22 * sin(2 * phase) * (1 - pointer.active) + uAim;
    const v0 = .33 * sin(phase + .3) * (1 - pointer.active) + vAim;
    const front = .42 + Math.min(t * .29, (20 - t) * .46);

    for (const n of nodes) {
      // The cosine bell reaches zero displacement and slope at either support.
      const du = (n.u - u0) / (n.u < u0 ? 1 + u0 : 1 - u0);
      const dv = n.v - v0;
      const bell = cos(du * PI / 2) ** 2 * exp(-2.2 * dv * dv);
      const ripple = 1 + .11 * sin(phase * 10 - 8 * (du * du + dv * dv)) * (1 - bell);
      n.deflection = force * bell * ripple;
      const height = n.z - 84 * n.deflection;
      const across = sa * n.x - ca * n.y;
      n.sx = 300 + ca * n.x + sa * n.y;
      n.sy = 260 + sb * across - cb * height;
      n.depth = cb * across + sb * height;
      n.reveal = ramp((front - n.start) * 7);
    }

    // Paint distant facets first so the shell hides its own far edge.
    for (const f of faces) f.depth = f[0].depth + f[1].depth + f[2].depth;
    faces.sort((a, b) => a.depth - b.depth);
    const grid = colors.dark ? 'rgba(230,239,255,.50)' : 'rgba(15,35,110,.48)';
    const wire = colors.dark ? '#222b4b' : '#f1f3ff';
    const bg = colors.paper;
    for (const [a, b, c] of faces) {
      const reveal = (a.reveal + b.reveal + c.reveal) / 3;
      const value = (a.deflection + b.deflection + c.deflection) / 3;
      const heat = ramp(load * 2.6 - 1.4 * (1 - value));
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.closePath();
      if (heat < 1) {
        ctx.fillStyle = reveal > .5 ? wire : bg;
        ctx.fill();
      }
      if (heat > 0) {
        ctx.globalAlpha = heat;
        ctx.fillStyle = palette[Math.round(255 * clamp(value))];
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = heat > .55 ? grid : colors.blue;
      ctx.lineWidth = heat > .55 ? .75 : 1.1;
      ctx.globalAlpha = .1 + reveal * .82;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    function edge(start, step, count, weight) {
      ctx.beginPath();
      for (let i = 0; i <= count; i++) {
        const n = nodes[start + i * step];
        ctx.lineTo(n.sx, n.sy);
      }
      ctx.strokeStyle = colors.blue;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    edge(0, 1, cols, 1.8);
    edge(rows * (cols + 1), 1, cols, 1.8);
    edge(0, cols + 1, rows, 3.2);
    edge(cols, cols + 1, rows, 3.2);

    // Highlight the advancing triangulation front.
    if (front < 1.15) {
      ctx.fillStyle = colors.blue;
      for (const n of nodes) {
        const size = 2.7 * sin(n.reveal * PI);
        if (size < .1) continue;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, size, 0, 2 * PI);
        ctx.fill();
      }
    }

    if (load > 0) {
      const x = radius * sin(arc * u0), y = length * v0;
      const z = radius * (cos(arc * u0) - cos(arc)) - travel;
      const tip = 260 + sb * (sa * x - ca * y) - cb * z;
      ctx.translate(300 + ca * x + sa * y, tip);
      ctx.globalAlpha = ramp(load * 2);
      ctx.beginPath();
      ctx.moveTo(0, -min(tip - 10, 52 + 39 * force));
      ctx.lineTo(0, -5);
      ctx.moveTo(-9, -17);
      ctx.lineTo(0, -5);
      ctx.lineTo(9, -17);
      ctx.strokeStyle = colors.paper;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = colors.ink;
      ctx.stroke();
    }
  };
})();
