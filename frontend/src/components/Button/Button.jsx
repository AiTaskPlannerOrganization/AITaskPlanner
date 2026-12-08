import { Icon } from '../Icon/Icon';
import styles from './Button.module.css';

/**
 * Кнопка дизайн-системи. variant: primary | secondary | ghost | danger; size: md | sm.
 * Іконка — назва з набору Icon. Для кнопок лише з іконкою обовʼязковий aria-label.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconAfter,
  loading = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) {
  const classes = [styles.button, styles[variant], styles[size], children ? '' : styles.iconOnly, className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={classes} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children && <span>{children}</span>}
      {iconAfter && <Icon name={iconAfter} size={size === 'sm' ? 15 : 17} />}
    </button>
  );
}

export default Button;
