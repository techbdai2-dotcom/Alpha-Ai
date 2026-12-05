// ALPHA AI - ATR 14 (Wilder) and MACD 12/26/9. Display only.
(function () {
  function emaSeries(v, p) {
    if (v.length < p) return [];
    var k = 2 / (p + 1), e = v.slice(0, p).reduce(function (a, b) { return a + b; }, 0) / p, out = [e];
    for (var i = p; i < v.length; i++) { e = v[i] * k + e * (1 - k); out.push(e); }
    return out;
  }
  function atr(a, p) {
    if (a.length <= p) return null;
    var tr = [];
    for (var i = 1; i < a.length; i++) {
      var c = a[i], pc = a[i - 1].close;
      tr.push(Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc)));
    }
    var v = tr.slice(0, p).reduce(function (x, y) { return x + y; }, 0) / p;
    for (var j = p; j < tr.length; j++) v = (v * (p - 1) + tr[j]) / p;
    return v;
  }
  function macd(cl) {
    var f = emaSeries(cl, 12), s = emaSeries(cl, 26);
    if (!s.length) return null;
    var line = s.map(function (x, i) { return f[i + 14] - x; });
    var sig = emaSeries(line, 9);
    if (!sig.length) return null;
    var m = line[line.length - 1], g = sig[sig.length - 1];
    return { macd: m, signal: g, hist: m - g };
  }
  var grid = document.querySelector('.statgrid');
  [['atr14', 'ATR 14'], ['macdLine', 'MACD'], ['macdSig', 'MACD Signal'], ['macdHist', 'MACD Histogram']].forEach(function (x) {
    var d = document.createElement('div');
    d.className = 'stat';
    d.innerHTML = '<small>' + x[1] + '</small><strong id="' + x[0] + '">—</strong>';
    grid.appendChild(d);
  });
  function show(id, v) { document.getElementById(id).textContent = Number.isFinite(v) ? v.toFixed(6) : '—'; }
  function update() {
    var a = load(), r = atr(a, 14), m = macd(a.map(function (c) { return c.close; }));
    show('atr14', r === null ? NaN : r);
    show('macdLine', m ? m.macd : NaN);
    show('macdSig', m ? m.signal : NaN);
    show('macdHist', m ? m.hist : NaN);
  }
  new MutationObserver(update).observe(document.getElementById('count'), { childList: true });
  update();
})();
