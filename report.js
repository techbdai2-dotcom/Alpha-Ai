// ALPHA AI - Strategy Report: saves the current Market/Timeframe results into one text file. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Strategy Report</h2><button id="rpMake">Create Report</button><button id="rpSave" style="margin-top:8px">Download Report (.txt)</button><pre id="rpOut" class="status" style="margin-top:10px;white-space:pre-wrap;font-family:inherit;font-size:13px">এখনো তৈরি হয়নি</pre><p class="notice">বর্তমান Market ও Timeframe-এর Candle থেকে এই মুহূর্তের Backtest, Walk-Forward ও Data Quality একসাথে হিসাব করে। Payout-এর সারণি শুধু উদাহরণ, ব্রোকারের আসল Payout নয়। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  var out = document.getElementById('rpOut'), last = '', lastName = 'alpha_report.txt';
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  var REG = { 'EUR/USD Regular': 1, 'GBP/USD Regular': 1 };
  function utc(t) { var m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(t); return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); }
  function closed(t) {
    var d = new Date(utc(t)), dow = d.getUTCDay(), mins = d.getUTCHours() * 60 + d.getUTCMinutes();
    if (dow === 6) return mins >= 300;
    if (dow === 0) return true;
    if (dow === 1) return mins < 180;
    return false;
  }
  function pct(h, n) { return n ? (100 * h / n).toFixed(1) + '%' : '—'; }
  function moe(h, n) { if (!n) return ''; var p = h / n; return ' ±' + (196 * Math.sqrt(p * (1 - p) / n)).toFixed(1); }
  function build() {
    var mk = document.getElementById('market').value, tf = document.getElementById('tf').value, step = MIN[tf] * 60000;
    var a = load().filter(valid).sort(function (x, y) { return x.time.localeCompare(y.time); }).slice(-5000);
    var L = [];
    L.push('ALPHA AI Strategy Report');
    L.push('Market: ' + mk + ' | Timeframe: ' + tf);
    L.push('Generated: ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
    if (a.length < 200) {
      L.push('WAIT - at least 200 valid candles are needed (have ' + a.length + ').');
      return L.join('\n');
    }
    var cl = a.map(function (c) { return c.close; }), mid = Math.floor(a.length / 2), i;
    var call = [0, 0], put = [0, 0], half = [[0, 0], [0, 0]], ties = 0, skipped = 0, flat = 0, gaps = 0, missing = 0, cl_n = 0;
    for (i = 0; i < a.length; i++) {
      var c = a[i];
      if (c.open === c.high && c.high === c.low && c.low === c.close) flat++;
      if (REG[mk] && closed(c.time)) cl_n++;
      if (i) {
        var dt = utc(c.time) - utc(a[i - 1].time);
        if (dt > step) {
          var steps = Math.round(dt / step) - 1, lost = 0, k, base = utc(a[i - 1].time);
          for (k = 1; k <= steps; k++) { if (!(REG[mk] && closed(new Date(base + k * step).toISOString().slice(0, 16)))) lost++; }
          if (lost) { gaps++; missing += lost; }
        }
      }
    }
    for (i = 21; i < a.length - 1; i++) {
      var p = cl.slice(0, i + 1), f = ema(p, 9), s = ema(p, 21), v = rsi(p), side = 0;
      if (f > s && v > 50 && v < 70) side = 1;
      else if (f < s && v < 50 && v > 30) side = -1;
      if (!side) continue;
      if (new Date(a[i + 1].time) - new Date(a[i].time) !== step) { skipped++; continue; }
      var mv = cl[i + 1] - cl[i];
      if (mv === 0) { ties++; continue; }
      var win = (mv > 0) === (side > 0) ? 1 : 0, tgt = side > 0 ? call : put, h = half[i < mid ? 0 : 1];
      tgt[1]++; tgt[0] += win; h[1]++; h[0] += win;
    }
    var tot = [call[0] + put[0], call[1] + put[1]];
    L.push('');
    L.push('DATA');
    L.push('Candles: ' + a.length + ' | ' + a[0].time.replace('T', ' ') + ' to ' + a[a.length - 1].time.replace('T', ' ') + ' (Bangladesh time if imported that way)');
    L.push('Gaps: ' + gaps + ' | Missing candles: ' + missing + (REG[mk] ? ' (weekend closure not counted)' : '') + ' | Flat candles: ' + flat + (REG[mk] ? ' | Closed-market candles: ' + cl_n : ''));
    L.push('');
    L.push('RULE: CALL if EMA9>EMA21 and 50<RSI14<70; PUT if EMA9<EMA21 and 30<RSI14<50. Result = direction of next candle close. Payout, expiry, delay not modeled.');
    L.push('');
    L.push('BACKTEST');
    L.push('All signals: ' + tot[0] + '/' + tot[1] + ' (' + pct(tot[0], tot[1]) + moe(tot[0], tot[1]) + ')');
    L.push('CALL: ' + call[0] + '/' + call[1] + ' (' + pct(call[0], call[1]) + ')');
    L.push('PUT: ' + put[0] + '/' + put[1] + ' (' + pct(put[0], put[1]) + ')');
    L.push('Ties excluded: ' + ties + ' | Signals skipped due to gap: ' + skipped);
    L.push('');
    L.push('WALK-FORWARD (older half vs newer half)');
    L.push('Older: ' + half[0][0] + '/' + half[0][1] + ' (' + pct(half[0][0], half[0][1]) + moe(half[0][0], half[0][1]) + ')');
    L.push('Newer: ' + half[1][0] + '/' + half[1][1] + ' (' + pct(half[1][0], half[1][1]) + moe(half[1][0], half[1][1]) + ')');
    var notes = [];
    if (half[0][1] && half[1][1]) {
      var d = Math.abs(100 * half[0][0] / half[0][1] - 100 * half[1][0] / half[1][1]);
      L.push('Difference: ' + d.toFixed(1) + ' percentage points');
      if (d > 10) notes.push('The two halves differ a lot: result is not stable.');
    }
    if (tot[1] < 100) notes.push('Fewer than 100 signals: too small to conclude anything.');
    if (REG[mk] && cl_n) notes.push('Closed-market candles are present and may distort results.');
    if (tot[1] >= 100 && tot[1]) {
      var lo = 100 * tot[0] / tot[1] - 196 * Math.sqrt((tot[0] / tot[1]) * (1 - tot[0] / tot[1]) / tot[1]);
      if (lo <= 50) notes.push('The 95% range includes 50%: not distinguishable from a coin flip.');
    }
    L.push('');
    L.push('BREAK-EVEN WIN RATE for example payouts (example only, not a broker quote)');
    [70, 80, 85, 90].forEach(function (x) { L.push('Payout ' + x + '%: ' + (100 / (1 + x / 100)).toFixed(1) + '%'); });
    L.push('');
    L.push('NOTES');
    L.push(notes.length ? notes.map(function (n) { return '- ' + n; }).join('\n') : '- No automatic warnings. This is still past data, not a promise.');
    L.push('');
    L.push('Research only. Past results do not guarantee future results. No profit is promised.');
    return L.join('\n');
  }
  document.getElementById('rpMake').onclick = function () {
    try { last = build(); out.textContent = last; } catch (e) { out.textContent = 'Report হয়নি: ' + e.message; }
  };
  document.getElementById('rpSave').onclick = function () {
    try {
      last = build(); out.textContent = last;
      var mk = document.getElementById('market').value.replace(/[^A-Za-z0-9]+/g, '_'), tf = document.getElementById('tf').value;
      lastName = 'alpha_report_' + new Date().toISOString().slice(0, 10) + '_' + mk + '_' + tf + '.txt';
      var url = URL.createObjectURL(new Blob([last], { type: 'text/plain' })), a = document.createElement('a');
      a.href = url; a.download = lastName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    } catch (e) { out.textContent = 'Download হয়নি: ' + e.message; }
  };
})();