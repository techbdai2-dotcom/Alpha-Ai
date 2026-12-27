// ALPHA AI - Feed Check: looks for unusual candle construction in the loaded data. Research only.
(function () {
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };

  function compute(a, step) {
    var n = a.length, i, t = [];
    for (i = 0; i < n; i++) t.push(new Date(a[i].time).getTime());
    var r = { candles: n, openExt: 0, pairs: 0, inside: 0, gaps: [], ranges: [], up: [0, 0], lo: [0, 0] };
    for (i = 0; i < n; i++) {
      if (a[i].open === a[i].high || a[i].open === a[i].low) r.openExt++;
      r.ranges.push(a[i].high - a[i].low);
    }
    for (i = 0; i < n - 1; i++) {
      if (t[i + 1] - t[i] !== step) continue;
      r.pairs++;
      var c = a[i], d = a[i + 1];
      if (d.low <= c.close && c.close <= d.high) r.inside++;
      r.gaps.push(Math.abs(d.open - c.close));
      var rg = c.high - c.low, mv = d.close - c.close;
      if (!(rg > 0) || mv === 0) continue;
      if (c.high - Math.max(c.open, c.close) >= 0.5 * rg) { r.up[1]++; if (mv > 0) r.up[0]++; }
      if (Math.min(c.open, c.close) - c.low >= 0.5 * rg) { r.lo[1]++; if (mv < 0) r.lo[0]++; }
    }
    function med(x) {
      if (!x.length) return 0;
      var s = x.slice().sort(function (p, q) { return p - q; }), m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    r.medGap = med(r.gaps); r.medRange = med(r.ranges);
    r.openExtPct = n ? 100 * r.openExt / n : 0;
    r.insidePct = r.pairs ? 100 * r.inside / r.pairs : 0;
    r.upPct = r.up[1] ? 100 * r.up[0] / r.up[1] : null;
    r.loPct = r.lo[1] ? 100 * r.lo[0] / r.lo[1] : null;
    var flags = [];
    if (r.openExtPct > 40) flags.push('Open প্রায়ই সরাসরি High/Low-এর সমান');
    if (r.pairs >= 100 && r.insidePct < 90) flags.push('আগের Close পরের Candle-এর সীমার বাইরে পড়ে');
    if (r.up[1] >= 30 && r.lo[1] >= 30 && r.upPct >= 65 && r.loPct >= 65) flags.push('Wick-এর দিক পরের Candle-এর দিক অস্বাভাবিকভাবে আগাম বলে দেয়');
    r.flags = flags;
    return r;
  }
  window.alphaFeedCheck = compute;

  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Feed Check</h2><button id="fcRun">Run Feed Check</button><p id="fcOut" class="status" style="margin-top:10px;white-space:pre-line">এখনো চালানো হয়নি</p><p class="notice">বর্তমান Market ও Timeframe-এর Candle-এর গঠন পরীক্ষা করে। আসল বাজারের Candle-এ Open সাধারণত আগের Close-এর কাছাকাছি থাকে। এখানকার সীমা (৪০%, ৯০%, ৬৫%) আমার অনুমানভিত্তিক সতর্কসীমা, কোনো প্রমাণিত মানদণ্ড নয়। "সমস্যা ধরা পড়েনি" মানে ডেটা নির্ভরযোগ্য, এমন প্রমাণ নয়। Quotex OTC-র ডেটা এখানে পরীক্ষা করা যায় না।</p>';
  document.querySelector('main').appendChild(card);
  var out = document.getElementById('fcOut');
  function p1(x) { return x === null ? '—' : x.toFixed(1) + '%'; }
  function run() {
    var a = load().slice(-5000), tf = document.getElementById('tf').value, step = MIN[tf] * 60000;
    if (a.length < 100) { out.textContent = 'WAIT — অন্তত 100টি Candle প্রয়োজন (আছে ' + a.length + 'টি)'; return; }
    var r = compute(a, step), tk = 1e5;
    var t = 'Candle: ' + r.candles + ' | পরপর জোড়া: ' + r.pairs +
      '\nOpen = High বা Low: ' + p1(r.openExtPct) + ' (' + r.openExt + '/' + r.candles + ')' +
      '\nআগের Close পরের Candle-এর সীমার ভেতরে: ' + p1(r.insidePct) + ' (' + r.inside + '/' + r.pairs + ')' +
      '\nOpen আর আগের Close-এর পার্থক্য (মধ্যমা): ' + (r.medGap * tk).toFixed(1) + ' টিক, Candle-এর মাপ (মধ্যমা): ' + (r.medRange * tk).toFixed(1) + ' টিক' +
      '\nলম্বা ওপরের Wick-এর পর পরের Close ওপরে: ' + p1(r.upPct) + ' (n=' + r.up[1] + ')' +
      '\nলম্বা নিচের Wick-এর পর পরের Close নিচে: ' + p1(r.loPct) + ' (n=' + r.lo[1] + ')';
    t += r.flags.length ? '\n\n⚠ সন্দেহজনক:\n- ' + r.flags.join('\n- ') + '\nWick, লেভেল বা প্যাটার্ন ভিত্তিক নিয়ম এই ডেটায় যাচাই করবেন না। ফল বিভ্রান্তিকর হবে।' :
      '\n\nএই পরীক্ষায় সমস্যা ধরা পড়েনি (নির্ভরযোগ্যতার প্রমাণ নয়)।';
    out.textContent = t;
  }
  document.getElementById('fcRun').onclick = function () {
    try { run(); } catch (e) { out.textContent = 'Feed Check হয়নি: ' + e.message; }
  };
  function reset() { out.textContent = 'এখনো চালানো হয়নি'; }
  var key = function () { return document.getElementById('count').textContent + document.getElementById('market').value + document.getElementById('tf').value; }, last = key();
  new MutationObserver(function () { if (key() !== last) { last = key(); reset(); } }).observe(document.getElementById('count'), { childList: true });
  document.getElementById('market').addEventListener('change', reset);
  document.getElementById('tf').addEventListener('change', reset);
})();