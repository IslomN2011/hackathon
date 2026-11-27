import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { formatDateTimeUz, formatDateUz, formatSom } from '../../lib/format.js';
import { Skeleton } from '../../components/Skeleton.jsx';
import styles from './AppPages.module.css';

const FILTERS = [
  { key: 'all', label: 'Hammasi' },
  { key: 'payments', label: "To'lovlar" },
  { key: 'transfers', label: "O'tkazmalar" },
  { key: 'topups', label: 'Kirim' },
];

export function History() {
  const [type, setType] = useState('all');
  const { data, loading } = useApi(`/api/me/transactions?type=${type}`, { deps: [type] });

  const items = data?.items || [];
  const grouped = items.reduce((acc, item) => {
    const key = formatDateUz(item.createdAt);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className={styles.page}>
      <h1>Amallar tarixi</h1>

      <div className={styles.filterRow}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={type === f.key ? styles.filterActive : styles.filterBtn}
            onClick={() => setType(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <Skeleton height="220px" radius="14px" />
      ) : items.length === 0 ? (
        <div className={styles.card}>Bu bo&apos;limda hali amallar yo&apos;q.</div>
      ) : (
        Object.entries(grouped).map(([date, list]) => (
          <div key={date} className={styles.dateGroup}>
            <span className={`${styles.dateTitle} mono`}>{date}</span>
            <div className={styles.txList}>
              {list.map((tx) => (
                <div key={tx.id} className={styles.txRow}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{tx.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {formatDateTimeUz(tx.createdAt)}
                    </div>
                  </div>
                  <strong
                    className="mono"
                    style={{ color: tx.amount >= 0 ? 'var(--ok)' : 'var(--ink)', whiteSpace: 'nowrap' }}
                  >
                    {tx.amount >= 0 ? `+${formatSom(tx.amount)}` : formatSom(tx.amount)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
