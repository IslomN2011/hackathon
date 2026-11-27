import styles from './Chip.module.css';

const LABELS = {
  pending: 'Kutilmoqda',
  active: 'Faol',
  overdue: 'Kechikkan',
  closed: 'Yopilgan',
  rejected: 'Rad etilgan',
  due: "To'lanmagan",
  paid: "To'langan",
  completed: 'Bajarildi',
  demo: 'Demo',
};

export function Chip({ status, label }) {
  return (
    <span className={`${styles.chip} ${styles[status] || styles.closed}`}>
      {label || LABELS[status] || status}
    </span>
  );
}
