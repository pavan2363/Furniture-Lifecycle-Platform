const PAYMENTS_URL = 'http://localhost:5000/api/v1/payments';

/**
 * Payment Service API Client
 */
export const paymentService = {
  /**
   * Create Razorpay Sandbox Payment Order
   */
  async createOrder(purchaseRequestId, token) {
    const response = await fetch(`${PAYMENTS_URL}/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ purchaseRequestId }),
    });
    return response.json();
  },

  /**
   * Verify HMAC signature & lock funds in Escrow Hold
   */
  async verifyPayment(payload, token) {
    const response = await fetch(`${PAYMENTS_URL}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return response.json();
  },

  /**
   * Release Escrow funds to seller after delivery confirmation
   */
  async releaseEscrow(purchaseRequestId, token) {
    const response = await fetch(`${PAYMENTS_URL}/release/${purchaseRequestId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },
};
