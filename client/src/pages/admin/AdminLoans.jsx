import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateTimeUz, formatDateUz, formatSom } from '../../lib/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Button } from '../../components/Button.jsx';
import { Chip } from '../../components/Chip.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Sheet } from '../../components/Sheet.jsx';

export function AdminLoans() {
  const { push } = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [busyId, setBusyId] = useState('');

  const { data, reload } = useApi(
    `/api/admin/loans?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(q)}`,
    { deps: [statusFilter, q] }
  );

  const loans = data?.loans || [];

  const handleStatus = async (e, loanId, status) => {
    e.stopPropagation();
    setBusyId(loanId);
    try {
      await api(`/api/admin/loans/${loanId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      push(status === 'active' ? 'Kredit tasdiqlandi.' : 'Ariza rad etildi.', 'success');
      reload();
      if (selectedLoan?._id === loanId) setSelectedLoan(null);
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const openDetail = async (loan) => {
    try {
      const res = await api(`/api/admin/loans/${loan._id}`);
      setSelectedLoan(res.loan);
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const columns = [
    {
      key: 'user',
      label: 'Mijoz',
      render: (l) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar name={l.userId?.fullName} fileId={l.userId?.avatarFileId} size={30} />
          <span>{l.userId?.fullName || '—'}</span>
        </div>
      ),
    },
    { key: 'carName', label: 'Avtomobil' },
    { key: 'price', label: 'Narx', render: (l) => <span className="mono">{formatSom(l.price)}</span> },
    { key: 'downPayment', label: "Boshlang'ich", render: (l) => <span className="mono">{formatSom(l.downPayment)}</span> },
    { key: 'months', label: 'Muddat', render: (l) => <span className="mono">{l.months} oy ({l.annualRate}%)</span> },
    { key: 'monthlyPayment', label: 'Oyiga', render: (l) => <strong className="mono">{formatSom(l.monthlyPayment)}</strong> },
    {
      key: 'progress',
      label: "To'langan/Qolgan",
      render: (l) => (
        <span className="mono">
          {l.paidCount}/{l.months} ({formatSom(l.remainingPrincipal)})
        </span>
      ),
    },
    {
      key: 'nextDue',
      label: 'Keyingi sana',
      render: (l) => {
        if (!l.nextDueItem) return '—';
        if (l.nextDueItem.overdueDays > 0) {
          return <span style={{ color: 'var(--clay)', fontWeight: 600 }}>{l.nextDueItem.overdueDays} kun kechikdi</span>;
        }
        return <span className="mono">{formatDateUz(l.nextDueItem.dueDate)}</span>;
      },
    },
    { key: 'status', label: 'Holat', render: (l) => <Chip status={l.computedStatus || l.status} /> },
    {
      key: 'actions',
      label: 'Amallar',
      render: (l) => (
        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          {l.status === 'pending' && (
            <>
              <Button
                variant="emerald"
                size="sm"
                loading={busyId === l._id}
                onClick={(e) => handleStatus(e, l._id, 'active')}
              >
                Tasdiqlash
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={busyId === l._id}
                onClick={(e) => handleStatus(e, l._id, 'rejected')}
              >
                Rad etish
              </Button>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={() => openDetail(l)}>
            Jadval
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1>Kreditlar</h1>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <input
          type="search"
          placeholder="Mijoz yoki avtomobil…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{
            minHeight: 44,
            padding: '0 14px',
            borderRadius: 10,
            border: '1px solid var(--line)',
            background: 'var(--paper)',
            flex: '1 1 220px',
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            minHeight: 44,
            padding: '0 14px',
            borderRadius: 10,
            border: '1px solid var(--line)',
            background: 'var(--paper)',
          }}
        >
          <option value="">Barcha holatlar</option>
          <option value="pending">Kutilmoqda</option>
          <option value="active">Faol</option>
          <option value="overdue">Kechikkan</option>
          <option value="closed">Yopilgan</option>
          <option value="rejected">Rad etilgan</option>
        </select>
      </div>

      <DataTable
        caption="Kreditlar jadvali"
        columns={columns}
        rows={loans}
        onRowClick={openDetail}
      />

      <Sheet
        open={Boolean(selectedLoan)}
        onClose={() => setSelectedLoan(null)}
        title={selectedLoan ? `${selectedLoan.carName} — ${selectedLoan.userId?.fullName || ''}` : ''}
      >
        {selectedLoan && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Holat</span>
              <Chip status={selectedLoan.computedStatus || selectedLoan.status} />
            </div>
            {selectedLoan.schedule?.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>
                Ariza tasdiqlangandan so&apos;ng to&apos;lov jadvali tuziladi.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'var(--sand)' }}>
                      <th style={{ padding: 8 }}>#</th>
                      <th style={{ padding: 8 }}>Sana</th>
                      <th style={{ padding: 8 }}>To&apos;lov</th>
                      <th style={{ padding: 8 }}>Holat</th>
                      <th style={{ padding: 8 }}>To&apos;langan vaqti</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLoan.schedule.map((row) => (
                      <tr key={row.index} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td className="mono" style={{ padding: 8 }}>{row.index}</td>
                        <td className="mono" style={{ padding: 8 }}>{formatDateUz(row.dueDate)}</td>
                        <td className="mono" style={{ padding: 8 }}>{formatSom(row.payment)}</td>
                        <td style={{ padding: 8 }}><Chip status={row.status} /></td>
                        <td className="mono" style={{ padding: 8 }}>
                          {row.paidAt ? `${formatDateTimeUz(row.paidAt)} (${formatSom(row.paidAmount)})` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
