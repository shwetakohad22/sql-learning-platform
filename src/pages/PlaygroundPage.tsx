import { useCallback, useEffect, useState } from "react";
import { getSchema, runSql } from "../db/db";
import { seedStudent } from "../db/seed";
import { ResultTable } from "../components/ResultTable";
import { SqlEditor } from "../components/SqlEditor";
import type { DbSchema, QueryResult } from "../types";

const DEFAULT_SQL = "SELECT * FROM students;";

export const PlaygroundPage = () => {
  const [sql, setSql] = useState(DEFAULT_SQL);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [schema, setSchema] = useState<DbSchema>({});

  const refreshSchema = useCallback(async () => setSchema(await getSchema()), []);
  useEffect(() => {
    getSchema().then(setSchema); // mount par ek baar schema lao
  }, []);

  const handleRun = async () => {
    setRunning(true);
    setResult(await runSql(sql));
    setRunning(false);
    refreshSchema(); // CREATE/DROP TABLE ke baad autocomplete update
  };

  const handleReset = async () => {
    setResetting(true);
    await seedStudent();
    setResult(null);
    setSql(DEFAULT_SQL);
    await refreshSchema();
    setResetting(false);
  };

  return (
    <div className="playground">
      <h2>SQL Playground</h2>
      <SqlEditor value={sql} onChange={setSql} onRun={handleRun} schema={schema} />

      <div className="btn-row">
        <button className="run-btn" onClick={handleRun} disabled={running}>
          {running ? "Running…" : "▶ Run (Ctrl+Enter)"}
        </button>
        <button className="run-btn" onClick={handleReset} disabled={running || resetting}>
          {resetting ? "Resetting…" : "↺ Reset Data"}
        </button>
      </div>

      {result && !result.ok && <p className="error">❌ {result.error}</p>}
      {result?.ok && (
        <>
          <ResultTable columns={result.columns} rows={result.rows} />
          <p className="stats">
            {result.rows.length} rows · {result.ms.toFixed(1)} ms
          </p>
        </>
      )}
    </div>
  );
};
