// ALPHA AI - tells exactly which field is wrong when Add Candle fails.
(function () {
  var btn = document.getElementById('add'), old = btn.onclick;
  btn.onclick = function () {
    var t = document.getElementById('time').value, bad = [], v = {};
    if (!t) bad.push('Timestamp খালি (তারিখ ও সময় দুটোই দিন)');
    else if (new Date(t).getTime() > Date.now()) bad.push('Timestamp ভবিষ্যতের সময়');
    ['open', 'high', 'low', 'close'].forEach(function (id) {
      var s = document.getElementById(id).value;
      v[id] = Number(s);
      if (s === '' || !(v[id] > 0)) bad.push(id.toUpperCase() + ' খালি বা ভুল');
    });
    if (!bad.length) {
      if (v.high < Math.max(v.open, v.close)) bad.push('High, Open/Close-এর চেয়ে ছোট হতে পারে না');
      if (v.low > Math.min(v.open, v.close)) bad.push('Low, Open/Close-এর চেয়ে বড় হতে পারে না');
    }
    if (bad.length) { alert(bad.join('\n')); return; }
    return old.apply(this, arguments);
  };
})();
(function () { var s = document.createElement('script'); s.src = 'scanner.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'pairs.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'walkforward.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'dataimport.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'quality.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'report.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'levels.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'feedcheck.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'journal.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'structure.js'; document.body.appendChild(s); })();
(function () { var s = document.createElement('script'); s.src = 'predlab.js'; document.body.appendChild(s); })();