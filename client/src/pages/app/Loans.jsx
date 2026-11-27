import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateUz, formatSom } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';
import { Chip } from '../../components/Chip.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { SuccessCheck } from '../../components/SuccessCheck.jsx';
import styles from './Loans.module.css';

export function Loans() {
  const { data, loading, reload } = useApi('/api/loans');
  const { push } = useToast();
  const [expandedId, setExpandedId] = useState(null);
  const [closeLoan, setCloseLoan] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const loans = data?.loans || [];

  const handlePayMonth = async (loan) => {
    setSubmitting(true);
    try {
      const res = await api(`/api/loans/${loan._id}/pay`, {
        method: 'POST',
        body: { idempotencyKey: `pay-${loan._id}-${Date.now()}` },
      });
      setSuccessInfo({
        amount: res.totalPaid,
        recipient: loan.carName,
        subtitle: "Oylik kredit to'lovi qabul qilindi",
      });
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEarlyClose = async () => {
    if (!closeLoan) return;
    setSubmitting(true);
    try {
      const res = await api(`/api/loans/${closeLoan._id}/close`, {
        method: 'POST',
        body: { idempotencyKey: `close-${closeLoan._id}-${Date.now()}` },
      });
      setCloseLoan(null);
      setSuccessInfo({
        amount: res.totalPaid,
        recipient: closeLoan.carName,
        subtitle: "Kredit muddatidan oldin to'liq yopildi",
      });
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1>Kreditlarim</h1>
        <Link to="/credit">
          <Button variant="primary" size="sm">+ Yangi ariza</Button>
        </Link>
      </div>

      {loading && !data ? (
        <Skeleton height="180px" radius="14px" />
      ) : loans.length === 0 ? (
        <div className={styles.empty}>
          <p>Sizda hali kredit arizalari yo&apos;q.</p>
          <Link to="/credit">
            <Button variant="secondary" size="sm">Avtomobil tanlash</Button>
          </Link>
        </div>
      ) : (
        <div className={styles.list}>
          {loans.map((loan) => {
            const pct = loan.months ? Math.round((loan.paidCount / loan.months) * 100) : 0;
            const isOpen = expandedId === loan._id;
            const isActive = loan.status === 'active';

            return (
              <article key={loan._id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <h3>{loan.carName}</h3>
                    <span className={styles.meta}>
                      {loan.months} oy · yillik {loan.annualRate}%
                    </span>
                  </div>
                  <Chip status={loan.computedStatus || loan.status} />
                </div>

                <div className={styles.numsGrid}>
                  <div>
                    <span className={styles.lbl}>Kredit summasi</span>
                    <strong className="mono">{formatSom(loan.principal)}</strong>
                  </div>
                  <div>
                    <span className={styles.lbl}>Oylik to&apos;lov</span>
                    <strong className="mono">{formatSom(loan.monthlyPayment)}</strong>
                  </div>
                  <div>
                    <span className={styles.lbl}>Qolgan asosiy qarz</span>
                    <strong className="mono">{formatSom(loan.remainingPrincipal)}</strong>
                  </div>
                </div>

                {loan.status !== 'pending' && loan.status !== 'rejected' && (
                  <div className={styles.progressWrap}>
                    <div className={styles.progressMeta}>
                      <span>To&apos;langan oylar</span>
                      <span className="mono">{loan.paidCount} / {loan.months} ({pct}%)</span>
                    </div>
                    <div className={styles.progressBar}>
                      <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}

                {loan.status === 'rejected' && loan.rejectionReason && (
                  <div className={styles.rejectReason}>Sabab: {loan.rejectionReason}</div>
                )}

                <div className={styles.actions}>
                  {loan.schedule?.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setExpandedId(isOpen ? null : loan._id)}
                    >
                      {isOpen ? 'Jadvalni yopish' : "To'lov jadvali"}
                    </Button>
                  )}
                  {isActive && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={submitting}
                        onClick={() => handlePayMonth(loan)}
                      >
                        To&apos;lash
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCloseLoan(loan)}
                      >
                        Muddatidan oldin yopish
                      </Button>
                    </>
                  )}
                </div>

                {isOpen && loan.schedule?.length > 0 && (
                  <div className={styles.schedWrap}>
                    <table className={styles.schedTable}>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Sana</th>
                          <th>To&apos;lov</th>
                          <th>Asosiy</th>
                          <th>Foiz</th>
                          <th>Qoldiq</th>
                          <th>Holat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loan.schedule.map((row) => (
                          <tr key={row.index}>
                            <td className="mono">{row.index}</td>
                            <td className="mono">{formatDateUz(row.dueDate)}</td>
                            <td className="mono">{formatSom(row.payment)}</td>
                            <td className="mono">{formatSom(row.principal)}</td>
                            <td className="mono">{formatSom(row.interest)}</td>
                            <td className="mono">{formatSom(row.balance)}</td>
                            <td>
                              <Chip status={row.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(closeLoan)}
        onClose={() => setCloseLoan(null)}
        title="Muddatidan oldin yopish"
      >
        {closeLoan && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p>
              <strong>{closeLoan.carName}</strong> kreditini to&apos;liq yopish uchun
              qolgan asosiy qarz va joriy oy foizi hisoblanadi:
            </p>
            <div
              style={{
                padding: 16,
                background: 'var(--sand)',
                borderRadius: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>Jami to&apos;lov</span>
              <strong className="mono" style={{ fontSize: 20, color: 'var(--emerald)' }}>
                {formatSom(closeLoan.earlyPayoffAmount)}
              </strong>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={() => setCloseLoan(null)}>
                Bekor qilish
              </Button>
              <Button variant="primary" loading={submitting} onClick={handleEarlyClose}>
                Tasdiqlash va yopish
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <SuccessCheck
        open={Boolean(successInfo)}
        amount={successInfo?.amount}
        recipient={successInfo?.recipient}
        subtitle={successInfo?.subtitle}
        onClose={() => setSuccessInfo(null)}
      />
    </div>
  );
}
