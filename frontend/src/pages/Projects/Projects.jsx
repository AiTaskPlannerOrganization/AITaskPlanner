import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useProjects } from '../../features/projects/useProjects';
import { filterProjects } from '../../features/projects/projectUtils';
import { ProjectCard } from '../../components/ProjectCard/ProjectCard';
import { ProjectDialog } from '../../components/ProjectDialog/ProjectDialog';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import styles from './Projects.module.css';

const plural = (n, [one, few, many]) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

/** Плавний перехід між сторінками, де браузер підтримує View Transitions (інакше — звичайний). */
function withTransition(update) {
  if (typeof document !== 'undefined' && document.startViewTransition) {
    document.startViewTransition(update);
  } else {
    update();
  }
}

/** Сторінка проєктів: сітка карток замість випадаючого списку. */
export function Projects({ onOpenProject }) {
  useDocumentTitle('Проєкти');
  const navigate = useNavigate();
  const searchId = useId();
  const { projects, status, error, reload, create, update, remove } = useProjects();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | project
  const [deleting, setDeleting] = useState(null);
  const [message, setMessage] = useState('');

  const visible = filterProjects(projects, query);
  const boardsTotal = projects.reduce((sum, p) => sum + (p.boards?.length ?? 0), 0);

  const open = (project) => {
    const board = project.boards?.[0];
    if (onOpenProject) return onOpenProject(project, board);
    withTransition(() => navigate(`/projects/${project.id}${board ? `/boards/${board.id}` : ''}`));
  };

  return (
    <section className={styles.page} aria-labelledby="projects-title">
      <p className={styles.srOnly} role="status" aria-live="polite">
        {message}
      </p>

      <header className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.eyebrow}>
            <Icon name="folder" size={14} /> Робочий простір
          </span>
          <h1 id="projects-title" className={styles.title}>
            Ваші <span className={styles.gradient}>проєкти</span>
          </h1>
          {status === 'ready' && (
            <p className={styles.stats}>
              <strong>{projects.length}</strong> {plural(projects.length, ['проєкт', 'проєкти', 'проєктів'])} ·{' '}
              <strong>{boardsTotal}</strong> {plural(boardsTotal, ['дошка', 'дошки', 'дошок'])}
            </p>
          )}
        </div>
        <div className={styles.toolbar}>
          <label htmlFor={searchId} className={styles.search}>
            <Icon name="search" size={16} />
            <span className={styles.srOnly}>Пошук проєктів</span>
            <input
              id={searchId}
              type="search"
              placeholder="Пошук за назвою або стеком"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
            Новий проєкт
          </Button>
        </div>
      </header>

      {status === 'loading' && (
        <div className={styles.grid} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className={styles.skeleton} style={{ '--i': i }}>
              <span className={styles.skMono} />
              <span className={styles.skLine} />
              <span className={styles.skLineShort} />
            </div>
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className={styles.state} role="alert">
          <span className={`${styles.stateIcon} ${styles.stateIconError}`}>
            <Icon name="alert" size={26} />
          </span>
          <h2>Не вдалося завантажити проєкти</h2>
          <p>{error}</p>
          <Button icon="refresh" onClick={reload}>
            Спробувати ще раз
          </Button>
        </div>
      )}

      {status === 'ready' && projects.length === 0 && (
        <div className={styles.state}>
          <span className={styles.stateIcon}>
            <Icon name="sparkles" size={26} />
          </span>
          <h2>Створіть перший проєкт</h2>
          <p>Проєкт обʼєднує дошки й технічний контекст, який AI враховує під час розбиття задач.</p>
          <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
            Створити проєкт
          </Button>
        </div>
      )}

      {status === 'ready' && projects.length > 0 && (
        <>
          {visible.length === 0 ? (
            <p className={styles.noResults}>
              Нічого не знайдено за запитом «{query.trim()}».{' '}
              <button type="button" className={styles.link} onClick={() => setQuery('')}>
                Очистити пошук
              </button>
            </p>
          ) : (
            <ul className={styles.grid}>
              {visible.map((project, index) => (
                <li key={project.id}>
                  <ProjectCard
                    project={project}
                    index={index}
                    onOpen={open}
                    onEdit={setEditing}
                    onDelete={setDeleting}
                  />
                </li>
              ))}
              <li>
                <button type="button" className={styles.newTile} onClick={() => setEditing('new')}>
                  <span className={styles.newIcon}>
                    <Icon name="plus" size={22} />
                  </span>
                  Новий проєкт
                </button>
              </li>
            </ul>
          )}
        </>
      )}

      {editing && (
        <ProjectDialog
          key={editing === 'new' ? 'new' : editing.id}
          project={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSubmit={async (fields) => {
            if (editing === 'new') {
              const project = await create(fields);
              setMessage(`Проєкт «${project.name}» створено.`);
            } else {
              const project = await update(editing.id, fields);
              setMessage(`Проєкт «${project.name}» збережено.`);
            }
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Видалити «${deleting.name}»?`}
          message="Разом із проєктом буде видалено всі його дошки та задачі. Цю дію не можна скасувати."
          confirmLabel="Видалити проєкт"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const target = deleting;
            setDeleting(null);
            try {
              await remove(target.id);
              setMessage(`Проєкт «${target.name}» видалено.`);
            } catch (err) {
              setMessage(err.message);
            }
          }}
        />
      )}
    </section>
  );
}

export default Projects;
