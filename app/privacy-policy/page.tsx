import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | Lace&Logic",
  description: "How Lace&Logic handles information shared through our website and customer enquiries."
};

export default function PrivacyPolicyPage() {
  return (
    <main className="site-shell">
      <div className="announcement">LACE&LOGIC • YOUR PRIVACY MATTERS</div>
      <nav className="nav">
        <Link className="brand" href="/">Lace<span>&</span>Logic</Link>
        <div className="nav-actions"><Link className="btn btn-light" href="/">Back to shop</Link></div>
      </nav>
      <article className="section privacy-page">
        <div className="eyebrow">Last updated: 18 December 2026</div>
        <h1 className="gallery-title">Privacy policy</h1>
        <p className="section-sub">This policy explains what information Lace&Logic receives when you use our website and how we use it.</p>
        <h2>1. Information you share</h2>
        <p>When you send us a message through the website, we may receive your name, email address, phone number, enquiry subject and message. If you place an order through WhatsApp, the name, delivery area, landmark and order details you send are handled through WhatsApp.</p>
        <h2>2. How we use your information</h2>
        <p>We use information you choose to share to reply to enquiries, answer product questions, discuss orders, confirm delivery arrangements and operate the store.</p>
        <h2>3. Wishlist, reviews and restock requests</h2>
        <p>Your wishlist is saved in local browser storage on the device you use and is not synced between devices. If you request a restock alert or send a customer review, the details you include are opened in a WhatsApp message to the store. Restock requests are handled manually and do not guarantee availability. Reviews are not published automatically.</p>
        <h2>4. Storage and service providers</h2>
        <p>Website enquiry messages and store information are stored using Supabase, our database and hosting service provider. WhatsApp messages are handled by WhatsApp under its own terms and privacy policy. We do not ask customers to send payment card details through this website.</p>
        <h2>5. Sharing and security</h2>
        <p>We do not sell customer contact details. Information may be processed by the service providers needed to operate the website and respond to you. We use account access controls and reasonable safeguards, but no internet service can promise absolute security.</p>
        <h2>6. How long we keep information</h2>
        <p>We keep enquiry information for as long as reasonably needed to respond, provide customer support, maintain store records or meet applicable legal requirements. We may remove information when it is no longer needed.</p>
        <h2>7. Your choices</h2>
        <p>You can choose not to submit the contact form. You can ask us to correct or delete information you previously sent, subject to records we are required or reasonably need to retain.</p>
        <h2>8. Children</h2>
        <p>Our website is intended for people who can make their own shopping decisions or who have permission from a parent or guardian. Please do not submit another person&apos;s personal information without permission.</p>
        <h2>9. Changes and contact</h2>
        <p>We may update this policy when our website or practices change. For a privacy question or request, contact Lace&Logic through the <Link href="/#contact">website contact section</Link> or WhatsApp on 09138191460.</p>
      </article>
      <footer className="footer"><Link className="brand" href="/">Lace<span>&</span>Logic</Link><span>Made for the little things. © {new Date().getFullYear()}</span><Link href="/gallery">Gallery</Link></footer>
    </main>
  );
}
