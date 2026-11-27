import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateUz, formatSom } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { SuccessCheck } from '../../components/SuccessCheck.jsx';
import styles from './AppPages.module.css';

export function Pay() {
  const { user, refresh: refreshAuth } = useAuth();
  const { data, loading, reload } = useApi('/api/loans');
  const { push } = useToast();

  const activeLoans = (data?.loans || []).filter((l) => l.status === 'active');
  const [selectedId, setSelectedId] = useState('');
  const [paying, setPaying] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  useEffect(() => {
    if (activeLoans.length > 0 && !selectedId) {
      setSelectedId(activeLoans[0]._id);
    }
  }, [activeLoans, selectedId]);

  const loan = activeLoans.find((l) => l._id === selectedId) || activeLoans[0];
  const next = loan?.nextDueItem;
  const totalDue = (next?.payment || 0) + (next?.penalty || 0);

  const handlePay = async () => {
    if (!loan || !next) return;
    setPaying(true);
    try {
      const res = await api(`/api/loans/${loan._id}/pay`, {
        method: 'POST',
        body: { idempotencyKey: `pay-${loan._id}-${Date.now()}` },
      });
      setSuccessInfo({
        amount: res.totalPaid,
        recipient: loan.carName,
        subtitle: `${next.index}-oy to'lovi bajarildi`,
      });
      await Promise.all([reload(), refreshAuth()]);
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>Kredit to&apos;lash</h1>

      {loading && !data ? (
        <Skeleton height="220px" radius="14px" />
      ) : activeLoans.length === 0 ? (
        <div className={styles.card}>
          <p style={{ color: 'var(--muted)' }}>Sizda hozircha faol kreditlar yo&apos;q.</p>
          <Link to="/credit">
            <Button variant="primary">Kreditga ariza berish</Button>
          </Link>
        </div>
      ) : (
        <div className={styles.card}>
          <div className={styles.row}>
            <span style={{ color: 'var(--muted)' }}>Hisob balansi</span>
            <strong className="mono">{formatSom(user?.balance || 0)}</strong>
          </div>

          <Field label="Kreditni tanlang">
            <select
              className={styles.select}
              value={loan?._id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {activeLoans.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.carName} — oyiga {formatSom(l.monthlyPayment)}
                </option>
              ))}
            </select>
          </Field>

          {next && (
            <div className={styles.summary}>
              <div className={styles.row}>
                <span>To&apos;lov sanasi ({next.index}-oy)</span>
                <span className="mono">{formatDateUz(next.dueDate)}</span>
              </div>
              <div className={styles.row}>
                <span>Oylik to&apos;lov</span>
                <span className="mono">{formatSom(next.payment)}</span>
              </div>
              {next.penalty > 0 && (
                <div className={`${styles.row} ${styles.penaltyRow}`}>
                  <span>Kechikish jarimasi ({next.overdueDays} kun)</span>
                  <span className="mono">{formatSom(next.penalty)}</span>
                </div>
              )}
              <div className={`${styles.row} ${styles.totalRow}`}>
                <strong>Jami to&apos;lanadi</strong>
                <strong className="mono" style={{ color: 'var(--emerald)' }}>
                  {formatSom(totalDue)}
                </strong>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            fullWidth
            loading={paying}
            disabled={!next}
            onClick={handlePay}
          >
            Hisobdan to&apos;lash
          </Button>
        </div>
      )}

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
