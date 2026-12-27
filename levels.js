// ALPHA AI - Level Test: support/resistance rejection setup measured on past candles. Research only.
(function () {
  var K = 3;            // candles on each side needed to confirm a swing point
  var LOOK = 300;       // how far back swing points are used
  var TOLF = 0.5;       // level tolerance = 0.5 x average candle range (previous 50 candles)
  var MINT = 2;         // minimum touches (swing points in one cluster) for a level
  var WICK = 0.5;       // rejection wick must be at least 50% of candle range
  var HS = [1, 2, 3, 4, 5];
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };

  function compute(a, step) {
    var n = a.length, i, j, t = [];
    for (i = 0; i < n; i++) t.push(new Date(a[i].time).getTime());
    var rng = [0], cum = 0;
    for (i = 0; i < n; i++) { cum += a[i].high - a[i].low; rng.push(cum); }
    var ph = [], pl = [];
    for (i = K; i < n - K; i++) {
      var isH = true, isL = true;
      for (j = i - K; j <= i + K; j++) {
        if (j === i) continue;
        if (a[j].high >= a[i].high) isH = false;
        if (a[j].low <= a[i].low) isL = false;
      }
      if (isH) ph.push(i);
      if (isL) pl.push(i);
    }
    var sigs = [];
    for (i = 55; i < n; i++) {
      var lo = Math.max(0, i - 50), tol = TOLF * (rng[i] - rng[lo]) / (i - lo);
      var c = a[i], range = c.high - c.low;
      if (!(range > 0) || !(tol > 0)) continue;
      var upper = c.high - Math.max(c.open, c.close), lower = Math.min(c.open, c.close) - c.low;
      var put = false, call = false, bestP = 0, bestC = 0;
      if (upper >= WICK * range) bestP = best(ph, 'high', i, tol, function (L) { return c.high >= L - tol && c.close < L; });
      if (lower >= WICK * range) bestC = best(pl, 'low', i, tol, function (L) { return c.low <= L + tol && c.close > L; });
      put = bestP >= MINT; call = bestC >= MINT;
      if (put === call) continue;
      sigs.push({ i: i, side: put ? -1 : 1, touches: put ? bestP : bestC });
    }
    function best(piv, f, idx, tol, ok) {
      var cand = [], k;
      for (k = 0; k < piv.length; k++) { if (piv[k] + K <= idx - 1 && piv[k] >= idx - LOOK) cand.push(a[piv[k]][f]); }
      var top = 0;
      for (k = 0; k < cand.length; k++) {
        var s = 0, m = 0, q;
        for (q = 0; q < cand.length; q++) if (Math.abs(cand[q] - cand[k]) <= tol) { s += cand[q]; m++; }
        if (m > top && ok(s / m)) top = m;
      }
      return top;
    }
    var mid = Math.floor(n / 2), days = {};
    for (i = 0; i < n; i++) days[a[i].time.slice(0, 10)] = 1;
    var res = HS.map(function (h) {
      var o = { h: h, n: 0, w: 0, n1: 0, w1: 0, n2: 0, w2: 0 }, free = -1;
      sigs.forEach(function (s) {
        if (s.i < free) return;
        if (s.i + h >= n || t[s.i + h] - t[s.i] !== h * step) return;
        var mv = a[s.i + h].close - a[s.i].close;
        if (mv === 0) return;
        free = s.i + h;
        var win = (mv > 0) === (s.side > 0);
        o.n++; if (win) o.w++;
        if (s.i < mid) { o.n1++; if (win) o.w1++; } else { o.n2++; if (win) o.w2++; }
      });
      return o;
    });
    return { candles: n, raw: sigs.length, days: Object.keys(days).length, res: res };
  }
  window.alphaLevelTest = compute;

  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Level Test</h2><button id="lvRun">Run Level Test</button><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>মেয়াদ</th><th>সংকেত</th><th>দিক মিলেছে</th><th>১ম / ২য় অর্ধ</th></tr></thead><tbody id="lvRows"><tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr></tbody></table></div><p id="lvMsg" class="status" style="white-space:pre-line"></p><p class="notice">নিয়ম: Swing High/Low থেকে লেভেল (কমপক্ষে ২ বার ছোঁয়া)। Candle লেভেল ছুঁয়ে লম্বা Wick রেখে লেভেলের ওপাশে Close না করলে সংকেত: Resistance-এ PUT, Support-এ CALL। সংকেত Candle-এর Close থেকে ১–৫ Candle পরের Close মেলানো হয়। একটি ট্রেড চলাকালীন নতুন সংকেত গোনা হয় না। Payout, দেরি, spread ধরা হয় না। ৫টি মেয়াদ একসাথে মাপা হয়, তাই একটা ভালো দেখালে কাকতালীয় হতে পারে। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var rows = document.getElementById('lvRows'), msg = document.getElementById('lvMsg');
  function pct(h, n) { return n ? (100 * h / n).toFixed(1) + '%' : '—'; }
  function moe(h, n) { if (!n) return ''; var p = h / n; return ' ±' + (196 * Math.sqrt(p * (1 - p) / n)).toFixed(1); }
  function run() {
    var a = load().slice(-5000), tf = document.getElementById('tf').value, step = MIN[tf] * 60000;
    if (a.length < 300) {
      rows.innerHTML = '<tr><td colspan="4" style="text-align:center">WAIT — অন্তত 300টি Candle প্রয়োজন (আছে ' + a.length + 'টি)</td></tr>';
      msg.textContent = '';
      return;
    }
    var r = compute(a, step);
    rows.innerHTML = r.res.map(function (x) {
      return '<tr><td>' + x.h + ' Candle (' + (x.h * MIN[tf]) + ' মিনিট)</td><td>' + x.n + '</td><td>' + x.w + '/' + x.n + ' (' + pct(x.w, x.n) + moe(x.w, x.n) + ')' + (x.n < 100 ? ' ⚠ কম নমুনা' : '') + '</td><td>' + pct(x.w1, x.n1) + ' / ' + pct(x.w2, x.n2) + '</td></tr>';
    }).join('');
    var be = 100 / 1.85, t = 'Candle: ' + r.candles + ' | সংকেত-Candle: ' + r.raw + ' | ডেটার দিন: ' + r.days +
      ' | গড়ে দিনে ≈ ' + (r.raw / r.days).toFixed(1) + 'টি\nলাভ-লোকসানহীন হার (Payout ৮৫% ধরলে): ' + be.toFixed(1) + '%';
    var anyUp = false, anyDown = 0;
    r.res.forEach(function (x) {
      if (x.n < 100) return;
      var p = x.w / x.n, m = 196 * Math.sqrt(p * (1 - p) / x.n);
      if (100 * p - m > be) anyUp = true;
      if (100 * p + m < be) anyDown++;
    });
    t += anyUp ? '\nকোনো মেয়াদে নিচের সীমাও ' + be.toFixed(1) + '%-এর ওপরে। এখনো প্রমাণ নয়: আলাদা ডেটায় আবার মাপতে হবে।' :
      (anyDown ? '\nকিছু মেয়াদে ফল লাভ-লোকসানহীন হারের নিচে। এই ডেটায় সুবিধার প্রমাণ নেই।' : '\nএই ডেটায় সুবিধার প্রমাণ নেই (বা নমুনা ছোট)।');
    msg.textContent = t;
  }
  document.getElementById('lvRun').onclick = function () {
    try { run(); } catch (e) { rows.innerHTML = '<tr><td colspan="4">Level Test হয়নি: ' + e.message + '</td></tr>'; msg.textContent = ''; }
  };
  function reset() { rows.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr>'; msg.textContent = ''; }
  var key = function () { return document.getElementById('count').textContent + document.getElementById('market').value + document.getElementById('tf').value; }, last = key();
  new MutationObserver(function () { if (key() !== last) { last = key(); reset(); } }).observe(document.getElementById('count'), { childList: true });
  document.getElementById('market').addEventListener('change', reset);
  document.getElementById('tf').addEventListener('change', reset);
})();