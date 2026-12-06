// ALPHA AI - Bangladesh time-slot scanner. Uses only your own stored candles.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Bangladesh Time Slot Scanner</h2><button id="tsRun">Scan Time Slots</button><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>ঘণ্টা (BD)</th><th>Candle</th><th>সংকেত</th><th>দিক মিলেছে</th></tr></thead><tbody id="tsRows"><tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr></tbody></table></div><p id="tsMsg" class="notice"></p><p class="notice">Candle-এর Timestamp বাংলাদেশ সময়ে দিতে হবে। Dashboard-এর EMA/RSI নিয়মে পরের ১টি Candle-এর দিক মেলানো হয়। ৩০টির কম সংকেতের ঘণ্টায় "কম নমুনা" লেখা থাকে, সেটি থেকে সিদ্ধান্ত নেওয়া যায় না। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var rows = document.getElementById('tsRows'), msg = document.getElementById('tsMsg');
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  function run() {
    var all = load(), a = all.slice(-5000), step = MIN[document.getElementById('tf').value] * 60000;
    if (a.length < 100) { rows.innerHTML = '<tr><td colspan="4" style="text-align:center">WAIT — অন্তত 100টি Candle প্রয়োজন (আছে ' + a.length + 'টি)</td></tr>'; msg.textContent = ''; return; }
    var cl = a.map(function (c) { return c.close; }), slot = {}, h, i;
    for (h = 0; h < 24; h++) slot[h] = { n: 0, sig: 0, hit: 0 };
    for (i = 0; i < a.length; i++) slot[Number(a[i].time.slice(11, 13))].n++;
    for (i = 21; i < a.length - 1; i++) {
      var part = cl.slice(0, i + 1), f = ema(part, 9), s = ema(part, 21), v = rsi(part), side = null;
      if (f > s && v > 50 && v < 70) side = 1;
      else if (f < s && v < 50 && v > 30) side = -1;
      if (!side || new Date(a[i + 1].time) - new Date(a[i].time) !== step) continue;
      var mv = cl[i + 1] - cl[i];
      if (mv === 0) continue;
      var o = slot[Number(a[i].time.slice(11, 13))];
      o.sig++;
      if ((mv > 0) === (side > 0)) o.hit++;
    }
    var html = '', shown = 0;
    for (h = 0; h < 24; h++) {
      var x = slot[h];
      if (!x.n) continue;
      shown++;
      html += '<tr><td>' + (h < 10 ? '0' : '') + h + ':00</td><td>' + x.n + '</td><td>' + x.sig + '</td><td>' +
        (x.sig ? x.hit + '/' + x.sig + ' (' + (100 * x.hit / x.sig).toFixed(1) + '%)' + (x.sig < 30 ? ' ⚠ কম নমুনা' : '') : '—') + '</td></tr>';
    }
    rows.innerHTML = html;
    msg.textContent = 'Candle: ' + a.length + ' · ঘণ্টা: ' + shown + 'টি';
  }
  document.getElementById('tsRun').onclick = function () {
    try { run(); } catch (e) { rows.innerHTML = '<tr><td colspan="4">Scan হয়নি: ' + e.message + '</td></tr>'; }
  };
})();
