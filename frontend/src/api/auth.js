/**
 * Токен авторизації (JWT від POST /api/auth/login | register).
 * Сховище токена — в одному місці, щоб інші модулі API не залежали від того, де він лежить.
 */
const TOKEN_KEY = 'aitp:token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // сховище недоступне (приватний режим) — токен житиме лише до перезавантаження
  }
}

export function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
