export function StorageMeter({ storage }) {
  if (!storage) return null;
  const pct = Math.min(100, storage.percent || 0);
  const barColor = pct >= 90 ? 'var(--clay)' : pct >= 70 ? 'var(--saffron)' : 'var(--emerald)';

  return (
    <div
      style={{
        background: 'var(--paper)',
        border: '1px solid var(--line)',
        borderRadius: 'var(--radius-card)',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>Ma&apos;lumotlar ombori (50 MB chegara)</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
          {storage.usedMb} / {storage.maxMb} MB ({pct}%)
        </span>
      </div>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: 'var(--sand)',
          overflow: 'hidden',
          border: '1px solid var(--line)',
        }}
      >
        <div
          style={{
            width: `${Math.max(2, pct)}%`,
            height: '100%',
            background: barColor,
            transition: 'width 200ms ease',
          }}
        />
      </div>
      {storage.softLimitReached && (
        <span style={{ fontSize: 12, color: 'var(--clay)', fontWeight: 600 }}>
          {storage.hardLimitReached
            ? "Ombor to'lgan (100%). Foydalanuvchilar uchun yozish to'xtatilgan."
            : "Ombor 90% dan oshdi. Yangi ro'yxatdan o'tish va yuklash cheklangan."}
        </span>
      )}
    </div>
  );
}
