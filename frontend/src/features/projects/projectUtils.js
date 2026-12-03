/** Допоміжні функції сторінки проєктів (без React — легко тестувати). */

export const NAME_MAX = 255;

/** «React, Vite; FastAPI / SQLite» → ['React', 'Vite', 'FastAPI', 'SQLite'] (без дублікатів). */
export function techTags(techContext = '') {
  const seen = new Set();
  return techContext
    .split(/[,;/\n|]+/)
    .map((t) => t.trim())
    .filter((t) => t && t.length <= 40 && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
}

/** Стабільний відтінок (190–329) для проєкту — однаковий після кожного перезавантаження. */
export function projectHue(project) {
  const key = `${project.id ?? ''}${project.name ?? ''}`;
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.codePointAt(0)) % 360;
  return 190 + ((hash * 47) % 140); // холодна гама бренду: блакитний → фіолетовий → рожевий
}

/** Перші літери перших двох слів назви: «AI Task Planner» → «AT». */
export function initials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => [...w][0]);
  return (letters.join('') || '?').toUpperCase();
}

const rtf = new Intl.RelativeTimeFormat('uk', { numeric: 'auto' });

/** «сьогодні», «вчора», «3 дні тому», «2 місяці тому». */
export function relativeDate(value, now = Date.now()) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return '';
  const days = Math.round((time - now) / 86_400_000);
  if (Math.abs(days) < 30) return rtf.format(days, 'day');
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return rtf.format(months, 'month');
  return rtf.format(Math.round(days / 365), 'year');
}

/** Пошук за назвою, описом і стеком (без урахування регістру). */
export function filterProjects(projects, query) {
  const q = query.trim().toLowerCase();
  if (!q) return projects;
  return projects.filter((p) =>
    [p.name, p.description, p.tech_context].some((field) => (field || '').toLowerCase().includes(q)),
  );
}

export function validateProject({ name }) {
  const trimmed = (name || '').trim();
  if (!trimmed) return 'Вкажіть назву проєкту.';
  if (trimmed.length > NAME_MAX) return `Назва — не більше ${NAME_MAX} символів.`;
  return '';
}
