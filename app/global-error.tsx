"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Global application error:", error); }, [error]);
  return <html lang="en"><body style={{ margin: 0, background: "#fffaf7", color: "#33252b", fontFamily: "Arial,sans-serif" }}><main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}><section style={{ maxWidth: 480, padding: 36, borderRadius: 24, background: "white", textAlign: "center", border: "1px solid #f0e5e8" }}><div style={{ fontSize: 56, color: "#d98da8" }}>✿</div><p style={{ letterSpacing: ".18em", color: "#a46f83", fontSize: 11 }}>LACE&LOGIC</p><h1 style={{ fontFamily: "Georgia,serif", fontSize: 36 }}>We hit an unexpected snag.</h1><p>Refresh this part of the store and try again. Your account and order details have not been changed by this error.</p><button onClick={() => reset()} style={{ border: 0, borderRadius: 30, padding: "13px 22px", background: "#33252b", color: "white", cursor: "pointer" }}>Try again</button><p style={{ fontSize: 11, color: "#806f77" }}>Error reference: {error.digest || "STORE-ERROR"}</p></section></main></body></html>;
}
