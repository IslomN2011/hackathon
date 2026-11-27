import { useEffect, useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';

export function AdminSettings() {
  const { data } = useApi('/api/admin/settings');
  const { push } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/admin/settings', {
        method: 'PATCH',
        body: {
          rates: form.rates,
          minDownPaymentPercent: Number(form.minDownPaymentPercent),
          penaltyDailyPercent: Number(form.penaltyDailyPercent),
          penaltyMaxPercent: Number(form.penaltyMaxPercent),
          transferMinAmount: Number(form.transferMinAmount),
          transferMaxAmount: Number(form.transferMaxAmount),
          transferDailyLimit: Number(form.transferDailyLimit),
        },
      });
      push('Sozlamalar saqlandi.', 'success');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 640 }}>
      <h1>Tizim sozlamalari</h1>
      <form
        onSubmit={handleSave}
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line)',
          borderRadius: 14,
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <h3>Yillik foiz stavkalari (%)</h3>
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}>
          {['12', '24', '36', '48', '60'].map((m) => (
            <Field
              key={m}
              label={`${m} oy`}
              type="number"
              step="0.5"
              value={form.rates?.[m] ?? ''}
              onChange={(e) =>
                setForm({ ...form, rates: { ...form.rates, [m]: Number(e.target.value) } })
              }
            />
          ))}
        </div>

        <Field
          label="Minimal boshlang'ich to'lov (%)"
          type="number"
          value={form.minDownPaymentPercent}
          onChange={(e) => setForm({ ...form, minDownPaymentPercent: e.target.value })}
        />
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' }}>
          <Field
            label="Kunlik jarima (%)"
            type="number"
            step="0.01"
            value={form.penaltyDailyPercent}
            onChange={(e) => setForm({ ...form, penaltyDailyPercent: e.target.value })}
          />
          <Field
            label="Maksimal jarima (%)"
            type="number"
            value={form.penaltyMaxPercent}
            onChange={(e) => setForm({ ...form, penaltyMaxPercent: e.target.value })}
          />
        </div>

        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <Field
            label="Min o'tkazma"
            type="number"
            value={form.transferMinAmount}
            onChange={(e) => setForm({ ...form, transferMinAmount: e.target.value })}
          />
          <Field
            label="Maks o'tkazma"
            type="number"
            value={form.transferMaxAmount}
            onChange={(e) => setForm({ ...form, transferMaxAmount: e.target.value })}
          />
          <Field
            label="Kunlik limit"
            type="number"
            value={form.transferDailyLimit}
            onChange={(e) => setForm({ ...form, transferDailyLimit: e.target.value })}
          />
        </div>

        <Button type="submit" variant="primary" loading={saving}>
          Saqlash
        </Button>
      </form>
    </div>
  );
}
