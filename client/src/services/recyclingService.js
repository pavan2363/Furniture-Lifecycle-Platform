const RECYCLING_URL = 'http://localhost:5000/api/v1/recycling';

/**
 * Recycling API Service Client
 */
export const recyclingService = {
  /**
   * Fetch RECYCLE material feed (Requires VERIFIED Recycler token)
   */
  async getRecyclingFeed(token, filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams ? `${RECYCLING_URL}?${queryParams}` : RECYCLING_URL;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },

  /**
   * Claim recycling material batch
   */
  async claimBatch(id, payload, token) {
    const response = await fetch(`${RECYCLING_URL}/claim/${id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload || {}),
    });
    return response.json();
  },

  /**
   * Get material extraction metrics summary
   */
  async getMetrics() {
    const response = await fetch(`${RECYCLING_URL}/metrics`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },
};
