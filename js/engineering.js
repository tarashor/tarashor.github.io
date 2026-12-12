function drawEngineering(ctx, time, pointer, colors) {
  const { blue, paper } = colors;
  const { active, x, y } = pointer;
  const { PI, sin, exp } = Math;
  const period = 1.95;
  const receive = 0.75;
  const dispatch = 1.28;
  const deliveries = [1.44, 1.25, 1.65];
  const phase = delay => ((time - delay) % period + period) % period;

  // A second interleaved stream can fade in without changing any packet's clock.
  function activity(delay) {
    const peak = t => exp(-((Math.min(t, period - t) / 0.29) ** 2));
    return Math.max(peak(phase(delay)), active * peak(phase(delay + period / 2)));
  }

  ctx.strokeStyle = ctx.fillStyle = blue;
  function polygon(points, tint, opacity = 1, weight = 1.45) {
    ctx.beginPath();
    for (const [px, py] of points) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.fillStyle = blue;
    ctx.globalAlpha = tint;
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.lineWidth = weight;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function line(a, b, weight, opacity = 1) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = weight;
    ctx.globalAlpha = opacity;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function dot(px, py, radius, opacity = 1) {
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, 2 * PI);
    ctx.globalAlpha = opacity;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Order receipt, stock, billing and notifications, printed on the top plates.
  function symbol(type) {
    ctx.save();
    if (type === 1) ctx.translate(0, -4);
    else ctx.transform(1.06, 0.56, -1.06, 0.56, 0, 0);
    ctx.beginPath();
    if (type === 0) {
      ctx.moveTo(-14, -17);
      ctx.lineTo(14, -17);
      ctx.lineTo(14, 17);
      for (let i = 1; i <= 6; i++) ctx.lineTo(14 - i * 28 / 6, 17 - i % 2 * 4);
      ctx.closePath();
      for (let i = -8; i <= 6; i += 7) {
        ctx.moveTo(-7, i);
        ctx.lineTo(i === 6 ? 1 : 7, i);
      }
    } else if (type === 1) {
      for (const p of [[0, -20], [19, -10], [19, 9], [0, 19], [-19, 9], [-19, -10]]) ctx.lineTo(...p);
      ctx.closePath();
      ctx.moveTo(-19, -10);
      ctx.lineTo(0, 0);
      ctx.lineTo(19, -10);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 19);
      ctx.moveTo(-9.5, -15);
      ctx.lineTo(9.5, -5);
      ctx.lineTo(9.5, 2);
    } else if (type === 2) {
      ctx.roundRect(-18, -13, 36, 26, 3);
      ctx.moveTo(-18, -5);
      ctx.lineTo(18, -5);
      ctx.moveTo(-12, 6);
      ctx.lineTo(-6, 6);
    } else {
      ctx.moveTo(-15, 10);
      ctx.bezierCurveTo(-8, 0, -16, -13, 0, -14);
      ctx.bezierCurveTo(16, -13, 8, 0, 15, 10);
      ctx.closePath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -17);
      ctx.moveTo(4, 15);
      ctx.quadraticCurveTo(0, 20, -4, 15);
    }
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.restore();
  }

  function service(cx, cy, type, arrival, focus) {
    ctx.save();
    ctx.translate(cx, cy);
    if (!type) ctx.scale(1.12, 1.12);
    const pulse = activity(arrival);
    const strength = 0.73 + 0.27 * Math.max(pulse, focus);
    polygon([[-66, 38], [0, 3], [66, 38], [0, 73]], 0.04 + pulse * 0.06, 0.12, 1);
    for (let level = 1; level >= -1; level--) {
      const h = level * (17 + pulse * 3);
      const left = [-62, h], front = [0, h + 33], right = [62, h];
      polygon([left, front, [0, h + 44], [-62, h + 11]], 0.23 + pulse * 0.25, strength);
      polygon([right, front, [0, h + 44], [62, h + 11]], 0.09 + pulse * 0.17, strength);
      polygon([left, [0, h - 33], right, front], 0.04 + pulse * 0.10, strength);
      for (let i = 10; i <= 38; i += 4) {
        const d = h + i * 33 / 62;
        line([i - 62, d + 3.5], [i - 62, d + 7.5], 1, strength * 0.76);
      }
      for (let i = 9; i <= 21; i += 6) {
        dot(62 - i, h + i * 33 / 62 + 5.5, 1.6, i === 9 ? 1 : 0.3 + pulse * 0.7);
      }
    }
    ctx.translate(0, -17 - pulse * 3);
    symbol(type);
    ctx.restore();
  }

  function broker(cx, cy) {
    for (let i = 0; i < 4; i++) {
      const pulse = activity(receive + (dispatch - receive) * i / 3);
      ctx.save();
      ctx.transform(1, 0.54, 0, 1, cx - 52 + i * 17, cy - 14 - 7 * pulse);
      polygon([[0, -48], [53, -48], [53, 48], [0, 48]], 0.04 + pulse * 0.33);
      line([6, -42], [6, 42], 1, 0.45);
      if (i === 3) {
        for (const row of [-19, 0, 19]) {
          dot(16, row, 2.5);
          line([24, row], [42, row], 2.5);
        }
      }
      ctx.restore();
    }
  }

  function route(from, to, start, duration, focus) {
    const [x0, y0] = from, [x1, y1] = to;
    const inset = (x1 - x0) * (Math.abs(y0 - y1) < 40 ? 1 / 3 : 0.55);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + inset, y0, x1 - inset, y1, x1, y1);
    ctx.lineWidth = 1.5 + focus;
    ctx.globalAlpha = 0.5 + 0.5 * focus;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Sample the same cubic curve at a small delay for each point of the tail.
    function packet(delay, opacity) {
      const progress = phase(start + delay) / duration;
      for (let i = 6; i >= 0; i--) {
        const t = progress - i * 0.038 / duration;
        if (t <= 0 || t >= 1) continue;
        const s = t * t * (3 - 2 * t);
        const px = x0 + (x1 - x0) * s + 3 * t * (1 - t) * (1 - 2 * t) * inset;
        const py = y0 + (y1 - y0) * s;
        const size = Math.min(1, 12 * t, 12 * (1 - t));
        if (i === 0) dot(px, py, 11 * size, opacity * 0.12);
        dot(px, py, (6 - i * 0.78) * size, opacity * (1 - i * 0.14));
      }
    }
    packet(0, 1);
    if (active) packet(period / 2, active * 0.85);
  }

  const wave = time * 2 * PI / (period * 3);
  const publisherY = 234 + 5 * sin(wave) + 6 * y;
  const hubY = 234 + 4 * sin(wave + 2.5);
  const hubX = 273 + x * 7;
  route([154, publisherY], [hubX - 52, hubY], 0, receive, active);
  service(85, publisherY, 0, 0, active);
  deliveries.forEach((duration, i) => {
    const cy = 234 + (i - 1) * 153 + 5 * sin(wave + i + 1) + y * 5;
    const distance = (cy - 240 - 240 * y) / 100;
    const focus = active * exp(-distance * distance);
    route([hubX + 52, hubY + (i - 1) * 19], [455, cy], dispatch, duration, focus);
    service(517, cy, i + 1, dispatch + duration, focus);
  });
  broker(hubX, hubY);
}
