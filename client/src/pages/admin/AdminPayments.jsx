import { useApi } from '../../hooks/useApi.js';
import { formatDateTimeUz, formatSom } from '../../lib/format.js';
import { DataTable } from '../../components/DataTable.jsx';

export function AdminPayments() {
  const { data } = useApi('/api/admin/payments');
  const columns = [
    { key: 'user', label: 'Mijoz', render: (p) => p.userId?.fullName || '—' },
    { key: 'loan', label: 'Kredit', render: (p) => p.loanId?.carName || '—' },
    { key: 'type', label: 'Turi', render: (p) => (p.type === 'early_payoff' ? "Muddatidan oldin" : "Oylik to'lov") },
    { key: 'amount', label: 'Summa', render: (p) => <strong className="mono">{formatSom(p.amount + (p.penalty || 0))}</strong> },
    { key: 'createdAt', label: 'Vaqt', render: (p) => <span className="mono">{formatDateTimeUz(p.createdAt)}</span> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1>To&apos;lovlar</h1>
      <DataTable caption="To'lovlar ro'yxati" columns={columns} rows={data?.payments || []} />
    </div>
  );
}
