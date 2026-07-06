/* =========================================================
   Owner dashboard (/admin/) — live orders, status updates, stock control,
   daily reports: sales forecast, costs, platform sales (Uber/Deliveroo/
   Just Eat) and a professional end-of-day summary.
   Gated to role='owner'. RLS also enforces owner-only writes server-side.
   ========================================================= */
(function(){
  if (document.body.dataset.page !== 'admin') return;
  const root = document.getElementById('dash-root');
  const html = (s) => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (n) => '£' + (Math.round(Number(n||0)*100)/100).toFixed(2);
  const STATUSES = ['New','Confirmed','Preparing','Ready','Completed','Cancelled'];
  const pad = n => String(n).padStart(2,'0');
  const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const todayIso = () => isoDay(new Date());

  let allOrders = [];

  function notReady(){
    root.innerHTML = `<div class="dash-empty"><b style="color:var(--text)">Accounts aren't switched on yet.</b><br>Add your Supabase keys in <code>assets/data.js</code> and run the schema. See <code>SUPABASE_SETUP.md</code>.</div>`;
  }

  async function init(){
    if (!window.JD || !JD.supaReady){ notReady(); return; }
    const user = await JD.requireAuth('../auth/');
    if (!user) return;
    const owner = await JD.isOwner();
    if (!owner){
      root.innerHTML = `<div class="dash-empty"><b style="color:var(--text)">This area is for the shop owner.</b><br><a href="../account/">Go to your account →</a></div>`;
      return;
    }
    renderShell(user);
    await loadOrders();
  }

  function renderShell(user){
    root.innerHTML = `
      <div class="dash-head">
        <div><h1>Owner dashboard</h1><p class="who">${html(user.email)}</p></div>
        <button class="dash-signout" id="signout">Sign out</button>
      </div>
      <div class="dash-tabs">
        <button class="dash-tab is-active" data-pane="orders">Orders</button>
        <button class="dash-tab" data-pane="reports">Reports & EOD</button>
        <button class="dash-tab" data-pane="stock">Stock</button>
      </div>
      <div id="pane-orders"><div class="slots-loading"><span class="spin"></span><span>Loading orders…</span></div></div>
      <div id="pane-reports" style="display:none"></div>
      <div id="pane-stock" style="display:none"></div>`;

    document.getElementById('signout').addEventListener('click', async () => { await JD.signOut(); location.href='../'; });
    root.querySelectorAll('.dash-tabs .dash-tab').forEach(b => b.addEventListener('click', () => {
      root.querySelectorAll('.dash-tabs .dash-tab').forEach(x=>x.classList.remove('is-active'));
      b.classList.add('is-active');
      ['orders','reports','stock'].forEach(p => {
        document.getElementById('pane-'+p).style.display = (p === b.dataset.pane) ? '' : 'none';
      });
      if (b.dataset.pane === 'stock') loadStock();
      if (b.dataset.pane === 'reports') loadReports();
    }));
  }

  /* ---------- ORDERS ---------- */
  async function loadOrders(){
    const pane = document.getElementById('pane-orders');
    const { data: orders, error } = await JD.supabase.from('orders').select('*').order('created_at',{ascending:false}).limit(500);
    if (error){ pane.innerHTML = `<div class="dash-empty">Couldn't load: ${html(error.message)}</div>`; return; }
    allOrders = orders || [];

    const today = todayIso();
    const todays = allOrders.filter(o => (o.created_at||'').slice(0,10) === today && o.status !== 'Cancelled');
    const takings = todays.reduce((s,o)=>s+Number(o.total||0),0);
    const newCount = allOrders.filter(o=>o.status==='New').length;

    pane.innerHTML = `
      <div class="dash-stats">
        <div class="dash-stat"><div class="n">${allOrders.length}</div><div class="l">Total orders</div></div>
        <div class="dash-stat"><div class="n">${newCount}</div><div class="l">New / unactioned</div></div>
        <div class="dash-stat"><div class="n">${todays.length}</div><div class="l">Orders today</div></div>
        <div class="dash-stat"><div class="n">${money(takings)}</div><div class="l">Today's web sales</div></div>
      </div>
      <input type="search" class="oc-search" id="oc-search" placeholder="Search reference (JD-XXXXXX), name or phone…" autocomplete="off">
      <div id="orders-list"></div>`;

    document.getElementById('oc-search').addEventListener('input', (e) => renderOrderList(e.target.value));
    renderOrderList('');
  }

  function renderOrderList(query){
    const list = document.getElementById('orders-list');
    if (!list) return;
    const q = (query||'').trim().toLowerCase();
    const filtered = !q ? allOrders : allOrders.filter(o =>
      (o.ref||'').toLowerCase().includes(q) ||
      (o.name||'').toLowerCase().includes(q) ||
      (o.phone||'').replace(/\s/g,'').includes(q.replace(/\s/g,'')) ||
      (o.email||'').toLowerCase().includes(q) ||
      (o.postcode||'').toLowerCase().replace(/\s/g,'').includes(q.replace(/\s/g,''))
    );
    if (filtered.length === 0){
      list.innerHTML = `<div class="dash-empty">${q ? `No orders match “${html(query)}”. Check the reference on the customer's confirmation.` : 'No orders yet.'}</div>`;
      return;
    }
    list.innerHTML = filtered.map(orderCard).join('');
    list.querySelectorAll('select[data-id]').forEach(sel => sel.addEventListener('change', async () => {
      sel.disabled = true;
      const { error } = await JD.supabase.from('orders').update({ status: sel.value }).eq('id', sel.dataset.id);
      sel.disabled = false;
      if (!error){
        const o = allOrders.find(x=>x.id===sel.dataset.id); if (o) o.status = sel.value;
        const badge = sel.closest('.order-card').querySelector('.ostatus');
        if (badge){ badge.className = 'ostatus ' + sel.value; badge.textContent = sel.value; }
      } else alert('Could not update: ' + error.message);
    }));
  }

  function orderCard(o){
    const when = new Date(o.created_at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    const items = Array.isArray(o.items) ? o.items : [];
    const addr = o.mode==='delivery' ? `${html(o.flat?o.flat+', ':'')}${html(o.address||'')} ${html(o.postcode||'')}` : 'Collection';
    return `
      <div class="order-card">
        <div class="oc-top">
          <span class="oc-ref">${html(o.ref)} · ${statusBadgeHTML(o.status)}</span>
          <span class="oc-when">${html(o.mode==='delivery'?'🚗 Delivery':'🛍️ Collection')} · placed ${when}</span>
        </div>
        <div class="oc-items">${items.map(it=>`${it.qty}× ${html(it.name)}`).join(' · ')||'—'}</div>
        <div class="oc-items" style="font-size:.82rem;margin-top:6px">
          👤 ${html(o.name||'')} · 📞 ${html(o.phone||'')} ${o.email?'· '+html(o.email):''}<br>
          📍 ${addr}${o.coupon?` · 🎟️ ${html(o.coupon)}`:''}${o.notes?`<br>📝 ${html(o.notes)}`:''}
        </div>
        <div class="oc-foot">
          <span class="oc-total">${money(o.total)}${Number(o.delivery_fee)>0?` <span style="color:var(--muted);font-weight:400;font-size:.8rem">(inc. ${money(o.delivery_fee)} delivery)</span>`:''}</span>
          <div class="oc-actions">
            <select data-id="${html(o.id)}">${STATUSES.map(s=>`<option${s===o.status?' selected':''}>${s}</option>`).join('')}</select>
          </div>
        </div>
      </div>`;
  }
  function statusBadgeHTML(s){ return `<span class="ostatus ${html(s)}">${html(s)}</span>`; }

  /* ---------- REPORTS & EOD ---------- */
  const platTotal = r => Number(r.web_sales||0)+Number(r.uber_sales||0)+Number(r.deliveroo_sales||0)+Number(r.justeat_sales||0);

  function webToday(){
    const today = todayIso();
    const rows = allOrders.filter(o => (o.created_at||'').slice(0,10) === today && o.status !== 'Cancelled');
    return { sales: rows.reduce((s,o)=>s+Number(o.total||0),0), count: rows.length, rows };
  }

  function topSellers(rows, n){
    const tally = {};
    rows.forEach(o => (Array.isArray(o.items)?o.items:[]).forEach(it => { tally[it.name] = (tally[it.name]||0) + Number(it.qty||0); }));
    return Object.entries(tally).sort((a,b)=>b[1]-a[1]).slice(0, n||5);
  }

  function forecastToday(reports){
    const now = new Date();
    const dayName = now.toLocaleDateString(undefined,{weekday:'long'});
    const past = reports.filter(r => r.report_date !== todayIso());
    const sameDow = past.filter(r => new Date(r.report_date+'T12:00:00').getDay() === now.getDay()).slice(0,4);
    const avg = arr => arr.reduce((s,r)=>s+platTotal(r),0)/arr.length;
    if (sameDow.length >= 2) return { value: avg(sameDow), basis: `average of your last ${sameDow.length} ${dayName}s` };
    if (past.length >= 1)    return { value: avg(past.slice(0,7)), basis: `average of your last ${Math.min(past.length,7)} recorded day${past.length>1?'s':''}` };
    return null;
  }

  async function loadReports(){
    const pane = document.getElementById('pane-reports');
    pane.innerHTML = `<div class="slots-loading"><span class="spin"></span><span>Loading reports…</span></div>`;
    const { data: reports, error } = await JD.supabase.from('eod_reports').select('*').order('report_date',{ascending:false}).limit(60);
    if (error){ pane.innerHTML = `<div class="dash-empty">Couldn't load reports: ${html(error.message)}</div>`; return; }

    const web = webToday();
    const todayRow = (reports||[]).find(r => r.report_date === todayIso()) || null;
    const fc = forecastToday(reports||[]);
    const prettyDate = new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});

    pane.innerHTML = `
      <div class="dash-stats">
        <div class="dash-stat"><div class="n">${money(web.sales)}</div><div class="l">Web sales today</div></div>
        <div class="dash-stat"><div class="n">${web.count}</div><div class="l">Web orders today</div></div>
        <div class="dash-stat rep-forecast"><div class="n">${fc ? money(fc.value) : '—'}</div><div class="l">Projected today</div></div>
      </div>
      <p class="rep-note">${fc
        ? `Projection based on the ${html(fc.basis)} (website + Uber Eats + Deliveroo + Just Eat, from your saved end-of-day reports).`
        : `No projection yet — it unlocks after you save your first end-of-day reports, and sharpens as more days build up (like the big chains do with their day-by-day history).`}</p>

      <div class="eod-form">
        <div class="co-block-head" style="margin-bottom:6px"><h2 style="font-size:1.3rem">End of day — ${html(prettyDate)}</h2></div>
        <p class="rep-note" style="margin-bottom:18px">Enter tonight's platform totals and costs, then save. Website sales are counted automatically (${money(web.sales)} · ${web.count} orders).</p>
        <div class="form-grid">
          <div class="field"><label for="eod-uber">Uber Eats sales (£)</label><input id="eod-uber" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${todayRow?html(todayRow.uber_sales):''}"></div>
          <div class="field"><label for="eod-deliveroo">Deliveroo sales (£)</label><input id="eod-deliveroo" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${todayRow?html(todayRow.deliveroo_sales):''}"></div>
          <div class="field"><label for="eod-justeat">Just Eat sales (£)</label><input id="eod-justeat" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${todayRow?html(todayRow.justeat_sales):''}"></div>
          <div class="field"><label for="eod-labour">Labour cost (£)</label><input id="eod-labour" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${todayRow?html(todayRow.labour_cost):''}"></div>
          <div class="field"><label for="eod-stock">Stock / ingredients cost (£)</label><input id="eod-stock" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${todayRow?html(todayRow.stock_cost):''}"></div>
          <div class="field"><label for="eod-notes">Notes <span class="hint">(optional)</span></label><input id="eod-notes" type="text" placeholder="e.g. rainy evening, machine down…" value="${todayRow?html(todayRow.notes||''):''}"></div>
        </div>
        <button class="pill pill-gold" id="eod-save" style="margin-top:14px"><span class="label">Save & generate EOD report</span></button>
        <div class="form-status" id="eod-status" role="status" aria-live="polite"></div>
      </div>

      <div id="eod-report-wrap">${todayRow ? '' : ''}</div>`;

    document.getElementById('eod-save').addEventListener('click', () => saveEOD(reports||[]));
    if (todayRow) renderEODReport(todayRow, (reports||[]).find(r => r.report_date < todayIso()) || null);
  }

  async function saveEOD(reports){
    const st = document.getElementById('eod-status');
    const num = id => Math.max(0, Number(document.getElementById(id).value || 0));
    const web = webToday();
    const row = {
      report_date: todayIso(),
      web_sales: Math.round(web.sales*100)/100,
      web_orders: web.count,
      uber_sales: num('eod-uber'),
      deliveroo_sales: num('eod-deliveroo'),
      justeat_sales: num('eod-justeat'),
      labour_cost: num('eod-labour'),
      stock_cost: num('eod-stock'),
      notes: document.getElementById('eod-notes').value.trim() || null,
    };
    st.className = 'form-status'; st.textContent = 'Saving…';
    const { error } = await JD.supabase.from('eod_reports').upsert(row);
    if (error){ st.className='form-status err'; st.innerHTML = `Couldn't save: ${html(error.message)}`; return; }
    st.className='form-status ok'; st.textContent = 'Saved ✓';
    const yesterday = reports.find(r => r.report_date < todayIso()) || null;
    renderEODReport(row, yesterday);
  }

  function renderEODReport(row, prev){
    const wrap = document.getElementById('eod-report-wrap');
    const total = platTotal(row);
    const costs = Number(row.labour_cost||0) + Number(row.stock_cost||0);
    const net = total - costs;
    const dateStr = new Date(row.report_date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const line = (label, val) => `  ${label.padEnd(15)}${val}`;

    let vsBlock = '  First recorded day — comparison starts tomorrow.';
    if (prev){
      const prevTotal = platTotal(prev);
      const diff = total - prevTotal;
      const pct = prevTotal > 0 ? (diff/prevTotal*100) : 0;
      const arrow = diff >= 0 ? '▲' : '▼';
      const prevDate = new Date(prev.report_date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
      vsBlock = [
        line(prevDate, money(prevTotal)),
        line('Change', `${arrow} ${diff>=0?'+':'−'}${money(Math.abs(diff))} (${diff>=0?'+':''}${pct.toFixed(1)}%)`),
      ].join('\n');
    }

    const top = topSellers(webToday().rows, 5);
    const report = [
      'JUST DESSERTS CRAYFORD — END OF DAY REPORT',
      dateStr,
      '',
      'SALES',
      line('Website',   `${money(row.web_sales)}   (${row.web_orders} orders)`),
      line('Uber Eats',  money(row.uber_sales)),
      line('Deliveroo',  money(row.deliveroo_sales)),
      line('Just Eat',   money(row.justeat_sales)),
      '  ────────────────────────',
      line('Total sales', money(total)),
      '',
      'VS PREVIOUS DAY',
      vsBlock,
      '',
      'COSTS',
      line('Labour',      money(row.labour_cost)),
      line('Stock',       money(row.stock_cost)),
      line('Total costs', money(costs)),
      '',
      line('NET (sales − costs)', money(net)),
      top.length ? '\nTOP SELLERS (website)\n' + top.map(([n,q])=>`  ${q}× ${n}`).join('\n') : '',
      row.notes ? `\nNOTES\n  ${row.notes}` : '',
      '',
      '— Generated by the Just Desserts dashboard',
    ].filter(s => s !== '').join('\n');

    wrap.innerHTML = `
      <pre class="eod-out" id="eod-out">${html(report)}</pre>
      <div class="oc-actions" style="margin-top:12px">
        <button class="pill pill-gold" id="eod-copy" style="min-height:44px;padding:10px 22px"><span class="label">Copy report</span></button>
        <a class="pill pill-ghost" style="min-height:44px;padding:10px 22px" href="mailto:?subject=${encodeURIComponent('EOD — Just Desserts — '+dateStr)}&body=${encodeURIComponent(report)}">Email it</a>
      </div>`;
    document.getElementById('eod-copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(report); document.querySelector('#eod-copy .label').textContent = 'Copied ✓'; }
      catch(e){ alert('Copy failed — select the text manually.'); }
    });
  }

  /* ---------- STOCK ---------- */
  async function loadStock(){
    const pane = document.getElementById('pane-stock');
    if (pane.dataset.loaded) return;
    pane.innerHTML = `<div class="slots-loading"><span class="spin"></span><span>Loading stock…</span></div>`;
    const { data: stockRows } = await JD.supabase.from('stock').select('*');
    const soldOut = new Set((stockRows||[]).filter(r=>r.sold_out).map(r=>String(r.item_name).toLowerCase().trim()));

    pane.innerHTML = `<p class="co-hint" style="margin-bottom:18px">Toggle an item off to show <b style="color:var(--danger)">Not available</b> on the site. Customers can't order it until you toggle it back.</p>` +
      CATEGORIES.map(c => `
        <div class="co-block" style="border:none;padding-bottom:8px;margin-bottom:8px">
          <div class="co-block-head" style="margin-bottom:10px"><h2 style="font-size:1.2rem">${html(c.title)}</h2></div>
          ${(MENU[c.id]||[]).map(it => `
            <div class="stock-row">
              <span class="nm">${html(it.name)} <span style="color:var(--muted)">${html(it.price)}</span></span>
              <button class="toggle ${soldOut.has(it.name.toLowerCase().trim())?'':'on'}" data-name="${html(it.name)}" aria-label="Toggle ${html(it.name)}"></button>
            </div>`).join('')}
        </div>`).join('');
    pane.dataset.loaded = '1';

    pane.querySelectorAll('.toggle').forEach(t => t.addEventListener('click', async () => {
      const available = t.classList.contains('on');
      const name = t.dataset.name;
      t.classList.toggle('on');
      if (available){
        const { error } = await JD.supabase.from('stock').upsert({ item_name: name, sold_out: true, updated_at: new Date().toISOString() });
        if (error){ t.classList.toggle('on'); alert(error.message); }
      } else {
        const { error } = await JD.supabase.from('stock').delete().eq('item_name', name);
        if (error){ t.classList.toggle('on'); alert(error.message); }
      }
    }));
  }

  init();
})();
