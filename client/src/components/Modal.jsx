import { useEffect, useId, useRef } from 'react';
import { Icon } from './Icon.jsx';
import styles from './Modal.module.css';

export function Modal({ open, onClose, title, children, maxWidth = 540 }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose?.();
    };
    dialog.addEventListener('close', handleClose);

    // closedby="any" qo'llab-quvvatlanmasa tashqariga bosishda yopish
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      style={{ maxWidth }}
      aria-labelledby={title ? titleId : undefined}
      closedby="any"
    >
      <div className={styles.header}>
        {title && (
          <h1 id={titleId} className={styles.title}>
            {title}
          </h1>
        )}
        <button
          type="button"
          className={styles.closeBtn}
          onClick={() => dialogRef.current?.close()}
          aria-label="Yopish"
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      <div className={styles.body}>{children}</div>
    </dialog>
  );
}
