"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import StoreExtras from "@/components/store-extras";

type Product = {
  id: string; name: string; slug: string; description: string; price_kobo: number;
  category: string; image_path: string | null; is_published: boolean; is_in_stock: boolean; created_at: string;
};
type CartItem = { product: Product; quantity: number };
type StoreSettings = {
  hero_image_path: string | null; background_image_path: string | null;
  offer_title: string; offer_description: string; offer_code: string; offer_active: boolean;
  contact_phone: string; contact_email: string; delivery_area: string;
  location_address: string; location_landmark: string;
};
const defaultSettings: StoreSettings = {
  hero_image_path: null, background_image_path: null, offer_title: "", offer_description: "",
  offer_code: "", offer_active: false, contact_phone: "09138191460", contact_email: "",
  delivery_area: "Ikorodu, Lagos", location_address: "", location_landmark: ""
};
const money = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
const publicImage = (path: string | null) => path && supabase ? supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl : null;
const whatsappNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
};

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedProduct, setAddedProduct] = useState<Product | null>(null);
  const [animationKey, setAnimationKey] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [area, setArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [error, setError] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactSubject, setContactSubject] = useState("General enquiry");
  const [contactMessage, setContactMessage] = useState("");
  const [websiteError, setWebsiteError] = useState("");
  const [contactStatus, setContactStatus] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [websiteOnline, setWebsiteOnline] = useState(true);
  const [websiteLoaded, setWebsiteLoaded] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [wishlistReady, setWishlistReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("lace-logic-wishlist-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setSavedIds(parsed.filter((id): id is string => typeof id === "string"));
      }
    } catch { setSavedIds([]); }
    finally { setWishlistReady(true); }
  }, []);

  useEffect(() => {
    if (!wishlistReady) return;
    try { window.localStorage.setItem("lace-logic-wishlist-v1", JSON.stringify(savedIds)); }
    catch { /* Keep the wishlist in memory for this visit if storage is blocked. */ }
  }, [savedIds, wishlistReady]);

  useEffect(() => {
    const onOnline = () => setWebsiteOnline(true);
    const onOffline = () => setWebsiteOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    setWebsiteOnline(navigator.onLine);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);

  useEffect(() => {
    if (!addedProduct) return;
    const timeout = window.setTimeout(() => setAddedProduct(null), 1600);
    return () => window.clearTimeout(timeout);
  }, [addedProduct, animationKey]);

  useEffect(() => {
    let active = true;
    async function loadStore() {
      if (!supabase) { setLoading(false); setWebsiteLoaded(true); return; }
      const [productResult, settingsResult] = await Promise.all([
        supabase.from("products") .select("id,name,slug,description,price_kobo,category,image_path,is_published,is_in_stock,created_at").eq("is_published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle()
      ]);
      if (!active) return;
      if (productResult.error) setWebsiteError("Our collection could not load. Please refresh the page or try again shortly.");
      else setProducts((productResult.data ?? []) as Product[]);
      if (settingsResult.data) setSettings({ ...defaultSettings, ...settingsResult.data } as StoreSettings);
      setLoading(false); setWebsiteLoaded(true);
    }
    void loadStore();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map(p => p.category)))], [products]);
  const visibleProducts = category === "All" ? products : products.filter(p => p.category === category);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.product.price_kobo * item.quantity, 0);
  const heroUrl = publicImage(settings.hero_image_path);
  const backgroundUrl = publicImage(settings.background_image_path);

  function toggleSaved(id: string) {
    setSavedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  function addToCart(product: Product) {
    setCart(current => {
      const existing = current.find(item => item.product.id === product.id);
      if (existing) return current.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { product, quantity: 1 }];
    });
    setCartOpen(true);
    setAddedProduct(product);
    setAnimationKey(key => key + 1);
  }
  function changeQuantity(id: string, delta: number) {
    setCart(current => current.map(item => item.product.id === id ? { ...item, quantity: item.quantity + delta } : item).filter(item => item.quantity > 0));
  }
  function checkout() {
    setError("");
    if (!cart.length) return;
    if (!customerName.trim() || !area.trim() || !landmark.trim()) {
      setError("Please enter your name, delivery area and a nearby landmark."); return;
    }
    const lines = cart.map(item => `• ${item.product.name} x${item.quantity} - ${money(item.product.price_kobo * item.quantity)}`);
    const orderMessage = [
      "Hello Lace&Logic! I'd like to place an order:", "", ...lines, "",
      `Total: ${money(total)}`, `Name: ${customerName.trim()}`,
      `Delivery area: ${area.trim()}, ${settings.delivery_area}`, `Landmark: ${landmark.trim()}`,
      "", "Please confirm availability and delivery fee. Thank you!"
    ].join("\n");
    const number = whatsappNumber(settings.contact_phone || "09138191460");
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(orderMessage)}`, "_blank", "noopener,noreferrer");
  }
  async function sendContact(event: FormEvent) {
    event.preventDefault(); setContactStatus(""); setWebsiteError("");
    if (websiteTrap.trim()) return;
    if (!supabase) { setWebsiteError("The contact form is temporarily unavailable. Please contact us on WhatsApp."); return; }
    if (contactName.trim().length < 2 || contactMessage.trim().length < 5) {
      setWebsiteError("Please enter your name and a message with at least 5 characters."); return;
    }
    setContactBusy(true);
    const { error: insertError } = await supabase.from("contact_messages").insert({
      name: contactName.trim(), email: contactEmail.trim().toLowerCase(),
      phone: contactPhone.trim(), subject: contactSubject, message: contactMessage.trim()
    });
    if (insertError) setWebsiteError("We couldn't send your message. Please check your details and try again.");
    else {
      setContactStatus("Your message has been sent. We'll get back to you soon.");
      setContactName(""); setContactEmail(""); setContactPhone(""); setContactSubject("General enquiry"); setContactMessage("");
    }
    setContactBusy(false);
  }

  return (
    <main className={backgroundUrl ? "site-shell has-background-image" : "site-shell"} style={backgroundUrl ? { backgroundImage: `linear-gradient(#fffaf7e8,#fffaf7e8), url("${backgroundUrl}")` } : undefined}>
      <div className="announcement">A LITTLE SOMETHING LOVELY • DELIVERY WITHIN {settings.delivery_area.toUpperCase()}</div>
      {settings.offer_active && settings.offer_title && <div className="offer-banner"><strong>{settings.offer_title}</strong>{settings.offer_description && <span>{settings.offer_description}</span>}{settings.offer_code && <span className="offer-code">Use code: {settings.offer_code}</span>}</div>}
      {!websiteOnline && <div className="offline-banner" role="alert">You are offline. Some store features may not work until your connection returns.</div>}
      <nav className="nav">
        <Link className="brand" href="/">Lace<span>&</span>Logic</Link>
        <div className="nav-links"><a href="#shop">Shop</a><a href="#about">Our vibe</a><a href="#delivery">Delivery</a><a href="#contact">Contact</a></div>
        <div className="nav-actions"><button className="btn btn-light" onClick={() => setCartOpen(true)}>Bag ({count})</button><a className="btn" href="#shop">Shop now</a></div>
      </nav>

      <section className={heroUrl ? "hero hero-with-image" : "hero"}>
        <div className="hero-copy">
          <div className="eyebrow">Little details. Lovely energy.</div>
          <h1>Your everyday dose of pretty.</h1>
          <p>Sweet little accessories and beauty finds to make the everyday feel a bit more you. Pick your favourites and order with us on WhatsApp.</p>
          <a className="btn" href="#shop">Find your favourites</a>
        </div>
        <div className="hero-art" aria-label="Lace&Logic collection">
          {heroUrl ? <Image src={heroUrl} alt="Lace&Logic featured collection" width={760} height={760} priority sizes="(max-width: 620px) 90vw, 42vw" /> : <div className="hero-orbit"><span className="hero-flower">✿</span></div>}
        </div>
      </section>

      <section className="section" id="shop">
        <div className="section-head"><div><div className="eyebrow">The good stuff</div><h2>Shop the collection</h2><div className="section-sub">Little treats, lovely details.</div></div><button className="btn btn-light" onClick={() => setCartOpen(true)}>View bag ({count})</button></div>
        {!hasSupabaseConfig && <p className="form-error" role="alert">The store connection is not configured. Please check back later.</p>}
        {websiteError && <p className="form-error" role="alert">{websiteError}</p>}
        <div className="category-row">{categories.map(item => <button key={item} className={category === item ? "chip active" : "chip"} onClick={() => setCategory(item)}>{item}</button>)}</div>
        <div className="product-grid">
          {loading ? <div className="empty">Getting the pretty things ready...</div> :
            visibleProducts.length === 0 ? <div className="empty">New favourites are on the way. Check back soon.</div> :
            visibleProducts.map(product => {
              const url = publicImage(product.image_path);
              return <article className="product-card" key={product.id}>
                <div className="product-image">{url ? <Image src={url} alt={product.name} width={600} height={705} sizes="(max-width: 620px) 50vw, (max-width: 850px) 33vw, 25vw" /> : <span className="product-placeholder">✿</span>}<span className="product-tag">{product.category}</span><button type="button" className="wishlist-heart" aria-label={savedIds.includes(product.id) ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} aria-pressed={savedIds.includes(product.id)} onClick={() => toggleSaved(product.id)}>{savedIds.includes(product.id) ? "♥" : "♡"}</button></div>
                <div className="product-info"><div><h3>{product.name}</h3>{product.description && <p>{product.description}</p>}</div><span className="price">{money(product.price_kobo)}</span></div>
                {product.is_in_stock ? <button className="add-btn" onClick={() => addToCart(product)}>Add to bag</button> : <button className="add-btn" onClick={() => window.open(`https://wa.me/${whatsappNumber(settings.contact_phone || "09138191460")}?text=${encodeURIComponent(`Hello Lace&Logic, please notify me when ${product.name} is back in stock.`)}`, "_blank", "noopener,noreferrer")}>Request restock alert</button>}
              </article>;
            })}
        </div>
      </section>

      <section className="inspiration-section" aria-labelledby="inspiration-title">
        <div className="inspiration-heading">
          <div className="eyebrow">A little moodboard</div>
          <h2 id="inspiration-title">The pretty details edit</h2>
          <p>Style inspiration for your next little treat. These editorial photos are moodboard images, not items for sale.</p>
        </div>
        <div className="inspiration-grid">
          <figure className="inspiration-card inspiration-tall">
            <img src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80" alt="Delicate gold jewellery styled as an accessory moodboard" loading="lazy" />
            <figcaption>Everyday sparkle</figcaption>
          </figure>
          <figure className="inspiration-card">
            <img src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80" alt="Soft beauty products arranged on a vanity" loading="lazy" />
            <figcaption>Soft beauty moments</figcaption>
          </figure>
          <figure className="inspiration-card">
            <img src="https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80" alt="Minimal jewellery details and styling inspiration" loading="lazy" />
            <figcaption>Little finishing touches</figcaption>
          </figure>
        </div>
      </section>

      <section className="promise" id="about"><div className="eyebrow">A little love in every detail</div><h2>Pretty things. Easy ordering.</h2><p>Thoughtful little finds for your everyday style.<br />Choose your pieces, send your order and we’ll confirm the details with you.</p></section>
      <section className="section delivery-section" id="delivery">
        <div className="eyebrow">Find us and get your order</div><h2>Delivery details</h2>
        <div className="location-card"><div className="location-icon">⌖</div><div><h3>{settings.delivery_area}</h3><p>{settings.location_address || `Delivery is currently available within ${settings.delivery_area}.`}</p>{settings.location_landmark && <small>Nearby landmark: {settings.location_landmark}</small>}<p className="note">Enter your own area and a nearby landmark at checkout so we can confirm delivery options and fees.</p></div></div>
      </section>

      <section className="contact-section" id="contact">
        <div className="contact-intro"><div className="eyebrow">We’d love to hear from you</div><h2>Let’s talk pretty.</h2><p>Questions about a product, an order or delivery? Send us a message and we’ll get back to you.</p><p><strong>WhatsApp:</strong> {settings.contact_phone}</p>{settings.contact_email && <p><strong>Email:</strong> {settings.contact_email}</p>}</div>
        <form className="contact-form" onSubmit={sendContact}>
          <div className="admin-grid"><input className="field" required minLength={2} maxLength={80} placeholder="Your name" value={contactName} onChange={e => setContactName(e.target.value)} /><input className="field" required type="email" maxLength={254} placeholder="Email address" value={contactEmail} onChange={e => setContactEmail(e.target.value)} /><input className="field" maxLength={30} placeholder="Phone number (optional)" value={contactPhone} onChange={e => setContactPhone(e.target.value)} /><select className="field" value={contactSubject} onChange={e => setContactSubject(e.target.value)}><option>General enquiry</option><option>Product question</option><option>Order support</option><option>Delivery question</option></select></div>
          <textarea className="field" required minLength={5} maxLength={3000} rows={5} placeholder="Write your message..." value={contactMessage} onChange={e => setContactMessage(e.target.value)} />
          <input className="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={websiteTrap} onChange={e => setWebsiteTrap(e.target.value)} />
          {websiteError && <p className="form-error" role="alert">{websiteError}</p>}
          {contactStatus && <p className="form-success" role="status">{contactStatus}</p>}
          <button className="btn" disabled={contactBusy}>{contactBusy ? "Sending..." : "Send message"}</button>
        </form>
      </section>

      <StoreExtras products={products} contactPhone={settings.contact_phone} savedIds={savedIds} onToggleSaved={toggleSaved} />

      <footer className="footer"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><span>Made for the little things. © {new Date().getFullYear()}</span><div className="footer-links"><Link href="/gallery">Gallery</Link><Link href="/privacy-policy">Privacy policy</Link></div></footer>

      {cartOpen && <div className="cart-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setCartOpen(false); }}>
        <aside className="cart-panel" aria-label="Shopping bag">
          <div className="cart-head"><h2>Your bag ({count})</h2><button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close bag">×</button></div>
          {!cart.length ? <p className="section-sub">Your bag is waiting for something lovely.</p> : <>
            {cart.map(item => <div className="cart-line cart-product-line" key={item.product.id}><div className="cart-product-detail"><div className="cart-item-photo">{publicImage(item.product.image_path) ? <img src={publicImage(item.product.image_path) ?? ""} alt={item.product.name} /> : <span>✿</span>}</div><div><strong>{item.product.name}</strong><small>{money(item.product.price_kobo)} each</small></div></div><div className="qty"><button onClick={() => changeQuantity(item.product.id, -1)} aria-label={`Remove one ${item.product.name}`}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item.product.id, 1)} aria-label={`Add one ${item.product.name}`}>+</button></div></div>)}
            <div className="cart-line"><strong>Total</strong><strong>{money(total)}</strong></div>
            <div className="checkout-form"><input className="field" placeholder="Your name" value={customerName} onChange={e => setCustomerName(e.target.value)} maxLength={80} /><input className="field" placeholder="Your area" value={area} onChange={e => setArea(e.target.value)} maxLength={100} /><input className="field" placeholder="Nearby landmark" value={landmark} onChange={e => setLandmark(e.target.value)} maxLength={120} /><p className="note">Current delivery area: {settings.delivery_area}. Delivery fee is confirmed on WhatsApp.</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="btn" onClick={checkout}>Continue on WhatsApp</button></div>
          </>}
        </aside>
      </div>}
      {addedProduct && <div key={animationKey} className="add-flight" onAnimationEnd={event => { if (event.target === event.currentTarget) setAddedProduct(null); }} aria-live="polite">
        <div className="flight-product">{publicImage(addedProduct.image_path) ? <img src={publicImage(addedProduct.image_path) ?? ""} alt="" /> : <span>✿</span>}</div>
        <div className="flight-bag"><span className="bag-symbol">♡</span><strong>Added to your bag</strong></div>
      </div>}
      {!websiteLoaded && <span className="sr-only">Loading store details</span>}
    </main>
  );
}
