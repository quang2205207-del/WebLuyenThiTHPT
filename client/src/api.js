const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('Máy chủ trả về phản hồi không hợp lệ', response.status);
  }

  if (!response.ok || payload.success === false) {
    throw new ApiError(payload.message || 'Đã xảy ra lỗi, vui lòng thử lại', response.status, payload.code);
  }
  return payload;
}

export const authApi = {
  login: (credentials) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (details) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(details) }),
  me: (token) => apiRequest('/auth/me', { token }),
  forgotPassword: (email) =>
    apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) =>
    apiRequest(`/auth/reset-password/${encodeURIComponent(token)}`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};

export const userApi = {
  updateProfile: (token, details) =>
    apiRequest('/users/me', { token, method: 'PUT', body: JSON.stringify(details) }),
  changePassword: (token, details) =>
    apiRequest('/users/me/password', { token, method: 'PUT', body: JSON.stringify(details) }),
};

// ---- Phần của Tuấn: tìm kiếm/lọc đề, lịch sử, thống kê, xếp hạng ----
function toQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') sp.set(key, String(value));
  });
  const text = sp.toString();
  return text ? `?${text}` : '';
}

export const examApi = {
  list: (token, params) => apiRequest(`/exams${toQuery(params)}`, { token }),
  filters: (token) => apiRequest('/exams/filters', { token }),
};

export const statsApi = {
  history: (token, params) => apiRequest(`/stats/history${toQuery(params)}`, { token }),
  overview: (token) => apiRequest('/stats/overview', { token }),
  leaderboard: (token, params) => apiRequest(`/stats/leaderboard${toQuery(params)}`, { token }),
  // Thống kê nâng cao (routes/analytics.js)
  activity: (token, params) => apiRequest(`/stats/activity${toQuery(params)}`, { token }),
  examStats: (token, examId) => apiRequest(`/stats/exams/${encodeURIComponent(examId)}`, { token }),
  recommendations: (token, params) => apiRequest(`/stats/recommendations${toQuery(params)}`, { token }),
  myRank: (token, params) => apiRequest(`/stats/leaderboard/me${toQuery(params)}`, { token }),
};

// Tải lịch sử làm bài dạng CSV (cần gửi kèm token nên không dùng thẻ <a> thường được)
export async function downloadHistoryCsv(token, params) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/stats/history/export${toQuery(params)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new ApiError('Không kết nối được máy chủ', 0);
  }
  if (!response.ok) {
    let message = 'Không thể xuất file';
    try {
      message = (await response.json()).message || message;
    } catch {
      /* body không phải JSON */
    }
    throw new ApiError(message, response.status);
  }
  return response.blob();
}
