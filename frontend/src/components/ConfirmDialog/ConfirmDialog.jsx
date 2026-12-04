import { useEffect, useId, useRef } from 'react';
import { Button } from '../Button/Button';
import styles from '../ProjectDialog/ProjectDialog.module.css';

/** Підтвердження дії (наприклад, заміни наявної дошки новим планом — PRD 6.3). */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    // Без cleanup-закриття: у StrictMode close() поставив би в чергу подію close,
    // яка закрила б щойно відкрите вікно. Під час розмонтування <dialog> просто зникає з DOM.
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <div className={styles.form}>
        <h1 id={titleId} className={styles.title}>
          {title}
        </h1>
        <p>{message}</p>
        <div className={styles.footer}>
          <div className={styles.footerActions}>
            <Button variant="ghost" onClick={() => ref.current.close()} autoFocus>
              Скасувати
            </Button>
            <Button variant="primary" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default ConfirmDialog;
