import { useEffect, useState } from 'react';
import { Button } from './Button.jsx';
import { formatSom } from '../lib/format.js';
import styles from './SuccessCheck.module.css';

const STEPS = ['Tekshirilmoqda…', 'Yuborilmoqda…', 'Tayyor'];

export function SuccessCheck({ open, amount, recipient, subtitle, onClose }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setStep(2);
      return;
    }

    setStep(0);
    const t1 = setTimeout(() => setStep(1), 700);
    const t2 = setTimeout(() => {
      setStep(2);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(30);
      }
    }, 1500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [open]);

  if (!open) return null;

  const done = step === 2;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Amal holati">
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          {done ? (
            <>
              <span className={styles.ripple} aria-hidden="true" />
              <svg className={styles.svg} viewBox="0 0 80 80" fill="none" aria-hidden="true">
                <circle className={styles.circle} cx="40" cy="40" r="34" stroke="#1F8A5B" strokeWidth="4.5" />
                <path className={styles.check} d="M25 41.5L35.5 52L55 30" stroke="#1F8A5B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          ) : (
            <div className={styles.spinner} aria-hidden="true" />
          )}
        </div>

        <h2 className={styles.status}>{STEPS[step]}</h2>

        {done && (
          <div className={styles.details}>
            {amount !== undefined && (
              <div className={`${styles.amount} mono`}>{formatSom(amount)}</div>
            )}
            {recipient && <div className={styles.recipient}>{recipient}</div>}
            {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
            <Button variant="primary" fullWidth onClick={onClose}>
              Yopish
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
