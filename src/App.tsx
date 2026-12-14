import { useEffect, useState } from "react";
import { runSql } from "./db/db";
import { seedStudent } from "./db/seed";
import type { QueryResult } from "./types";

export default function App() {
  const [result, setResult] = useState<QueryResult | null>(null);

  useEffect(() => {
    (async () => {
      await seedStudent();
      setResult(
        await runSql(`SELECT name, marks FROM students WHERE city = 'Nagpur'`),
      );
    })();
  }, []);

  if (!result) return <p>Postgres boot ho raha hai…</p>;
  if (!result.ok) return <p style={{ color: "red" }}>{result.error}</p>;
  return <pre>{JSON.stringify(result.rows, null, 2)}</pre>;
}
