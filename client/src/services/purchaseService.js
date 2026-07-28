const API_BASE_URL = 'http://localhost:5000/api/v1/purchase-requests';
const BROWSE_URL = 'http://localhost:5000/api/v1/furniture/browse-buy';

/**
 * Purchase Requests API Service Client
 */
export const purchaseService = {
  /**
   * Fetch Browse & Buy feed (actionType: SELL only)
   */
  async getBrowseListings(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams ? `${BROWSE_URL}?${queryParams}` : BROWSE_URL;
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  /**
   * Submit purchase request
   */
  async createRequest(payload, token) {
    const response = await fetch(API_BASE_URL, {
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
   * Get incoming requests for seller
   */
  async getSellerRequests(token) {
    const response = await fetch(`${API_BASE_URL}/seller`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },

  /**
   * Get sent requests for buyer
   */
  async getBuyerRequests(token) {
    const response = await fetch(`${API_BASE_URL}/buyer`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },

  /**
   * Respond to purchase request (ACCEPT / REJECT)
   */
  async respond(id, action, token) {
    const response = await fetch(`${API_BASE_URL}/${id}/respond`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action }),
    });
    return response.json();
  },

  /**
   * Complete purchase transaction
   */
  async complete(id, token) {
    const response = await fetch(`${API_BASE_URL}/${id}/complete`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },
};
