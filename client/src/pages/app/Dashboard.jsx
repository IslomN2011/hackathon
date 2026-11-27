import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatCard, formatDateTimeUz, formatDateUz, formatSom, maskCard } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const navigate = useNavigate();
  const { push } = useToast();
  const { data, loading, reload } = useApi('/api/me/dashboard');

  const [showCard, setShowCard] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState('1000000');
  const [topupLoading, setTopupLoading] = useState(false);

  const user = data?.user;
  const nextPayment = data?.nextPayment;
  const recent = data?.recentTransactions || [];

  const copyCard = async () => {
    if (!user?.cardNumber) return;
    try {
      await navigator.clipboard.writeText(user.cardNumber);
      push('Karta raqami nusxalandi.', 'success');
    } catch {
      push("Nusxalab bo'lmadi.", 'error');
    }
  };

  const handleTopup = async (e) => {
    e.preventDefault();
    setTopupLoading(true);
    try {
      await api('/api/me/topup', {
        method: 'POST',
        body: {
          amount: Number(topupAmount),
          idempotencyKey: `topup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        },
      });
      push("Hisobingiz demo mablag' bilan to'ldirildi.", 'success');
      setTopupOpen(false);
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setTopupLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className={styles.page}>
        <Skeleton height="190px" radius="14px" />
        <Skeleton height="120px" radius="14px" />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.greet}>
        <div>
          <h1>Salom, {user?.fullName?.split(' ')[0] || 'foydalanuvchi'}</h1>
          <p className={styles.sub}>Shaxsiy hisob va kreditlaringiz holati.</p>
        </div>
        <Link to="/app/loans" className={styles.loansLink}>
          Kreditlarim →
        </Link>
      </div>

      <div className={styles.topGrid}>
        <div className={styles.virtualCard}>
          <svg className={styles.cardPattern} aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="none">
            <circle cx="280" cy="30" r="90" fill="none" stroke="rgba(255,252,246,0.08)" strokeWidth="1.5" />
            <circle cx="280" cy="30" r="55" fill="none" stroke="rgba(233,162,59,0.14)" strokeWidth="1.5" />
          </svg>
          <div className={styles.cardTop}>
            <span className={styles.cardBrand}>
              karvon · {user?.cardBrand === 'uzcard' ? 'UZCARD' : 'HUMO'}
            </span>
            <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true">
              <rect width="34" height="24" rx="5" fill="#E9A23B" opacity="0.88" />
              <path d="M11 0v24M23 0v24M0 12h11M23 12h11" stroke="#10201C" strokeWidth="1.2" opacity="0.5" />
            </svg>
          </div>

          <div className={styles.balanceBlock}>
            <span className={styles.balLabel}>Joriy balans</span>
            <strong className={`${styles.balVal} mono`}>{formatSom(user?.balance || 0)}</strong>
          </div>

          <div className={styles.cardBottom}>
            <div className={styles.cardNumRow}>
              <span className="mono">
                {showCard ? formatCard(user?.cardNumber) : maskCard(user?.cardNumber)}
              </span>
              <span className="mono">{user?.cardExpiry || '12/29'}</span>
            </div>
            <div className={styles.cardActions}>
              <button type="button" className={styles.cardBtn} onClick={() => setShowCard((v) => !v)}>
                <Icon name="eye" size={16} />
                <span>{showCard ? 'Yashirish' : "Ko'rsatish"}</span>
              </button>
              <button type="button" className={styles.cardBtn} onClick={copyCard}>
                <Icon name="copy" size={16} />
                <span>Nusxalash</span>
              </button>
            </div>
          </div>
        </div>

        <div className={styles.sideCol}>
          <div className={styles.quickGrid}>
            <button type="button" className={styles.quickBtn} onClick={() => navigate('/app/pay')}>
              <Icon name="card" size={22} />
              <span>To&apos;lash</span>
            </button>
            <button type="button" className={styles.quickBtn} onClick={() => navigate('/app/transfer')}>
              <Icon name="transfer" size={22} />
              <span>O&apos;tkazma</span>
            </button>
            <button type="button" className={styles.quickBtn} onClick={() => setTopupOpen(true)}>
              <Icon name="plus" size={22} />
              <span>To&apos;ldirish</span>
            </button>
          </div>

          <div className={styles.nextCard}>
            <span className={styles.nextLabel}>Keyingi kredit to&apos;lovi</span>
            {nextPayment ? (
              <>
                <div className={styles.nextHead}>
                  <strong>{nextPayment.carName}</strong>
                  <span className={nextPayment.isOverdue ? styles.overdueTag : styles.dueTag}>
                    {nextPayment.isOverdue
                      ? `${Math.abs(nextPayment.daysLeft)} kun kechikdi`
                      : `${nextPayment.daysLeft} kun qoldi`}
                  </span>
                </div>
                <div className={styles.nextRow}>
                  <span className="mono">{formatDateUz(nextPayment.dueDate)}</span>
                  <strong className="mono">
                    {formatSom(nextPayment.amount + (nextPayment.penalty || 0))}
                  </strong>
                </div>
                <Button variant="primary" size="sm" onClick={() => navigate('/app/pay')}>
                  Hozir to&apos;lash
                </Button>
              </>
            ) : (
              <p className={styles.noDue}>Hozircha faol to&apos;lov jadvali yo&apos;q.</p>
            )}
          </div>
        </div>
      </div>

      <section className={styles.recentSec}>
        <div className={styles.recentHead}>
          <h2>Oxirgi 5 amal</h2>
          <Link to="/app/history">Barchasi →</Link>
        </div>

        {recent.length === 0 ? (
          <div className={styles.empty}>Hali amallar bajarilmagan.</div>
        ) : (
          <div className={styles.txList}>
            {recent.map((tx) => (
              <div key={tx.id} className={styles.txRow}>
                <div>
                  <div className={styles.txTitle}>{tx.title}</div>
                  <div className={styles.txDate}>{formatDateTimeUz(tx.createdAt)}</div>
                </div>
                <strong className={`${tx.amount >= 0 ? styles.plus : styles.minus} mono`}>
                  {tx.amount >= 0 ? `+${formatSom(tx.amount)}` : formatSom(tx.amount)}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={topupOpen} onClose={() => setTopupOpen(false)} title="Hisobni to'ldirish (demo)">
        <form onSubmit={handleTopup} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field
            label="Summa (so'm)"
            type="number"
            inputMode="numeric"
            min={10000}
            max={50000000}
            step={10000}
            value={topupAmount}
            onChange={(e) => setTopupAmount(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" fullWidth loading={topupLoading}>
            Balansga qo&apos;shish
          </Button>
        </form>
      </Modal>
    </div>
  );
}
