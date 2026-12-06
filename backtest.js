// ALPHA AI - historical backtest of the dashboard EMA/RSI rule. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Historical Backtest</h2><button id="btRun">Run Backtest</button><p id="btOut" class="status" style="margin-top:10px;white-space:pre-line">এখনো চালানো হয়নি</p><p class="notice">Dashboard-এর EMA 9/21 ও RSI 14 নিয়ম দিয়ে শুধু পরের ১টি Candle-এর দিক মেলানো হয়। Payout, expiry, delay ধরা হয় না। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var out = document.getElementById('btOut');
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  function run() {
    var all = load(), a = all.slice(-5000), step = MIN[document.getElementById('tf').value] * 60000;
    if (a.length < 100) { out.textContent = 'WAIT — অন্তত 100টি Candle প্রয়োজন (আছে ' + a.length + 'টি)'; return; }
    var cl = a.map(function (c) { return c.close; });
    var r = { call: [0, 0], put: [0, 0] }, ties = 0, gaps = 0;
    for (var i = 21; i < a.length - 1; i++) {
      var part = cl.slice(0, i + 1), f = ema(part, 9), s = ema(part, 21), v = rsi(part), side = null;
      if (f > s && v > 50 && v < 70) side = 'call';
      else if (f < s && v < 50 && v > 30) side = 'put';
      if (!side) continue;
      if (new Date(a[i + 1].time) - new Date(a[i].time) !== step) { gaps++; continue; }
      var move = cl[i + 1] - cl[i];
      if (move === 0) { ties++; continue; }
      r[side][1]++;
      if ((side === 'call') === (move > 0)) r[side][0]++;
    }
    function line(name, x) { return name + ': ' + x[0] + '/' + x[1] + (x[1] ? ' (' + (100 * x[0] / x[1]).toFixed(1) + '%)' : ''); }
    var total = [r.call[0] + r.put[0], r.call[1] + r.put[1]];
    out.textContent = 'Candle: ' + a.length + (all.length > a.length ? ' (শেষ 5000)' : '') +
      '\n' + line('দিক মিলেছে', total) + '\n' + line('CALL', r.call) + '\n' + line('PUT', r.put) +
      '\nসমান Close (গণনার বাইরে): ' + ties + '\nপরের Candle অনুপস্থিত (বাদ): ' + gaps +
      (total[1] < 100 ? '\n⚠ নমুনা খুব ছোট, সিদ্ধান্ত নেওয়া যাবে না' : '');
  }
  document.getElementById('btRun').onclick = function () {
    try { run(); } catch (e) { out.textContent = 'Backtest হয়নি: ' + e.message; }
  };
  function reset() { out.textContent = 'এখনো চালানো হয়নি'; }
  new MutationObserver(function () { if (out.dataset.n !== document.getElementById('count').textContent + document.getElementById('market').value + document.getElementById('tf').value) { out.dataset.n = document.getElementById('count').textContent + document.getElementById('market').value + document.getElementById('tf').value; reset(); } }).observe(document.getElementById('count'), { childList: true });
})();
