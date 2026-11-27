import styles from './DataTable.module.css';

export function DataTable({
  caption,
  columns,
  rows,
  keyField = '_id',
  onRowClick,
  emptyText = "Ma'lumot topilmadi.",
}) {
  if (!rows || rows.length === 0) {
    return <div className={styles.empty}>{emptyText}</div>;
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption || 'Jadval'}
      className={styles.wrapper}
    >
      <table className={styles.table}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={row[keyField] || idx}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? styles.clickable : ''}
            >
              {columns.map((col, cIdx) => {
                const content = col.render ? col.render(row) : row[col.key];
                if (cIdx === 0) {
                  return (
                    <th key={col.key} scope="row" data-label={col.label}>
                      {content}
                    </th>
                  );
                }
                return (
                  <td key={col.key} data-label={col.label}>
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
