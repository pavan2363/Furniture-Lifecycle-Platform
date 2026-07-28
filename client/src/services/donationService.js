const DONATIONS_URL = 'http://localhost:5000/api/v1/donations';
const ADMIN_URL = 'http://localhost:5000/api/v1/admin';

/**
 * Donation API Service Client
 */
export const donationService = {
  /**
   * Fetch DONATE listings feed (Requires VERIFIED NGO token)
   */
  async getDonateListings(token, filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams ? `${DONATIONS_URL}?${queryParams}` : DONATIONS_URL;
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
   * Claim a DONATE listing
   */
  async claim(id, payload, token) {
    const response = await fetch(`${DONATIONS_URL}/claim/${id}`, {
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
   * Admin: Get pending partner accreditation queue
   */
  async getPendingPartners(token) {
    const response = await fetch(`${ADMIN_URL}/partners/pending`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },

  /**
   * Admin: Approve or Reject partner accreditation
   */
  async reviewPartner(id, action, notes, token) {
    const response = await fetch(`${ADMIN_URL}/partners/${id}/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, notes }),
    });
    return response.json();
  },
};
