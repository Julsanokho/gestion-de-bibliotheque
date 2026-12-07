import { clearSession, getToken } from './session';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifiez que l\'application est démarrée.');
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  // Jeton expiré ou invalide : on ferme la session
  if (res.status === 401 && token) {
    clearSession();
    window.location.href = '/connexion';
  }

  if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`);
  return data;
}

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  getMe: () => request('/auth/me'),
  changePassword: (data) => request('/auth/password', { method: 'PUT', body: data }),

  getBooks: (onlyAvailable = false) => request(onlyAvailable ? '/books?available=true' : '/books'),
  getBook: (id) => request(`/books/${id}`),
  createBook: (book) => request('/books', { method: 'POST', body: book }),
  updateBook: (id, book) => request(`/books/${id}`, { method: 'PUT', body: book }),
  deleteBook: (id) => request(`/books/${id}`, { method: 'DELETE' }),

  getLoans: () => request('/loans'),
  borrowBook: (bookId) => request('/loans', { method: 'POST', body: { book_id: bookId } }),
  returnLoan: (id) => request(`/loans/${id}/return`, { method: 'PATCH' }),

  getUsers: () => request('/users'),
  createUser: (user) => request('/users', { method: 'POST', body: user }),
  updateUser: (id, user) => request(`/users/${id}`, { method: 'PUT', body: user }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
};
