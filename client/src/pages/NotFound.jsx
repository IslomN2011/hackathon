import { Link } from 'react-router-dom';
import { Button } from '../components/Button.jsx';

export function NotFound() {
  return (
    <div
      className="container"
      style={{
        paddingBlock: 80,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <span className="mono" style={{ fontSize: 56, fontWeight: 700, color: 'var(--emerald)' }}>
        404
      </span>
      <h1>Sahifa topilmadi</h1>
      <p style={{ color: 'var(--muted)' }}>
        Siz qidirayotgan manzil mavjud emas yoki ko&apos;chirilgan.
      </p>
      <Link to="/">
        <Button variant="primary">Bosh sahifaga qaytish</Button>
      </Link>
    </div>
  );
}
