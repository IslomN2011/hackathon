import styles from './Slider.module.css';

export function Slider({ label, value, min, max, step = 1, onChange, formatValue }) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className={styles.wrap}>
      {label && (
        <div className={styles.head}>
          <span className={styles.label}>{label}</span>
          <span className={`${styles.val} mono`}>
            {formatValue ? formatValue(value) : value}
          </span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={styles.range}
        style={{
          background: `linear-gradient(to right, var(--emerald) 0%, var(--emerald) ${pct}%, var(--line) ${pct}%, var(--line) 100%)`,
        }}
      />
    </div>
  );
}
