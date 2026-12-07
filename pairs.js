// ALPHA AI - Market Comparison Scanner. Uses only candles you stored. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Market Comparison</h2><button id="pcRun">Compare Markets</button><div class="tablewrap" style="margin-top:10px"><table><thead><tr><th>Market</th><th>Candle</th><th>সংকেত</th><th>দিক মিলেছে</th></tr></thead><tbody id="pcRows"><tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো চালানো হয়নি</td></tr></tbody></table></div><p id="pcMsg" class="notice"></p><p class="notice">বর্তমান Timeframe-এর জন্য প্রতিটি Market-এর নিজের সেভ করা Candle আলাদাভাবে মাপা হয়। ১০০টির কম সংকেতে "কম নমুনা" লেখা থাকে। তাই এখানে সেরা Market বাছাই করা হয় না। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var rows = document.getElementById('pcRows'), msg = document.getElementById('pcMsg');
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  function stored(m, tf) {
    try { var v = JSON.parse(localStorage.getItem('alpha_v1_' + m + '_' + tf) || '[]'); return Array.isArray(v) ? v.filter(valid) : []; }
    catch (e) { return []; }
  }
  function measure(a, step) {
    var cl = a.map(function (c) { return c.close; }), sig = 0, hit = 0, i;
    for (i = 21; i < a.length - 1; i++) {
      var part = cl.slice(0, i + 1), f = ema(part, 9), s = ema(part, 21), v = rsi(part), side = 0;
      if (f > s && v > 50 && v < 70) side = 1;
      else if (f < s && v < 50 && v > 30) side = -1;
      if (!side || new Date(a[i + 1].time) - new Date(a[i].time) !== step) continue;
      var mv = cl[i + 1] - cl[i];
      if (mv === 0) continue;
      sig++;
      if ((mv > 0) === (side > 0)) hit++;
    }
    return { sig: sig, hit: hit };
  }
  function run() {
    var tf = document.getElementById('tf').value, step = MIN[tf] * 60000;
    var list = Array.prototype.map.call(document.getElementById('market').options, function (o) { return o.value || o.text; });
    var html = '', used = 0;
    list.forEach(function (m) {
      var a = stored(m, tf).sort(function (x, y) { return x.time.localeCompare(y.time); }).slice(-5000);
      if (!a.length) return;
      used++;
      if (a.length < 100) {
        html += '<tr><td>' + m + '</td><td>' + a.length + '</td><td>—</td><td>WAIT (১০০টির কম Candle)</td></tr>';
        return;
      }
      var r = measure(a, step);
      html += '<tr><td>' + m + '</td><td>' + a.length + '</td><td>' + r.sig + '</td><td>' + r.hit + '/' + r.sig +
        (r.sig ? ' (' + (100 * r.hit / r.sig).toFixed(1) + '%)' : '') + (r.sig < 100 ? ' ⚠ কম নমুনা' : '') + '</td></tr>';
    });
    rows.innerHTML = html || '<tr><td colspan="4" style="text-align:center">WAIT — ' + tf + ' Timeframe-এ কোনো সেভ করা Candle নেই</td></tr>';
    msg.textContent = used ? 'Timeframe: ' + tf + ' · Market: ' + used + 'টি' : '';
  }
  document.getElementById('pcRun').onclick = function () {
    try { run(); } catch (e) { rows.innerHTML = '<tr><td colspan="4">Compare হয়নি: ' + e.message + '</td></tr>'; }
  };
})();