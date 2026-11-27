import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { detectOperator, formatCard, formatPhoneMask, formatSom } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { SuccessCheck } from '../../components/SuccessCheck.jsx';
import styles from './AppPages.module.css';

export function Transfer() {
  const { user, refresh: refreshAuth } = useAuth();
  const { push } = useToast();

  const [tab, setTab] = useState('card'); // 'card' | 'phone'
  const [phone, setPhone] = useState('+998 ');
  const [operator, setOperator] = useState('');
  const [cardInput, setCardInput] = useState('');
  const [lookup, setLookup] = useState(null);
  const [amount, setAmount] = useState('100000');
  const [sending, setSending] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const detectedOp = detectOperator(phone);
  const cleanCard = cardInput.replace(/\D/g, '');

  useEffect(() => {
    if (cleanCard.length !== 16) {
      setLookup(null);
      return;
    }

    api('/api/transfers/lookup-card', {
      method: 'POST',
      body: { cardNumber: cleanCard },
    })
      .then(setLookup)
      .catch((err) => setLookup({ error: err.message }));
  }, [cleanCard]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    const idempotencyKey = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      if (tab === 'phone') {
        const res = await api('/api/transfers/phone', {
          method: 'POST',
          body: {
            phone,
            operator: detectedOp || operator || 'Boshqa',
            amount: Number(amount),
            idempotencyKey,
          },
        });
        setSuccessInfo({
          amount: Number(amount),
          recipient: `${phone} (${res.transfer?.operator || detectedOp || operator})`,
          subtitle: "Mobil raqamga o'tkazma (demo)",
        });
      } else {
        const res = await api('/api/transfers/card', {
          method: 'POST',
          body: {
            cardNumber: cleanCard,
            amount: Number(amount),
            idempotencyKey,
          },
        });
        setSuccessInfo({
          amount: Number(amount),
          recipient: res.recipientNameMasked || formatCard(cleanCard),
          subtitle: res.transfer?.status === 'completed' ? "Karvon kartasiga o'tkazma" : "Kartaga o'tkazma (demo)",
        });
      }
      await refreshAuth();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>O&apos;tkazmalar</h1>

      <div className={styles.card}>
        <div className={styles.row}>
          <span style={{ color: 'var(--muted)' }}>Mavjud balans</span>
          <strong className="mono">{formatSom(user?.balance || 0)}</strong>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={tab === 'card' ? styles.tabActive : styles.tab}
            onClick={() => setTab('card')}
          >
            Kartaga o&apos;tkazma
          </button>
          <button
            type="button"
            className={tab === 'phone' ? styles.tabActive : styles.tab}
            onClick={() => setTab('phone')}
          >
            Telefon raqamga
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {tab === 'card' ? (
            <>
              <Field
                label="Qabul qiluvchi karta raqami (16 ta raqam)"
                inputMode="numeric"
                value={formatCard(cleanCard)}
                onChange={(e) => setCardInput(e.target.value.replace(/\D/g, '').slice(0, 16))}
                placeholder="9860 0000 0000 0000"
                required
              />
              {lookup && !lookup.error && (
                <div className={lookup.isSelf ? styles.lookupWarn : styles.lookupOk}>
                  {lookup.isSelf
                    ? "O'z kartangizga o'tkazish mumkin emas"
                    : `Qabul qiluvchi: ${lookup.ownerNameMasked}`}
                </div>
              )}
              {lookup?.error && <div className={styles.lookupWarn}>{lookup.error}</div>}
            </>
          ) : (
            <>
              <Field
                label="Telefon raqami"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
                placeholder="+998 90 123 45 67"
                required
              />
              {detectedOp ? (
                <div className={styles.lookupOk}>Operator: {detectedOp}</div>
              ) : (
                <Field label="Operatorni tanlang">
                  <select
                    className={styles.select}
                    value={operator}
                    onChange={(e) => setOperator(e.target.value)}
                    required
                  >
                    <option value="">Tanlang…</option>
                    <option value="Beeline">Beeline</option>
                    <option value="Ucell">Ucell</option>
                    <option value="Uzmobile">Uzmobile</option>
                    <option value="Mobiuz">Mobiuz</option>
                  </select>
                </Field>
              )}
            </>
          )}

          <Field
            label="Summa (1 000 – 5 000 000 so'm, komissiya 0)"
            type="number"
            inputMode="numeric"
            min={1000}
            max={5000000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={sending}
            disabled={tab === 'card' && (cleanCard.length !== 16 || lookup?.isSelf || Boolean(lookup?.error))}
          >
            O&apos;tkazish
          </Button>
        </form>
      </div>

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
