// Each kite has three positions: independent flight, a mentoring group,
// and a place in the flock. The last two columns identify who guides it and when.
function drawLeadership(ctx, time, pointer, colors) {
  const flights = [
    // Solo x, y, angle   Group     Flock    Mentor, handoff (seconds)
    [392, 194, -.40,    482, 150,  510, 189,  -1, 0],
    [269, 268, -.39,    438, 245,  448, 235,   0, 0.6],
    [455,  65,  .67,    387,  89,  437, 146,   0, 3.2],
    [497, 331, -.96,    388, 337,  388, 286,   1, 4.3],
    [337,  72, -.90,    301, 110,  371, 121,   2, 4.7],
    [359, 368,  .28,    312, 387,  329, 323,   3, 5.6],
    [228,  90, -.10,    239,  57,  301,  99,   4, 6.1],
    [255, 405, -.66,    238, 333,  262, 356,   5, 6.9],
    [153,  69,  .89,    165,  84,  229,  81,   6, 7.3],
    [121, 325,  .45,    166, 375,  190, 381,   7, 8.2],
    [ 77, 121, -.54,     89, 123,  156,  75,   8, 8.4],
    [ 84, 404,  .18,     95, 416,  115, 394,   9, 9.5],
    [286, 145,  .81,    321, 206,  336, 205,   1, 3.7],
    [198, 185,  .37,    237, 167,  264, 166,  12, 5.0],
    [110, 178, -.66,    154, 204,  191, 157,  13, 6.5],
    [195, 335,  .23,    233, 261,  260, 254,  12, 5.8],
    [ 88, 247,  .87,    149, 303,  186, 287,  15, 7.2],
    [ 63,  56,  .36,     70,  56,   81,  80,  10, 9.8],
  ];

  const opacity = ctx.globalAlpha;
  const t = time % 22;
  const phase = t * Math.PI / 11;
  const { sin, cos } = Math;
  const mix = (a, b, u) => a + (b - a) * u;
  const ease = (u) => {
    u = Math.max(0, Math.min(1, u));
    return u * u * (3 - 2 * u);
  };
  const shared = ease((t - 9) / 4);
  const scatter = ease((t - 16.5) / 5.5);
  const kites = flights.map(([x, y, heading, gx, gy, fx, fy, mentor, start], i) => {
    const join = ease((t - start * .3) / 4.5) * (1 - scatter);
    const progress = ease((t - start) / 1.4);
    const skill = i === 0 ? 1 : ease((progress - .55) / .45) * (1 - scatter);
    const wave = phase * 3 - fx / 85;
    const drift = phase * 2 + i * 2.4;
    x = mix(x, mix(gx, fx, shared), join) + mix(14 * cos(drift), 10 * sin(wave), join);
    y = mix(y, mix(gy, fy, shared), join) + mix(16 * sin(drift), 16 * cos(wave), join);
    const size = i === 0 ? 1.28 : i === 1 ? 1.14 : .88 + .16 * sin(i * 1.7);
    x += 27 * pointer.x * size;
    y += 22 * pointer.y * size;
    const direction = mix(heading + .33 * sin(drift), -.27 + .21 * sin(wave), join);
    const angle = direction + .46 * pointer.y + .16 * pointer.x;
    return { x, y, size, angle, skill, mentor, progress, wave, join };
  });

  // The paths gradually line up as the kites adopt a common heading.
  ctx.strokeStyle = ctx.fillStyle = colors.blue;
  for (const {x, y, angle, size, skill, wave, join} of kites) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const gap = sin(angle) > 0 ? y : 480 - y;
    const length = Math.min(x - 10, (gap - 15) / Math.max(.1, Math.abs(sin(angle))),
      (92 + 68 * skill + 23 * sin(wave)) * size);
    const bend = Math.min(37, length * .31) * sin(wave + .4);
    const trail = ctx.createLinearGradient(-length, 0, -10, 0);
    trail.addColorStop(0, colors.paper);
    trail.addColorStop(1, colors.blue);
    ctx.strokeStyle = trail;
    ctx.globalAlpha = opacity * (.34 + .45 * skill);
    ctx.lineWidth = 1;
    for (let j = -3; j <= 3; j++) {
      ctx.beginPath();
      ctx.moveTo(-14 * size, j * 2.4 * size);
      ctx.bezierCurveTo(-length * .5, j * 3.5, -length * .66, bend + j * 2,
          -length, bend + j * (5.5 - join));
      ctx.stroke();
    }
    ctx.restore();
  }

  // A pulse travels along the arc from each mentor to the next learner.
  for (const {x, y, mentor, progress} of kites) {
    if (mentor < 0 || progress === 0 || progress === 1) continue;
    const from = kites[mentor];
    const px = mix(from.x, x, progress);
    const py = mix(from.y, y, progress) + 52 * progress * (1 - progress);
    ctx.save();
    ctx.globalAlpha = opacity * .58 * sin(progress * Math.PI);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo((from.x + x) / 2, (from.y + y) / 2 + 26, x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 9.5, 0, 2 * Math.PI);
    ctx.globalAlpha = opacity * .14;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, 2 * Math.PI);
    ctx.fill();
  }

  for (const {x, y, angle, size, skill} of kites) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.lineWidth = 1.7;
    // Two facets give each folded wing a distinct silhouette as it fills in.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(25, 0);
      ctx.lineTo(-19, 15 * side);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fillStyle = colors.paper;
      ctx.globalAlpha = opacity;
      ctx.fill();
      ctx.fillStyle = colors.blue;
      ctx.globalAlpha = opacity * skill * (side < 0 ? 1 : .43);
      ctx.fill();
      ctx.globalAlpha = opacity * (.85 + .15 * skill);
      ctx.stroke();
    }
    ctx.restore();
  }
}
