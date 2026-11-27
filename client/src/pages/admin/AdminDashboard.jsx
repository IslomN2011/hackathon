import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatSom } from '../../lib/format.js';
import { BarChart } from '../../components/BarChart.jsx';
import { Button } from '../../components/Button.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { StorageMeter } from '../../components/StorageMeter.jsx';

export function AdminDashboard() {
  const { data, loading, reload } = useApi('/api/admin/stats');
  const { push } = useToast();
  const [cleaning, setCleaning] = useState(false);

  const handleCleanup = async () => {
    setCleaning(true);
    try {
      await api('/api/admin/storage/cleanup', { method: 'POST' });
      push("O'qilgan murojaatlar tozalandi.", 'success');
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setCleaning(false);
    }
  };

  if (loading && !data) {
    return <Skeleton height="320px" radius="14px" />;
  }

  const kpis = [
    { label: 'Foydalanuvchilar', value: data?.usersCount ?? 0 },
    { label: 'Faol kreditlar', value: data?.activeLoansCount ?? 0 },
    { label: 'Umumiy qarz qoldig\'i', value: formatSom(data?.totalDebtRemaining || 0), mono: true },
    { label: 'Shu oy tushumi', value: formatSom(data?.thisMonthRevenue || 0), mono: true },
    { label: 'Kechikkanlar', value: data?.overdueLoansCount ?? 0, danger: (data?.overdueLoansCount || 0) > 0 },
  ];

  const overdueColumns = [
    { key: 'user', label: 'Mijoz', render: (r) => r.user?.fullName || '—' },
    { key: 'carName', label: 'Avtomobil' },
    { key: 'overdueDays', label: 'Kechikish', render: (r) => <span className="mono">{r.overdueDays} kun</span> },
    { key: 'amountDue', label: 'Summa', render: (r) => <strong className="mono">{formatSom(r.amountDue)}</strong> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <h1>Boshqaruv paneli</h1>

      <div
        style={{
          display: 'grid',
          gap: 12,
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              background: 'var(--paper)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--radius-card)',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>{k.label}</span>
            <strong
              className={k.mono ? 'mono' : ''}
              style={{ fontSize: 20, color: k.danger ? 'var(--clay)' : 'var(--ink)' }}
            >
              {k.value}
            </strong>
          </div>
        ))}
      </div>

      <div
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius-card)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h2>Oxirgi 6 oylik tushum</h2>
        <BarChart data={data?.last6MonthsRevenue || []} />
      </div>

      <StorageMeter storage={data?.storage} />
      <div>
        <Button variant="secondary" size="sm" loading={cleaning} onClick={handleCleanup}>
          O&apos;qilgan murojaatlarni tozalash
        </Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Kechikkan to&apos;lovlar</h2>
          <Link to="/admin/loans">Barcha kreditlar →</Link>
        </div>
        <DataTable
          caption="Kechikkan kreditlar"
          columns={overdueColumns}
          rows={data?.overdueList || []}
          keyField="id"
          emptyText="Kechikkan to'lovlar yo'q."
        />
      </div>
    </div>
  );
}
