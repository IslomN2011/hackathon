import { useId } from 'react';
import styles from './Field.module.css';

export function Field({ label, error, hint, id: propId, children, ...inputProps }) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className={styles.wrap}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      {children ? (
        children
      ) : (
        <input
          id={id}
          className={`${styles.input} ${error ? styles.invalid : ''}`}
          aria-invalid={error ? 'true' : undefined}
          {...inputProps}
        />
      )}
      {error && <span className={styles.error}>{error}</span>}
      {!error && hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}
