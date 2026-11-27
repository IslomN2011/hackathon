import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { compressImage } from '../../lib/compressImage.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import styles from './AppPages.module.css';

export function Profile() {
  const { user, refresh } = useAuth();
  const { push } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [passportFront, setPassportFront] = useState(null);
  const [passportBack, setPassportBack] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { fullName };
      if (newPassword) {
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
      }
      await api('/api/me', { method: 'PATCH', body });
      await refresh();
      setCurrentPassword('');
      setNewPassword('');
      push("Profil ma'lumotlari saqlandi.", 'success');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocs = async (e) => {
    e.preventDefault();
    if (!avatarFile && !passportFront && !passportBack) {
      push("Yuklash uchun fayl tanlang.", 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      if (avatarFile) fd.append('avatar', await compressImage(avatarFile));
      if (passportFront) fd.append('passportFront', await compressImage(passportFront));
      if (passportBack) fd.append('passportBack', await compressImage(passportBack));
      await api('/api/me/documents', { method: 'POST', body: fd });
      await refresh();
      setAvatarFile(null);
      setPassportFront(null);
      setPassportBack(null);
      push("Hujjatlar yangilandi.", 'success');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>Profil</h1>

      <div className={styles.card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar name={user?.fullName} fileId={user?.avatarFileId} size={64} />
          <div>
            <strong style={{ fontSize: 18 }}>{user?.fullName}</strong>
            <div className="mono" style={{ color: 'var(--muted)', fontSize: 14 }}>
              {user?.phone}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field
            label="Ism-familiya"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Field
            label="Joriy parol (parolni o'zgartirish uchun)"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Field
            label="Yangi parol (kamida 8 belgi)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Button type="submit" variant="primary" loading={saving}>
            Saqlash
          </Button>
        </form>
      </div>

      <div className={styles.card}>
        <h2>Hujjatlar holati</h2>
        <div className={styles.docGrid}>
          <div className={styles.docBox}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Pasport (old)</span>
            <strong>{user?.documents?.passportFrontId ? 'Yuklangan' : 'Yuklanmagan'}</strong>
          </div>
          <div className={styles.docBox}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Pasport (orqa)</span>
            <strong>{user?.documents?.passportBackId ? 'Yuklangan' : 'Yuklanmagan'}</strong>
          </div>
          <div className={styles.docBox}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Daromad ma&apos;lumotnomasi</span>
            <strong>{user?.documents?.incomeFileId ? 'Yuklangan' : 'Ixtiyoriy'}</strong>
          </div>
        </div>

        <form onSubmit={handleUploadDocs} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Profil rasmini almashtirish">
            <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
          </Field>
          <Field label="Pasport old tomoni">
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setPassportFront(e.target.files?.[0] || null)} />
          </Field>
          <Field label="Pasport orqa tomoni">
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setPassportBack(e.target.files?.[0] || null)} />
          </Field>
          <Button type="submit" variant="secondary" loading={uploading}>
            Hujjatlarni yuklash
          </Button>
        </form>
      </div>
    </div>
  );
}
