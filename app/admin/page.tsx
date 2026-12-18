"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";

type Product = {
  id: string; name: string; slug: string; description: string; price_kobo: number;
  category: string; image_path: string | null; is_published: boolean; is_in_stock: boolean;
};
const naira = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Accessories");
  const [published, setPublished] = useState(false);
  const [inStock, setInStock] = useState(true);
  const [photo, setPhoto] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadProducts = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    if (error) setMessage(error.message);
    else setProducts((data ?? []) as Product[]);
  }, []);
  const checkAdmin = useCallback(async () => {
    if (!supabase) { setChecking(false); return; }
    const { data } = await supabase.auth.getUser();
    const isAdmin = data.user?.app_metadata?.role === "admin";
    setSignedIn(isAdmin);
    if (isAdmin) await loadProducts();
    setChecking(false);
  }, [loadProducts]);
  useEffect(() => { void checkAdmin(); }, [checkAdmin]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    if (!supabase) { setMessage("Supabase is not configured yet."); setBusy(false); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    else {
      const { data } = await supabase.auth.getUser();
      if (data.user?.app_metadata?.role !== "admin") {
        await supabase.auth.signOut();
        setMessage("This account does not have store admin access. Ask the project owner to grant the admin role.");
      } else { setSignedIn(true); await loadProducts(); }
    }
    setBusy(false);
  }
  function resetForm() {
    setEditingId(null); setName(""); setDescription(""); setPrice(""); setCategory("Accessories");
    setPublished(false); setInStock(true); setPhoto(null); setCurrentImage(null);
  }
  function editProduct(product: Product) {
    setEditingId(product.id); setName(product.name); setDescription(product.description);
    setPrice(String(product.price_kobo / 100)); setCategory(product.category);
    setPublished(product.is_published); setInStock(product.is_in_stock);
    setCurrentImage(product.image_path); setPhoto(null); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function saveProduct(event: FormEvent) {
    event.preventDefault(); setMessage("");
    if (!supabase) return;
    const amount = Number(price);
    if (!name.trim() || name.trim().length < 2 || !Number.isFinite(amount) || amount < 0 || amount > 100000000) {
      setMessage("Enter a product name and a valid price in Naira."); return;
    }
    setBusy(true);
    let imagePath = currentImage;
    if (photo) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
        setMessage("Choose a JPG, PNG or WebP image under 5 MB."); setBusy(false); return;
      }
      const extension = photo.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("product-images").upload(path, photo, { upsert: false, contentType: photo.type });
      if (uploadError) { setMessage(`Image upload failed: ${uploadError.message}. Check that the product-images bucket and its policies are set up.`); setBusy(false); return; }
      imagePath = path;
    }
    const record = {
      name: name.trim(), slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 7)}`,
      description: description.trim(), price_kobo: Math.round(amount * 100),
      category: category.trim() || "Accessories", image_path: imagePath,
      is_published: published, is_in_stock: inStock, updated_at: new Date().toISOString()
    };
    const result = editingId
      ? await supabase.from("products").update(record).eq("id", editingId)
      : await supabase.from("products").insert(record);
    if (result.error) setMessage(result.error.message);
    else { setMessage(editingId ? "Product updated." : "Product added."); resetForm(); await loadProducts(); }
    setBusy(false);
  }
  async function deleteProduct(product: Product) {
    if (!supabase || !window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    setBusy(true);
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) setMessage(error.message);
    else { setMessage("Product deleted."); await loadProducts(); }
    setBusy(false);
  }
  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setSignedIn(false); setProducts([]);
  }

  if (checking) return <main className="admin-wrap"><div className="admin-card">Checking admin access...</div></main>;
  if (!hasSupabaseConfig) return <main className="admin-wrap"><div className="admin-card"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><h1>Admin setup</h1><p>Supabase environment variables are not configured.</p></div></main>;
  if (!signedIn) return <main className="admin-wrap"><div className="admin-card" style={{ maxWidth: 430 }}>
    <Link className="brand" href="/">Lace<span>&</span>Logic</Link><h1 style={{ fontFamily: "'Playfair Display',serif" }}>Store admin</h1>
    <p className="section-sub">Sign in with your authorised store admin account.</p>
    <form className="checkout-form" onSubmit={signIn}>
      <input className="field" type="email" autoComplete="username" required placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} />
      <input className="field" type="password" autoComplete="current-password" required placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      {message && <p className="note" role="alert">{message}</p>}
      <button className="btn" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
    </form><p className="note">Admin access is controlled by Supabase app metadata, not by a password stored in this website.</p>
    <Link className="note" href="/">← Back to shop</Link>
  </div></main>;

  return <main className="admin-wrap">
    <div className="nav" style={{ maxWidth: 940 }}><Link className="brand" href="/">Lace<span>&</span>Logic</Link><button className="btn btn-light" onClick={signOut}>Sign out</button></div>
    <section className="admin-card">
      <div className="eyebrow">Store management</div><h1 style={{ font: "600 34px 'Playfair Display',serif" }}>{editingId ? "Edit product" : "Add a product"}</h1>
      <p className="section-sub">Add product details and upload a clear photo. Prices are entered in Naira.</p>
      <form onSubmit={saveProduct}>
        <div className="admin-grid">
          <input className="field" required minLength={2} maxLength={120} placeholder="Product name" value={name} onChange={e => setName(e.target.value)} />
          <input className="field" required type="number" min="0" max="100000000" step="1" placeholder="Price in Naira (e.g. 3500)" value={price} onChange={e => setPrice(e.target.value)} />
          <input className="field" maxLength={80} placeholder="Category (e.g. Jewellery)" value={category} onChange={e => setCategory(e.target.value)} />
          <input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e: ChangeEvent<HTMLInputElement>) => setPhoto(e.target.files?.[0] ?? null)} />
          <textarea className="field" style={{ gridColumn: "1 / -1", minHeight: 90 }} maxLength={2000} placeholder="Short description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, margin: "15px 0", fontSize: 13 }}>
          <label><input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} /> Publish on storefront</label>
          <label><input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} /> In stock</label>
        </div>
        {currentImage && <p className="note">Current image: {currentImage}</p>}
        {message && <p className="note" role="status">{message}</p>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" disabled={busy}>{busy ? "Saving..." : editingId ? "Save changes" : "Add product"}</button>
          {editingId && <button type="button" className="btn btn-light" onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>
    </section>
    <section className="admin-card">
      <div className="eyebrow">Your catalogue</div><h2 style={{ font: "600 28px 'Playfair Display',serif" }}>Products ({products.length})</h2>
      <div className="admin-products">
        {products.length === 0 ? <p className="section-sub">No products yet. Add your first one above.</p> : products.map(product => {
          const url = product.image_path && supabase ? supabase.storage.from("product-images").getPublicUrl(product.image_path).data.publicUrl : null;
          return <div className="admin-product" key={product.id}>
            {url ? <Image src={url} alt="" width={58} height={58} /> : <div style={{ width: 58, height: 58, borderRadius: 10, background: "#f5e8eb", display: "grid", placeItems: "center" }}>✿</div>}
            <div className="admin-product-info"><strong>{product.name}</strong><small>{naira(product.price_kobo)} · {product.category}</small></div>
            <span className="status">{product.is_published ? "Published" : "Draft"} · {product.is_in_stock ? "In stock" : "Out"}</span>
            <button className="btn btn-light" onClick={() => editProduct(product)}>Edit</button>
            <button className="btn btn-light" onClick={() => void deleteProduct(product)} disabled={busy}>Delete</button>
          </div>;
        })}
      </div>
    </section>
    <p className="note" style={{ textAlign: "center" }}>Keep product photos under 5 MB for faster uploads on mobile data.</p>
  </main>;
}