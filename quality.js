// ALPHA AI - Data Quality Check: finds gaps, flat candles and closed-market (weekend) candles. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Data Quality Check</h2><button id="dqRun">Check Data Quality</button><p id="dqOut" class="status" style="margin-top:10px;white-space:pre-line">এখনো চালানো হয়নি</p><button id="dqClean" style="margin-top:8px">Remove Closed-Market Candles</button><p class="notice">বর্তমান Market ও Timeframe-এর Candle যাচাই করা হয়। বাজার বন্ধের সময় ধরা হয় বাংলাদেশ সময়ে শনিবার ০৫:০০ থেকে সোমবার ০৩:০০ পর্যন্ত। এটি শুধু EUR/USD Regular ও GBP/USD Regular-এর জন্য। OTC ও Other-এ কিছু মোছা হয় না। মোছার আগে Download Backup করে রাখুন। বাদ দিলে Candle ফিরিয়ে আনতে Backup Restore বা আবার Fetch করতে হবে।</p>';
  document.querySelector('main').appendChild(card);
  var out = document.getElementById('dqOut');
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  var REG = { 'EUR/USD Regular': 1, 'GBP/USD Regular': 1 };
  function parts(t) { var m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(t); return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); }
  function closed(t) {
    var d = new Date(parts(t)), dow = d.getUTCDay(), mins = d.getUTCHours() * 60 + d.getUTCMinutes();
    if (dow === 6) return mins >= 300;
    if (dow === 0) return true;
    if (dow === 1) return mins < 180;
    return false;
  }
  function analyse() {
    var a = load().filter(valid).sort(function (x, y) { return x.time.localeCompare(y.time); });
    var step = MIN[document.getElementById('tf').value] * 60000, mk = document.getElementById('market').value;
    var r = { n: a.length, gaps: 0, missing: 0, maxGap: 0, flat: 0, repeat: 0, closed: 0, big: 0 }, i;
    var ranges = a.map(function (c) { return c.high - c.low; }).filter(function (x) { return x > 0; }).sort(function (x, y) { return x - y; });
    var med = ranges.length ? ranges[Math.floor(ranges.length / 2)] : 0;
    for (i = 0; i < a.length; i++) {
      var c = a[i];
      if (c.open === c.high && c.high === c.low && c.low === c.close) r.flat++;
      if (med && c.high - c.low > 10 * med) r.big++;
      if (REG[mk] && closed(c.time)) r.closed++;
      if (i) {
        var p = a[i - 1], dt = parts(c.time) - parts(p.time);
        if (dt > step) {
          var steps = Math.round(dt / step) - 1, lost = 0, k, base = parts(p.time);
          for (k = 1; k <= steps; k++) { if (!(REG[mk] && closed(new Date(base + k * step).toISOString().slice(0, 16)))) lost++; }
          if (lost) { r.gaps++; r.missing += lost; if (lost * step > r.maxGap) r.maxGap = lost * step; }
        }
        if (c.open === p.open && c.high === p.high && c.low === p.low && c.close === p.close) r.repeat++;
      }
    }
    r.a = a; r.reg = !!REG[mk];
    return r;
  }
  function run() {
    var r = analyse();
    if (r.n < 2) { out.textContent = 'WAIT — যাচাই করার মতো Candle নেই (আছে ' + r.n + 'টি)'; return; }
    var t = 'Candle: ' + r.n + '\nসময়: ' + r.a[0].time.replace('T', ' ') + ' → ' + r.a[r.a.length - 1].time.replace('T', ' ') +
      '\nফাঁক (gap): ' + r.gaps + 'টি · অনুপস্থিত Candle: ' + r.missing + (r.maxGap ? '\nসবচেয়ে বড় ফাঁক: ' + Math.round(r.maxGap / 60000) + ' মিনিট' : '') +
      '\nএকই দামের (flat) Candle: ' + r.flat + 'টি\nআগের Candle-এর হুবহু কপি: ' + r.repeat + 'টি\nঅস্বাভাবিক বড় রেঞ্জ (মাঝারির ১০ গুণ+): ' + r.big + 'টি';
    var warn = [];
    if (r.reg) { t += '\nবাজার বন্ধের সময়ের Candle: ' + r.closed + 'টি'; if (r.closed) warn.push('⚠ বাজার বন্ধের সময়ের ' + r.closed + 'টি Candle আছে। এগুলো আসল ট্রেডিং নয়, ফল বিকৃত করতে পারে।'); }
    if (r.flat > r.n * 0.02) warn.push('⚠ অনেক flat Candle আছে। ডেটা নিষ্ক্রিয় বা কৃত্রিম হতে পারে।');
    if (r.repeat > 0) warn.push('⚠ হুবহু কপি Candle আছে। উৎস যাচাই করুন।');
    if (r.missing > r.n * 0.05) warn.push('⚠ অনেক Candle অনুপস্থিত। Backtest-এ ফাঁকের আগের সংকেত বাদ যায়।');
    out.textContent = t + '\n' + (warn.length ? warn.join('\n') : '✔ কোনো স্পষ্ট সমস্যা পাওয়া যায়নি (এটি ডেটার সত্যতার প্রমাণ নয়)');
  }
  document.getElementById('dqRun').onclick = function () {
    try { run(); } catch (e) { out.textContent = 'যাচাই হয়নি: ' + e.message; }
  };
  document.getElementById('dqClean').onclick = function () {
    try {
      var mk = document.getElementById('market').value;
      if (!REG[mk]) { out.textContent = 'এই Market-এ Candle বাদ দেওয়া হয় না (শুধু EUR/USD Regular ও GBP/USD Regular)।'; return; }
      var all = load(), keep = all.filter(function (c) { return !closed(c.time); }), gone = all.length - keep.length;
      if (!gone) { out.textContent = 'বাজার বন্ধের সময়ের কোনো Candle নেই।'; return; }
      if (!confirm(gone + 'টি Candle মুছবে। Backup নিয়েছেন? চালিয়ে যাবেন?')) return;
      if (!save(keep)) { out.textContent = 'ফোনে সেভ করা যায়নি।'; return; }
      render();
      out.textContent = gone + 'টি Candle বাদ গেছে। এখন ' + keep.length + 'টি আছে। আবার Check Data Quality চাপুন।';
    } catch (e) { out.textContent = 'বাদ দেওয়া হয়নি: ' + e.message; }
  };
})();