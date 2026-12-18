# Lace&Logic

A lightweight Next.js storefront for Lace&Logic, an accessories and beauty-finds shop delivering within Ikorodu, Lagos.

## Features

- Public catalogue reads published, in-stock products from Supabase.
- Shopping bag with quantity controls and Naira totals.
- WhatsApp checkout with customer name, Ikorodu area and landmark.
- Admin sign-in through Supabase Auth.
- Admin product create, edit, publish/unpublish, stock toggle and delete.
- Product image uploads to Supabase Storage.

## Local setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key.
4. Run `npm run dev`.

## Supabase requirements

The project uses the `products` table with row-level security. Public users can read published products. Admin users need `app_metadata.role = "admin"` and the database policies check that trusted claim.

Create a public Storage bucket named `product-images`. Set up object policies so everyone can read images and only authenticated users with the admin app_metadata role can upload, update and delete them. Do not put a service-role key in this repository or in browser environment variables.

Create the admin user in Supabase Auth, then set the trusted app metadata role to `admin` using the Supabase dashboard or a secure server-side admin process. Do not use user-editable user metadata for authorization.

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Only public/publishable Supabase credentials belong in these browser-exposed variables.

## Store rules

- Delivery is limited to Ikorodu.
- Checkout is sent to WhatsApp; no card payment is collected by this app.
- Admin enters real product prices. No prices are hardcoded in the catalogue.