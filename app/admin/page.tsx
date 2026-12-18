"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "kfroshdev@gmail.com";
type Product = {
  id: string; name: string; slug: string; description: string; price_kobo: number;
  category: string; image_path: string | null; is_published: boolean; is_in_stock: boolean;
};
type StoreSettings = {
  id: number; hero_image_path: string | null; background_image_path: string | null;
  offer_title: string; offer_description: string; offer_code: string; offer_active: boolean;
  contact_phone: string; contact_email: string; delivery_area: string;
  location_address: string; location_landmark: string;
};
type ContactMessage = {
  id: string; name: string; email: string; phone: string; subject: string;
  message: string; status: "new" | "handled"; created_at: string;
};
const defaultSettings: StoreSettings = {
  id: 1, hero_image_path: null, background_image_path: null, offer_title: "",
  offer_description: "", offer_code: "", offer_active: false, contact_phone: "09138191460",
  contact_email: "", delivery_area: "Ikorodu, Lagos", location_address: "", location_landmark: ""
};
const naira = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imageUrl = (path: string | null) => path && supabase ? supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl : null;

async function uploadImageWithProgress(file: File, path: string, onProgress: (value: number) => void): Promise<void> {
  if (!supabase) throw new Error("STORE_NOT_CONNECTED");
  const { data, error } = await supabase.auth.refreshSession();
  if (error) throw new Error("ADMIN_SESSION_EXPIRED");
  const session = data.session;
  if (!session) throw new Error("ADMIN_SESSION_EXPIRED");
  if (session.user.app_metadata?.role !== "admin") throw new Error("ADMIN_ROLE_REFRESH_REQUIRED");
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!projectUrl || !publishableKey) throw new Error("STORE_NOT_CONNECTED");
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", projectUrl + "/storage/v1/object/product-images/" + safePath);
    request.setRequestHeader("apikey", publishableKey);
    request.setRequestHeader("Authorization", "Bearer " + session.access_token);
    request.setRequestHeader("Content-Type", file.type);
    request.setRequestHeader("x-upsert", "false");
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100))); };
    request.onerror = () => reject(new Error("NETWORK_ERROR"));
    request.onabort = () => reject(new Error("UPLOAD_CANCELLED"));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) { onProgress(100); resolve(); return; }
      let code = "";
      try { const body = JSON.parse(request.responseText) as { error?: string; message?: string; statusCode?: string }; code = body.error || body.message || body.statusCode || ""; } catch { /* Ignore unreadable server response. */ }
      reject(new Error("STORAGE_" + request.status + "_" + code));
    };
    request.send(file);
  });
}

function uploadMessage(reason: unknown): string {
  const detail = reason instanceof Error ? reason.message : "";
  if (detail.includes("ADMIN_SESSION_EXPIRED") || detail.includes("ADMIN_ROLE_REFRESH_REQUIRED")) return "Your admin session needs a quick refresh. Sign out, sign in again, then upload your photo.";
  if (detail.includes("NETWORK_ERROR")) return "Your internet connection interrupted the upload. Your product details are safe. Please try again.";
  if (detail.includes("STORAGE_403")) return "Your admin account is signed in, but photo storage did not approve this upload. Sign out and sign in again. If it repeats, contact support.";
  if (detail.includes("STORAGE_413") || detail.includes("Payload too large")) return "That photo is too large. Please choose an image under 5 MB.";
  if (detail.includes("STORAGE_415") || detail.includes("mime type")) return "That image format is not supported. Please use JPG, PNG or WebP.";
  if (detail.includes("STORAGE_404") || detail.includes("Bucket not found")) return "The photo library is temporarily unavailable. Please try again in a moment.";
  if (detail.includes("STORE_NOT_CONNECTED")) return "The store connection is unavailable right now. Please refresh the page and try again.";
  return "We couldn’t finish uploading that photo. Your existing products and images have not been removed. Please try again.";
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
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
  const [busyLabel, setBusyLabel] = useState("Working on it...");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    if (queryError) setError("Could not load products. Check your connection and try again.");
    else setProducts((data ?? []) as Product[]);
  }, []);
  const loadSettings = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
    if (queryError) { setError("Store settings could not be loaded. Refresh and try again."); return; }
    if (data) setSettings(data as StoreSettings);
  }, []);
  const loadMessages = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100);
    if (queryError) setError("Contact messages could not be loaded.");
    else setMessages((data ?? []) as ContactMessage[]);
  }, []);
  const checkAdmin = useCallback(async () => {
    if (!supabase) { setChecking(false); return; }
    const { data } = await supabase.auth.getUser();
    const isAdmin = data.user?.app_metadata?.role === "admin";
    setSignedIn(isAdmin);
    if (isAdmin) await Promise.all([loadProducts(), loadSettings(), loadMessages()]);
    setChecking(false);
  }, [loadProducts, loadSettings, loadMessages]);
  useEffect(() => { void checkAdmin(); }, [checkAdmin]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setBusyLabel("Signing you in..."); setUploadProgress(null); setMessage(""); setError("");
    if (!supabase) { setMessage("Store login is not connected. Please try again later."); setBusy(false); return; }
    const { error: authError } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
    if (authError) setMessage("Password not accepted. Check it and try again.");
    else {
      const { data } = await supabase.auth.getUser();
      if (data.user?.app_metadata?.role !== "admin") {
        await supabase.auth.signOut();
        setMessage("This account does not have store admin access. Contact the project owner.");
      } else {
        setSignedIn(true);
        await Promise.all([loadProducts(), loadSettings(), loadMessages()]);
      }
    }
    setBusy(false);
  }
  function resetProductForm() {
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
    event.preventDefault(); setMessage(""); setError("");
    if (!supabase) return;
    const amount = Number(price);
    if (!name.trim() || name.trim().length < 2 || !Number.isFinite(amount) || amount < 0 || amount > 100000000) {
      setError("Enter a product name and a valid price in Naira."); return;
    }
    setBusy(true); setBusyLabel(photo ? "Uploading product photo..." : "Saving product..."); setUploadProgress(photo ? 0 : null);
    let imagePath = currentImage;
    if (photo) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
        setError("Choose a JPG, PNG or WebP image under 5 MB."); setBusy(false); return;
      }
      const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
      const path = `products/${crypto.randomUUID()}.${extension}`;
      try {
        await uploadImageWithProgress(photo, path, setUploadProgress);
        imagePath = path;
        setBusyLabel("Saving product details..."); setUploadProgress(null);
      } catch (uploadError) {
        setError(uploadMessage(uploadError)); setBusy(false); setUploadProgress(null); return;
      }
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
    if (result.error) setError("Product could not be saved. Check the fields and try again.");
    else { setMessage(editingId ? "Product updated successfully." : "Product added successfully."); resetProductForm(); await loadProducts(); }
    setBusy(false);
  }
  async function deleteProduct(product: Product) {
    if (!supabase || !window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    setBusy(true); setBusyLabel("Removing product..."); setUploadProgress(null); setError("");
    const { error: deleteError } = await supabase.from("products").delete().eq("id", product.id);
    if (deleteError) setError("Product could not be deleted. Try again.");
    else { setMessage("Product deleted."); await loadProducts(); }
    setBusy(false);
  }
  async function uploadSiteImage(kind: "hero_image_path" | "background_image_path", file?: File) {
    if (!supabase || !file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Choose a JPG, PNG or WebP image under 5 MB."); return;
    }
    setBusy(true); setBusyLabel("Uploading website image..."); setUploadProgress(0); setError(""); setMessage("");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = "site/" + kind + "-" + crypto.randomUUID() + "." + extension;
    try {
      await uploadImageWithProgress(file, path, setUploadProgress);
      setBusyLabel("Saving website image..."); setUploadProgress(null);
      const next = { ...settings, [kind]: path, updated_at: new Date().toISOString() };
      const { error: saveError } = await supabase.from("store_settings").upsert(next);
      if (saveError) setError("The photo uploaded, but we couldn’t apply it to the website yet. Press Save website settings to finish.");
      else { setSettings(next); setMessage("Your website photo is updated."); }
    } catch (uploadError) { setError(uploadMessage(uploadError)); }
    setBusy(false); setUploadProgress(null);
  }
  async function saveSettings(event: FormEvent) {
    event.preventDefault(); if (!supabase) return;
    setBusy(true); setBusyLabel("Saving website settings..."); setUploadProgress(null); setError(""); setMessage("");
    const { error: saveError } = await supabase.from("store_settings").upsert({ ...settings, updated_at: new Date().toISOString() });
    if (saveError) setError("Settings could not be saved. Check your connection and try again.");
    else setMessage("Website settings saved.");
    setBusy(false);
  }
  async function markHandled(item: ContactMessage) {
    if (!supabase) return;
    setBusy(true); setBusyLabel("Updating customer message..."); setUploadProgress(null);
    const { error: updateError } = await supabase.from("contact_messages").update({ status: "handled" }).eq("id", item.id);
    if (updateError) setError("We couldn’t update that message just now. Please try again.");
    else await loadMessages();
    setBusy(false);
  }
  async function signOut() {
    if (!supabase) return;
    setBusy(true); setBusyLabel("Signing out...");
    await supabase.auth.signOut(); setSignedIn(false); setProducts([]); setMessages([]); setBusy(false);
  }

  if (checking) return <main className="admin-wrap"><div className="admin-card"><span className="mini-spinner" /> Checking your secure admin access...</div></main>;
  if (!hasSupabaseConfig) return <main className="admin-wrap"><div className="admin-card"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><h1>Admin setup</h1><p>Store connection is not configured.</p></div></main>;
  if (!signedIn) return <main className="admin-wrap"><div className="admin-card login-card">
    <Link className="brand" href="/">Lace<span>&</span>Logic</Link><div className="eyebrow" style={{ marginTop: 28 }}>The little store studio</div>
    <h1 style={{ fontFamily: "'Playfair Display',serif" }}>Welcome back.</h1>
    <p className="section-sub">Sign in to manage your shop, offers and customer messages.</p>
    <form className="checkout-form" onSubmit={signIn}>
      <label className="field-label">Admin account</label>
      <div className="field fixed-email" aria-label="Admin email">{ADMIN_EMAIL}</div>
      <label className="field-label" htmlFor="admin-password">Password</label>
      <input id="admin-password" className="field" type="password" autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} />
      {message && <p className="form-error" role="alert">{message}</p>}
      <button className="btn" disabled={busy}>{busy ? <><span className="mini-spinner" /> Signing in...</> : "Sign in to admin"}</button>
    </form>
    <p className="note">Your account is protected by Supabase authentication. The email is already filled in for you.</p>
    <Link className="note" href="/">← Back to shop</Link>
  </div></main>;

  return <main className="admin-wrap">
    {busy && <div className="task-overlay" role="status" aria-live="polite"><div className="task-card"><div className="progress-ring" style={uploadProgress === null ? undefined : { background: "conic-gradient(var(--pink-dark) " + (uploadProgress * 3.6) + "deg, #f1e3e8 0deg)" }}><span>{uploadProgress === null ? <span className="ring-spinner" /> : uploadProgress + "%"}</span></div><strong>{busyLabel}</strong><small>{uploadProgress === null ? "Please wait while we finish this safely." : "Keep this page open until the upload is complete."}</small></div></div>}
    <div className="nav admin-nav"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><div className="admin-nav-links"><a href="#products">Products</a><a href="#website">Website</a><a href="#messages">Messages</a></div><button className="btn btn-light" onClick={signOut} disabled={busy}>Sign out</button></div>
    <div className="admin-welcome"><div><div className="eyebrow">Your store, your rules</div><h1>Store dashboard</h1><p>Manage products, homepage visuals, offers, delivery information and customer enquiries.</p></div><div className="dashboard-stats"><span><strong>{products.length}</strong> products</span><span><strong>{messages.filter(item => item.status === "new").length}</strong> new messages</span></div></div>
    {(error || message) && <div className={error ? "admin-alert error" : "admin-alert success"} role={error ? "alert" : "status"}>{error || message}<button type="button" onClick={() => { setError(""); setMessage(""); }} aria-label="Dismiss message">×</button></div>}

    <section className="admin-card" id="products">
      <div className="eyebrow">Catalogue manager</div><h2>{editingId ? "Edit product" : "Add a product"}</h2>
      <p className="section-sub">Upload a product photo, enter the price in Naira and choose whether it appears in the shop.</p>
      <form onSubmit={saveProduct}>
        <div className="admin-grid">
          <input className="field" required minLength={2} maxLength={120} placeholder="Product name" value={name} onChange={e => setName(e.target.value)} />
          <input className="field" required type="number" min="0" max="100000000" step="1" placeholder="Price in Naira (e.g. 3500)" value={price} onChange={e => setPrice(e.target.value)} />
          <input className="field" maxLength={80} placeholder="Category (e.g. Jewellery)" value={category} onChange={e => setCategory(e.target.value)} />
          <input className="field" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e: ChangeEvent<HTMLInputElement>) => setPhoto(e.target.files?.[0] ?? null)} />
          <textarea className="field" style={{ gridColumn: "1 / -1", minHeight: 90 }} maxLength={2000} placeholder="Short description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        <div className="admin-checks"><label><input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} /> Publish on storefront</label><label><input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} /> In stock</label></div>
        {currentImage && <p className="note">Current image: {currentImage}</p>}
        <div className="admin-actions"><button className="btn" disabled={busy}>{busy ? "Saving..." : editingId ? "Save changes" : "Add product"}</button>{editingId && <button type="button" className="btn btn-light" onClick={resetProductForm}>Cancel edit</button>}</div>
      </form>
      <div className="admin-products">
        {products.length === 0 ? <p className="section-sub">No products yet. Add your first one above.</p> : products.map(product => {
          const url = imageUrl(product.image_path);
          return <div className="admin-product" key={product.id}>
            {url ? <Image src={url} alt="" width={58} height={58} /> : <div className="admin-thumb-placeholder">✿</div>}
            <div className="admin-product-info"><strong>{product.name}</strong><small>{naira(product.price_kobo)} · {product.category}</small></div>
            <span className="status">{product.is_published ? "Published" : "Draft"} · {product.is_in_stock ? "In stock" : "Out"}</span>
            <button className="btn btn-light" onClick={() => editProduct(product)} disabled={busy}>Edit</button><button className="btn btn-light" onClick={() => void deleteProduct(product)} disabled={busy}>Delete</button>
          </div>;
        })}
      </div>
    </section>

    <section className="admin-card" id="website">
      <div className="eyebrow">Homepage and store details</div><h2>Make the website yours</h2>
      <p className="section-sub">Add your own photos, promotion and delivery information. Images must be JPG, PNG or WebP under 5 MB.</p>
      <div className="admin-media-grid">
        <div className="media-control"><strong>Homepage hero image</strong>{imageUrl(settings.hero_image_path) && <Image src={imageUrl(settings.hero_image_path)!} alt="Current hero" width={420} height={220} className="media-preview" />}<input className="field" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void uploadSiteImage("hero_image_path", file); e.currentTarget.value = ""; }} /></div>
        <div className="media-control"><strong>Website background image</strong>{imageUrl(settings.background_image_path) && <Image src={imageUrl(settings.background_image_path)!} alt="Current background" width={420} height={220} className="media-preview" />}<input className="field" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void uploadSiteImage("background_image_path", file); e.currentTarget.value = ""; }} /></div>
      </div>
      <form onSubmit={saveSettings}>
        <h3>Special offer</h3><div className="admin-grid">
          <input className="field" maxLength={100} placeholder="Offer headline (e.g. A little treat for you)" value={settings.offer_title} onChange={e => setSettings(s => ({ ...s, offer_title: e.target.value }))} />
          <input className="field" maxLength={80} placeholder="Offer code (optional)" value={settings.offer_code} onChange={e => setSettings(s => ({ ...s, offer_code: e.target.value }))} />
          <textarea className="field" style={{ gridColumn: "1 / -1", minHeight: 80 }} maxLength={400} placeholder="Offer details (e.g. 10% off selected accessories this weekend)" value={settings.offer_description} onChange={e => setSettings(s => ({ ...s, offer_description: e.target.value }))} />
        </div>
        <label className="admin-toggle"><input type="checkbox" checked={settings.offer_active} onChange={e => setSettings(s => ({ ...s, offer_active: e.target.checked }))} /> Show this special offer on the website</label>
        <h3>Contact and delivery location</h3><div className="admin-grid">
          <input className="field" maxLength={30} placeholder="WhatsApp / phone number" value={settings.contact_phone} onChange={e => setSettings(s => ({ ...s, contact_phone: e.target.value }))} />
          <input className="field" type="email" maxLength={254} placeholder="Contact email (optional)" value={settings.contact_email} onChange={e => setSettings(s => ({ ...s, contact_email: e.target.value }))} />
          <input className="field" required maxLength={100} placeholder="Delivery area (e.g. Ikorodu, Lagos)" value={settings.delivery_area} onChange={e => setSettings(s => ({ ...s, delivery_area: e.target.value }))} />
          <input className="field" maxLength={180} placeholder="Store address / pickup address (optional)" value={settings.location_address} onChange={e => setSettings(s => ({ ...s, location_address: e.target.value }))} />
          <input className="field" maxLength={150} placeholder="Nearby landmark (optional)" value={settings.location_landmark} onChange={e => setSettings(s => ({ ...s, location_landmark: e.target.value }))} />
        </div>
        <div className="admin-actions"><button className="btn" disabled={busy}>{busy ? "Saving..." : "Save website settings"}</button></div>
      </form>
    </section>

    <section className="admin-card" id="messages">
      <div className="eyebrow">Customer care</div><h2>Contact form messages ({messages.length})</h2><p className="section-sub">Messages sent by customers through the storefront appear here.</p>
      {messages.length === 0 ? <p className="empty">No customer messages yet.</p> : <div className="inbox-list">{messages.map(item => <article className="inbox-item" key={item.id}>
        <div className="inbox-top"><div><strong>{item.name}</strong><span>{item.email}{item.phone ? ` · ${item.phone}` : ""}</span></div><span className={item.status === "new" ? "status status-new" : "status"}>{item.status}</span></div>
        <strong>{item.subject}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString("en-NG")}</small>
        {item.status === "new" && <button className="btn btn-light" onClick={() => void markHandled(item)} disabled={busy}>Mark as handled</button>}
      </article>)}</div>}
    </section>
    <p className="note admin-footnote">Tip: use compressed photos for faster loading on mobile data. The storefront remains usable when a customer has a slow connection.</p>
  </main>;
}
