import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDateTimeUz } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';

export function AdminMessages() {
  const { data, reload } = useApi('/api/admin/messages');
  const { push } = useToast();

  const markRead = async (id) => {
    try {
      await api(`/api/admin/messages/${id}/read`, { method: 'PATCH' });
      reload();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const messages = data?.messages || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1>Murojaatlar</h1>
      {messages.length === 0 ? (
        <div style={{ background: 'var(--paper)', padding: 24, borderRadius: 14, border: '1px solid var(--line)' }}>
          Murojaatlar yo&apos;q.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {messages.map((m) => (
            <div
              key={m._id}
              style={{
                background: 'var(--paper)',
                border: '1px solid var(--line)',
                borderRadius: 14,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                opacity: m.isRead ? 0.72 : 1,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <strong>{m.name} · <span className="mono">{m.phone}</span></strong>
                <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {formatDateTimeUz(m.createdAt)}
                </span>
              </div>
              <p>{m.text}</p>
              {!m.isRead && (
                <div>
                  <Button variant="secondary" size="sm" onClick={() => markRead(m._id)}>
                    O&apos;qildi deb belgilash
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
