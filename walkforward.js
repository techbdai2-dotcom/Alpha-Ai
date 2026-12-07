// ALPHA AI - walk-forward check: same rule measured on an older half and a newer half. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Walk-Forward Test</h2><button id="wfRun">Run Walk-Forward</button><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>অংশ</th><th>Candle</th><th>সংকেত</th><th>দিক মিলেছে</th></tr></thead><tbody id="wfRows"><tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr></tbody></table></div><p id="wfMsg" class="status" style="white-space:pre-line"></p><p class="notice">Candle-গুলো সময় অনুযায়ী দুই ভাগ করা হয়: পুরোনো অর্ধেক ও নতুন অর্ধেক। একই নিয়ম দুই ভাগে আলাদা মাপা হয়। দুই ভাগের ফল কাছাকাছি না হলে ফলটা কাকতালীয় হতে পারে। ± চিহ্নের সংখ্যা ৯৫% আনুমানিক ত্রুটির সীমা। Payout, expiry, delay ধরা হয় না। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var rows = document.getElementById('wfRows'), msg = document.getElementById('wfMsg');
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  function pct(h, n) { return n ? (100 * h / n).toFixed(1) + '%' : '—'; }
  function moe(h, n) { if (!n) return ''; var p = h / n; return ' ±' + (196 * Math.sqrt(p * (1 - p) / n)).toFixed(1); }
  function run() {
    var a = load().slice(-5000), step = MIN[document.getElementById('tf').value] * 60000;
    if (a.length < 200) {
      rows.innerHTML = '<tr><td colspan="4" style="text-align:center">WAIT — অন্তত 200টি Candle প্রয়োজন (আছে ' + a.length + 'টি)</td></tr>';
      msg.textContent = '';
      return;
    }
    var cl = a.map(function (c) { return c.close; }), mid = Math.floor(a.length / 2);
    var part = [{ n: 0, sig: 0, hit: 0 }, { n: 0, sig: 0, hit: 0 }], i;
    part[0].n = mid; part[1].n = a.length - mid;
    for (i = 21; i < a.length - 1; i++) {
      var p = cl.slice(0, i + 1), f = ema(p, 9), s = ema(p, 21), v = rsi(p), side = 0;
      if (f > s && v > 50 && v < 70) side = 1;
      else if (f < s && v < 50 && v > 30) side = -1;
      if (!side || new Date(a[i + 1].time) - new Date(a[i].time) !== step) continue;
      var mv = cl[i + 1] - cl[i];
      if (mv === 0) continue;
      var o = part[i < mid ? 0 : 1];
      o.sig++;
      if ((mv > 0) === (side > 0)) o.hit++;
    }
    var names = ['১ম (পুরোনো)', '২য় (নতুন)'];
    rows.innerHTML = part.map(function (x, k) {
      return '<tr><td>' + names[k] + '</td><td>' + x.n + '</td><td>' + x.sig + '</td><td>' + x.hit + '/' + x.sig + ' (' + pct(x.hit, x.sig) + moe(x.hit, x.sig) + ')' + (x.sig < 100 ? ' ⚠ কম নমুনা' : '') + '</td></tr>';
    }).join('');
    var t = 'সময়: ' + a[0].time.replace('T', ' ') + ' → ' + a[a.length - 1].time.replace('T', ' ');
    if (part[0].sig && part[1].sig) {
      var d = Math.abs(100 * part[0].hit / part[0].sig - 100 * part[1].hit / part[1].sig);
      t += '\nদুই ভাগের পার্থক্য: ' + d.toFixed(1) + ' শতাংশ-পয়েন্ট';
      if (d > 10) t += '\n⚠ দুই ভাগের ফল অনেক আলাদা। ফল স্থিতিশীল নয়।';
    } else {
      t += '\n⚠ কোনো এক ভাগে সংকেত নেই, তুলনা করা যায়নি।';
    }
    if (part[0].sig < 100 || part[1].sig < 100) t += '\n⚠ নমুনা ছোট, এই ফল থেকে সিদ্ধান্ত নেওয়া যাবে না।';
    msg.textContent = t;
  }
  document.getElementById('wfRun').onclick = function () {
    try { run(); } catch (e) { rows.innerHTML = '<tr><td colspan="4">Walk-forward হয়নি: ' + e.message + '</td></tr>'; msg.textContent = ''; }
  };
  function reset() { rows.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr>'; msg.textContent = ''; }
  var key = function () { return document.getElementById('count').textContent + document.getElementById('market').value + document.getElementById('tf').value; }, last = key();
  new MutationObserver(function () { if (key() !== last) { last = key(); reset(); } }).observe(document.getElementById('count'), { childList: true });
  document.getElementById('market').addEventListener('change', reset);
  document.getElementById('tf').addEventListener('change', reset);
})();