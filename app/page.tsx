"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_kobo: number;
  category: string;
  image_path: string | null;
  is_published: boolean;
  is_in_stock: boolean;
};
type CartItem = { product: Product; quantity: number };

const money = (kobo: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 0
}).format(kobo / 100);

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [area, setArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      if (!supabase) { setLoading(false); return; }
      const { data, error: queryError } = await supabase
        .from("products")
        .select("id,name,slug,description,price_kobo,category,image_path,is_published,is_in_stock")
        .eq("is_published", true)
        .eq("is_in_stock", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (!active) return;
      if (queryError) setError("We couldn't load the products just now. Please refresh in a moment.");
      else setProducts((data ?? []) as Product[]);
      setLoading(false);
    }
    void loadProducts();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map(p => p.category)))], [products]);
  const visibleProducts = category === "All" ? products : products.filter(p => p.category === category);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price_kobo * item.quantity, 0);

  function addToCart(product: Product) {
    setCart(current => {
      const existing = current.find(item => item.product.id === product.id);
      if (existing) return current.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }
  function changeQuantity(id: string, delta: number) {
    setCart(current => current.map(item => item.product.id === id ? { ...item, quantity: item.quantity + delta } : item).filter(item => item.quantity > 0));
  }
  function checkout() {
    setError("");
    if (!cart.length) return;
    if (!customerName.trim() || !area.trim() || !landmark.trim()) {
      setError("Please enter your name, Ikorodu area and a nearby landmark.");
      return;
    }
    const lines = cart.map(item => `• ${item.product.name} x${item.quantity} - ${money(item.product.price_kobo * item.quantity)}`);
    const message = [
      "Hello Lace&Logic! I'd like to place an order:",
      "",
      ...lines,
      "",
      `Total: ${money(total)}`,
      `Name: ${customerName.trim()}`,
      `Delivery area: ${area.trim()}, Ikorodu`,
      `Landmark: ${landmark.trim()}`,
      "",
      "Please confirm availability and delivery fee. Thank you!"
    ].join("\n");
    window.open(`https://wa.me/2349138191460?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="site-shell">
      <div className="announcement">A LITTLE SOMETHING LOVELY • DELIVERY WITHIN IKORODU</div>
      <nav className="nav">
        <Link className="brand" href="/">Lace<span>&</span>Logic</Link>
        <div className="nav-links"><a href="#shop">Shop</a><a href="#about">Our vibe</a><a href="#delivery">Delivery</a></div>
        <div className="nav-actions">
          <button className="btn btn-light" onClick={() => setCartOpen(true)}>Bag ({count})</button>
          <a className="btn" href="#shop">Shop now</a>
        </div>
      </nav>

      <section className="hero">
        <div>
          <div className="eyebrow">Little details. Lovely energy.</div>
          <h1>Your everyday dose of pretty.</h1>
          <p>Sweet little accessories and beauty finds to make the everyday feel a bit more you. Pick your favourites and order with us on WhatsApp.</p>
          <a className="btn" href="#shop">Find your favourites</a>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="hero-orbit"><span className="hero-flower">✿</span></div></div>
      </section>

      <section className="section" id="shop">
        <div className="section-head">
          <div><div className="eyebrow">The good stuff</div><h2>Shop the collection</h2><div className="section-sub">Little treats, lovely details.</div></div>
          <button className="btn btn-light" onClick={() => setCartOpen(true)}>View bag ({count})</button>
        </div>
        {!hasSupabaseConfig && <p className="note">Store setup is in progress. Products will appear here once the store database is connected.</p>}
        {error && <p className="note" role="status">{error}</p>}
        <div className="category-row">
          {categories.map(item => <button key={item} className={category === item ? "chip active" : "chip"} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="product-grid">
          {loading ? <div className="empty">Getting the pretty things ready...</div> :
            visibleProducts.length === 0 ? <div className="empty">New favourites are on the way. Check back soon.</div> :
            visibleProducts.map(product => {
              const imageUrl = product.image_path && supabase ? supabase.storage.from("product-images").getPublicUrl(product.image_path).data.publicUrl : null;
              return <article className="product-card" key={product.id}>
                <div className="product-image">
                  {imageUrl ? <Image src={imageUrl} alt={product.name} width={600} height={705} sizes="(max-width: 620px) 50vw, (max-width: 850px) 33vw, 25vw" /> : <span className="product-placeholder">✿</span>}
                  <span className="product-tag">{product.category}</span>
                </div>
                <div className="product-info"><div><h3>{product.name}</h3>{product.description && <p>{product.description}</p>}</div><span className="price">{money(product.price_kobo)}</span></div>
                <button className="add-btn" onClick={() => addToCart(product)}>Add to bag</button>
              </article>;
            })}
        </div>
      </section>

      <section className="promise" id="about">
        <div className="eyebrow">A little love in every detail</div>
        <h2>Pretty things. Easy ordering.</h2>
        <p>Thoughtful little finds for your everyday style.<br />Choose your pieces, send your order and we’ll confirm the details with you.</p>
      </section>
      <section className="section" id="delivery" style={{paddingTop: 58, paddingBottom: 55}}>
        <div className="eyebrow">Delivery notes</div><h2>Ikorodu, we’ve got you.</h2>
        <p className="section-sub">Delivery is currently available within Ikorodu, Lagos. Add your area and a nearby landmark at checkout so we can confirm delivery options and fees.</p>
      </section>
      <footer className="footer"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><span>Made for the little things. © {new Date().getFullYear()}</span><Link href="/admin">Admin</Link></footer>

      {cartOpen && <div className="cart-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setCartOpen(false); }}>
        <aside className="cart-panel" aria-label="Shopping bag">
          <div className="cart-head"><h2>Your bag ({count})</h2><button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close bag">×</button></div>
          {!cart.length ? <p className="section-sub">Your bag is waiting for something lovely.</p> : <>
            {cart.map(item => <div className="cart-line" key={item.product.id}>
              <div><strong>{item.product.name}</strong><small>{money(item.product.price_kobo)} each</small></div>
              <div className="qty"><button onClick={() => changeQuantity(item.product.id, -1)} aria-label={`Remove one ${item.product.name}`}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item.product.id, 1)} aria-label={`Add one ${item.product.name}`}>+</button></div>
            </div>)}
            <div className="cart-line"><strong>Total</strong><strong>{money(total)}</strong></div>
            <div className="checkout-form">
              <input className="field" placeholder="Your name" value={customerName} onChange={e => setCustomerName(e.target.value)} maxLength={80} />
              <input className="field" placeholder="Your area in Ikorodu" value={area} onChange={e => setArea(e.target.value)} maxLength={100} />
              <input className="field" placeholder="Nearby landmark" value={landmark} onChange={e => setLandmark(e.target.value)} maxLength={120} />
              <p className="note">We currently deliver within Ikorodu only. Delivery fee is confirmed on WhatsApp.</p>
              {error && <p className="note" role="alert">{error}</p>}
              <button className="btn" onClick={checkout}>Continue on WhatsApp</button>
            </div>
          </>}
        </aside>
      </div>}
    </main>
  );
}