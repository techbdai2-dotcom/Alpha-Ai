// ALPHA AI - Screenshot Reader (Beta, stage 1). Reads candle shapes from a Quotex landscape screenshot.
// Output is PIXEL GEOMETRY only (no prices). Research tool, not a signal.
(function () {
  // Layout profiles (reference pixel coordinates). Calibrated on Quotex default green/red candles, no indicators.
  var PROFILES = {
    landscape: { ref: 2400, minAr: 2.0, maxAr: 2.5, region: [0, 205, 1745, 975], minCandles: 40, leftDrop: 200,
      blocked: [[0, 235, 170, 585], [945, 895, 1115, 975], [170, 225, 440, 300]] },
    portrait: { ref: 1080, minAr: 0.4, maxAr: 0.5, region: [0, 110, 900, 1635], minCandles: 25, leftDrop: 170,
      blocked: [[0, 130, 165, 485], [165, 125, 450, 205]] }
  };

  function analyse(d, W, H) {
    var ar = W / H, i, x, y, P = null;
    if (ar >= PROFILES.landscape.minAr && ar <= PROFILES.landscape.maxAr) P = PROFILES.landscape;
    else if (ar >= PROFILES.portrait.minAr && ar <= PROFILES.portrait.maxAr) P = PROFILES.portrait;
    if (!P) return { reject: 'Unsupported shape (width/height = ' + ar.toFixed(2) + '). Use a full Quotex screenshot: landscape (about 2.2) or portrait (about 0.45).' };
    var s = W / P.ref;
    if (W < (P === PROFILES.landscape ? 1200 : 700)) return { reject: 'Image too small (' + W + ' px wide). Use the original full-size screenshot.' };
    var N = W * H, g = new Uint8Array(N), r = new Uint8Array(N);
    var x0 = Math.round(P.region[0] * s), x1 = Math.round(P.region[2] * s), y0 = Math.round(P.region[1] * s), y1 = Math.round(P.region[3] * s);
    function blocked(px, py) {
      for (var k = 0; k < P.blocked.length; k++) {
        var b = P.blocked[k];
        if (px >= b[0] * s && px <= b[2] * s && py >= b[1] * s && py <= b[3] * s) return true;
      }
      return false;
    }
    for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
      if (blocked(x, y)) continue;
      i = (y * W + x) * 4;
      var R = d[i], G = d[i + 1], B = d[i + 2];
      if (Math.abs(R - 16) + Math.abs(G - 162) + Math.abs(B - 84) < 60) g[y * W + x] = 1;
      else if (Math.abs(R - 236) + Math.abs(G - 96) + Math.abs(B - 84) < 70) r[y * W + x] = 1;
    }
    var kg = Math.max(2, Math.round(6 * s)), cands = [];
    [['G', g], ['R', r]].forEach(function (pair) {
      var col = pair[0], m = pair[1];
      // vertical closing: fill gaps up to kg pixels (bridges the dashed white crosshair)
      for (x = x0; x < x1; x++) {
        var last = -1;
        for (y = y0; y < y1; y++) {
          if (m[y * W + x]) {
            if (last >= 0 && y - last > 1 && y - last - 1 <= kg) for (var q = last + 1; q < y; q++) m[q * W + x] = 1;
            last = y;
          }
        }
      }
      var seen = new Uint8Array(N), stack = new Int32Array(N);
      for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
        var p = y * W + x;
        if (!m[p] || seen[p]) continue;
        var sp = 0, px = [], mnx = x, mxx = x, mny = y, mxy = y;
        stack[sp++] = p; seen[p] = 1;
        while (sp) {
          var c = stack[--sp], cy = (c / W) | 0, cx = c - cy * W;
          px.push(c);
          if (cx < mnx) mnx = cx; if (cx > mxx) mxx = cx; if (cy < mny) mny = cy; if (cy > mxy) mxy = cy;
          var nb = [cx > 0 ? c - 1 : -1, cx < W - 1 ? c + 1 : -1, cy > 0 ? c - W : -1, cy < H - 1 ? c + W : -1];
          for (var k = 0; k < 4; k++) { var u = nb[k]; if (u >= 0 && m[u] && !seen[u]) { seen[u] = 1; stack[sp++] = u; } }
        }
        if (px.length < Math.max(4, Math.round(12 * s * s))) continue;
        var rows = new Int32Array(mxy - mny + 1);
        for (var z = 0; z < px.length; z++) rows[((px[z] / W) | 0) - mny]++;
        var minW = Math.max(3, Math.round(6 * s)), bt = -1, bb = -1;
        for (z = 0; z < rows.length; z++) if (rows[z] >= minW) { if (bt < 0) bt = mny + z; bb = mny + z; }
        cands.push({ col: col, x: (mnx + mxx) / 2, w: mxx - mnx + 1, high: mny, low: mxy, bt: bt < 0 ? null : bt, bb: bb < 0 ? null : bb });
      }
    });
    cands.sort(function (a, b) { return a.x - b.x; });
    var kept = [], dropped = [];
    cands.forEach(function (c) {
      if (c.bt === null && c.x < P.leftDrop * s) dropped.push(c); else kept.push(c);
    });
    if (kept.length < P.minCandles) return { reject: 'Only ' + kept.length + ' candles found (need ' + P.minCandles + '+). Zoom out a little, default colours, no overlays.', candles: kept, dropped: dropped, s: s };
    var forming = kept.pop(); // rightmost candle is still forming
    var df = [];
    for (i = 1; i < kept.length; i++) df.push(kept[i].x - kept[i - 1].x);
    var sorted = df.slice().sort(function (a, b) { return a - b; }), pitch = sorted[Math.floor(sorted.length / 2)];
    var gaps = 0, dup = 0;
    df.forEach(function (v) { if (v > 1.6 * pitch) gaps++; else if (v < 0.5 * pitch) dup++; });
    var bull = 0, bear = 0;
    kept.forEach(function (c) { if (c.col === 'G') bull++; else bear++; });
    var noBody = kept.filter(function (c) { return c.bt === null; }).length;
    var warn = [];
    if (pitch < 8 * s || pitch > 40 * s) warn.push('Candle spacing ' + pitch.toFixed(1) + ' px is unusual. Check zoom level.');
    if (gaps) warn.push(gaps + ' irregular gap(s) between candles (hidden or missing candles).');
    if (dup) warn.push(dup + ' possible split/duplicate candle(s).');
    if (noBody) warn.push(noBody + ' candle(s) without a readable body.');
    var recent = kept.slice(-4).map(function (c, j, arr) {
      var rg = c.low - c.high + 1;
      var prev = kept.slice(Math.max(0, kept.length - 4 - 20 + j), kept.length - 4 + j);
      var avg = 0; prev.forEach(function (p) { avg += p.low - p.high + 1; }); avg = prev.length ? avg / prev.length : 0;
      var body = c.bt === null ? null : c.bb - c.bt + 1;
      return {
        dir: c.col === 'G' ? 'Bullish' : 'Bearish', rangePx: rg, sizeVsAvg: avg ? rg / avg : null,
        bodyPct: body === null ? null : 100 * body / rg,
        upPct: c.bt === null ? null : 100 * (c.bt - c.high) / rg,
        loPct: c.bb === null ? null : 100 * (c.low - c.bb) / rg
      };
    });
    var noteN = Math.round(P.blocked[0][2] * s / pitch);
    return { ok: true, x1: x1, hiddenLeft: noteN, layout: P === PROFILES.landscape ? 'landscape' : 'portrait', s: s, candles: kept, forming: forming, dropped: dropped, pitch: pitch, gaps: gaps, dup: dup, bull: bull, bear: bear, warn: warn, recent: recent };
  }
  window.alphaShotRead = analyse;

  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Screenshot Reader (Beta)</h2>' +
    '<input type="file" id="srFile" accept="image/png,image/jpeg,image/webp">' +
    '<button id="srRun" style="margin-top:10px">Analyse Screenshot</button>' +
    '<p id="srOut" class="status" style="margin-top:10px;white-space:pre-line">No screenshot analysed yet</p>' +
    '<canvas id="srCv" style="width:100%;height:auto;margin-top:8px;border-radius:8px;display:none"></canvas>' +
    '<p class="notice">এটি শুধু Candle-এর আকার (pixel) পড়ে, কোনো দাম বা ভবিষ্যদ্বাণী দেয় না। শুধু Quotex-এর পুরো মাপের screenshot (landscape বা portrait), default সবুজ/লাল Candle, Indicator ছাড়া চার্ট ধরে বানানো। শেষ (ডানের) Candle এখনো তৈরি হচ্ছে বলে বাদ যায়। ছবির ওপর হলুদ বক্স দেখে নিজে মিলিয়ে নিন: বক্স ঠিক না বসলে ফলাফল বিশ্বাস করবেন না।</p>';
  document.querySelector('main').appendChild(card);
  var out = card.querySelector('#srOut'), cv = card.querySelector('#srCv');

  function f(v, d) { return v === null || v === undefined ? 'n/a' : v.toFixed(d); }
  function draw(img, res) {
    cv.width = img.width; cv.height = img.height; cv.style.display = 'block';
    var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    function box(c, color, dash) {
      cx.strokeStyle = color; cx.lineWidth = Math.max(2, 2 * res.s); cx.setLineDash(dash ? [6, 4] : []);
      cx.strokeRect(c.x - 9 * res.s, c.high, 18 * res.s, c.low - c.high);
    }
    (res.candles || []).forEach(function (c) { box(c, '#ffe600'); });
    (res.candles || []).slice(-4).forEach(function (c) { box(c, '#00e5ff'); });
    (res.dropped || []).forEach(function (c) { box(c, '#ff3b3b'); });
    if (res.forming) box(res.forming, '#bbbbbb', true);
  }
  card.querySelector('#srRun').onclick = function () {
    var file = card.querySelector('#srFile').files[0];
    if (!file) { out.textContent = 'Choose a screenshot first.'; return; }
    out.textContent = 'Reading...';
    var url = URL.createObjectURL(file), img = new Image();
    img.onerror = function () { out.textContent = 'Could not open this image.'; URL.revokeObjectURL(url); };
    img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0);
        var data = x.getImageData(0, 0, c.width, c.height).data;
        var res = analyse(data, c.width, c.height);
        draw(img, res);
        if (!res.ok) { out.textContent = 'REJECTED: ' + res.reject; return; }
        var t = 'Closed candles read: ' + res.candles.length + ' (Bullish ' + res.bull + ', Bearish ' + res.bear + ')\n' +
          'Typical candle spacing: ' + res.pitch.toFixed(1) + ' px\n' +
          'Last candle (still forming) excluded.\n' +
          'Quality: ' + (res.warn.length ? 'CHECK - ' + res.warn.join(' ') : 'No problems detected (still verify the boxes by eye)') +
          '\n\nLast 4 closed candles (oldest to newest; cyan boxes):';
        res.recent.forEach(function (r, j) {
          t += '\n' + (j + 1) + '. ' + r.dir + ' | size x' + f(r.sizeVsAvg, 2) + ' of recent avg | body ' + f(r.bodyPct, 0) + '% | upper wick ' + f(r.upPct, 0) + '% | lower wick ' + f(r.loPct, 0) + '%';
        });
        t += '\n\nNot read: prices, and roughly the leftmost ' + res.hiddenLeft + ' candle positions (hidden behind the left buttons).';
        out.textContent = t;
        window.alphaShotResult = res;
        window.dispatchEvent(new CustomEvent('alpha-shot', { detail: { res: res, canvas: cv } }));
      } catch (e) { out.textContent = 'Error: ' + e.message; }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
})();
