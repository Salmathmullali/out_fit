# Kaira product manager setup

This project remains a static HTML/CSS/JavaScript site. Supabase provides its hosted PostgreSQL database, owner authentication, and product image storage. No service-role key is used by the browser.

## 1. Configure Supabase

1. Create a Supabase project.
2. In **Authentication → Providers**, keep email/password sign-in enabled and disable public sign-ups.
3. Open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
4. In **Project Settings → API**, copy the Project URL and anon/publishable key into [`admin/js/config.js`](admin/js/config.js). These are the public client credentials protected by the SQL Row Level Security policies. Never put the service-role key in this website.
5. Create the owner under **Authentication → Users** (do not enable self-registration). Copy that user's UUID and run the final commented `insert into public.admin_users ...` statement from the SQL file with the UUID substituted.
6. Sign in at `/admin/login.html`.

The SQL creates `products`, an `admin_users` allowlist, RLS policies, and public-read/owner-write `product-images` and `gallery-images` Storage buckets. Public product queries return published rows only; authenticated owner operations can manage drafts and published rows. Gallery image rows and Storage uploads/deletions require the owner role. Public image reads are enabled so images load without exposing upload or delete access. If Supabase is already set up, rerun the updated `supabase/schema.sql` in the SQL editor to create the gallery table, bucket, and policies; the script is safe to rerun.

## 2. Run locally

Serve the project root over HTTP (browser modules and Supabase calls should not be tested from a `file://` URL). For example, with Python installed, open a terminal in this folder and run:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000/` for the public site or `http://localhost:8000/admin/login.html` for the owner dashboard. Add `localhost` to Supabase **Authentication → URL Configuration → Redirect URLs** if your project's auth settings require it.

## Product entry

Prices have a required currency selector (GBP, USD, or EUR); no product price or Amazon URL is prefilled. The main image is required. Supported image types are JPEG, PNG, WebP, and GIF, up to 5 MB each. A product can have up to eight additional images. The Amazon field accepts HTTPS Amazon URLs. Keep product facts and affiliate URLs accurate when entering them.

## Notes

- The homepage's New Arrivals section shows the latest published products. Best Selling Items and Featured Products show published products explicitly marked for those sections in the admin form. The sections keep Kaira's existing card styles and Swiper behavior.
- A product detail page uses `product.html?slug=...` and displays its saved affiliate link.
- Manage fashion gallery images at `/admin/gallery.html`. Each upload is stored in the public `gallery-images` bucket and its title, permanent Storage URL, UUID, and display order are saved in `gallery_images`. Move images with the up/down arrows; the About page follows that order. Each row's **Copy image link** copies a stable `/gallery-image.html?id=...` page URL, and **Open** previews that individual image.
- The Supabase project and owner account are not configured in this workspace. The web app cannot authenticate or persist products until you complete setup above.
- Rotate the owner password through Supabase Auth if it is ever exposed. Do not commit private credentials.
