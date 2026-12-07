const illustrations = {
  data: { ink: '#f7c65c', draw: drawPipeline },
  ai: { ink: '#c8b6ff', draw: drawModel },
  systems: { ink: '#9be0ca', draw: drawDevice }
};

function path(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  if (fill) {
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();
}

function dot(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPipeline(ctx, ink) {
  for (const [i, x, y] of [[0, -75, 5], [1, 0, -5], [2, 75, -15]]) {
    const top = [[x, y - 30], [x + 37, y - 10], [x, y + 10], [x - 37, y - 10]];
    ctx.fillStyle = i === 1 ? ink + '69' : ink + '29';
    path(ctx, top, true);
    ctx.fillStyle = ink + '18';
    path(ctx, [[x - 37, y - 10], [x, y + 10], [x, y + 28], [x - 37, y + 8]], true);
    ctx.fillStyle = ink + '30';
    path(ctx, [[x, y + 10], [x + 37, y - 10], [x + 37, y + 8], [x, y + 28]], true);
    ctx.fillStyle = ink;
    dot(ctx, x, y - 10, 2.6);
  }
  ctx.strokeStyle = ink + '99';
  path(ctx, [[-122, 42], [-69, 42], [-39, 27], [37, 27], [64, 13], [118, 13]]);
  path(ctx, [[-108, -27], [-68, -48], [-18, -48]]);
  path(ctx, [[59, 43], [99, 43], [128, 27]]);
  [[-122, 42], [-18, -48], [118, 13], [128, 27]].forEach(([x, y]) => dot(ctx, x, y, 2.5));
}

function drawModel(ctx, ink) {
  const layers = [[-97, [-23, 23]], [-33, [-44, 0, 44]], [33, [-33, 0, 33]], [97, [-18, 18]]];
  ctx.strokeStyle = ink + '65';
  for (let i = 0; i < layers.length - 1; i++) {
    const [x, rows] = layers[i];
    const [nextX, nextRows] = layers[i + 1];
    for (const y of rows) {
      for (const nextY of nextRows) path(ctx, [[x, y], [nextX, nextY]]);
    }
  }
  ctx.strokeStyle = ink;
  for (const [x, rows] of layers) {
    for (const y of rows) {
      ctx.fillStyle = '#282433';
      path(ctx, [[x, y - 10], [x + 10, y], [x, y + 10], [x - 10, y]], true);
      ctx.fillStyle = ink;
      dot(ctx, x, y, 2.5);
    }
  }
}

function drawDevice(ctx, ink) {
  ctx.fillStyle = ink + '28';
  path(ctx, [[-40, -39], [24, -39], [41, -22], [41, 39], [-24, 39], [-40, 23]], true);
  ctx.fillStyle = ink + '36';
  path(ctx, [[-18, -18], [18, -18], [18, 18], [-18, 18]], true);
  for (const offset of [-24, -8, 8, 24]) {
    path(ctx, [[offset, -39], [offset, -52], [offset + 5, -57]]);
    path(ctx, [[offset, 39], [offset, 52], [offset - 5, 57]]);
    path(ctx, [[-40, offset], [-63, offset], [-80, offset * 1.75]]);
    if (offset !== -24) path(ctx, [[41, offset], [59, offset], [69, offset + 8]]);
  }
  ctx.fillStyle = ink;
  for (const y of [-42, -14, 14, 42]) dot(ctx, -80, y, 2.2);
  dot(ctx, 71, -23, 3);
  for (const radius of [14, 27, 40]) {
    ctx.beginPath();
    ctx.arc(71, -23, radius, -.86, .86);
    ctx.stroke();
  }
}

export function drawIllustrations() {
  for (const canvas of document.querySelectorAll('[data-art]')) {
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const { ink, draw } = illustrations[canvas.dataset.art];
    ctx.save();
    ctx.scale(2, 2);
    ctx.translate(180, 82);
    ctx.lineWidth = .8;
    ctx.fillStyle = ink + '46';
    for (let x = -167; x <= 167; x += 12) {
      for (let y = -61; y <= 61; y += 12) dot(ctx, x, y, .65);
    }
    ctx.strokeStyle = ink;
    ctx.shadowColor = ink + '65';
    ctx.shadowBlur = 11;
    draw(ctx, ink);
    ctx.restore();
  }
}
