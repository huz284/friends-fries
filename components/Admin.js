'use client';
import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Img, Logo, Modal, toast } from './ui';
import { api, pad, price } from '@/lib/shared';

const TABS = [['overview', 'chart-line', 'Overview'], ['orders', 'receipt', 'Orders'], ['menu', 'burger', 'Menu'], ['cats', 'tags', 'Categories'], ['home', 'house', 'Homepage'], ['qr', 'qrcode', 'QR tables'], ['ana', 'chart-pie', 'Analytics'], ['set', 'gear', 'Settings']];
const pills = { Pending: 'bg-yellow-100 text-yellow-800', Confirmed: 'bg-blue-100 text-blue-800', Preparing: 'bg-orange-100 text-orange-800', Ready: 'bg-purple-100 text-purple-800', Completed: 'bg-green-100 text-green-800', Cancelled: 'bg-red-100 text-red-800' };
const COL = ['#C8102E', '#FFC72C', '#171717', '#e85d75', '#f5a623', '#777'];
const noLegend = { plugins: { legend: { display: false } } };

/* ---------- small building blocks ---------- */
function Chart({ cfg }) {
  const ref = useRef(null);
  useEffect(() => {
    let c, dead = false;
    import('chart.js/auto').then(({ default: Ch }) => { if (!dead && ref.current) c = new Ch(ref.current, cfg); });
    return () => { dead = true; c && c.destroy(); };
  }, [JSON.stringify(cfg)]);
  return <canvas ref={ref} />;
}

const Cards = ({ a }) => (
  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
    {a.map((c, i) => (
      <div key={c[0]} className="card stat p-5">
        <div className={`w-11 h-11 rounded-2xl grid place-items-center text-white ${['bg-fr', 'bg-fk', 'bg-amber-500'][i % 3]}`}><i className={`fa-solid fa-${c[2]}`} /></div>
        <div className="text-xs text-gray-500 mt-3 font-medium">{c[0]}</div>
        <div className="hd text-4xl leading-none mt-1">{c[1]}</div>
        <i className={`fa-solid fa-${c[2]} absolute -right-3 -bottom-3 text-7xl text-gray-100`} />
      </div>
    ))}
  </div>
);

const Tbl = ({ h, children }) => (
  <div className="card overflow-x-auto p-2">
    <table className="w-full text-sm">
      <thead className="text-left text-xs text-gray-500"><tr>{h.map((x, i) => <th key={i} className="p-3 font-semibold">{x}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

/* image: upload to Cloudinary -> returns URL -> saved in MongoDB with the product/category/home doc */
function ImageField({ v, set }) {
  const [up, setUp] = useState(false);
  async function pick(e) {
    const file = e.target.files[0]; if (!file) return;
    setUp(true);
    try { const fd = new FormData(); fd.append('file', file); const r = await api('/api/admin/upload', 'POST', fd); set(r.url); toast('Image uploaded'); }
    catch (err) { toast(err.message); }
    setUp(false); e.target.value = '';
  }
  return (
    <div className="flex gap-3 items-center">
      <Img src={v} className="w-16 h-16 rounded-xl object-cover bg-fb shrink-0" />
      <div className="flex-1 min-w-0">
        <label className="btn btn2 border !py-2 !px-4 text-xs cursor-pointer">{up ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={pick} disabled={up} /></label>
        <input className="in mt-2 text-xs" placeholder="or paste image URL" value={v || ''} onChange={(e) => set(e.target.value)} />
      </div>
    </div>
  );
}

function SizesField({ v = [], set }) {
  const list = Array.isArray(v) ? v : [];
  const addPresets = () => {
    const existing = new Set(list.map((s) => s.name.toLowerCase()));
    const presets = ['Small', 'Medium', 'Large', 'XL'].filter((n) => !existing.has(n.toLowerCase())).map((name) => ({ name, p: '' }));
    set([...list, ...presets]);
  };
  return (
    <div className="mt-3 p-3 border rounded-xl bg-fb/40">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold">Sizes & prices (optional, e.g. Pizza)</span>
        <div className="flex gap-2">
          <button type="button" className="text-xs text-fr font-semibold" onClick={addPresets}>+ S/M/L/XL</button>
          <button type="button" className="text-xs text-blue-600 font-semibold" onClick={() => set([...list, { name: '', p: '' }])}>+ Add size</button>
        </div>
      </div>
      {list.map((s, i) => (
        <div key={i} className="flex gap-2 items-center mt-2">
          <input className="in text-xs" placeholder="Size (e.g. Small)" value={s.name || ''} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <input type="number" min={0} step="any" className="in text-xs w-28" placeholder="Price" value={s.p ?? ''} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, p: e.target.value } : x)))} />
          <button type="button" className="text-fr text-xs px-1" onClick={() => set(list.filter((_, j) => j !== i))}><i className="fa-solid fa-xmark" /></button>
        </div>
      ))}
    </div>
  );
}

function Field({ f, v, set }) {
  const L = <label className="block text-xs font-semibold mt-3 mb-1">{f.l}</label>;
  if (f.t === 'chk') return <label className="flex items-center gap-2 mt-3 text-sm"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /> {f.l}</label>;
  if (f.t === 'sel') return <>{L}<select className="in" value={v ?? ''} onChange={(e) => set(e.target.value)}>{f.o.map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></>;
  if (f.t === 'ta') return <>{L}<textarea rows={2} className="in" value={v ?? ''} onChange={(e) => set(e.target.value)} /></>;
  if (f.t === 'img') return <>{L}<ImageField v={v} set={set} /></>;
  if (f.t === 'sizes') return <SizesField v={v} set={set} />;
  return <>{L}<input type={f.t || 'text'} {...(f.t === 'number' ? { step: 'any', min: 0 } : {})} required={!!f.r} className="in" value={v ?? ''} onChange={(e) => set(e.target.value)} /></>;
}

function FormModal({ title, fields, init, onSave, onClose }) {
  const [v, setV] = useState(init);
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={onClose}>
      <form className="p-6" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await onSave(v); } catch (err) { toast(err.message); } setBusy(false); }}>
        <h3 className="hd text-3xl">{title}</h3>
        {fields.map((f) => <Field key={f.k} f={f} v={v[f.k]} set={(x) => setV((o) => ({ ...o, [f.k]: x }))} />)}
        <div className="flex gap-3 mt-5"><button className="btn flex-1" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="btn btn2 border" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}

function Login({ S, onOk }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="min-h-screen bg-fk grid place-items-center p-4">
      <form className="card p-8 w-full max-w-sm" onSubmit={async (e) => {
        e.preventDefault(); const f = e.currentTarget; setBusy(true);
        try { await api('/api/auth', 'POST', { u: f.u.value, p: f.p.value }); onOk(); } catch (err) { toast(err.message); }
        setBusy(false);
      }}>
        <div className="text-center"><Logo text={S.settings.logo} /><p className="text-sm text-gray-500 mt-1">Admin login</p></div>
        <input name="u" className="in mt-5" placeholder="Username" required />
        <input name="p" type="password" className="in mt-3" placeholder="Password" required />
        <button className="btn w-full mt-5" disabled={busy}>Sign in</button>
        <a href="/" className="block text-center w-full text-sm mt-3 text-gray-500">Back to website</a>
      </form>
    </div>
  );
}

/* ---------- main ---------- */
export default function Admin({ S, reload }) {
  const [auth, setAuth] = useState(null);
  const [tab, setTab] = useState('overview');
  const [orders, setOrders] = useState([]);
  const [scans, setScans] = useState([]);
  const [fm, setFm] = useState(null);
  const money = (n) => (S?.settings?.cur || 'Rs.') + ' ' + Math.round(Number(n) || 0).toLocaleString();

  useEffect(() => { api('/api/auth').then((r) => setAuth(r.ok)).catch(() => setAuth(false)); }, []);
  const loadData = () => Promise.all([api('/api/admin/orders'), api('/api/admin/scans')]).then(([o, s]) => { setOrders(o); setScans(s); }).catch(() => {});
  useEffect(() => { if (!auth) return; loadData(); const t = setInterval(loadData, 15000); return () => clearInterval(t); }, [auth]);

  if (auth === null) return <div className="min-h-screen grid place-items-center text-gray-500">Loading…</div>;
  if (!auth) return <Login S={S} onOk={() => setAuth(true)} />;

  /* stats */
  const live = orders.filter((o) => o.status !== 'Cancelled');
  const rev = live.reduce((a, x) => a + x.total, 0);
  const now = Date.now(), d0 = new Date().setHours(0, 0, 0, 0);
  const sumR = (a, b) => live.filter((x) => x.ts >= a && x.ts < b).reduce((s, x) => s + x.total, 0);
  const st = {
    rev, n: orders.length, cust: new Set(orders.map((x) => x.phone)).size, scans: scans.length, avg: live.length ? rev / live.length : 0,
    today: sumR(d0, now + 1), week: sumR(now - 7 * 864e5, now + 1), month: sumR(now - 30 * 864e5, now + 1),
    done: orders.length ? Math.round((orders.filter((x) => x.status === 'Completed').length / orders.length) * 100) : 0,
  };
  const daily = Array.from({ length: 7 }, (_, i) => { const a = d0 - (6 - i) * 864e5; return [new Date(a).toLocaleDateString('en', { weekday: 'short' }), sumR(a, a + 864e5)]; });
  const weekly = Array.from({ length: 4 }, (_, i) => { const e = now - (3 - i) * 7 * 864e5; return ['Wk ' + (i + 1), sumR(e - 7 * 864e5, e)]; });
  const popular = (() => { const m = {}; live.forEach((o) => o.items.forEach((i) => (m[i.n] = (m[i.n] || 0) + i.q))); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6); })();
  const scanTop = (() => { const m = {}; scans.forEach((x) => (m[x.t] = (m[x.t] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10); })();

  async function saveSite(key, data) {
    try { await api('/api/admin/site', 'PUT', { key, data }); await reload(); toast(key === 'home' ? 'Homepage updated' : 'Settings saved'); } catch (e) { toast(e.message); }
  }
  async function setSt(id, status) {
    try { await api('/api/admin/orders/' + id, 'PATCH', { status }); setOrders((os) => os.map((o) => (o.id === id ? { ...o, status } : o))); toast('Status updated: ' + status); } catch (e) { toast(e.message); }
  }
  const act = async (fn, msg) => { try { await fn(); await reload(); if (msg) toast(msg); } catch (e) { toast(e.message); } };

  const editProd = (p) => setFm({
    title: p ? 'Edit product' : 'Add product', init: p || { c: S.cats[0]?.id, a: true, img: '', sizes: [] },
    fields: [{ k: 'n', l: 'Name', r: 1 }, { k: 'd', l: 'Description', t: 'ta' }, { k: 'c', l: 'Category', t: 'sel', o: S.cats.map((c) => [c.id, c.name]) }, { k: 'p', l: 'Price', t: 'number', r: 1 }, { k: 'dp', l: 'Discount price (0 for none)', t: 'number' }, { k: 'sizes', l: 'Sizes', t: 'sizes' }, { k: 'img', l: 'Image', t: 'img' }, { k: 'b', l: 'Bestseller', t: 'chk' }, { k: 'nw', l: 'New', t: 'chk' }, { k: 'a', l: 'Available', t: 'chk' }],
    onSave: async (v) => { p ? await api('/api/admin/products/' + p.id, 'PUT', v) : await api('/api/admin/products', 'POST', v); await reload(); setFm(null); toast('Product saved'); },
  });
  const editCat = (c) => setFm({
    title: c ? 'Edit category' : 'Add category', init: c || { img: '' },
    fields: [{ k: 'name', l: 'Name', r: 1 }, { k: 'img', l: 'Image', t: 'img' }],
    onSave: async (v) => { c ? await api('/api/admin/categories/' + c.id, 'PUT', v) : await api('/api/admin/categories', 'POST', v); await reload(); setFm(null); toast('Category saved'); },
  });

  const views = {
    overview: (
      <>
        <H>Overview</H>
        <Cards a={[['Total revenue', money(st.rev), 'sack-dollar'], ['Total orders', st.n, 'receipt'], ['Customers', st.cust, 'users'], ['QR scans', st.scans, 'qrcode'], ['Average order', money(st.avg), 'scale-balanced'], ["Today's sales", money(st.today), 'calendar-day']]} />
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <div className="card p-4"><b>Revenue, last 7 days</b><Chart cfg={{ type: 'line', data: { labels: daily.map((x) => x[0]), datasets: [{ data: daily.map((x) => x[1]), borderColor: '#C8102E', backgroundColor: '#C8102E22', fill: true, tension: 0.35 }] }, options: noLegend }} /></div>
          <div className="card p-4"><b>Weekly sales</b><Chart cfg={{ type: 'bar', data: { labels: weekly.map((x) => x[0]), datasets: [{ data: weekly.map((x) => x[1]), backgroundColor: '#FFC72C', borderRadius: 8 }] }, options: noLegend }} /></div>
          <div className="card p-4"><b>Popular products</b><Chart cfg={{ type: 'doughnut', data: { labels: popular.map((x) => x[0]), datasets: [{ data: popular.map((x) => x[1]), backgroundColor: COL }] }, options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10 } } } } }} /></div>
        </div>
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <div className="lg:col-span-2">
            <h3 className="hd text-2xl mb-2">Recent orders</h3>
            <Tbl h={['ID', 'Customer', 'Table', 'Total', 'Status']}>
              {orders.slice(0, 6).map((o) => <tr key={o.id} className="border-t"><td className="p-3 font-semibold">{o.id}</td><td className="p-3">{o.name}</td><td className="p-3">{o.table}</td><td className="p-3">{money(o.total)}</td><td className="p-3"><span className={`px-2 py-1 rounded-full text-xs ${pills[o.status]}`}>{o.status}</span></td></tr>)}
            </Tbl>
          </div>
          <div>
            <h3 className="hd text-2xl mb-2">Recent activity</h3>
            <div className="card p-4 text-sm space-y-3">
              {orders.slice(0, 5).map((o) => <div key={o.id}><i className="fa-solid fa-circle text-[8px] text-fr" /> <b>{o.name}</b> ordered {money(o.total)}<div className="text-xs text-gray-400">{new Date(o.ts).toLocaleString()}</div></div>)}
              {!orders.length && <p className="text-gray-400">No orders yet.</p>}
            </div>
          </div>
        </div>
      </>
    ),
    orders: (
      <>
        <H>Orders</H>
        {orders.length ? (
          <Tbl h={['ID', 'Customer', 'Table', 'Items', 'Total', 'Date', 'Type / Pay', 'Status']}>
            {orders.map((o) => (
              <tr key={o.id} className="border-t align-top">
                <td className="p-3 font-semibold">{o.id}</td>
                <td className="p-3">{o.name}<div className="text-xs text-gray-400">{o.phone}</div>{o.notes && <div className="text-xs text-fr mt-1">“{o.notes}”</div>}</td>
                <td className="p-3">{o.table}</td>
                <td className="p-3 text-xs">{o.items.map((i, k) => <div key={k}>{i.q}× {i.n}</div>)}</td>
                <td className="p-3">{money(o.total)}</td>
                <td className="p-3 text-xs">{new Date(o.ts).toLocaleString()}</td>
                <td className="p-3 text-xs">{o.type}<br />{o.pay}</td>
                <td className="p-3"><select className="in !py-1 text-xs" value={o.status} onChange={(e) => setSt(o.id, e.target.value)}>{Object.keys(pills).map((s) => <option key={s}>{s}</option>)}</select></td>
              </tr>
            ))}
          </Tbl>
        ) : <div className="card p-10 text-center text-gray-500">No orders yet.</div>}
      </>
    ),
    menu: (
      <>
        <div className="flex justify-between items-center mb-5"><h2 className="hd text-4xl">Menu</h2><button className="btn" onClick={() => editProd()}>+ Add product</button></div>
        <Tbl h={['', 'Name', 'Category', 'Price', 'Flags', 'Available', '']}>
          {S.products.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="p-3"><Img src={p.img} className="w-12 h-12 rounded-lg object-cover" /></td>
              <td className="p-3 font-semibold">{p.n}</td>
              <td className="p-3">{S.cats.find((c) => c.id === p.c)?.name || '—'}</td>
              <td className="p-3">{p.sizes?.length ? p.sizes.map((s) => `${s.name}: ${money(s.p)}`).join(' · ') : <>{money(p.p)}{p.dp > 0 && <div className="text-xs text-fr">{money(p.dp)}</div>}</>}</td>
              <td className="p-3 text-xs">{p.b ? '★ Best ' : ''}{p.nw ? 'New' : ''}</td>
              <td className="p-3"><input type="checkbox" checked={!!p.a} onChange={() => act(() => api('/api/admin/products/' + p.id, 'PUT', { a: !p.a }), p.a ? 'Marked sold out' : 'Now available')} /></td>
              <td className="p-3 whitespace-nowrap"><button className="text-blue-600 mr-3" onClick={() => editProd(p)}>Edit</button><button className="text-fr" onClick={() => confirm('Delete this product?') && act(() => api('/api/admin/products/' + p.id, 'DELETE'), 'Product deleted')}>Delete</button></td>
            </tr>
          ))}
        </Tbl>
      </>
    ),
    cats: (
      <>
        <div className="flex justify-between items-center mb-5"><h2 className="hd text-4xl">Categories</h2><button className="btn" onClick={() => editCat()}>+ Add category</button></div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {S.cats.map((c) => (
            <div key={c.id} className="card overflow-hidden">
              <Img src={c.img} className="w-full h-28 object-cover" />
              <div className="p-3">
                <b>{c.name}</b><div className="text-xs text-gray-500">{S.products.filter((p) => p.c === c.id).length} products</div>
                <button className="text-blue-600 text-sm mr-3 mt-2" onClick={() => editCat(c)}>Edit</button>
                <button className="text-fr text-sm" onClick={() => confirm('Delete this category?') && act(() => api('/api/admin/categories/' + c.id, 'DELETE'), 'Category deleted')}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </>
    ),
    home: <HomeTab H={S.home} save={saveSite} />,
    qr: <QrTab orders={orders} />,
    ana: (
      <>
        <H>Analytics</H>
        <Cards a={[['Daily revenue', money(st.today), 'calendar-day'], ['Weekly revenue', money(st.week), 'calendar-week'], ['Monthly revenue', money(st.month), 'calendar'], ['Total orders', st.n, 'receipt'], ['Completion rate', st.done + '%', 'circle-check'], ['QR scans / avg order', st.scans + ' / ' + money(st.avg), 'qrcode']]} />
        <div className="grid lg:grid-cols-2 gap-4 mt-6">
          <div className="card p-4"><b>Most popular products</b><Chart cfg={{ type: 'bar', data: { labels: popular.map((x) => x[0]), datasets: [{ data: popular.map((x) => x[1]), backgroundColor: '#C8102E', borderRadius: 6 }] }, options: { indexAxis: 'y', ...noLegend } }} /></div>
          <div className="card p-4"><b>QR scans by table (top 10)</b><Chart cfg={{ type: 'bar', data: { labels: scanTop.map((x) => 'T' + x[0]), datasets: [{ data: scanTop.map((x) => x[1]), backgroundColor: '#171717', borderRadius: 6 }] }, options: noLegend }} /></div>
        </div>
      </>
    ),
    set: <SetTab s={S.settings} save={saveSite} />,
  };

  return (
    <div className="md:flex min-h-screen bg-[#f3f0eb]">
      <aside className="bg-fk text-white md:w-64 md:min-h-screen md:sticky md:top-0 md:h-screen p-3 md:p-5 flex md:flex-col gap-1 overflow-x-auto shrink-0 md:rounded-r-[2rem]">
        <div className="hidden md:block mb-8 px-2"><Logo text={S.settings.logo} /><div className="text-xs text-white/40 mt-1">Admin dashboard</div></div>
        {TABS.map((t) => (
          <button key={t[0]} onClick={() => setTab(t[0])} className={`text-left whitespace-nowrap px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${tab === t[0] ? 'bg-fr shadow-lg shadow-fr/30' : 'text-white/70 hover:bg-white/10'}`}><i className={`fa-solid fa-${t[1]} w-6`} /> {t[2]}</button>
        ))}
        <a href="/" className="text-left whitespace-nowrap px-4 py-2.5 text-sm text-white/70 md:mt-auto"><i className="fa-solid fa-globe w-6" /> View site</a>
        <button onClick={() => api('/api/auth', 'DELETE').then(() => setAuth(false))} className="text-left whitespace-nowrap px-4 py-2.5 text-sm text-white/70"><i className="fa-solid fa-right-from-bracket w-6" /> Logout</button>
      </aside>
      <main className="flex-1 p-4 md:p-10 min-w-0 fade" key={tab}>
        <div className="flex items-center justify-between mb-6">
          <div><div className="text-sm text-gray-500">{new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</div><div className="font-bold text-lg">Welcome back, Admin</div></div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-2 bg-white rounded-full px-4 py-2 text-xs font-semibold shadow-sm"><i className="fa-solid fa-circle text-green-500 text-[8px]" /> {orders.filter((o) => ['Pending', 'Preparing'].includes(o.status)).length} active orders</span>
            <div className="w-10 h-10 rounded-full bg-fy grid place-items-center font-bold">A</div>
          </div>
        </div>
        {views[tab]}
      </main>
      {fm && <FormModal {...fm} onClose={() => setFm(null)} />}
    </div>
  );
}

const H = ({ children }) => <h2 className="hd text-4xl mb-5">{children}</h2>;

/* ---------- homepage editor ---------- */
function HomeTab({ H: home, save }) {
  const [h, setH] = useState(() => JSON.parse(JSON.stringify(home || {})));
  const [busy, setBusy] = useState(false);
  const heroImgs = Array.isArray(h.heroImages) ? h.heroImages : (h.hi ? [h.hi] : []);
  const setHeroImgs = (fn) => setH((prev) => {
    const cur = Array.isArray(prev.heroImages) ? prev.heroImages : (prev.hi ? [prev.hi] : []);
    const imgs = typeof fn === 'function' ? fn(cur) : fn;
    return { ...prev, heroImages: imgs, hi: imgs.find(Boolean) || '' };
  });
  const top = (k, l, t) => <Field key={k} f={{ k, l, t }} v={h[k]} set={(x) => setH({ ...h, [k]: x })} />;
  const ban = (i, k, l, t) => <Field key={i + k} f={{ k, l, t }} v={h.banners[i][k]} set={(x) => setH({ ...h, banners: h.banners.map((b, j) => (j === i ? { ...b, [k]: x } : b)) })} />;
  return (
    <>
      <H>Homepage</H>
      <form className="card p-5 max-w-3xl" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save('home', h); setBusy(false); }}>
        <h3 className="hd text-2xl">Announcement & hero</h3>
        {top('ann', 'Announcement bar')}{top('ht', 'Hero heading')}{top('hs', 'Hero subtitle')}{top('hb', 'Hero button text')}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold">Hero slider images (scrollable)</label>
            <button type="button" className="btn btn2 border !py-1.5 !px-3 text-xs" onClick={() => setHeroImgs([...heroImgs, ''])}>+ Add hero image</button>
          </div>
          <div className="space-y-3">
            {heroImgs.map((img, i) => (
              <div key={i} className="p-3 border rounded-xl bg-fb/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold text-gray-500">Slide {i + 1}</span>
                  <button type="button" className="text-xs text-fr" onClick={() => setHeroImgs(heroImgs.filter((_, j) => j !== i))}>Remove</button>
                </div>
                <ImageField v={img} set={(url) => setHeroImgs((cur) => cur.map((x, j) => (j === i ? url : x)))} />
              </div>
            ))}
            {!heroImgs.length && <p className="text-xs text-gray-500">No hero images yet. Click "+ Add hero image" to upload.</p>}
          </div>
        </div>
        {(h.banners || []).map((b, i) => (
          <div key={i}><h3 className="hd text-2xl mt-6">Banner {i + 1}</h3>{ban(i, 't', 'Heading')}{ban(i, 'd', 'Description', 'ta')}{ban(i, 'img', 'Image', 'img')}{ban(i, 'badge', 'Discount badge')}{ban(i, 'cta', 'Button text')}</div>
        ))}
        <h3 className="hd text-2xl mt-6">Footer & about</h3>
        {top('desc', 'Footer description', 'ta')}{top('hours', 'Opening hours')}{top('about', 'About us text', 'ta')}
        <button className="btn mt-5" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </>
  );
}

/* ---------- settings ---------- */
function SetTab({ s, save }) {
  const [v, setV] = useState(s);
  const [busy, setBusy] = useState(false);
  const F = [['name', 'Restaurant name'], ['logo', 'Logo text (first word red, rest yellow)'], ['phone', 'Phone'], ['addr', 'Address'], ['del', 'Delivery charges', 'number'], ['free', 'Free delivery above', 'number'], ['min', 'Minimum order', 'number'], ['cur', 'Currency'], ['fb', 'Facebook link'], ['ig', 'Instagram link'], ['tt', 'TikTok link']];
  return (
    <>
      <H>Settings</H>
      <form className="card p-5 max-w-xl" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save('settings', v); setBusy(false); }}>
        {F.map((f) => <Field key={f[0]} f={{ k: f[0], l: f[1], t: f[2] }} v={v[f[0]]} set={(x) => setV({ ...v, [f[0]]: x })} />)}
        <button className="btn mt-5" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </>
  );
}

/* ---------- QR tables ---------- */
function QrTab({ orders }) {
  const [t, setT] = useState('01');
  const [src, setSrc] = useState('');
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = location.origin + '/?table=' + t;
    setUrl(u);
    QRCode.toDataURL(u, { width: 440, margin: 1, color: { dark: '#171717', light: '#ffffff' } }).then(setSrc);
  }, [t]);
  const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link copied')).catch(() => prompt('Copy this link:', url));
  return (
    <>
      <H>QR tables</H>
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-6 text-center lg:sticky lg:top-6 self-start">
          <b className="hd text-3xl">QR generator</b>
          <p className="text-xs text-gray-500">Pick a table, then download or copy its link.</p>
          <select className="in mt-3" value={t} onChange={(e) => setT(e.target.value)}>{Array.from({ length: 20 }, (_, i) => <option key={i} value={pad(i + 1)}>Table {pad(i + 1)}</option>)}</select>
          <div className="flex justify-center my-4 min-h-[220px] items-center">{src && <img src={src} width={220} height={220} alt={'QR table ' + t} />}</div>
          <p className="text-xs break-all text-gray-500">{url}</p>
          <div className="flex gap-2 mt-4 justify-center flex-wrap"><a className="btn" href={src} download={`table-${t}-qr.png`}>Download</a><button className="btn btn2 border" onClick={copy}>Copy link</button></div>
        </div>
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Array.from({ length: 20 }, (_, i) => {
            const tt = pad(i + 1), occ = orders.some((o) => o.table === tt && !['Completed', 'Cancelled'].includes(o.status));
            return (
              <div key={tt} className="card p-4 text-center">
                <div className="hd text-3xl">Table {tt}</div>
                <span className={`text-xs px-2 py-1 rounded-full ${occ ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{occ ? 'Occupied' : 'Available'}</span><br />
                <button className="btn !py-2 !px-4 mt-3 text-xs" onClick={() => { setT(tt); scrollTo(0, 0); }}>View QR</button>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
