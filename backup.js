// ALPHA AI - JSON backup and restore. Restore only adds; it never deletes.
(function () {
  var KEY = /^alpha_v1_.+_(M1|M5|M15|M30|H1)$/;
  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>JSON Backup / Restore</h2><div class="actions"><button class="secondary" id="bkSave">Download Backup</button><button class="secondary" id="bkPick">Restore Backup</button></div><input id="bkFile" type="file" accept=".json,application/json" style="display:none"><p class="notice">সব Market ও Timeframe-এর ডেটা। Restore শুধু নতুন Candle যোগ করে, পুরোনো ডেটা মোছে না।</p>';
  document.querySelector('main').appendChild(card);
  var file = document.getElementById('bkFile');
  function read(k) { var a = JSON.parse(localStorage.getItem(k) || '[]'); if (!Array.isArray(a)) throw Error('Invalid data: ' + k); return a; }
  document.getElementById('bkSave').onclick = function () {
    try {
      var data = {}, n = 0;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (KEY.test(k)) { data[k] = read(k); n += data[k].length; }
      }
      if (!n) { alert('Backup করার ডেটা নেই'); return; }
      var day = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      download(JSON.stringify({ app: 'ALPHA AI', version: 1, data: data }), 'alpha_backup_' + day + '.json', 'application/json');
    } catch (e) { alert('Backup হয়নি: ' + e.message); }
  };
  document.getElementById('bkPick').onclick = function () { file.click(); };
  file.onchange = async function () {
    var f = file.files[0];
    if (!f) return;
    try {
      var j = JSON.parse(await f.text());
      if (!j || j.app !== 'ALPHA AI' || j.version !== 1 || !j.data) throw Error('এটি ALPHA AI Backup ফাইল নয়');
      var plan = [], added = 0, skipped = 0;
      Object.keys(j.data).forEach(function (k) {
        if (!KEY.test(k) || !Array.isArray(j.data[k])) throw Error('Backup ফাইল ত্রুটিপূর্ণ');
        var a = read(k), seen = new Set(a.map(function (c) { return c.time; }));
        j.data[k].forEach(function (c) {
          if (c && typeof c.time === 'string' && valid(c) && !seen.has(c.time)) {
            a.push({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }); seen.add(c.time); added++;
          } else skipped++;
        });
        a.sort(function (x, y) { return x.time.localeCompare(y.time); });
        plan.push([k, a]);
      });
      if (confirm(added + 'টি নতুন Candle যোগ হবে, ' + skipped + 'টি বাদ (ভুল বা আগে থেকেই আছে)। চালিয়ে যাবেন?')) {
        plan.forEach(function (p) { localStorage.setItem(p[0], JSON.stringify(p[1])); });
        render();
        alert('Restore সম্পন্ন হয়েছে।');
      }
    } catch (e) { alert('Restore হয়নি: ' + e.message); }
    file.value = '';
  };
})();
