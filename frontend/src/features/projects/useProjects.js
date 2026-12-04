import { useEffect, useState } from 'react';
import { apiErrorMessage, createProject, deleteProject, listProjects, updateProject } from '../../api/projects';

/** Стан сторінки проєктів: завантаження, помилка, CRUD через API. */
export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  // Запит усередині ефекту; стан змінюється лише в колбеках відповіді API
  useEffect(() => {
    const controller = new AbortController();
    listProjects({ signal: controller.signal })
      .then((data) => {
        setProjects(Array.isArray(data) ? data : []);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(apiErrorMessage(err, 'Не вдалося завантажити проєкти.'));
        setStatus('error');
      });
    return () => controller.abort();
  }, [reloadKey]);

  const wrap = (fn, fallback) => async (...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      throw new Error(apiErrorMessage(err, fallback), { cause: err });
    }
  };

  const create = wrap(async (fields) => {
    const project = await createProject(fields);
    setProjects((list) => [project, ...list]);
    return project;
  }, 'Не вдалося створити проєкт.');

  const update = wrap(async (id, patch) => {
    const project = await updateProject(id, patch);
    setProjects((list) => list.map((p) => (p.id === id ? project : p)));
    return project;
  }, 'Не вдалося зберегти зміни.');

  const remove = wrap(async (id) => {
    await deleteProject(id);
    setProjects((list) => list.filter((p) => p.id !== id));
  }, 'Не вдалося видалити проєкт.');

  const reload = () => {
    setStatus('loading');
    setReloadKey((k) => k + 1);
  };

  return { projects, status, error, reload, create, update, remove };
}
