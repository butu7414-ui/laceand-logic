"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Admin dashboard error:", error); }, [error]);
  return <main className="error-page"><div className="error-card"><div className="error-flower">✿</div><p className="eyebrow">Admin dashboard</p><h1>That action didn’t finish.</h1><p>Your store data has not been intentionally changed. Check your connection and try the action again.</p><div className="error-actions"><button className="btn" onClick={() => reset()}>Retry dashboard</button><Link className="btn btn-light" href="/">View storefront</Link></div><small>Error reference: {error.digest || "ADMIN-ERROR"}</small></div></main>;
}
