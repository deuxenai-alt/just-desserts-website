# 🔌 Backend Integration Setup

## Overview
The Just Desserts ordering system now integrates with **TastyIgniter backend** to store and retrieve orders persistently. All data is stored in a real database, not just localStorage.

---

## 🏗️ Architecture

```
Customer Website (Vercel)
├── order.html → Browse menu
├── checkout.html → Place order
├── order-tracking.html → Track order status
└── admin-dashboard.html → Manage orders

↓ (REST API calls)

TastyIgniter Backend (localhost:8000)
├── MySQL Database
├── Order Management
├── Customer Data
└── Admin API
```

---

## 🚀 Quick Setup

### 1. **Backend Server (Local)**
Ensure TastyIgniter is running:
```bash
cd /Users/mano/TastyIgniter
php artisan serve --host=localhost --port=8000
```

### 2. **Database Ready**
```bash
mysql -u root tastyigniter
```
Database: `tastyigniter` ✓

### 3. **API Endpoints**
The system uses these endpoints:

```
POST   /api/orders              → Create new order
GET    /api/orders/:id          → Get order details
GET    /api/orders              → List all orders
PUT    /api/orders/:id          → Update order status
GET    /api/customers/:email    → Get customer orders
```

---

## 📄 Files & URLs

| File | URL | Purpose |
|------|-----|---------|
| order.html | `/order.html` | Customer menu & ordering |
| checkout.html | `/checkout.html` | Payment & confirmation |
| order-tracking.html | `/order-tracking.html?id=123` | Track order status |
| admin-dashboard.html | `/admin-dashboard.html` | View all orders (real-time) |
| reports.html | `/reports.html` | Analytics & reports |

---

## 💾 Data Flow

### Customer Orders Order Flow
1. **Customer browses menu** → `/order.html`
2. **Adds items + customizations**
3. **Enters details** → `/checkout.html`
4. **Pays via Stripe**
5. **Order saved to:**
   - ✅ TastyIgniter Database (Primary)
   - ✅ localStorage (Backup)
6. **Customer redirected** → `/order-tracking.html?id={orderId}`
7. **Can track status** in real-time

### Admin Views Orders
1. **Admin opens** → `/admin-dashboard.html`
2. **Fetches from TastyIgniter API** → `GET /api/orders`
3. **Shows:**
   - Real-time order list
   - Customer details
   - Order status
   - Revenue calculations
4. **Can generate reports** → `/reports.html`

---

## 🔐 Security & CORS

### For Local Development
Backend CORS is configured to accept:
- `http://localhost:3001` (dessert-shop dev server)
- `http://localhost:4175` (dessert-shop preview)
- `http://localhost` (local testing)

### For Production (Vercel)
Update CORS headers in `TastyIgniter/config/cors.php`:
```php
'allowed_origins' => [
    'https://your-vercel-domain.vercel.app',
    'http://localhost:8000'  // Keep for testing
],
```

---

## 📊 Sample API Responses

### POST /api/orders (Create Order)
```json
{
  "orderId": 123456,
  "customer": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "phone": "01322 123456",
    "address": "123 Main St"
  },
  "items": {
    "waffles-0": {
      "name": "Create Your Own Waffle",
      "price": 6.75,
      "qty": 2,
      "customizations": ["Chocolate Sauce", "Whipped Cream"]
    }
  },
  "mode": "delivery",
  "total": 16.50,
  "status": "confirmed",
  "timestamp": "2026-07-06T23:45:00Z"
}
```

### GET /api/orders (List Orders)
```json
[
  { order 1 data },
  { order 2 data },
  ...
]
```

---

## 🔧 Troubleshooting

### Issue: "Cannot connect to backend"
**Solution:**
1. Verify TastyIgniter is running: `http://localhost:8000`
2. Check CORS headers in response
3. Verify database: `mysql -u root tastyigniter`

### Issue: Orders not appearing in admin dashboard
**Solution:**
1. Open browser DevTools (F12)
2. Check Network tab → API calls
3. Verify response status is 200 OK
4. Check localStorage has backup data: `localStorage.getItem('order_*')`

### Issue: Order tracking shows "Order not found"
**Solution:**
1. Make sure Order ID is correct: `/order-tracking.html?id=123456`
2. Check database: `SELECT * FROM orders WHERE order_id = 123456;`
3. Verify localStorage has backup: `localStorage.getItem('order_123456')`

---

## 🔄 Data Persistence

Orders are stored in **two places**:

1. **TastyIgniter Database (Primary)**
   - Persistent across sessions
   - Accessible by admin panel
   - Synced across devices
   - Safe for production

2. **Browser localStorage (Backup)**
   - Fallback if API fails
   - Local device only
   - Useful for offline support

**Sync Priority:**
1. Try API → TastyIgniter
2. If API fails → Use localStorage
3. When API recovers → Sync localStorage to API

---

## 📈 Real-Time Updates

### Admin Dashboard
- Auto-refreshes every **10 seconds**
- Shows live order count
- Updates revenue in real-time
- Displays delivery status

### Customer Tracking
- Auto-refreshes every **30 seconds**
- Shows order progress
- Updates delivery ETA
- Displays status changes

---

## 🎯 Next Steps

1. **Deploy to Vercel**
   ```bash
   git push origin main
   # Vercel auto-deploys
   ```

2. **Update CORS** in TastyIgniter for your Vercel domain

3. **Configure Email Notifications** (Optional)
   - Customer: Order confirmation
   - Admin: New order alert

4. **Set Up Webhook** (Optional)
   - Send orders to external systems
   - Post to Slack/Discord

5. **Monitor Analytics**
   - Check `/reports.html` daily
   - Review revenue trends
   - Analyze customer patterns

---

## 🚨 Important URLs

| URL | Purpose | Access |
|-----|---------|--------|
| http://localhost:8000 | TastyIgniter Backend | Local only |
| http://localhost:8000/admin | Admin Panel | Login required |
| https://your-site.vercel.app/order.html | Customer Ordering | Public |
| https://your-site.vercel.app/admin-dashboard.html | Order Management | Protected (add auth) |

---

## 🔐 Security Recommendations

1. **Protect Admin Dashboard**
   - Add authentication check
   - Use JWT tokens
   - Implement role-based access

2. **Secure API Calls**
   - Use HTTPS in production
   - Implement API rate limiting
   - Add request validation

3. **Customer Data**
   - Encrypt sensitive info
   - GDPR compliance
   - Regular backups

---

## 📚 Support

**Issues?** Check:
- Backend logs: `tail -f storage/logs/laravel.log`
- Network tab in DevTools (F12)
- Browser console for errors
- API response codes

**Contact:** hello@justdessertscrayford.co.uk
