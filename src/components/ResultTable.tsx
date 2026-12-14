type ResultTableProps = {
  columns: string[];
  rows: Record<string, unknown>[];
};

export const ResultTable = ({ columns, rows }: ResultTableProps) => {
  if (rows.length === 0) {
    return <p className="empty">0 Rows</p>;
  }
  return (
    <table className="result-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col}>{col}</th>
          ))}
        </tr>
      </thead>

      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((col) => (
              <td key={col}>
                {row[col] === null ? (
                  <span className="null">NULL</span>
                ) : (
                  String(row[col])
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
