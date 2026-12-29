// ALPHA AI - Trade Journal: manual record of your own (demo) trades. Records are never deleted or silently overwritten.
(function () {
  var KEY = 'alpha_journal_v1';
  var MAX_TRADES = 3;   // daily trade limit (warning only)
  var MAX_LOSSES = 2;   // daily loss limit (warning only)
  var CHECKS = ['লেভেল দেখেছি', 'লেভেলের শক্তি দেখেছি', 'ইন্ডিকেটর মিলেছে', 'প্রাইস অ্যাকশন মিলেছে', 'শেষ ৩–৪ Candle-এর গতি মিলেছে'];

  function loadJ() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveJ(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { alert('Storage error: Journal সংরক্ষণ হয়নি। Download JSON করে রাখুন।'); return false; }
  }
  function p2(x) { return (x < 10 ? '0' : '') + x; }
  function nowStr() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function closedOf(list) {
    return list.filter(function (x) { return x.result === 'W' || x.result === 'L' || x.result === 'T'; })
      .sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : a.id - b.id; });
  }
  function rate(w, n) { return n ? 100 * w / n : null; }

  function compute(list) {
    var c = closedOf(list), r = { closed: c.length, w: 0, l: 0, t: 0, units: 0, streak: 0, dd: 0, byExp: {}, full: [0, 0], part: [0, 0], days: 0 };
    var cur = 0, cum = 0, peak = 0, payS = 0, days = {}, i, x;
    for (i = 0; i < c.length; i++) {
      x = c[i]; days[x.time.slice(0, 10)] = 1;
      var pay = x.payout / 100, ticked = (x.checks || []).filter(Boolean).length, full = ticked === CHECKS.length;
      if (x.result === 'W') {
        r.w++; cum += pay; payS += pay; cur = 0;
      } else if (x.result === 'L') {
        r.l++; cum -= 1; payS += pay; cur++; if (cur > r.streak) r.streak = cur;
      } else r.t++;
      if (x.result !== 'T') {
        var e = r.byExp[x.exp] || (r.byExp[x.exp] = [0, 0]);
        e[1]++; if (x.result === 'W') e[0]++;
        var g = full ? r.full : r.part; g[1]++; if (x.result === 'W') g[0]++;
      }
      if (cum > peak) peak = cum;
      if (peak - cum > r.dd) r.dd = peak - cum;
    }
    r.units = cum; r.n = r.w + r.l; r.wr = rate(r.w, r.n); r.days = Object.keys(days).length;
    r.avgPay = r.n ? payS / r.n : null;
    r.be = r.n ? 100 / (1 + r.avgPay) : null;
    r.meanUnits = c.length ? cum / c.length : null;
    r.ciPts = r.n ? 1.96 * 100 * Math.sqrt((r.w / r.n) * (1 - r.w / r.n) / r.n) : null;
    return r;
  }
  function today(list) {
    var d = nowStr().slice(0, 10), t = 0, l = 0;
    list.forEach(function (x) { if (x.time.slice(0, 10) === d && x.result !== 'V') { t++; if (x.result === 'L') l++; } });
    return { trades: t, losses: l };
  }
  window.alphaJournalStats = compute;

  var card = document.createElement('section');
  card.className = 'card';
  var chk = CHECKS.map(function (t, i) { return '<label style="display:flex;gap:8px;align-items:center;margin:0 0 7px;font-size:13px;color:var(--text)"><input type="checkbox" id="tjC' + i + '" style="width:auto;flex:none"> ' + t + '</label>'; }).join('');
  card.innerHTML = '<h2>Trade Journal</h2>' +
    '<p id="tjToday" class="status">আজ: —</p>' +
    '<div class="row" style="margin-top:10px">' +
    '<div class="field"><label>Market</label><select id="tjMk"><option>Regular</option><option>OTC</option></select></div>' +
    '<div class="field"><label>Pair</label><input id="tjPair" value="EUR/USD" maxlength="20"></div>' +
    '<div class="field"><label>Direction</label><select id="tjDir"><option value="UP">UP (CALL)</option><option value="DOWN">DOWN (PUT)</option></select></div>' +
    '<div class="field"><label>Expiry (মিনিট)</label><select id="tjExp"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option></select></div>' +
    '<div class="field"><label>Payout % (Quotex যা দেখায়)</label><input id="tjPay" type="number" value="85" min="50" max="100" step="any"></div></div>' +
    '<div style="margin-top:10px">' + chk + '</div>' +
    '<label>নোট (ঐচ্ছিক)</label><input id="tjNote" maxlength="120" placeholder="কেন এই ট্রেড?">' +
    '<div class="actions"><button id="tjSave">Save Trade (ফল পরে)</button><button class="secondary" id="tjStats">Show Stats</button></div>' +
    '<h2 style="margin-top:14px">ফল বাকি ট্রেড</h2><div id="tjPend" class="notice">নেই</div>' +
    '<h2 style="margin-top:14px">সাম্প্রতিক ১০টি</h2><div class="tablewrap"><table><thead><tr><th>সময়</th><th>Pair / দিক</th><th>মিনিট</th><th>ফল</th></tr></thead><tbody id="tjRows"><tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো কোনো ট্রেড নেই</td></tr></tbody></table></div>' +
    '<p id="tjOut" class="status" style="margin-top:10px;white-space:pre-line;display:none"></p>' +
    '<div class="actions"><button class="secondary" id="tjCsv">Download CSV</button><button class="secondary" id="tjJson">Download JSON</button></div>' +
    '<p class="notice">ট্রেড নেওয়ার ঠিক আগে Save করুন, শেষ হলে নিচের তালিকা থেকে ফল দিন। ফল একবার দিলে বদলানো যায় না, কোনো ট্রেড মোছাও যায় না (ভুল হলে Void করুন, রেকর্ড থেকে যায়)। দৈনিক সীমা (' + MAX_TRADES + 'টি ট্রেড, ' + MAX_LOSSES + 'টি হার) শুধু সতর্কবার্তা, জোর করে থামায় না। এই Journal Backup বোতামে যায় না, আলাদা Download করুন। প্রথমে Demo অ্যাকাউন্টে ব্যবহার করুন। অতীত ফল ভবিষ্যতের নিশ্চয়তা নয়।</p>';
  document.querySelector('main').appendChild(card);
  function $j(id) { return document.getElementById(id); }

  function render() {
    var a = loadJ(), td = today(a), msg = 'আজ: ' + td.trades + 'টি ট্রেড, ' + td.losses + 'টি হার';
    if (td.losses >= MAX_LOSSES) msg += '\n⚠ আজকের হারের সীমা পার। আজ আর নয়, কাল আবার।';
    else if (td.trades >= MAX_TRADES) msg += '\n⚠ আজকের ট্রেডের সীমা পার।';
    $j('tjToday').textContent = msg; $j('tjToday').style.whiteSpace = 'pre-line';
    var pend = a.filter(function (x) { return x.result === null; });
    $j('tjPend').innerHTML = pend.length ? pend.map(function (x) {
      return '<div style="margin-bottom:10px;padding:9px;border:1px solid var(--line);border-radius:10px"><div style="color:var(--text);margin-bottom:7px">' + esc(x.time.replace('T', ' ')) + ' · ' + esc(x.pair) + ' ' + x.dir + ' · ' + x.exp + ' মিনিট · ' + x.payout + '%</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' +
        ['W|Win', 'L|Loss', 'T|Tie', 'V|Void'].map(function (z) { var q = z.split('|'); return '<button class="secondary" data-id="' + x.id + '" data-r="' + q[0] + '" style="padding:9px 2px">' + q[1] + '</button>'; }).join('') +
        '</div></div>';
    }).join('') : 'নেই';
    var rec = a.slice().sort(function (x, y) { return x.time < y.time ? 1 : x.time > y.time ? -1 : y.id - x.id; }).slice(0, 10);
    var nm = { W: 'Win', L: 'Loss', T: 'Tie', V: 'Void' };
    $j('tjRows').innerHTML = rec.length ? rec.map(function (x) {
      var cls = x.result === 'W' ? 'good' : x.result === 'L' ? 'bad' : '';
      return '<tr><td>' + esc(x.time.slice(5).replace('T', ' ')) + '</td><td>' + esc(x.pair) + ' ' + x.dir + '</td><td>' + x.exp + '</td><td class="' + cls + '">' + (x.result ? nm[x.result] : '…') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" style="text-align:center;color:#9aabc4">এখনো কোনো ট্রেড নেই</td></tr>';
  }

  $j('tjSave').onclick = function () {
    var pay = Number($j('tjPay').value), pair = $j('tjPair').value.trim();
    if (!pair) { alert('Pair লিখুন'); return; }
    if (!(pay >= 50 && pay <= 100)) { alert('Payout ৫০ থেকে ১০০ এর মধ্যে হতে হবে'); return; }
    var a = loadJ(), td = today(a);
    if ((td.trades >= MAX_TRADES || td.losses >= MAX_LOSSES) && !confirm('আজকের সীমা পার হয়েছে। তবুও এই ট্রেড Save করবেন? (Journal-এ সীমা পার চিহ্ন থাকবে)')) return;
    var id = a.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
    a.push({
      id: id, time: nowStr(), market: $j('tjMk').value, pair: pair, dir: $j('tjDir').value, exp: Number($j('tjExp').value), payout: pay,
      checks: CHECKS.map(function (t, i) { return $j('tjC' + i).checked; }), note: $j('tjNote').value.trim(),
      overLimit: td.trades >= MAX_TRADES || td.losses >= MAX_LOSSES, result: null, closedAt: null
    });
    if (saveJ(a)) {
      for (var i = 0; i < CHECKS.length; i++) $j('tjC' + i).checked = false;
      $j('tjNote').value = '';
      render();
    }
  };
  $j('tjPend').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]');
    if (!b) return;
    var id = Number(b.dataset.id), r = b.dataset.r, nm = { W: 'Win', L: 'Loss', T: 'Tie', V: 'Void' };
    if (!confirm('ট্রেড #' + id + ' এর ফল "' + nm[r] + '" দেবেন? এটা পরে বদলানো যাবে না।')) return;
    var a = loadJ(), x = a.filter(function (q) { return q.id === id; })[0];
    if (!x || x.result !== null) return;
    x.result = r; x.closedAt = nowStr();
    if (saveJ(a)) render();
  });
  $j('tjStats').onclick = function () {
    var s = compute(loadJ()), o = $j('tjOut');
    o.style.display = 'block';
    if (!s.closed) { o.textContent = 'এখনো কোনো ট্রেডের ফল নেই'; return; }
    function f(x, d) { return x === null ? '—' : x.toFixed(d); }
    var t = 'ফল জানা ট্রেড: ' + s.closed + ' (Win ' + s.w + ', Loss ' + s.l + ', Tie ' + s.t + ') | দিন: ' + s.days +
      '\nজয়ের হার: ' + f(s.wr, 1) + '% ±' + f(s.ciPts, 1) +
      '\nগড় Payout থেকে লাভ-লোকসানহীন হার: ' + f(s.be, 1) + '%' +
      '\nমোট ফল (স্টেক = ১ ধরে): ' + (s.units >= 0 ? '+' : '') + s.units.toFixed(2) + ' স্টেক | ট্রেড প্রতি গড় ' + f(s.meanUnits, 3) +
      '\nসর্বোচ্চ টানা Loss: ' + s.streak + ' | সর্বোচ্চ Drawdown: ' + s.dd.toFixed(2) + ' স্টেক';
    var ex = Object.keys(s.byExp).sort().map(function (k) { var e = s.byExp[k]; return k + ' মিনিট: ' + e[0] + '/' + e[1] + ' (' + f(rate(e[0], e[1]), 1) + '%)'; });
    if (ex.length) t += '\nমেয়াদ অনুযায়ী: ' + ex.join(' | ');
    t += '\nসব ৫ শর্ত মিললে: ' + s.full[0] + '/' + s.full[1] + (s.full[1] ? ' (' + f(rate(s.full[0], s.full[1]), 1) + '%)' : '') +
      ' | কম শর্তে: ' + s.part[0] + '/' + s.part[1] + (s.part[1] ? ' (' + f(rate(s.part[0], s.part[1]), 1) + '%)' : '');
    if (s.n < 30) t += '\n⚠ নমুনা খুব ছোট (৩০-এর কম)। এই সংখ্যা থেকে কিছু বোঝা যায় না।';
    else if (s.n < 100) t += '\n⚠ নমুনা ছোট (১০০-এর কম)। আসল টাকায় যাওয়ার সিদ্ধান্ত এর ওপর নয়।';
    else if (s.wr - s.ciPts > s.be) t += '\nজয়ের হারের নিচের সীমাও লাভ-লোকসানহীন হারের ওপরে। এখনো প্রমাণ নয়: নতুন ট্রেডে আবার মাপুন।';
    else if (s.wr + s.ciPts < s.be) t += '\nজয়ের হার লাভ-লোকসানহীন হারের নিচে। এই পদ্ধতিতে সুবিধার প্রমাণ নেই।';
    else t += '\nফল লাভ-লোকসানহীন হারের কাছাকাছি, সুবিধা আছে কি না বোঝা যাচ্ছে না।';
    o.textContent = t;
  };
  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  $j('tjCsv').onclick = function () {
    var a = loadJ();
    if (!a.length) { alert('Download করার ট্রেড নেই'); return; }
    var head = ['id', 'time', 'market', 'pair', 'direction', 'expiry_min', 'payout_pct', 'checks_ticked', 'c1', 'c2', 'c3', 'c4', 'c5', 'result', 'closed_at', 'over_limit', 'note'];
    var lines = a.map(function (x) {
      var ck = x.checks || [];
      return [x.id, x.time, x.market, x.pair, x.dir, x.exp, x.payout, ck.filter(Boolean).length].concat([0, 1, 2, 3, 4].map(function (i) { return ck[i] ? 1 : 0; }))
        .concat([x.result || 'PENDING', x.closedAt, x.overLimit ? 1 : 0, x.note]).map(csvCell).join(',');
    });
    download(head.join(',') + '\n' + lines.join('\n'), 'alpha_journal.csv', 'text/csv');
  };
  $j('tjJson').onclick = function () {
    var a = loadJ();
    if (!a.length) { alert('Download করার ট্রেড নেই'); return; }
    download(JSON.stringify({ app: 'ALPHA AI', type: 'journal', version: 1, trades: a }), 'alpha_journal.json', 'application/json');
  };
  render();
})();(function () { var s = document.createElement('script'); s.src = 'shotread.js'; document.body.appendChild(s); })();