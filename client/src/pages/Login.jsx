import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPhoneMask } from '../lib/format.js';
import { Button } from '../components/Button.jsx';
import { Field } from '../components/Field.jsx';
import styles from './Auth.module.css';

export function Login() {
  const { login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [phone, setPhone] = useState('+998 ');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(phone, password);
      const next = searchParams.get('next');
      if (next && next.startsWith('/')) {
        navigate(next, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/app', { replace: true });
      }
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`container ${styles.wrap}`}>
      <form onSubmit={handleSubmit} className={styles.card}>
        <h1>Tizimga kirish</h1>
        <p className={styles.sub}>Telefon raqamingiz va parolni kiriting.</p>

        <Field
          label="Telefon raqami"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
          placeholder="+998 90 123 45 67"
          required
        />
        <Field
          label="Parol"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />

        <Button type="submit" variant="primary" fullWidth loading={loading}>
          Kirish
        </Button>

        <div className={styles.footer}>
          Hisobingiz yo&apos;qmi? <Link to="/register">Ro&apos;yxatdan o&apos;tish</Link>
        </div>
      </form>
    </div>
  );
}
