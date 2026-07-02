// Client API Services

// Retrieve JWT token from localStorage
export function getAuthToken(): string | null {
  return localStorage.getItem('admin_token');
}

export function saveAuthToken(token: string) {
  localStorage.setItem('admin_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('admin_token');
}

// Global API Fetch helper with CSRF protection and Session Bearer token
async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  // Secure cookie-like and custom header CSRF defence
  headers.set('X-Requested-With', 'XMLHttpRequest');
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errMsg = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      errMsg = data.error || errMsg;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  // Handle stream file responses (e.g. backup download)
  const contentType = response.headers.get('Content-Type');
  if (contentType && contentType.includes('application/octet-stream')) {
    return response as any;
  }

  return response.json();
}

export const api = {
  // Visitor endpoints
  getSettings: () => apiFetch<any>('/api/settings'),
  getPosts: () => apiFetch<any[]>('/api/posts'),
  getPostBySlug: (slug: string) => apiFetch<any>(`/api/posts/${slug}`),
  likePost: (id: string) => apiFetch<{ success: boolean; likes: number }>(`/api/posts/${id}/like`, { method: 'POST' }),
  getCategories: () => apiFetch<any[]>('/api/categories'),
  getComments: (postId?: string) => apiFetch<any[]>(`/api/comments${postId ? `?postId=${postId}` : ''}`),
  submitComment: (data: { postId: string; author: string; email: string; content: string }) => 
    apiFetch<any>('/api/comments', { method: 'POST', body: JSON.stringify(data) }),
  subscribeNewsletter: (email: string) => 
    apiFetch<any>('/api/newsletter/subscribe', { method: 'POST', body: JSON.stringify({ email }) }),

  // Auth endpoints
  login: (credentials: any) => apiFetch<any>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),
  checkSession: () => apiFetch<{ loggedIn: boolean; username: string | null }>('/api/auth/session'),
  changePassword: (passwords: any) => apiFetch<any>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(passwords)
  }),

  // Admin endpoints (settings, stats, backup)
  updateSettings: (settings: any) => apiFetch<any>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings)
  }),
  getStats: () => apiFetch<any>('/api/admin/stats'),
  downloadBackup: async () => {
    const token = getAuthToken();
    const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/admin/backup', { headers });
    if (!res.ok) throw new Error('Failed to download backup database.');
    return res.json();
  },
  restoreBackup: (backupData: any) => apiFetch<any>('/api/admin/restore', {
    method: 'POST',
    body: JSON.stringify({ backupData })
  }),

  // Admin posts management
  createPost: (postData: any) => apiFetch<any>('/api/admin/posts', {
    method: 'POST',
    body: JSON.stringify(postData)
  }),
  updatePost: (id: string, postData: any) => apiFetch<any>(`/api/admin/posts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(postData)
  }),
  deletePost: (id: string) => apiFetch<any>(`/api/admin/posts/${id}`, {
    method: 'DELETE'
  }),

  // Admin categories management
  createCategory: (catData: any) => apiFetch<any>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(catData)
  }),
  updateCategory: (id: string, catData: any) => apiFetch<any>(`/api/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(catData)
  }),
  deleteCategory: (id: string) => apiFetch<any>(`/api/admin/categories/${id}`, {
    method: 'DELETE'
  }),

  // Admin comments management
  updateCommentStatus: (id: string, status: string) => apiFetch<any>(`/api/admin/comments/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  }),
  replyToComment: (id: string, content: string) => apiFetch<any>(`/api/admin/comments/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify({ content })
  }),
  deleteComment: (id: string) => apiFetch<any>(`/api/admin/comments/${id}`, {
    method: 'DELETE'
  }),

  // Admin media management
  getMedia: () => apiFetch<any[]>('/api/admin/media'),
  uploadMedia: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<any>('/api/admin/media/upload', {
      method: 'POST',
      body: formData
    });
  },
  deleteMedia: (id: string) => apiFetch<any>(`/api/admin/media/${id}`, {
    method: 'DELETE'
  }),

  // AI assistant integration
  aiEnhance: (prompt: string, type: 'title' | 'excerpt' | 'tags' | 'outline' | 'proofread') => 
    apiFetch<{ result: string }>('/api/admin/ai-enhance', {
      method: 'POST',
      body: JSON.stringify({ prompt, type })
    })
};
export default api;
