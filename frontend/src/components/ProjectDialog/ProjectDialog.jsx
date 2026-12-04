import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../Button/Button';
import { TechChip } from '../ProjectCard/ProjectCard';
import { NAME_MAX, techTags, validateProject } from '../../features/projects/projectUtils';
import styles from './ProjectDialog.module.css';

/** Створення / редагування проєкту (нативний <dialog> + showModal). */
export function ProjectDialog({ project, onSubmit, onClose }) {
  const ref = useRef(null);
  const id = useId();
  const [value, setValue] = useState({
    name: project?.name ?? '',
    description: project?.description ?? '',
    tech_context: project?.tech_context ?? '',
  });
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const error = validateProject(value);
  const tags = techTags(value.tech_context);

  useEffect(() => {
    // Без cleanup-закриття: у StrictMode close() закрив би щойно відкрите вікно
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setAttempted(true);
    if (error || busy) return;
    setBusy(true);
    setFormError('');
    try {
      await onSubmit({
        name: value.name.trim(),
        description: value.description.trim(),
        tech_context: value.tech_context.trim(),
      });
    } catch (err) {
      setFormError(err.message || 'Не вдалося зберегти проєкт.');
      setBusy(false);
    }
  };

  const set = (field) => (e) => setValue((v) => ({ ...v, [field]: e.target.value }));

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={`${id}-title`} onClose={onClose}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.header}>
          <h1 id={`${id}-title`} className={styles.title}>
            {project ? 'Налаштування проєкту' : 'Новий проєкт'}
          </h1>
          <Button variant="ghost" size="sm" icon="close" aria-label="Закрити" onClick={() => ref.current.close()} />
        </header>

        <div className={styles.field}>
          <label htmlFor={`${id}-name`} className={styles.label}>
            Назва
          </label>
          <input
            id={`${id}-name`}
            className={styles.input}
            value={value.name}
            maxLength={NAME_MAX}
            autoFocus
            placeholder="Наприклад: AI Task Planner"
            aria-invalid={attempted && Boolean(error)}
            aria-describedby={attempted && error ? `${id}-name-err` : undefined}
            onChange={set('name')}
          />
          {attempted && error && (
            <span id={`${id}-name-err`} className={styles.error}>
              {error}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-desc`} className={styles.label}>
            Опис
          </label>
          <textarea
            id={`${id}-desc`}
            className={`${styles.input} ${styles.textarea}`}
            value={value.description}
            placeholder="Що це за проєкт і для кого"
            onChange={set('description')}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-tech`} className={styles.label}>
            Технічний контекст
          </label>
          <textarea
            id={`${id}-tech`}
            className={`${styles.input} ${styles.textarea}`}
            value={value.tech_context}
            placeholder="React, Vite, FastAPI, SQLite…"
            aria-describedby={`${id}-tech-hint`}
            onChange={set('tech_context')}
          />
          <span id={`${id}-tech-hint`} className={styles.hint}>
            AI враховує стек проєкту під час розбиття задач. Технології — через кому.
          </span>
          <div className={styles.tags} aria-hidden="true">
            {tags.map((tag) => (
              <TechChip key={tag} label={tag} />
            ))}
          </div>
        </div>

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <footer className={styles.footer}>
          <div className={styles.footerActions}>
            <Button variant="ghost" onClick={() => ref.current.close()}>
              Скасувати
            </Button>
            <Button type="submit" variant="primary" icon={project ? 'check' : 'plus'} loading={busy} disabled={busy}>
              {project ? 'Зберегти' : 'Створити проєкт'}
            </Button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}

export default ProjectDialog;
