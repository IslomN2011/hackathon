import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { compressImage } from '../lib/compressImage.js';
import { formatPhoneMask } from '../lib/format.js';
import { Button } from '../components/Button.jsx';
import { Field } from '../components/Field.jsx';
import styles from './Auth.module.css';

export function Register() {
  const { register } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      push("Parol kamida 8 ta belgidan iborat bo'lishi kerak.", 'error');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('fullName', fullName);
      fd.append('phone', phone);
      fd.append('password', password);
      if (avatar) {
        fd.append('avatar', await compressImage(avatar));
      }

      await register(fd);
      push("Ro'yxatdan o'tdingiz! Sizga virtual karta va 2 000 000 so'm demo balans berildi.", 'success');
      navigate('/', { replace: true });
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`container ${styles.wrap}`}>
      <form onSubmit={handleSubmit} className={styles.card}>
        <h1>Ro&apos;yxatdan o&apos;tish</h1>
        <p className={styles.sub}>
          Virtual karta va 2 000 000 so&apos;m demo balans avtomatik ochiladi.
        </p>

        <Field
          label="Ism-familiya"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Azizbek Karimov"
          required
        />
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
          label="Parol (kamida 8 belgi)"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          placeholder="••••••••"
          required
        />
        <Field label="Profil rasmi (ixtiyoriy)">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setAvatar(e.target.files?.[0] || null)}
          />
        </Field>

        <Button type="submit" variant="primary" fullWidth loading={loading}>
          Hisob ochish
        </Button>

        <div className={styles.footer}>
          Allaqachon hisobingiz bormi? <Link to="/login">Kirish</Link>
        </div>
      </form>
    </div>
  );
}
