/**
 * TastyIgniter API Integration
 * Connects dessert-shop website to TastyIgniter backend for live ordering
 */

const API_BASE = 'http://localhost:8000/api';

// Fetch live menu from TastyIgniter
async function fetchMenuFromTastyIgniter() {
  try {
    // Fetch categories
    const catResponse = await fetch(`${API_BASE}/categories`);
    const categories = await catResponse.json();

    // Fetch menu items
    const itemResponse = await fetch(`${API_BASE}/menus`);
    const items = await itemResponse.json();

    console.log('✓ Menu loaded from TastyIgniter');
    return { categories, items };
  } catch (error) {
    console.warn('TastyIgniter API not available, using fallback menu', error);
    return null;
  }
}

// Create order in TastyIgniter
async function createOrder(orderData) {
  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    const order = await response.json();
    return order;
  } catch (error) {
    console.error('Failed to create order:', error);
    throw error;
  }
}

// Get order status
async function getOrderStatus(orderId) {
  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}`);
    const order = await response.json();
    return order;
  } catch (error) {
    console.error('Failed to fetch order status:', error);
    throw error;
  }
}

// Submit delivery/collection preference
async function submitOrderPreferences(orderId, preferences) {
  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(preferences),
    });

    return await response.json();
  } catch (error) {
    console.error('Failed to submit preferences:', error);
    throw error;
  }
}

// Process payment
async function processPayment(orderId, paymentData) {
  try {
    const response = await fetch(`${API_BASE}/orders/${orderId}/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });

    return await response.json();
  } catch (error) {
    console.error('Payment failed:', error);
    throw error;
  }
}

// Local storage helpers for cart
function saveCart(items) {
  localStorage.setItem('dessert_cart', JSON.stringify(items));
}

function getCart() {
  const cart = localStorage.getItem('dessert_cart');
  return cart ? JSON.parse(cart) : [];
}

function clearCart() {
  localStorage.removeItem('dessert_cart');
}

// Deliver fee calculation
function calculateDeliveryFee(cartTotal) {
  const DELIVERY_FEE = 2.50;
  const MIN_ORDER = 10.00;

  if (cartTotal >= MIN_ORDER) {
    return DELIVERY_FEE;
  }
  return 0; // Free delivery or not eligible
}
