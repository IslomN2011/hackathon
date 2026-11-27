import { CarImage } from './CarImage.jsx';
import { Button } from './Button.jsx';
import { formatSom } from '../lib/format.js';
import styles from './CarCard.module.css';

const BODY_LABELS = {
  sedan: 'Sedan',
  hatchback: 'Xetchbek',
  SUV: 'SUV',
  minivan: 'Miniven',
};

export function CarCard({ car, onSelect }) {
  return (
    <article className={styles.card}>
      <CarImage
        src={car.imageUrl}
        alt={car.name}
        bodyType={car.bodyType}
        colorHex={car.colorHex}
      />
      <div className={styles.body}>
        <div className={styles.meta}>
          <span className={styles.badge}>{BODY_LABELS[car.bodyType] || car.bodyType}</span>
          <span className={styles.color}>{car.color}</span>
        </div>
        <h3 className={styles.title}>{car.name}</h3>
        <div className={styles.prices}>
          <div>
            <span className={styles.label}>Narxi</span>
            <strong className={`${styles.price} mono`}>{formatSom(car.price)}</strong>
          </div>
          {car.minMonthly > 0 && (
            <div className={styles.monthlyWrap}>
              <span className={styles.label}>Oyiga</span>
              <span className={`${styles.monthly} mono`}>{formatSom(car.minMonthly)} dan</span>
            </div>
          )}
        </div>
        {onSelect && (
          <Button variant="secondary" fullWidth onClick={() => onSelect(car)}>
            Hisoblash va olish
          </Button>
        )}
      </div>
    </article>
  );
}
