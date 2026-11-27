import { useState } from 'react';
import { api } from '../lib/api.js';
import { formatPhoneMask } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button } from '../components/Button.jsx';
import { Field } from '../components/Field.jsx';
import styles from './Contact.module.css';

export function Contact() {
  const { push } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api('/api/contact', {
        method: 'POST',
        body: { name, phone, text },
        skipAuthRedirect: true,
      });
      push("Murojaatingiz yuborildi. Tez orada bog'lanamiz.", 'success');
      setName('');
      setPhone('+998 ');
      setText('');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.head}>
        <h1>Aloqa</h1>
        <p>Savollaringiz bo&apos;lsa yozing yoki ofisimizga tashrif buyuring.</p>
      </div>

      <div className={styles.grid}>
        <form onSubmit={handleSubmit} className={styles.formCard}>
          <h2>Xabar yuborish</h2>
          <Field
            label="Ismingiz"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masalan, Azizbek"
            required
          />
          <Field
            label="Telefon raqamingiz"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
            placeholder="+998 90 123 45 67"
            required
          />
          <Field label="Xabar matni (1000 belgigacha)">
            <textarea
              className={styles.textarea}
              rows={4}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Savolingizni yozing…"
              required
            />
          </Field>
          <Button type="submit" variant="primary" loading={loading}>
            Yuborish
          </Button>
        </form>

        <div className={styles.infoCol}>
          <div className={styles.infoCard}>
            <h2>Ofis ma&apos;lumotlari</h2>
            <div className={styles.infoRow}>
              <span>Manzil</span>
              <strong>Toshkent sh., Amir Temur ko&apos;chasi, 108</strong>
            </div>
            <div className={styles.infoRow}>
              <span>Telefon</span>
              <strong className="mono">+998 71 200 00 00</strong>
            </div>
            <div className={styles.infoRow}>
              <span>Ish vaqti</span>
              <strong>Dushanba–Shanba, 09:00–18:00</strong>
            </div>
          </div>

          <div className={styles.mapCard}>
            <svg viewBox="0 0 420 220" fill="none" role="img" aria-label="Amir Temur ko'chasi 108 sxemasi">
              <rect width="420" height="220" rx="12" fill="#DCEBE3" />
              <path d="M0 95H420M0 155H420" stroke="#FFFCF6" strokeWidth="14" />
              <path d="M135 0V220M285 0V220" stroke="#FFFCF6" strokeWidth="16" />
              <rect x="160" y="34" width="96" height="44" rx="8" fill="#E2DACB" />
              <rect x="30" y="110" width="84" height="32" rx="6" fill="#E2DACB" />
              <text x="148" y="99" fill="#10201C" fontSize="11" fontFamily="Golos Text, sans-serif" fontWeight="600">
                Amir Temur ko&apos;chasi
              </text>
              <circle cx="285" cy="95" r="16" fill="#0C5B49" />
              <circle cx="285" cy="95" r="6" fill="#E9A23B" />
              <rect x="232" y="42" width="106" height="28" rx="8" fill="#10201C" />
              <text x="285" y="60" textAnchor="middle" fill="#FFFCF6" fontSize="12" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700">
                Karvon ofisi
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
