export function Modal({ open, title, children, onClose, footer, wide = false }) {
  if (!open) return null;
  return (
    <div className="modalBackdrop" role="presentation" onMouseDown={onClose}>
      <section
        className={wide ? 'modal modalWide' : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modalHeader">
          <h2>{title}</h2>
          <button type="button" className="iconButton" onClick={onClose} aria-label="Закрити">×</button>
        </div>
        <div className="modalBody">{children}</div>
        {footer && <div className="modalFooter">{footer}</div>}
      </section>
    </div>
  );
}
