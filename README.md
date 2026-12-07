# FRIEND FRIES (Next.js + MongoDB + Cloudinary)

## Setup
1. `npm install`
2. `.env.example` ko copy kar ke `.env.local` banayen aur values bharen:
   - `MONGODB_URI`: MongoDB Atlas > Connect > Drivers se connection string (aakhir mein database name likhen, e.g. `/friendfries`)
   - `CLOUDINARY_*`: Cloudinary Dashboard se cloud name, API key, API secret
   - `ADMIN_USER` / `ADMIN_PASS`: admin login (apna password rakhen)
   - `AUTH_SECRET`: koi bhi lamba random text
3. `npm run dev` then `http://localhost:3000` (site) aur `http://localhost:3000/admin` (dashboard)

Pehli dafa site khulne par starter menu (categories, products, settings, homepage) khud MongoDB mein save ho jata hai.

## Kya kahan save hota hai
- Products, categories, orders, QR scans, settings, homepage: MongoDB
- Images: admin mein "Upload image" dabayen, file Cloudinary par jati hai aur uska link MongoDB mein save hota hai
- Cart: customer ke browser mein (localStorage), order place hone par MongoDB mein jata hai

## Deploy (Vercel)
Project push kar ke Vercel par import karen aur wahi 6 environment variables wahan add karen.
MongoDB Atlas > Network Access mein Vercel ke liye `0.0.0.0/0` allow karna hoga.
