/** API проєктів і дошок (backend/app/api/routes/projects.py). */
import { apiClient } from './client';
import { authHeaders } from './auth';

const withAuth = (options = {}) => ({ ...options, headers: { ...authHeaders(), ...options.headers } });

/** Помилка FastAPI: { detail } або { detail: [{ msg }] } → зрозумілий текст. */
export function apiErrorMessage(err, fallback = 'Не вдалося виконати запит.') {
  if (!err.status) return 'Немає зʼєднання з сервером. Перевірте, чи запущено бекенд.';
  if (err.status === 401) return 'Сесія завершилась. Увійдіть знову.';
  const detail = err.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return fallback;
}

export const listProjects = (options) => apiClient('/api/projects', withAuth(options));

export const createProject = ({ name, description = '', tech_context = '' }) =>
  apiClient('/api/projects', withAuth({ method: 'POST', body: { name, description, tech_context } }));

export const updateProject = (id, patch) =>
  apiClient(`/api/projects/${id}`, withAuth({ method: 'PATCH', body: patch }));

export const deleteProject = (id) => apiClient(`/api/projects/${id}`, withAuth({ method: 'DELETE' }));

export const createBoard = (projectId, name) =>
  apiClient(`/api/projects/${projectId}/boards`, withAuth({ method: 'POST', body: { name } }));
