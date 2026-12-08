// ALPHA AI - Real Market Data Import (Twelve Data). You press the button; nothing runs by itself. Research only.
(function () {
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Real Data Import (Regular Market)</h2>' +
    '<div class="field"><label>Twelve Data API key (শুধু আপনার ফোনে সেভ থাকে)</label><input id="tdKey" type="password" autocomplete="off" placeholder="API key এখানে Paste করুন"></div>' +
    '<div class="field"><label>কতটি Candle আনবেন (১০০ – ৫০০০)</label><input id="tdN" type="number" min="100" max="5000" value="1500"></div>' +
    '<button id="tdGo">Fetch Candles</button>' +
    '<button id="tdForget" style="margin-top:8px">Key মুছুন</button>' +
    '<p id="tdOut" class="status" style="margin-top:10px;white-space:pre-line">এখনো চালানো হয়নি</p>' +
    '<p class="notice">শুধু EUR/USD Regular ও GBP/USD Regular Market-এ কাজ করে। OTC-র ডেটা এভাবে আনা যায় না। এটা আসল বাজারের ডেটা, Quotex OTC-র দাম নয়। বর্তমান Market ও Timeframe-এ Candle যোগ হয়, পুরোনো Candle মোছে না। শেষের অসম্পূর্ণ Candle বাদ দেওয়া হয়। সময় বাংলাদেশ সময়ে আসে। ডেটা Twelve Data-র ফ্রি প্ল্যান থেকে, মূল্য যাচাই আপনার দায়িত্ব।</p>';
  document.querySelector('main').appendChild(card);
  var keyBox = document.getElementById('tdKey'), out = document.getElementById('tdOut');
  var SYM = { 'EUR/USD Regular': 'EUR/USD', 'GBP/USD Regular': 'GBP/USD' };
  var INT = { M1: '1min', M5: '5min', M15: '15min', M30: '30min', H1: '1h' };
  var MIN = { M1: 1, M5: 5, M15: 15, M30: 30, H1: 60 };
  try { keyBox.value = localStorage.getItem('alpha_td_key') || ''; } catch (e) {}
  function show(t) { out.textContent = t; }
  function go() {
    var mk = document.getElementById('market').value, tf = document.getElementById('tf').value;
    var key = keyBox.value.trim(), n = Math.max(100, Math.min(5000, parseInt(document.getElementById('tdN').value, 10) || 1500));
    if (!SYM[mk]) { show('এই Market-এ আসল ডেটা আনা যায় না। Market-এ EUR/USD Regular বা GBP/USD Regular বেছে নিন।'); return; }
    if (!key) { show('আগে API key Paste করুন।'); return; }
    try { localStorage.setItem('alpha_td_key', key); } catch (e) {}
    show('আনা হচ্ছে...');
    var url = 'https://api.twelvedata.com/time_series?symbol=' + SYM[mk] + '&interval=' + INT[tf] +
      '&outputsize=' + n + '&timezone=Asia/Dhaka&apikey=' + encodeURIComponent(key);
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.status === 'error' || !Array.isArray(j.values)) { show('ডেটা আসেনি: ' + ((j && j.message) || 'অজানা কারণ')); return; }
      var step = MIN[tf] * 60000, now = Date.now(), fresh = [], bad = 0, partial = 0;
      j.values.forEach(function (v) {
        var c = { time: String(v.datetime || '').slice(0, 16).replace(' ', 'T'), open: Number(v.open), high: Number(v.high), low: Number(v.low), close: Number(v.close) };
        if (new Date(c.time).getTime() + step > now) { partial++; return; }
        if (valid(c)) fresh.push(c); else bad++;
      });
      var a = load(), have = {}, added = 0;
      a.forEach(function (x) { have[x.time] = 1; });
      fresh.forEach(function (c) { if (!have[c.time]) { have[c.time] = 1; a.push(c); added++; } });
      a.sort(function (x, y) { return x.time.localeCompare(y.time); });
      if (!save(a)) { show('ফোনে সেভ করা যায়নি (জায়গা শেষ হতে পারে)।'); return; }
      render();
      show('পাওয়া গেছে: ' + j.values.length + 'টি\nযোগ হয়েছে: ' + added + 'টি\nআগে থেকেই ছিল: ' + (fresh.length - added) + 'টি\nঅসম্পূর্ণ বাদ: ' + partial + 'টি · অবৈধ বাদ: ' + bad + 'টি\nমোট Candle (এই Market): ' + a.length);
    }).catch(function () { show('নেটওয়ার্ক ছাড়া বা ব্লক হওয়ায় আনা যায়নি। ইন্টারনেট চালু করে আবার চেষ্টা করুন।'); });
  }
  document.getElementById('tdGo').onclick = go;
  document.getElementById('tdForget').onclick = function () {
    keyBox.value = '';
    try { localStorage.removeItem('alpha_td_key'); } catch (e) {}
    show('Key মুছে গেছে।');
  };
})();