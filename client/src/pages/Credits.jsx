import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';

export function Credits() {
  const [cars, setCars] = useState([]);

  useEffect(() => {
    api('/api/cars', { skipAuthRedirect: true })
      .then((res) => setCars(res.cars || []))
      .catch(() => {});
  }, []);

  const withPhotos = cars.filter((c) => c.imageUrl);

  return (
    <div className="container" style={{ paddingBlock: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1>Rasm manbalari va mualliflik</h1>
        <p style={{ marginTop: 8, color: 'var(--muted)' }}>
          Karvon logotipi, shriftlar, ikonkalar va avtomobil siluetlari loyiha ichida saqlanadi.
          Tashqi rasm havolalari mavjud bo&apos;lsa, ularning muallifi va litsenziyasi quyida ko&apos;rsatiladi.
        </p>
      </div>

      {withPhotos.length === 0 ? (
        <div
          style={{
            background: 'var(--paper)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius-card)',
            padding: 24,
          }}
        >
          Hozircha barcha avtomobillar uchun loyiha ichidagi qo&apos;lda chizilgan SVG siluetlari ishlatilmoqda.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gap: 12,
            background: 'var(--paper)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius-card)',
            padding: 20,
          }}
        >
          {withPhotos.map((c) => (
            <div
              key={c._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                paddingBottom: 10,
                borderBottom: '1px solid var(--line)',
              }}
            >
              <strong>{c.name}</strong>
              <span style={{ color: 'var(--muted)', fontSize: 14 }}>
                {c.imageCredit || c.imageAuthor || 'Erkin litsenziya'}
                {c.imageLicense ? ` (${c.imageLicense})` : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      <div>
        <Link to="/credit">← Katalogga qaytish</Link>
      </div>
    </div>
  );
}
