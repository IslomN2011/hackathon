import { useState } from 'react';
import { CarSilhouette } from '../assets/silhouettes/CarSilhouette.jsx';
import { Skeleton } from './Skeleton.jsx';
import styles from './CarImage.module.css';

export function CarImage({ src, alt, bodyType = 'sedan', colorHex = '#0C5B49', className = '' }) {
  const [status, setStatus] = useState(src ? 'loading' : 'fallback');

  return (
    <div className={`${styles.frame} ${className}`}>
      {status === 'loading' && <Skeleton width="100%" height="100%" radius="12px" className={styles.skel} />}
      {src && status !== 'fallback' ? (
        <img
          src={src}
          alt={alt}
          width={800}
          height={500}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={styles.img}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('fallback')}
        />
      ) : (
        <div className={styles.silhouetteWrap}>
          <CarSilhouette bodyType={bodyType} colorHex={colorHex} className={styles.svg} />
        </div>
      )}
    </div>
  );
}
