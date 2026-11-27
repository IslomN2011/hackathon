import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useLive } from '../../hooks/useLive.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateTimeUz, formatSom, maskCard } from '../../lib/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Button } from '../../components/Button.jsx';
import { Chip } from '../../components/Chip.jsx';
import { Modal } from '../../components/Modal.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import styles from './AdminUsers.module.css';

export function AdminUserDetail() {
  const { id } = useParams();
  const { push } = useToast();
  const { data, loading, reload } = useApi(`/api/admin/users/${id}`);

  const [tempPass, setTempPass] = useState('');
  const [resetting, setResetting] = useState(false);
  const [previewImg, setPreviewImg] = useState(null);
  const [flashBal, setFlashBal] = useState(false);
  const prevBal = useRef(null);

  useLive(() => {
    reload();
  }, 8000);

  const user = data?.user;

  useEffect(() => {
    if (!user) return;
    if (prevBal.current !== null && prevBal.current !== user.balance) {
      setFlashBal(true);
      const t = setTimeout(() => setFlashBal(false), 1200);
      prevBal.current = user.balance;
      return () => clearTimeout(t);
    }
    prevBal.current = user.balance;
  }, [user]);

  const handleResetPass = async () => {
    setResetting(true);
    try {
      const res = await api(`/api/admin/users/${id}/reset-password`, { method: 'POST' });
      setTempPass(res.tempPassword);
      push('Vaqtinchalik parol yaratildi.', 'success');
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setResetting(false);
    }
  };

  if (loading && !data) return <Skeleton height="300px" radius="14px" />;
  if (!user) return <div>Foydalanuvchi topilmadi.</div>;

  const docs = [
    { label: 'Profil rasmi', id: user.avatarFileId },
    { label: 'Pasport (old)', id: user.documents?.passportFrontId },
    { label: 'Pasport (orqa)', id: user.documents?.passportBackId },
    { label: "Daromad ma'lumotnomasi", id: user.documents?.incomeFileId },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Link to="/admin/users">← Foydalanuvchilar ro&apos;yxatiga qaytish</Link>

      <div className={styles.detailCard}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Avatar name={user.fullName} fileId={user.avatarFileId} size={56} />
            <div>
              <h1>{user.fullName}</h1>
              <div className="mono" style={{ color: 'var(--muted)' }}>
                {user.phone} · {maskCard(user.cardNumber)}
              </div>
            </div>
          </div>
          <div>
            <span style={{ fontSize: 12, color: 'var(--muted)', display: 'block' }}>Balans (jonli)</span>
            <strong className={`mono ${flashBal ? styles.flash : ''}`} style={{ fontSize: 22 }}>
              {formatSom(user.balance)}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <Button variant="secondary" size="sm" loading={resetting} onClick={handleResetPass}>
            Parolni tiklash
          </Button>
          {tempPass && (
            <span className="mono" style={{ padding: '6px 12px', background: 'var(--mint)', borderRadius: 8 }}>
              Vaqtinchalik parol: <strong>{tempPass}</strong>
            </span>
          )}
        </div>
      </div>

      <div className={styles.detailCard}>
        <h2>Hujjatlar</h2>
        <div className={styles.docsRow}>
          {docs.map((d) => (
            <div key={d.label} className={styles.docThumb}>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{d.label}</span>
              {d.id ? (
                <button
                  type="button"
                  className={styles.thumbBtn}
                  onClick={() => setPreviewImg({ label: d.label, url: `/files/${d.id}` })}
                >
                  <img src={`/files/${d.id}`} alt={d.label} />
                </button>
              ) : (
                <span style={{ fontSize: 13, color: 'var(--muted)' }}>Yuklanmagan</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.detailCard}>
        <h2>Kreditlar ({data.loans?.length || 0})</h2>
        {data.loans?.map((l) => (
          <div key={l._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBlock: 8, borderBottom: '1px solid var(--line)' }}>
            <div>
              <strong>{l.carName}</strong>
              <div className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>
                {formatSom(l.principal)} · {l.months} oy
              </div>
            </div>
            <Chip status={l.computedStatus || l.status} />
          </div>
        ))}
      </div>

      <div className={styles.detailCard}>
        <h2>O&apos;tkazmalar ({data.transfers?.length || 0})</h2>
        {data.transfers?.map((t) => (
          <div key={t._id} style={{ display: 'flex', justifyContent: 'space-between', paddingBlock: 8, borderBottom: '1px solid var(--line)' }}>
            <span>
              {t.type === 'phone' ? `Telefon: ${t.targetPhone}` : t.type === 'card' ? `Karta: ${maskCard(t.targetCard)}` : 'To\'ldirish'}
              <small style={{ display: 'block', color: 'var(--muted)' }}>{formatDateTimeUz(t.createdAt)}</small>
            </span>
            <strong className="mono">{formatSom(t.amount)}</strong>
          </div>
        ))}
      </div>

      <Modal open={Boolean(previewImg)} onClose={() => setPreviewImg(null)} title={previewImg?.label || 'Hujjat'}>
        {previewImg && (
          <img src={previewImg.url} alt={previewImg.label} style={{ width: '100%', borderRadius: 10 }} />
        )}
      </Modal>
    </div>
  );
}
