'use client';
import { useState, useEffect, useRef } from 'react';
import { Img, Logo, Modal, toast } from './ui';
import { api, price, pad, calc, COUPONS, FB, ORDERING_ENABLED } from '@/lib/shared';

export default function Customer({ S }) {
  const { cats = [], products = [], settings = {}, home: H = {} } = S || {};
  // Older site documents may not have banner data yet.
  const banners = Array.isArray(H.banners) ? H.banners : [];
  const [cat, setCat] = useState('all');
  const [cart, setCart] = useState([]);
  const [table, setTable] = useState('');
  const [ov, setOv] = useState(null);
  const [coupon, setCoupon] = useState(null);
  const [mm, setMm] = useState(false);
  const [hi, setHi] = useState(0);
  const hs = useRef(null);
  const money = (n) => (settings.cur || 'Rs.') + ' ' + Math.round(Number(n) || 0).toLocaleString();

  // cart (browser), table QR detection (once per session per table)
  useEffect(() => {
    try { setCart(JSON.parse(localStorage.ff_cart || '[]')); } catch {}
    const q = new URLSearchParams(location.search).get('table');
    const ok = q && /^\d{1,2}$/.test(q);
    const t = ok ? pad(q) : sessionStorage.ff_table || '';
    if (ok) {
      sessionStorage.ff_table = t;
      if (!sessionStorage['ff_s' + t]) { sessionStorage['ff_s' + t] = 1; api('/api/scans', 'POST', { t }).catch(() => {}); }
    }
    setTable(t);
  }, []);
  const saveCart = (c) => { setCart(c); localStorage.ff_cart = JSON.stringify(c); };

  const cleanHero = Array.isArray(H.heroImages) ? H.heroImages.filter(Boolean) : [];
  const heroImgs = cleanHero.length ? cleanHero : [H.hi];
  const slides = [
    ...heroImgs.map((img) => ({ t: H.ht, d: H.hs, img, badge: 'NEW ARRIVAL', cta: H.hb })),
    ...banners.slice(0, 2).map((b) => ({ t: b.t, d: b.d, img: b.img, badge: b.badge, cta: b.cta })),
  ];
  const go = (d) => {
    const e = hs.current; if (!e) return;
    const n = e.children.length, i = (Math.round(e.scrollLeft / e.clientWidth) + d + n) % n;
    e.scrollTo({ left: i * e.clientWidth, behavior: 'smooth' });
  };
  useEffect(() => { const t = setInterval(() => go(1), 6000); return () => clearInterval(t); }, []);

  const add = (id, q, size = '') => { if (!ORDERING_ENABLED) return; const c = [...cart], l = c.find((x) => x.id === id && (x.size || '') === size); l ? (l.q += q) : c.push({ id, q, size }); saveCart(c); toast('Added to cart'); };
  const chg = (id, d, size = '') => saveCart(cart.map((x) => (x.id === id && (x.size || '') === size ? { ...x, q: x.q + d } : x)).filter((x) => x.q > 0));
  const remove = (id, size = '') => saveCart(cart.filter((x) => !(x.id === id && (x.size || '') === size)));
  const lines = cart.map((l) => ({ p: products.find((x) => x.id === l.id), q: l.q, size: l.size || '' })).filter((x) => x.p);
  const totalFor = (type) => calc(lines, settings, type, coupon);
  const applyCp = (code) => {
    const c = code.trim().toUpperCase();
    if (COUPONS[c]) { setCoupon({ code: c, ...COUPONS[c] }); toast('Code applied'); } else { setCoupon(null); toast('Invalid code'); }
  };
  const pickCat = (c) => { setCat(c); setTimeout(() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }), 0); };
  const toMenu = () => setTimeout(() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }), 0);

  async function place(f) {
    try {
      const o = await api('/api/orders', 'POST', { ...f, coupon: coupon?.code, items: cart });
      saveCart([]); setCoupon(null); setOv({ t: 'done', o });
    } catch (e) { toast(e.message); }
  }

  const count = cart.reduce((a, x) => a + x.q, 0);
  const links = [['home', 'Home'], ['menu', 'Menu'], ['deals', 'Deals'], ['about', 'About Us'], ['contact', 'Contact']].map((x) => (
    <a key={x[0]} href={'#' + x[0]} className="hover:text-fr" onClick={() => setMm(false)}>{x[1]}</a>
  ));
  const ps = products.filter((p) => cat === 'all' || p.c === cat);
  const T0 = totalFor('Dine In');

  return (
    <>
      <div className="bg-fk text-fy text-center text-xs font-semibold py-2 tracking-wide px-2">{H.ann}</div>
      {table && <div className="bg-fy text-center text-sm font-semibold py-2">Welcome! You are ordering from Table {table}.</div>}
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="#home"><Logo text={settings.logo} /></a>
          <div className="hidden md:flex gap-8 font-semibold text-sm">{links}</div>
          <div className="flex items-center gap-4">
            {ORDERING_ENABLED && (
              <button aria-label="Cart" onClick={() => setOv({ t: 'cart' })} className="relative text-xl">
                <i className="fa-solid fa-bag-shopping" />
                <span className="absolute -top-2 -right-3 bg-fr text-white text-[10px] rounded-full w-5 h-5 grid place-items-center">{count}</span>
              </button>
            )}
            <button aria-label="Menu" className="md:hidden text-xl" onClick={() => setMm(!mm)}><i className="fa-solid fa-bars" /></button>
          </div>
        </div>
        {mm && <div className="md:hidden px-4 pb-4 flex flex-col gap-3 font-semibold">{links}</div>}
      </nav>

      <header id="home" className="max-w-7xl mx-auto px-3 md:px-4 pt-4">
        <div className="relative rounded-[2rem] overflow-hidden bg-fk shadow-2xl">
          <div ref={hs} className="snap" onScroll={(e) => setHi(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {slides.map((s, i) => (
              <div key={i} className="w-full relative text-white">
                <Img src={s.img} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-fk/90 via-fk/50 to-transparent" />
                <div className="relative p-8 md:p-16 flex flex-col justify-center min-h-[480px] md:min-h-[620px]">
                  <span className="bg-fy text-fk text-xs font-bold px-3 py-1 rounded-full self-start">{s.badge}</span>
                  <h1 className="hd text-6xl md:text-9xl mt-5 leading-[.9] max-w-2xl">{s.t}</h1>
                  <p className="text-lg mt-4 max-w-md text-white/85">{s.d}</p>
                  <div className="mt-8 flex gap-3 flex-wrap"><a href="#menu" className="btn">{s.cta}</a><a href="#menu" className="btn btn2">Explore menu</a></div>
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => go(-1)} aria-label="Previous" className="glass hidden md:grid absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full text-white place-items-center hover:bg-fy hover:text-fk"><i className="fa-solid fa-chevron-left" /></button>
          <button onClick={() => go(1)} aria-label="Next" className="glass hidden md:grid absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full text-white place-items-center hover:bg-fy hover:text-fk"><i className="fa-solid fa-chevron-right" /></button>
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
            {slides.map((_, k) => <i key={k} className={'block h-2 rounded-full transition-all ' + (k === hi ? 'w-8 bg-fy' : 'w-2 bg-white/60')} />)}
          </div>
        </div>
      </header>

      <section id="deals" className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid md:grid-cols-3 gap-5">
          {banners.map((b, i) => (
            <div key={i} className="card hov overflow-hidden relative group">
              <span className="absolute top-3 left-3 z-10 bg-fy text-fk font-bold text-xs px-3 py-1 rounded-full">{b.badge}</span>
              <Img src={b.img} className="w-full h-52 object-cover group-hover:scale-105 transition duration-500" />
              <div className="p-5 bg-white relative">
                <h3 className="hd text-3xl">{b.t}</h3>
                <p className="text-sm text-gray-600 mt-1 clamp">{b.d}</p>
                <button className="btn mt-4" onClick={() => pickCat(['deals', 'burger', 'pizza'][i])}>{b.cta}</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="menu" className="max-w-7xl mx-auto px-4 pb-16">
        <h2 className="hd text-5xl md:text-6xl">Our menu</h2>
        <div className="snap gap-3 py-5 -mx-4 px-4">
          {[{ id: 'all', name: 'All', img: FB }, ...cats].map((c, i) => (
            <button key={c.id || i} onClick={() => setCat(c.id)} className="w-24 text-center group">
              <span className={`block w-20 h-20 mx-auto rounded-full overflow-hidden ring-4 transition shadow-lg ${cat === c.id ? 'ring-fr' : 'ring-white group-hover:ring-fy'}`}><Img src={c.img} className="w-full h-full object-cover" /></span>
              <span className={`block text-xs font-bold mt-2 ${cat === c.id ? 'text-fr' : ''}`}>{c.name}</span>
            </button>
          ))}
        </div>
        {ps.length ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {ps.map((p) => {
              const hasSizes = Array.isArray(p.sizes) && p.sizes.length > 0;
              const off = !hasSizes && price(p) < p.p ? Math.round(100 - (price(p) / p.p) * 100) : 0;
              return (
                <div key={p.id} className={`card hov p-2 flex flex-col group ${p.a ? '' : 'opacity-60'}`}>
                  <div className="relative rounded-[1.4rem] overflow-hidden cursor-pointer" onClick={() => setOv({ t: 'prod', p })}>
                    <Img src={p.img} className="w-full h-36 md:h-48 object-cover group-hover:scale-110 transition duration-700" />
                    <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                      {p.b && <span className="bg-fr text-white text-[10px] font-bold px-2.5 py-1 rounded-full">BESTSELLER</span>}
                      {p.nw && <span className="bg-fy text-fk text-[10px] font-bold px-2.5 py-1 rounded-full">NEW</span>}
                    </div>
                    {off > 0 && <span className="absolute top-2 right-2 bg-white text-fr text-[11px] font-bold px-2 py-1 rounded-full shadow">-{off}%</span>}
                    {!p.a && <div className="absolute inset-0 bg-black/55 grid place-items-center text-white font-bold">SOLD OUT</div>}
                    <span className="absolute bottom-2 left-2 glass text-white text-[10px] px-2 py-1 rounded-full"><i className="fa-solid fa-star text-fy" /> 4.{5 + (parseInt(p.id) % 5 || 0)} · {10 + ((parseInt(p.id) % 4) || 0) * 5} min</span>
                  </div>
                  <div className="p-3 flex flex-col flex-1">
                    <h3 className="font-bold leading-tight cursor-pointer" onClick={() => setOv({ t: 'prod', p })}>{p.n}</h3>
                    <p className="text-xs text-gray-500 mt-1 clamp">{p.d}</p>
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div>{hasSizes && <span className="text-[10px] text-gray-400 block leading-none">From</span>}<b className="text-lg text-fr">{money(price(p))}</b>{off > 0 && <div className="text-xs text-gray-400 line-through">{money(p.p)}</div>}</div>
                      {ORDERING_ENABLED && <button disabled={!p.a} onClick={() => (hasSizes ? setOv({ t: 'prod', p }) : add(p.id, 1))} aria-label="Add" className="bg-fk hover:bg-fr text-white w-11 h-11 rounded-2xl transition hover:rotate-90"><i className="fa-solid fa-plus" /></button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card p-12 text-center text-gray-500"><i className="fa-solid fa-utensils text-4xl text-fy" /><p className="mt-3">Nothing here yet. Try another category.</p></div>
        )}
      </section>

      <section id="about" className="bg-fk text-white">
        <div className="max-w-4xl mx-auto px-4 py-16 text-center"><h2 className="hd text-5xl text-fy">About us</h2><p className="mt-4 text-white/80 leading-relaxed">{H.about}</p></div>
      </section>

      <footer id="contact" className="bg-white border-t">
        <div className="max-w-7xl mx-auto px-4 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div>
            <Logo text={settings.logo} /><p className="text-gray-600 mt-3">{H.desc}</p>
            <div className="flex gap-3 mt-4 text-lg">
              {[['fb', 'facebook-f'], ['ig', 'instagram'], ['tt', 'tiktok']].map((x) => <a key={x[0]} href={settings[x[0]]} className="w-9 h-9 grid place-items-center rounded-full bg-fb hover:bg-fy"><i className={`fa-brands fa-${x[1]}`} /></a>)}
            </div>
          </div>
          <div><b className="hd text-xl">Quick links</b><div className="flex flex-col gap-2 mt-3 text-gray-600">{links}</div></div>
          <div><b className="hd text-xl">Menu</b><div className="flex flex-col gap-2 mt-3 text-gray-600">{cats.map((c, i) => <a key={c.id || i} href="#menu" onClick={() => setCat(c.id)}>{c.name}</a>)}</div></div>
          <div>
            <b className="hd text-xl">Contact</b>
            <p className="mt-3 text-gray-600"><i className="fa-solid fa-phone w-5 text-fr" />{settings.phone}<br /><i className="fa-solid fa-location-dot w-5 text-fr" />{settings.addr}<br /><i className="fa-solid fa-clock w-5 text-fr" />{H.hours}</p>
          </div>
        </div>
        <div className="border-t py-4 text-center text-xs text-gray-500">© {new Date().getFullYear()} {settings.name}. All rights reserved.</div>
      </footer>

      {ov?.t === 'prod' && <ProdModal p={ov.p} money={money} add={add} onClose={() => setOv(null)} />}
      {ORDERING_ENABLED && ov?.t === 'cart' && <CartModal lines={lines} T={T0} money={money} settings={settings} coupon={coupon} chg={chg} remove={remove} applyCp={applyCp} onClose={() => setOv(null)} onMenu={() => { setOv(null); toMenu(); }}
        onCheckout={() => (T0.sub < settings.min ? toast('Minimum order is ' + money(settings.min)) : setOv({ t: 'checkout' }))} />}
      {ORDERING_ENABLED && ov?.t === 'checkout' && <Checkout totalFor={totalFor} money={money} table={table} onBack={() => setOv({ t: 'cart' })} onPlace={place} />}
      {ORDERING_ENABLED && ov?.t === 'done' && <Done o={ov.o} money={money} onClose={() => setOv(null)} />}
    </>
  );
}

function ProdModal({ p, money, add, onClose }) {
  const [q, setQ] = useState(1);
  const sizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : null;
  const [size, setSize] = useState(sizes ? sizes[0].name : '');
  const pr = price(p, size);
  return (
    <Modal onClose={onClose}>
      <Img src={p.img} className="w-full h-64 object-cover" />
      <div className="p-6">
        <h3 className="hd text-4xl">{p.n}</h3>
        <p className="text-gray-600 mt-2">{p.d}</p>
        {sizes && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-500 mb-2">Select size</div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button key={s.name} type="button" onClick={() => setSize(s.name)} className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${size === s.name ? 'bg-fr text-white border-fr' : 'bg-white border-gray-200 hover:border-fr'}`}>
                  {s.name} · {money(s.p)}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 flex items-baseline gap-2"><b className="text-2xl text-fr">{money(pr)}</b>{!sizes && pr < p.p && <s className="text-gray-400">{money(p.p)}</s>}</div>
        {ORDERING_ENABLED && (
          <div className="mt-5 flex items-center gap-4">
            <div className="flex items-center border-2 rounded-full">
              <button className="w-10 h-10" onClick={() => setQ(Math.max(1, q - 1))}>−</button><span className="w-8 text-center font-bold">{q}</span><button className="w-10 h-10" onClick={() => setQ(q + 1)}>+</button>
            </div>
            <button className="btn flex-1" disabled={!p.a} onClick={() => { add(p.id, q, size); onClose(); }}>Add to cart</button>
          </div>
        )}
        <button className="mt-4 text-sm text-gray-500" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function CartModal({ lines, T, money, settings, coupon, chg, remove, applyCp, onCheckout, onClose, onMenu }) {
  const [code, setCode] = useState(coupon?.code || '');
  return (
    <Modal side onClose={onClose}>
      <div className="p-5 flex justify-between items-center border-b sticky top-0 bg-white">
        <h3 className="hd text-3xl">Your cart</h3>
        <button onClick={onClose} className="text-xl" aria-label="Close"><i className="fa-solid fa-xmark" /></button>
      </div>
      {lines.length ? (
        <div className="p-5 space-y-4">
          {lines.map(({ p, q, size }) => (
            <div key={p.id + '-' + size} className="flex gap-3 items-center">
              <Img src={p.img} className="w-16 h-16 rounded-xl object-cover" />
              <div className="flex-1"><b className="text-sm">{p.n}{size ? ` (${size})` : ''}</b><div className="text-fr text-sm font-semibold">{money(price(p, size))}</div></div>
              <div className="flex items-center gap-2"><button className="w-7 h-7 rounded-full bg-fb" onClick={() => chg(p.id, -1, size)}>−</button><b>{q}</b><button className="w-7 h-7 rounded-full bg-fb" onClick={() => chg(p.id, 1, size)}>+</button></div>
              <button onClick={() => remove(p.id, size)} className="text-gray-400 hover:text-fr" aria-label="Remove"><i className="fa-solid fa-trash" /></button>
            </div>
          ))}
          <div className="flex gap-2"><input className="in" placeholder="Code: FRIES10 or WELCOME100" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn" onClick={() => applyCp(code)}>Apply</button></div>
          <div className="text-sm space-y-1 border-t pt-4">
            <div className="flex justify-between"><span>Subtotal</span><b>{money(T.sub)}</b></div>
            {T.dis > 0 && <div className="flex justify-between text-green-700"><span>Discount</span><b>−{money(T.dis)}</b></div>}
            <div className="flex justify-between text-gray-500"><span>Delivery (Takeaway under {money(settings.free)})</span><span>{money(settings.del)}</span></div>
            <div className="flex justify-between text-lg pt-2"><b>Total (dine in)</b><b className="text-fr">{money(T.total)}</b></div>
          </div>
          <button className="btn w-full" onClick={onCheckout}>Checkout</button>
        </div>
      ) : (
        <div className="p-12 text-center text-gray-500"><i className="fa-solid fa-bag-shopping text-5xl text-fy" /><p className="mt-4 font-semibold">Your cart is empty</p><button className="btn mt-4" onClick={onMenu}>Browse menu</button></div>
      )}
    </Modal>
  );
}

function Checkout({ totalFor, money, table, onBack, onPlace }) {
  const [type, setType] = useState('Dine In');
  const [busy, setBusy] = useState(false);
  const T = totalFor(type);
  return (
    <Modal onClose={onBack}>
      <form className="p-6" onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); setBusy(true); await onPlace(f); setBusy(false); }}>
        <h3 className="hd text-3xl">Checkout</h3>
        <input name="name" required className="in mt-3" placeholder="Full name" />
        <input name="phone" required pattern="[0-9+ -]{7,}" className="in mt-3" placeholder="Phone number" />
        <div className="grid grid-cols-2 gap-3 mt-3">
          <select name="type" className="in" value={type} onChange={(e) => setType(e.target.value)}><option>Dine In</option><option>Takeaway</option></select>
          <select name="table" className="in" defaultValue={table || '01'} disabled={type === 'Takeaway'}>{Array.from({ length: 20 }, (_, i) => pad(i + 1)).map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        {table && <p className="text-xs text-green-700 mt-1">Table {table} detected from your QR code.</p>}
        <select name="pay" className="in mt-3"><option>Cash</option><option>Card</option></select>
        <textarea name="notes" className="in mt-3" rows={2} placeholder="Special instructions" />
        <div className="flex justify-between mt-4 text-lg"><b>Total</b><b className="text-fr">{money(T.total)}</b></div>
        <button className="btn w-full mt-4" disabled={busy}>{busy ? 'Placing…' : 'Place order'}</button>
        <button type="button" className="w-full text-sm text-gray-500 mt-3" onClick={onBack}>Back to cart</button>
      </form>
    </Modal>
  );
}

function Done({ o, money, onClose }) {
  return (
    <Modal onClose={onClose}>
      <div className="p-8 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-green-100 text-green-600 grid place-items-center text-3xl"><i className="fa-solid fa-check" /></div>
        <h3 className="hd text-4xl mt-3">Order placed!</h3>
        <p className="text-gray-500 text-sm">Your order ID</p>
        <div className="hd text-4xl text-fr">{o.id}</div>
        <div className="text-left mt-5 text-sm space-y-1 border-t pt-4">
          {o.items.map((i) => <div key={i.id} className="flex justify-between"><span>{i.q}× {i.n}</span><span>{money(i.p * i.q)}</span></div>)}
          <div className="flex justify-between font-bold text-lg pt-2"><span>Total</span><span>{money(o.total)}</span></div>
        </div>
        <p className="mt-4 bg-fy/30 rounded-xl p-3 text-sm"><i className="fa-regular fa-clock" /> Estimated preparation time: <b>{15 + o.items.length * 3} minutes</b></p>
        <button className="btn mt-5" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
