import Link from "next/link";

export default function NotFound() {
  return <main className="error-page"><div className="error-card"><div className="error-flower">✿</div><p className="eyebrow">A little detour</p><h1>We can’t find that page.</h1><p>The page may have moved, or the link may be incorrect. Your shopping bag is still waiting.</p><div className="error-actions"><Link className="btn" href="/">Back to the shop</Link><Link className="btn btn-light" href="/#contact">Contact us</Link></div><small>Lace&Logic · Made for the little things.</small></div></main>;
}
