// ALPHA AI - Structure & Levels (Beta, stage 2). Works on the candles read by shotread.js. Facts only, no prediction.
(function () {
  var K = 3;        // a swing needs K candles on each side (so the newest K candles can never be swings: no look-ahead)
  var MIN_TOUCH = 2;

  function avg(a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }

  function compute(res) {
    var c = res.candles, n = c.length, i, j;
    if (n < 20) return { insufficient: 'Only ' + n + ' candles (need 20+).' };
    var rg = c.map(function (x) { return x.low - x.high + 1; });
    var avgR = avg(rg.slice(-50)), tol = 0.5 * avgR;
    var hi = [], lo = [];
    for (i = K; i < n - K; i++) {
      var isH = true, isL = true;
      for (j = 1; j <= K; j++) {
        if (!(c[i].high < c[i - j].high && c[i].high <= c[i + j].high)) isH = false; // smaller y = higher price
        if (!(c[i].low > c[i - j].low && c[i].low >= c[i + j].low)) isL = false;
      }
      if (isH) hi.push({ i: i, y: c[i].high, t: 'H' });
      if (isL) lo.push({ i: i, y: c[i].low, t: 'L' });
    }
    var all = hi.concat(lo).sort(function (a, b) { return a.y - b.y; });
    var cl = [], cur = null;
    all.forEach(function (p) {
      if (cur && p.y - cur.sum / cur.pts.length <= tol) { cur.pts.push(p); cur.sum += p.y; }
      else { cur = { pts: [p], sum: p.y }; cl.push(cur); }
    });
    var lc = c[n - 1], closeY = lc.col === 'G' ? (lc.bt === null ? (lc.high + lc.low) / 2 : lc.bt) : (lc.bb === null ? (lc.high + lc.low) / 2 : lc.bb);
    var levels = cl.filter(function (q) { return q.pts.length >= MIN_TOUCH; }).map(function (q) {
      var y = q.sum / q.pts.length, last = 0;
      q.pts.forEach(function (p) { if (p.i > last) last = p.i; });
      return { y: y, touches: q.pts.length, ago: n - 1 - last, dist: (closeY - y) / avgR, above: y < closeY };
    });
    var up = levels.filter(function (l) { return l.above; }).sort(function (a, b) { return b.y - a.y; }).slice(0, 2);
    var dn = levels.filter(function (l) { return !l.above; }).sort(function (a, b) { return a.y - b.y; }).slice(0, 2);
    var st = { label: 'Not enough swings', h: '-', l: '-' };
    if (hi.length >= 2 && lo.length >= 2) {
      var h1 = hi[hi.length - 2], h2 = hi[hi.length - 1], l1 = lo[lo.length - 2], l2 = lo[lo.length - 1];
      st.h = Math.abs(h2.y - h1.y) <= tol ? 'Equal High' : (h2.y < h1.y ? 'Higher High' : 'Lower High');
      st.l = Math.abs(l2.y - l1.y) <= tol ? 'Equal Low' : (l2.y > l1.y ? 'Higher Low' : 'Lower Low');
      if (st.h === 'Higher High' && st.l === 'Higher Low') st.label = 'Bullish structure';
      else if (st.h === 'Lower High' && st.l === 'Lower Low') st.label = 'Bearish structure';
      else st.label = 'Mixed / range';
      st.lastHigh = h2.y; st.lastLow = l2.y;
      st.pos = closeY < h2.y - tol ? 'Last close is ABOVE the latest swing high' : (closeY > l2.y + tol ? 'Last close is BELOW the latest swing low' : 'Last close is inside the latest swing range');
    }
    var vol = '-';
    if (n >= 50) { var a10 = avg(rg.slice(-10)), a40 = avg(rg.slice(-50, -10)); vol = 'Last 10 candles = x' + (a10 / a40).toFixed(2) + ' of the previous 40 (' + (a10 / a40 > 1.3 ? 'expanding' : (a10 / a40 < 0.77 ? 'contracting' : 'normal')) + ')'; }
    return { avgR: avgR, tol: tol, hi: hi, lo: lo, up: up, dn: dn, levels: levels, st: st, vol: vol, closeY: closeY, n: n };
  }
  window.alphaStructure = compute;

  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Structure &amp; Levels (Beta)</h2><p id="stOut" class="status" style="white-space:pre-line">Run Screenshot Reader first.</p>' +
    '<p class="notice">এটি Screenshot Reader-এর পড়া Candle থেকে Swing, Level ও গঠন দেখায়। দূরত্ব মাপা হয় "গড় Candle-এর উচ্চতা"র হিসাবে (দাম পড়া হয় না)। সীমা (K=3, সহনসীমা = অর্ধেক গড় উচ্চতা, ন্যূনতম ২ স্পর্শ) আমার বেছে নেওয়া, প্রমাণিত নয়। এটি কোনো দিক বা সম্ভাবনা বলে না। Level-এ দাম ফেরার প্রমাণ গবেষণায় আছে, কিন্তু নিশ্চয়তা নেই।</p>';
  document.querySelector('main').appendChild(card);
  var out = card.querySelector('#stOut');

  window.addEventListener('alpha-shot', function (e) {
    var res = e.detail.res, cv = e.detail.canvas, r = compute(res);
    if (r.insufficient) { out.textContent = r.insufficient; return; }
    var cx = cv.getContext('2d'), s = res.s, c = res.candles;
    cx.setLineDash([10, 6]); cx.lineWidth = Math.max(2, 2 * s); cx.strokeStyle = '#ff9800'; cx.fillStyle = '#ff9800'; cx.font = Math.round(22 * s) + 'px sans-serif';
    r.levels.forEach(function (l) {
      cx.beginPath(); cx.moveTo(0, l.y); cx.lineTo(res.x1, l.y); cx.stroke();
      cx.fillText(l.touches + 'x', 8 * s + 180 * s, l.y - 4 * s);
    });
    cx.setLineDash([]);
    r.hi.forEach(function (p) { cx.fillStyle = '#ff4df0'; cx.beginPath(); cx.arc(c[p.i].x, p.y - 8 * s, 5 * s, 0, 6.3); cx.fill(); });
    r.lo.forEach(function (p) { cx.fillStyle = '#4dd0ff'; cx.beginPath(); cx.arc(c[p.i].x, p.y + 8 * s, 5 * s, 0, 6.3); cx.fill(); });
    function line(l, name) {
      return name + ': ' + l.touches + ' touches, ' + Math.abs(l.dist).toFixed(1) + ' candle-heights away, last touch ' + l.ago + ' candles ago';
    }
    var t = 'Market structure: ' + r.st.label + '\nSwing highs: ' + r.st.h + ' | Swing lows: ' + r.st.l + '\n' + (r.st.pos || '') +
      '\nVolatility: ' + r.vol + '\n\nLevels above the last close (orange lines, needs 2+ touches):';
    t += r.up.length ? '\n' + r.up.map(function (l, k) { return (k + 1) + '. ' + line(l, 'Resistance zone'); }).join('\n') : '\nnone found';
    t += '\n\nLevels below the last close:';
    t += r.dn.length ? '\n' + r.dn.map(function (l, k) { return (k + 1) + '. ' + line(l, 'Support zone'); }).join('\n') : '\nnone found';
    t += '\n\nSwing markers: pink = swing high, blue = swing low (' + r.hi.length + ' / ' + r.lo.length + ').' +
      '\n\nDECISION: WAIT. No validated prediction model exists yet. This page shows facts only.';
    out.textContent = t;
  });
})();
