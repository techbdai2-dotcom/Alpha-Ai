// ALPHA AI - Prediction Lab (Beta, stage 3). Saves screenshot-analysis snapshots and measures later outcomes.
// Measures what the chart did, grouped by chart context. It never creates a signal. Data stays in this browser.
(function () {
  var KEY = 'alpha_pred_v1', NEAR = 0.5, MIN_N = 30;
  var cur = null; // latest analysis from the screenshot tools

  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wilson(k, n) {
    if (!n) return [0, 0];
    var z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [100 * (c - m) / d, 100 * (c + m) / d];
  }
  function ctxOf(st) {
    var up = st.up && st.up[0], dn = st.dn && st.dn[0];
    var nearUp = up && Math.abs(up.dist) <= NEAR, nearDn = dn && Math.abs(dn.dist) <= NEAR;
    if (nearUp && nearDn) return 'between_two_levels';
    if (nearDn) return 'near_support';
    if (nearUp) return 'near_resistance';
    return 'open_space';
  }

  // groups: all rows with a resolved outcome (Up/Down), by context; Flat/Void excluded from rates but counted.
  function stats(rows, market, expiry) {
    var g = {}, order = [];
    rows.forEach(function (r) {
      if (market && r.market !== market) return;
      if (expiry && String(r.expiry) !== String(expiry)) return;
      if (!r.outcome || r.outcome === 'Void') return;
      ['ALL', r.ctx].forEach(function (k) {
        if (!g[k]) { g[k] = { key: k, up: 0, down: 0, flat: 0 }; order.push(k); }
        if (r.outcome === 'Up') g[k].up++; else if (r.outcome === 'Down') g[k].down++; else g[k].flat++;
      });
    });
    return order.map(function (k) {
      var x = g[k], n = x.up + x.down;
      x.n = n; x.upPct = n ? 100 * x.up / n : null; x.downPct = n ? 100 * x.down / n : null;
      x.upCI = wilson(x.up, n); x.downCI = wilson(x.down, n);
      return x;
    });
  }
  window.alphaPredStats = stats;

  var card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<h2>Prediction Lab (Beta)</h2>' +
    '<p id="plCur" class="status" style="white-space:pre-line">Run Screenshot Reader first.</p>' +
    '<div id="plForm" style="display:none">' +
    '<label class="notice">Market</label><select id="plMk"><option>Regular</option><option>OTC</option></select>' +
    '<label class="notice">Pair (example: EUR/USD)</label><input id="plPair" placeholder="EUR/USD">' +
    '<label class="notice">Expiry (minutes)</label><select id="plExp"><option>1</option><option>2</option><option selected>3</option><option>5</option></select>' +
    '<label class="notice">Your own view (optional)</label><select id="plView"><option>None</option><option>UP</option><option>DOWN</option><option>SKIP</option></select>' +
    '<button id="plSave" style="margin-top:10px">Save this analysis</button></div>' +
    '<p id="plMsg" class="status" style="margin-top:8px"></p>' +
    '<h3 style="margin:14px 0 6px">Waiting for outcome</h3><div id="plPend"></div>' +
    '<h3 style="margin:14px 0 6px">Results by chart context</h3>' +
    '<label class="notice">Show market</label><select id="plFm"><option value="">All</option><option>Regular</option><option>OTC</option></select>' +
    '<label class="notice">Show expiry</label><select id="plFe"><option value="">All</option><option>1</option><option>2</option><option>3</option><option>5</option></select>' +
    '<label class="notice">Payout % (for break-even)</label><input id="plPay" type="number" value="85" min="50" max="100">' +
    '<button class="secondary" id="plShow" style="margin-top:10px">Show Results</button>' +
    '<p id="plStats" class="status" style="margin-top:10px;white-space:pre-line">No results yet.</p>' +
    '<div class="actions"><button class="secondary" id="plCsv">Download CSV</button><button class="secondary" id="plJson">Download JSON</button></div>' +
    '<p class="notice">এটি আপনার স্ক্রিনশট বিশ্লেষণ জমা রাখে, পরে ফলাফল (Up/Down/Flat: মেয়াদ শেষে দাম শেষ বন্ধ দামের চেয়ে ওপরে না নিচে) হাতে দিলে Chart-এর অবস্থা (Context) অনুযায়ী হিসাব দেখায়। ফলাফল দিতে হবে আপনাকে, নিজে চার্ট দেখে। প্রতিটি Context-এ কমপক্ষে ' + MIN_N + 'টি ফলাফল না হলে কোনো সিদ্ধান্ত নেবেন না, ১০০+ ভালো। "Up%" ও "Down%" তুলনা করুন সব-মিলিয়ে (ALL) হারের সাথে, নইলে বাজারের সাধারণ ঝোঁককেই Level-এর প্রভাব মনে হবে। Regular ও OTC আলাদা রাখুন, একটির ফল অন্যটির প্রমাণ নয়। ডেটা শুধু এই ব্রাউজারে আছে (Backup বোতামে যায় না), তাই নিয়মিত Download করুন।</p>';
  document.querySelector('main').appendChild(card);
  function $q(id) { return card.querySelector('#' + id); }

  window.addEventListener('alpha-shot', function (e) {
    var res = e.detail.res;
    var st = window.alphaStructure ? window.alphaStructure(res) : null;
    if (!st || st.insufficient) { cur = null; $q('plCur').textContent = 'Analysis not usable for saving: ' + (st ? st.insufficient : 'Structure module missing.'); $q('plForm').style.display = 'none'; return; }
    var up = st.up[0], dn = st.dn[0];
    cur = {
      layout: res.layout, structure: st.st.label, hi: st.st.h, lo: st.st.l, vol: st.vol, ctx: ctxOf(st), candles: res.candles.length,
      up: up ? { touches: up.touches, dist: +Math.abs(up.dist).toFixed(2) } : null,
      dn: dn ? { touches: dn.touches, dist: +Math.abs(dn.dist).toFixed(2) } : null,
      last4: res.recent.map(function (r) { return (r.dir === 'Bullish' ? 'B' : 'S') + Math.round(r.bodyPct === null ? -1 : r.bodyPct); }).join(' ')
    };
    $q('plCur').textContent = 'Ready to save. Context: ' + cur.ctx + ' | Structure: ' + cur.structure;
    $q('plForm').style.display = 'block'; $q('plMsg').textContent = '';
  });

  function csvCell(v) { v = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }

  function renderPend() {
    var rows = load(), box = $q('plPend'), html = '', n = 0;
    rows.forEach(function (r, i) {
      if (r.outcome) return;
      n++;
      html += '<div style="border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:6px"><div class="notice">' + esc(r.ts) + ' | ' + esc(r.market) + ' ' + esc(r.pair) + ' | ' + esc(r.expiry) + 'm | ' + esc(r.ctx) + (r.view !== 'None' ? ' | my view: ' + esc(r.view) : '') + '</div>' +
        '<div class="actions"><button class="secondary" data-i="' + i + '" data-o="Up">Up</button><button class="secondary" data-i="' + i + '" data-o="Down">Down</button><button class="secondary" data-i="' + i + '" data-o="Flat">Flat</button><button class="secondary" data-i="' + i + '" data-o="Void">Void</button></div></div>';
    });
    box.innerHTML = n ? html : '<p class="notice">None.</p>';
  }
  $q('plPend').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var rows = load(), i = +b.getAttribute('data-i');
    if (!rows[i] || rows[i].outcome) return;
    rows[i].outcome = b.getAttribute('data-o'); rows[i].resolved = new Date().toISOString();
    save(rows); renderPend(); showStats();
  });

  $q('plSave').onclick = function () {
    if (!cur) { $q('plMsg').textContent = 'Nothing to save.'; return; }
    var pair = $q('plPair').value.trim().slice(0, 20);
    if (!pair) { $q('plMsg').textContent = 'Type the pair name first.'; return; }
    var rows = load(), d = new Date(), pad = function (x) { return (x < 10 ? '0' : '') + x; };
    var r = {
      id: 'P' + d.getTime(), ts: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()),
      market: $q('plMk').value, pair: pair, expiry: +$q('plExp').value, view: $q('plView').value, outcome: null
    };
    Object.keys(cur).forEach(function (k) { r[k] = cur[k]; });
    rows.push(r);
    if (!save(rows)) { $q('plMsg').textContent = 'Could not save (storage full or blocked).'; return; }
    $q('plMsg').textContent = 'Saved. Enter the outcome after the expiry time (see "Waiting for outcome").';
    renderPend();
  };

  function f1(v) { return v === null ? '-' : v.toFixed(1); }
  function showStats() {
    var mk = $q('plFm').value, ex = $q('plFe').value, pay = +$q('plPay').value;
    if (!(pay >= 50 && pay <= 100)) { $q('plStats').textContent = 'Payout must be 50-100.'; return; }
    var be = 100 / (1 + pay / 100), g = stats(load(), mk, ex);
    if (!g.length) { $q('plStats').textContent = 'No resolved outcomes for this filter yet.'; return; }
    var all = g.filter(function (x) { return x.key === 'ALL'; })[0];
    var t = 'Break-even at ' + pay + '% payout: ' + be.toFixed(1) + '%\nUp/Down rate = share of resolved results (Flat excluded). 95% range = Wilson interval.\n';
    g.forEach(function (x) {
      t += '\n' + x.key + ': resolved ' + x.n + ' (Up ' + x.up + ', Down ' + x.down + ', Flat ' + x.flat + ')\n';
      if (!x.n) { t += '  no Up/Down results yet\n'; return; }
      t += '  Up ' + f1(x.upPct) + '% (' + f1(x.upCI[0]) + '-' + f1(x.upCI[1]) + ') | Down ' + f1(x.downPct) + '% (' + f1(x.downCI[0]) + '-' + f1(x.downCI[1]) + ')\n';
      if (x.n < MIN_N) t += '  TOO FEW RESULTS (< ' + MIN_N + '): no conclusion possible.\n';
      else {
        var best = x.upPct >= x.downPct ? ['Up', x.upCI[0]] : ['Down', x.downCI[0]];
        t += best[1] > be ? '  Lower end of the ' + best[0] + ' range is above break-even. Still verify with more data and on Demo.\n' : '  Not above break-even with confidence. Treat as no edge.\n';
      }
    });
    if (all) t += '\nCompare each context with ALL. A context only matters if it beats the overall rate, not just 50%.';
    $q('plStats').textContent = t;
  }
  $q('plShow').onclick = showStats;

  function dl(content, name, type) {
    var b = new Blob([content], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  var COLS = ['id', 'ts', 'market', 'pair', 'expiry', 'layout', 'ctx', 'structure', 'hi', 'lo', 'vol', 'candles', 'last4', 'view', 'outcome', 'resolved'];
  $q('plCsv').onclick = function () {
    var rows = load(); if (!rows.length) { $q('plMsg').textContent = 'Nothing to download.'; return; }
    var lines = [COLS.concat(['res_up_touches', 'res_up_dist', 'sup_touches', 'sup_dist']).join(',')];
    rows.forEach(function (r) {
      lines.push(COLS.map(function (c) { return csvCell(r[c]); }).concat([csvCell(r.up ? r.up.touches : ''), csvCell(r.up ? r.up.dist : ''), csvCell(r.dn ? r.dn.touches : ''), csvCell(r.dn ? r.dn.dist : '')]).join(','));
    });
    dl(lines.join('\n'), 'alpha_predictions.csv', 'text/csv');
  };
  $q('plJson').onclick = function () {
    var rows = load(); if (!rows.length) { $q('plMsg').textContent = 'Nothing to download.'; return; }
    dl(JSON.stringify({ app: 'ALPHA AI', type: 'predictions', version: 1, rows: rows }), 'alpha_predictions.json', 'application/json');
  };
  renderPend();
})();
