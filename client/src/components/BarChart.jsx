import { formatNumber } from '../lib/format.js';

export function BarChart({ data = [] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.amount || 0));

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox="0 0 560 200"
        style={{ width: '100%', minWidth: 300, height: 'auto' }}
        role="img"
        aria-label="Oxirgi 6 oylik tushum grafigi"
      >
        <line x1="20" y1="160" x2="540" y2="160" stroke="#E2DACB" strokeWidth="1.5" />
        {data.map((item, idx) => {
          const barW = 54;
          const gap = 30;
          const x = 32 + idx * (barW + gap);
          const ratio = (item.amount || 0) / maxVal;
          const h = Math.max(6, Math.round(ratio * 115));
          const y = 160 - h;
          const mln = item.amount >= 1_000_000 ? `${(item.amount / 1_000_000).toFixed(1)}M` : formatNumber(item.amount);

          return (
            <g key={item.month}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx="6"
                fill={idx === data.length - 1 ? '#E9A23B' : '#0C5B49'}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill="#10201C"
              >
                {mln}
              </text>
              <text
                x={x + barW / 2}
                y="180"
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill="#5A6561"
              >
                {item.month.slice(2)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
