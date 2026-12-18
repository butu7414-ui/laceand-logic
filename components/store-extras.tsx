"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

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
  created_at: string;
};

type Props = { products: Product[]; contactPhone: string };

const money = (value: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value / 100);

function phoneForWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
}

function openWhatsApp(phone: string, message: string) {
  const number = phoneForWhatsApp(phone || "09138191460");
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

export default function StoreExtras({ products, contactPhone }: Props) {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("lace-logic-wishlist-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setSavedIds(parsed.filter((id): id is string => typeof id === "string"));
      }
    } catch {
      setSavedIds([]);
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem("lace-logic-wishlist-v1", JSON.stringify(savedIds));
    } catch {
      // Wishlist still works for this visit when browser storage is unavailable.
    }
  }, [savedIds, storageReady]);

  const savedProducts = useMemo(
    () => products.filter((product) => savedIds.includes(product.id)),
    [products, savedIds]
  );
  const newArrivals = useMemo(
    () => [...products].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 4),
    [products]
  );
  const unavailable = products.filter((product) => !product.is_in_stock);

  function toggleSaved(id: string) {
    setSavedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function sendReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reviewName.trim().length < 2 || reviewText.trim().length < 5) return;
    openWhatsApp(
      contactPhone,
      `Hello Lace&Logic! I'd like to share a customer review.\nName: ${reviewName.trim()}\nRating: ${reviewRating}/5\nReview: ${reviewText.trim()}\n\nPlease let me know if you can share this on the website. Thank you!`
    );
  }

  return (
    <section className="retention-section" aria-label="More ways to enjoy Lace and Logic">
      <div className="retention-inner">
        <div className="retention-heading">
          <div className="eyebrow">Keep the lovely things close</div>
          <h2>Little extras, just for you.</h2>
          <p>Save favourites, catch new arrivals and stay in touch when something sells out.</p>
        </div>

        <div className="retention-block">
          <div className="retention-block-head">
            <div><div className="eyebrow">Fresh finds</div><h3>New arrivals</h3></div>
            <span className="retention-count">{newArrivals.length} picks</span>
          </div>
          {newArrivals.length ? (
            <div className="retention-products">
              {newArrivals.map((product) => (
                <article className="retention-product" key={product.id}>
                  <div><strong>{product.name}</strong><span>{money(product.price_kobo)}</span></div>
                  <button type="button" className="save-button" aria-pressed={savedIds.includes(product.id)} onClick={() => toggleSaved(product.id)}>
                    {savedIds.includes(product.id) ? "♥ Saved" : "♡ Save"}
                  </button>
                </article>
              ))}
            </div>
          ) : <p className="section-sub">New favourites will appear here soon.</p>}
        </div>

        <div className="retention-block">
          <div className="retention-block-head">
            <div><div className="eyebrow">Your saved pieces</div><h3>Wishlist ({savedProducts.length})</h3></div>
          </div>
          {savedProducts.length ? (
            <div className="wishlist-list">
              {savedProducts.map((product) => (
                <div className="wishlist-item" key={product.id}>
                  <div><strong>{product.name}</strong><span>{money(product.price_kobo)} · {product.is_in_stock ? "Available" : "Currently sold out"}</span></div>
                  <button type="button" className="save-button" onClick={() => toggleSaved(product.id)}>Remove</button>
                </div>
              ))}
            </div>
          ) : <p className="section-sub">Tap Save on a new arrival to keep it here. Your wishlist stays on this device.</p>}
        </div>

        {unavailable.length > 0 && (
          <div className="retention-block">
            <div className="eyebrow">Missed out?</div><h3>Restock requests</h3>
            <p className="section-sub">Ask us on WhatsApp to let you know when these pieces return. We’ll contact you manually.</p>
            <div className="wishlist-list">
              {unavailable.map((product) => (
                <div className="wishlist-item" key={product.id}>
                  <strong>{product.name}</strong>
                  <button type="button" className="save-button" onClick={() => openWhatsApp(contactPhone, `Hello Lace&Logic! Please let me know when ${product.name} is back in stock.`)}>
                    Request alert
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="retention-bottom-grid">
          <div className="retention-help">
            <div className="eyebrow">Need a hand?</div><h3>Quick WhatsApp help</h3>
            <p>Ask about sizing, product details, delivery around Ikorodu or an existing order.</p>
            <button type="button" className="btn" onClick={() => openWhatsApp(contactPhone, "Hello Lace&Logic! I have a question about your products or an order.")}>Chat with us on WhatsApp</button>
          </div>
          <form className="retention-review" onSubmit={sendReview}>
            <div className="eyebrow">Your thoughts matter</div><h3>Share a customer review</h3>
            <input className="field" required minLength={2} maxLength={80} placeholder="Your name" value={reviewName} onChange={(event) => setReviewName(event.target.value)} />
            <select className="field" value={reviewRating} onChange={(event) => setReviewRating(event.target.value)} aria-label="Your rating">
              <option value="5">★★★★★ · Loved it</option><option value="4">★★★★☆ · Really nice</option><option value="3">★★★☆☆ · It's okay</option><option value="2">★★☆☆☆ · Could be better</option><option value="1">★☆☆☆☆ · Not for me</option>
            </select>
            <textarea className="field" required minLength={5} maxLength={1000} rows={3} placeholder="Tell us what you think..." value={reviewText} onChange={(event) => setReviewText(event.target.value)} />
            <button className="btn btn-light" type="submit">Send review on WhatsApp</button>
            <small>Your review opens as a WhatsApp message. Nothing is posted publicly automatically.</small>
          </form>
        </div>
      </div>
    </section>
  );
}
