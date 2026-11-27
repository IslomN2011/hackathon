export function CarSilhouette({ bodyType = 'sedan', colorHex = '#0C5B49', className = '' }) {
  const fill = colorHex || '#0C5B49';
  const stroke = '#10201C';

  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="160" cy="148" rx="122" ry="11" fill="rgba(16, 32, 28, 0.12)" />

      {bodyType === 'minivan' && (
        <g>
          <path
            d="M48 128H272V92C272 78 262 58 242 54L185 44H86C65 44 52 60 48 86V128Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M72 86L84 56H145V86H72ZM157 56H226C240 58 250 72 254 86H157V56Z"
            fill="#DCEBE3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="92" cy="130" r="19" fill="#10201C" />
          <circle cx="92" cy="130" r="8" fill="#E2DACB" />
          <circle cx="228" cy="130" r="19" fill="#10201C" />
          <circle cx="228" cy="130" r="8" fill="#E2DACB" />
        </g>
      )}

      {bodyType === 'hatchback' && (
        <g>
          <path
            d="M42 128H276C280 128 282 114 275 104L244 92L204 54H110C84 54 64 76 48 100L42 128Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M84 94L112 64H154V94H84ZM166 64H198L230 94H166V64Z"
            fill="#DCEBE3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="92" cy="130" r="20" fill="#10201C" />
          <circle cx="92" cy="130" r="9" fill="#E2DACB" />
          <circle cx="228" cy="130" r="20" fill="#10201C" />
          <circle cx="228" cy="130" r="9" fill="#E2DACB" />
        </g>
      )}

      {bodyType === 'SUV' && (
        <g>
          <path
            d="M36 126H284C288 126 289 108 282 98L252 88L216 48H96C72 48 56 68 42 92L36 126Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M68 88L94 58H152V88H68ZM164 58H208L238 88H164V58Z"
            fill="#DCEBE3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="128" r="23" fill="#10201C" />
          <circle cx="90" cy="128" r="10" fill="#E2DACB" />
          <circle cx="232" cy="128" r="23" fill="#10201C" />
          <circle cx="232" cy="128" r="10" fill="#E2DACB" />
        </g>
      )}

      {bodyType === 'sedan' && (
        <g>
          <path
            d="M34 128H286C290 128 291 112 282 102L248 92L198 54H114C86 54 66 76 48 94L34 106V128Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M84 92L116 64H156V92H84ZM168 64H194L228 92H168V64Z"
            fill="#DCEBE3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="130" r="20" fill="#10201C" />
          <circle cx="90" cy="130" r="9" fill="#E2DACB" />
          <circle cx="230" cy="130" r="20" fill="#10201C" />
          <circle cx="230" cy="130" r="9" fill="#E2DACB" />
        </g>
      )}
    </svg>
  );
}
