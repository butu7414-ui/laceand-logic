"use client";

import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="error-page">
      <div className="error-card">
        <div className="error-flower" aria-hidden="true">✿</div>
        <p className="eyebrow">Connection check</p>
        <h1>You’re offline right now.</h1>
        <p>Your internet connection seems to have dropped. Reconnect and try again to browse the collection or send an order.</p>
        <div className="error-actions">
          <button className="btn" onClick={() => window.location.reload()}>Try again</button>
          <Link className="btn btn-light" href="/">Back to shop</Link>
        </div>
        <small>Lace&Logic · Made for the little things.</small>
      </div>
    </main>
  );
}
