import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatSom } from '../../lib/format.js';
import { Button } from '../../components/Button.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Field } from '../../components/Field.jsx';
import { Modal } from '../../components/Modal.jsx';

const EMPTY = { name: '', brand: '', bodyType: 'sedan', price: '', color: 'oq', colorHex: '#F4F3EE', imageUrl: '' };

export function AdminCars() {
  const { data, reload } = useApi('/api/cars');
  const { push } = useToast();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setForm(EMPTY);
    setEditing('new');
  };

  const openEdit = (car) => {
    setForm({
      name: car.name,
      brand: car.brand,
      bodyType: car.bodyType,
      price: String(car.price),
      color: car.color,
      colorHex: car.colorHex || '#10201C',
      imageUrl: car.imageUrl || '',
    });
    setEditing(car._id);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing === 'new') {
        await api('/api/admin/cars', { method: 'POST', body: { ...form, price: Number(form.price) } });
        push("Avtomobil qo'shildi.", 'success');
      } else {
        await api(`/api/admin/cars/${editing}`, { method: 'PATCH', body: { ...form, price: Number(form.price) } });
        push('Avtomobil yangilandi.', 'success');
      }
      setEditing(null);
      reload();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api(`/api/admin/cars/${id}`, { method: 'DELETE' });
      push("Avtomobil o'chirildi.", 'success');
      reload();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const columns = [
    { key: 'name', label: 'Model' },
    { key: 'bodyType', label: 'Kuzov' },
    { key: 'color', label: 'Rang' },
    { key: 'price', label: 'Narx', render: (c) => <strong className="mono">{formatSom(c.price)}</strong> },
    {
      key: 'actions',
      label: 'Amallar',
      render: (c) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>Tahrir</Button>
          <Button variant="danger" size="sm" onClick={() => handleDelete(c._id)}>O&apos;chirish</Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Avtomobillar</h1>
        <Button variant="primary" size="sm" onClick={openNew}>+ Qo&apos;shish</Button>
      </div>

      <DataTable caption="Avtomobillar" columns={columns} rows={data?.cars || []} />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? "Avtomobil qo'shish" : 'Avtomobilni tahrirlash'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Model nomi" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Field label="Brend" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} required />
          <Field label="Kuzov turi">
            <select
              value={form.bodyType}
              onChange={(e) => setForm({ ...form, bodyType: e.target.value })}
              style={{ minHeight: 48, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--paper)' }}
            >
              <option value="sedan">Sedan</option>
              <option value="hatchback">Xetchbek</option>
              <option value="SUV">SUV</option>
              <option value="minivan">Miniven</option>
            </select>
          </Field>
          <Field label="Narx (so'm)" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <Field label="Rang" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} required />
          <Field label="Rasm URL (ixtiyoriy)" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          <Button type="submit" variant="primary" loading={saving}>Saqlash</Button>
        </form>
      </Modal>
    </div>
  );
}
