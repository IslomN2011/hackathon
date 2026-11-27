import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useLive } from '../../hooks/useLive.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateUz, formatSom, maskCard } from '../../lib/format.js';
import { Avatar } from '../../components/Avatar.jsx';
import { Button } from '../../components/Button.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import styles from './AdminUsers.module.css';

export function AdminUsers() {
  const navigate = useNavigate();
  const { push } = useToast();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [expandedHashes, setExpandedHashes] = useState({});
  const [flashedIds, setFlashedIds] = useState({});
  const prevBalancesRef = useRef({});

  const { data, reload } = useApi(
    `/api/admin/users?q=${encodeURIComponent(q)}&page=${page}`,
    { deps: [q, page] }
  );

  useLive(() => {
    reload();
  }, 8000);

  const users = data?.users || [];

  useEffect(() => {
    const prev = prevBalancesRef.current;
    const newlyChanged = {};
    for (const u of users) {
      if (prev[u._id] !== undefined && prev[u._id] !== u.balance) {
        newlyChanged[u._id] = true;
      }
      prev[u._id] = u.balance;
    }

    if (Object.keys(newlyChanged).length > 0) {
      setFlashedIds((f) => ({ ...f, ...newlyChanged }));
      const timer = setTimeout(() => {
        setFlashedIds({});
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [users]);

  const copyText = async (e, text) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      push('Nusxalandi.', 'success');
    } catch {
      push("Nusxalab bo'lmadi.", 'error');
    }
  };

  const toggleHash = (e, id) => {
    e.stopPropagation();
    setExpandedHashes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const exportCsv = () => {
    const header = ['Ism', 'Telefon', 'Balans', 'Karta', 'Kreditlar', "Ro'yxatdan o'tgan"];
    const rows = users.map((u) => [
      `"${u.fullName}"`,
      u.phone,
      u.balance,
      maskCard(u.cardNumber),
      u.loansCount,
      formatDateUz(u.createdAt),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'karvon-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'fullName',
      label: 'Mijoz',
      render: (u) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={u.fullName} fileId={u.avatarFileId} size={34} />
          <span>{u.fullName}</span>
        </div>
      ),
    },
    { key: 'phone', label: 'Telefon', render: (u) => <span className="mono">{u.phone}</span> },
    {
      key: 'balance',
      label: 'Balans',
      render: (u) => (
        <strong className={`mono ${flashedIds[u._id] ? styles.flash : ''}`}>
          {formatSom(u.balance)}
        </strong>
      ),
    },
    { key: 'cardNumber', label: 'Karta', render: (u) => <span className="mono">{maskCard(u.cardNumber)}</span> },
    { key: 'createdAt', label: 'Sana', render: (u) => <span className="mono">{formatDateUz(u.createdAt)}</span> },
    { key: 'loansCount', label: 'Kreditlar', render: (u) => <span className="mono">{u.loansCount}</span> },
    {
      key: 'passwordHash',
      label: 'Parol heshi',
      render: (u) => {
        const isFull = expandedHashes[u._id];
        return (
          <div className={styles.hashCell} onClick={(e) => e.stopPropagation()}>
            <code className="mono" style={{ fontSize: 12 }}>
              {isFull ? u.passwordHash : `${(u.passwordHash || '').slice(0, 14)}…`}
            </code>
            <button type="button" className={styles.miniBtn} onClick={(e) => toggleHash(e, u._id)}>
              {isFull ? 'Qisqa' : "To'liq"}
            </button>
            <button type="button" className={styles.miniBtn} onClick={(e) => copyText(e, u.passwordHash)}>
              Nusxa
            </button>
          </div>
        );
      },
    },
  ];

  const pagination = data?.pagination;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
        <h1>Foydalanuvchilar</h1>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          CSV eksport
        </Button>
      </div>

      <input
        type="search"
        placeholder="Ism yoki telefon bo'yicha qidirish…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        className={styles.search}
      />

      <DataTable
        caption="Foydalanuvchilar ro'yxati"
        columns={columns}
        rows={users}
        onRowClick={(u) => navigate(`/admin/users/${u._id}`)}
      />

      {pagination && pagination.pages > 1 && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Oldingi
          </Button>
          <span className="mono" style={{ alignSelf: 'center', fontSize: 13 }}>
            {page} / {pagination.pages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
            Keyingi
          </Button>
        </div>
      )}
    </div>
  );
}
