const ADMIN_URL = 'http://localhost:5000/api/v1/admin';

/**
 * Admin Governance API Service Client
 */
export const adminService = {
  /**
   * Get pending partner accreditation queue
   */
  async getPendingPartners(token) {
    const response = await fetch(`${ADMIN_URL}/partners/pending`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Approve or Reject partner accreditation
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

  /**
   * Get global environmental impact analytics
   */
  async getAnalytics(token) {
    const response = await fetch(`${ADMIN_URL}/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Get listings for moderation
   */
  async getListings(token) {
    const response = await fetch(`${ADMIN_URL}/listings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Moderate listing (Flag / Delete)
   */
  async moderateListing(id, action, token) {
    const response = await fetch(`${ADMIN_URL}/listings/${id}/moderate`, {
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
   * Get platform users for user governance
   */
  async getUsers(token) {
    const response = await fetch(`${ADMIN_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Toggle user account suspension
   */
  async toggleSuspension(id, token) {
    const response = await fetch(`${ADMIN_URL}/users/${id}/suspend`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Get Admin Email Audit Logs
   */
  async getEmailLogs(token) {
    const response = await fetch(`${ADMIN_URL}/email-logs`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  /**
   * Resend Failed Email Job
   */
  async resendEmail(id, payload, token) {
    const response = await fetch(`${ADMIN_URL}/email-logs/${id}/resend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return response.json();
  },
};
