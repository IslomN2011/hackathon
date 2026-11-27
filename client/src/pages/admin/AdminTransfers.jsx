import { useApi } from '../../hooks/useApi.js';
import { formatDateTimeUz, formatSom, maskCard } from '../../lib/format.js';
import { Chip } from '../../components/Chip.jsx';
import { DataTable } from '../../components/DataTable.jsx';

export function AdminTransfers() {
  const { data } = useApi('/api/admin/transfers');
  const columns = [
    { key: 'user', label: 'Yuboruvchi', render: (t) => t.userId?.fullName || '—' },
    {
      key: 'target',
      label: 'Qabul qiluvchi',
      render: (t) =>
        t.type === 'topup'
          ? "Balans to'ldirish"
          : t.type === 'phone'
            ? `${t.targetPhone} (${t.operator})`
            : `${t.recipientUserId?.fullName || t.recipientNameMasked} (${maskCard(t.targetCard)})`,
    },
    { key: 'amount', label: 'Summa', render: (t) => <strong className="mono">{formatSom(t.amount)}</strong> },
    { key: 'status', label: 'Holat', render: (t) => <Chip status={t.status} /> },
    { key: 'createdAt', label: 'Vaqt', render: (t) => <span className="mono">{formatDateTimeUz(t.createdAt)}</span> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1>O&apos;tkazmalar</h1>
      <DataTable caption="O'tkazmalar ro'yxati" columns={columns} rows={data?.transfers || []} />
    </div>
  );
}
