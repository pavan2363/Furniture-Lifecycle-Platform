const DISPOSAL_URL = 'http://localhost:5000/api/v1/disposal';

/**
 * Disposal API Service Client
 */
export const disposalService = {
  /**
   * Fetch DISPOSE channel feed (Requires VERIFIED Disposal Partner token)
   */
  async getDisposalFeed(token, filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams ? `${DISPOSAL_URL}?${queryParams}` : DISPOSAL_URL;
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
   * Book disposal pickup task
   */
  async bookPickup(id, payload, token) {
    const response = await fetch(`${DISPOSAL_URL}/book/${id}`, {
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
   * Upload Zero-Landfill Manifest certificate
   */
  async uploadManifest(scheduleId, manifestUrl, token) {
    const response = await fetch(`${DISPOSAL_URL}/manifest/${scheduleId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ manifestUrl }),
    });
    return response.json();
  },
};
