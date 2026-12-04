import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { initials, projectHue, relativeDate, techTags } from '../../features/projects/projectUtils';
import styles from './ProjectCard.module.css';

const MAX_TAGS = 4;

export function TechChip({ label }) {
  return <span className={styles.chip}>{label}</span>;
}

function boardsLabel(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} дошка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} дошки`;
  return `${n} дошок`;
}

/** Картка проєкту: відкривається кліком по всій площі; редагування та видалення — окремі кнопки. */
export function ProjectCard({ project, index = 0, onOpen, onEdit, onDelete }) {
  const tags = techTags(project.tech_context);
  const boards = project.boards?.length ?? 0;

  // «Прожектор» за курсором: координати в CSS-змінних, анімує лише GPU (radial-gradient у ::before)
  const track = (event) => {
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - r.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - r.top}px`);
  };

  return (
    <article
      className={styles.card}
      style={{ '--hue': projectHue(project), '--i': index, viewTransitionName: `project-${project.id}` }}
      onPointerMove={track}
    >
      <header className={styles.head}>
        <span className={styles.mono} aria-hidden="true">
          {initials(project.name)}
        </span>
        <div className={styles.titleWrap}>
          <h3 className={styles.title}>
            <button type="button" className={styles.open} onClick={() => onOpen(project)}>
              {project.name}
            </button>
          </h3>
          <span className={styles.meta}>
            <Icon name="calendar" size={13} /> {relativeDate(project.created_at)}
          </span>
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" size="sm" icon="edit" aria-label={`Налаштування проєкту «${project.name}»`} onClick={() => onEdit(project)} />
          <Button variant="ghost" size="sm" icon="trash" aria-label={`Видалити проєкт «${project.name}»`} onClick={() => onDelete(project)} />
        </div>
      </header>

      <p className={`${styles.desc} ${project.description ? '' : styles.descEmpty}`}>
        {project.description || 'Без опису'}
      </p>

      {tags.length > 0 && (
        <ul className={styles.tags} aria-label="Технології">
          {tags.slice(0, MAX_TAGS).map((tag) => (
            <li key={tag}>
              <TechChip label={tag} />
            </li>
          ))}
          {tags.length > MAX_TAGS && (
            <li>
              <span className={`${styles.chip} ${styles.more}`}>+{tags.length - MAX_TAGS}</span>
            </li>
          )}
        </ul>
      )}

      <footer className={styles.foot}>
        <span className={styles.boards}>
          <Icon name="layers" size={15} /> {boardsLabel(boards)}
        </span>
        <span className={styles.cta} aria-hidden="true">
          Відкрити <Icon name="arrowRight" size={15} />
        </span>
      </footer>
    </article>
  );
}

export default ProjectCard;
