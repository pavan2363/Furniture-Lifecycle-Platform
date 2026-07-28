const API_BASE_URL = 'http://localhost:5000/api/v1/furniture';

/**
 * Furniture API Service Client
 */
export const furnitureService = {
  /**
   * Create a new furniture listing
   */
  async create(furnitureData, token) {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(furnitureData),
    });
    return response.json();
  },

  /**
   * Get all active furniture listings with optional filters
   */
  async getAll(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = queryParams ? `${API_BASE_URL}?${queryParams}` : API_BASE_URL;
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  /**
   * Get single listing details
   */
  async getById(id) {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  /**
   * Get user's own listings
   */
  async getMyListings(token) {
    const response = await fetch(`${API_BASE_URL}/my-listings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },

  /**
   * Update listing details
   */
  async update(id, updateData, token) {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updateData),
    });
    return response.json();
  },

  /**
   * Delete listing
   */
  async delete(id, token) {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.json();
  },
};
