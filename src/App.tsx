import { useEffect, useState } from "react";
import { runSql } from "./db/db";
import { seedStudent } from "./db/seed";
import type { QueryResult } from "./types";
import { ResultTable } from "./components/ResultTable";

export default function App() {
  const [result, setResult] = useState<QueryResult | null>(null);

  useEffect(() => {
    (async () => {
      await seedStudent();
      setResult(
        await runSql(`SELECT s.name, e.course FROM students s LEFT JOIN enrollments e ON s.id = e.student_id`),
      );
    })();
  }, []);

  if (!result) return <p>Postgres boot ho raha hai…</p>;
  if (!result.ok) return <p style={{ color: "red" }}>{result.error}</p>;
  return <ResultTable columns={result.columns} rows={result.rows} />;
}
