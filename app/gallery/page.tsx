"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  description: string;
  price_kobo: number;
  category: string;
  image_path: string | null;
  is_in_stock: boolean;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value / 100);

const imageUrl = (path: string | null) =>
  path && supabase ? supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl : null;

export default function GalleryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadGallery() {
      if (!supabase) {
        setError("The gallery is temporarily unavailable. Please try again shortly.");
        setLoading(false);
        return;
      }
      const { data, error: queryError } = await supabase
        .from("products")
        .select("id,name,description,price_kobo,category,image_path,is_in_stock")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (!active) return;
      if (queryError) setError("We couldn't load the gallery. Please refresh and try again.");
      else setProducts((data ?? []) as Product[]);
      setLoading(false);
    }
    void loadGallery();
    return () => { active = false; };
  }, []);

  return (
    <main className="site-shell">
      <div className="announcement">A LITTLE SOMETHING LOVELY • LACE&LOGIC GALLERY</div>
      <nav className="nav">
        <Link className="brand" href="/">Lace<span>&</span>Logic</Link>
        <div className="nav-links"><Link href="/">Shop</Link><Link href="/privacy-policy">Privacy policy</Link></div>
        <div className="nav-actions"><Link className="btn btn-light" href="/">Back to shop</Link></div>
      </nav>
      <section className="section gallery-page">
        <div className="eyebrow">The collection, all in one place</div>
        <h1 className="gallery-title">The Lace&Logic gallery</h1>
        <p className="section-sub">Every product you publish in the admin dashboard appears here automatically. Draft products stay private until you publish them.</p>
        {loading ? <p className="empty">Loading the gallery...</p> :
          error ? <p className="form-error" role="alert">{error}</p> :
          products.length === 0 ? <p className="empty">Our gallery is getting ready. New favourites will appear here soon.</p> :
          <div className="product-grid">
            {products.map(product => {
              const url = imageUrl(product.image_path);
              return <article className="product-card" key={product.id}>
                <div className="product-image">
                  {url ? <Image src={url} alt={product.name} width={600} height={705} sizes="(max-width: 620px) 50vw, (max-width: 850px) 33vw, 25vw" /> : <span className="product-placeholder">✿</span>}
                  <span className="product-tag">{product.is_in_stock ? product.category : "Currently unavailable"}</span>
                </div>
                <div className="product-info"><div><h3>{product.name}</h3>{product.description && <p>{product.description}</p>}</div><span className="price">{money(product.price_kobo)}</span></div>
                <Link className="add-btn gallery-shop-link" href="/">View in shop</Link>
              </article>;
            })}
          </div>
        }
      </section>
      <footer className="footer"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><span>Made for the little things. © {new Date().getFullYear()}</span><Link href="/privacy-policy">Privacy policy</Link></footer>
    </main>
  );
}
