# 🚀 Just Desserts - Vercel Deployment Guide

## **DEPLOYMENT STEPS (Copy & Paste)**

### **1. Initialize Git Repo**
```bash
cd /Users/mano/just-desserts-website
git init
git config user.name "Your Name"
git config user.email "your-email@gmail.com"
git add .
git commit -m "Initial commit: Just Desserts ordering system"
```

### **2. Create GitHub Repo**
1. Go to **https://github.com/new**
2. Name it: `just-desserts-website`
3. Click **"Create repository"**
4. Copy the HTTPS URL

### **3. Connect & Push to GitHub**
```bash
git remote add origin https://github.com/YOUR_USERNAME/just-desserts-website.git
git branch -M main
git push -u origin main
```

### **4. Deploy to Vercel**
1. Go to **https://vercel.com**
2. Sign in with GitHub
3. Click **"New Project"**
4. Select repo: `just-desserts-website`
5. Click **"Deploy"**
6. Wait for green ✓ checkmark (~2 min)

---

## **🔗 YOUR LIVE URLS**

After deployment, you'll get:
```
🏠 Home:          https://just-desserts-website.vercel.app
🛍️  Order Menu:     https://just-desserts-website.vercel.app/order.html
💳 Checkout:       https://just-desserts-website.vercel.app/checkout.html
🚚 Track Order:    https://just-desserts-website.vercel.app/order-tracking.html?id=123456
📊 Admin Panel:    https://just-desserts-website.vercel.app/admin-dashboard.html
📈 Reports:        https://just-desserts-website.vercel.app/reports.html
```

---

## **🔌 Connect Backend**

### **Update TastyIgniter CORS** (`/Users/mano/TastyIgniter/config/cors.php`)

```php
'allowed_origins' => [
    'https://just-desserts-website.vercel.app',  // ← Your Vercel URL
    'http://localhost:8000',                      // ← Local testing
    'http://localhost:3000',
],
```

### **Update API URLs in HTML Files**

Find & replace in all `.html` files:
- Find: `http://localhost:8000`
- Replace: `https://YOUR_BACKEND_DOMAIN.com` (if hosting backend elsewhere)
- OR keep as `http://localhost:8000` if testing locally

---

## **🧪 Test After Deployment**

| Feature | URL | Expected Result |
|---------|-----|-----------------|
| Menu loads | `/order.html` | All 127 items visible |
| Customize item | Click any item | Modal opens with options |
| Add to cart | Add 2+ items | Total price updates |
| Checkout form | `/checkout.html` | Customer fields show |
| Postcode check | Enter "DA1" | ✓ Area validated |
| Order tracking | `/order-tracking.html?id=123` | Status timeline appears |
| Admin dashboard | `/admin-dashboard.html` | Orders list loads |
| Reports | `/reports.html` | Metrics display |

---

## **🚨 Troubleshooting**

**Issue:** "Cannot connect to backend"
- Solution: Ensure TastyIgniter is running: `php artisan serve --host=0.0.0.0 --port=8000`
- Update CORS in `config/cors.php`
- Check browser console (F12) for errors

**Issue:** Orders not saving
- Check Network tab (F12) → POST /api/orders
- Verify response status is 200
- Check TastyIgniter logs: `tail -f storage/logs/laravel.log`

**Issue:** Postcode validation fails
- Ensure backend API is reachable
- Check that localStorage has fallback data

---

## **📝 Production Checklist**

Before going live:
- [ ] Backend running on production server
- [ ] CORS configured for your domain
- [ ] Stripe live keys (not test keys)
- [ ] Email notifications configured
- [ ] SSL certificate enabled (Vercel does this automatically)
- [ ] Admin dashboard password protected
- [ ] Database backups configured

---

## **🎯 Quick Links**

- **Vercel Dashboard:** https://vercel.com/dashboard
- **GitHub Repo:** https://github.com/YOUR_USERNAME/just-desserts-website
- **TastyIgniter Admin:** http://localhost:8000/admin
- **Database:** `mysql -u root tastyigniter`

---

**You're all set! Deploy now →** Run Step 1-4 above 🚀
