"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Storefront error:", error); }, [error]);
  return <main className="error-page"><div className="error-card"><div className="error-flower">✿</div><p className="eyebrow">A small hiccup</p><h1>Something didn't load properly.</h1><p>It may be a temporary connection issue. Try again, or head back to the shop.</p><div className="error-actions"><button className="btn" onClick={() => reset()}>Try again</button><Link className="btn btn-light" href="/">Back to shop</Link></div><small>If this keeps happening, contact us and mention code {error.digest || "STORE-ERROR"}.</small></div></main>;
}
