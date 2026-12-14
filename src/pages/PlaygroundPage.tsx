import { useCallback, useEffect, useState } from "react";
import { getSchema, runSql } from "../db/db";
import { seedStudent } from "../db/seed";
import { ALL_TEMPLATES } from "../content/templates/level1";
import { MAX_ROWS } from "../engine/checker";
import { explainError } from "../engine/errors";
import { instantiate, pickTemplate } from "../engine/exercise";
import { makeRng } from "../engine/rng";
import { ExercisePanel } from "../components/ExercisePanel";
import { ResultTable } from "../components/ResultTable";
import { SqlEditor } from "../components/SqlEditor";
import type { DbSchema, ExerciseInstance, QueryResult } from "../types";

const DEFAULT_SQL = "SELECT * FROM students;";

export const PlaygroundPage = () => {
  const [sql, setSql] = useState(DEFAULT_SQL);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [schema, setSchema] = useState<DbSchema>({});
  const [exercise, setExercise] = useState<ExerciseInstance | null>(null);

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
    setExercise(null);
    await refreshSchema();
    setResetting(false);
  };

  const handleTryExercise = async () => {
    const seed = Math.floor(Math.random() * 2 ** 31);
    const ex = instantiate(pickTemplate(ALL_TEMPLATES, {}, makeRng(seed)), seed);
    setExercise(null);
    // Visible dataset public schema mein load (DDL exercise ko data nahi chahiye)
    if (ex.setupSqls[0]) await runSql(ex.setupSqls[0]);
    setExercise(ex);
    setResult(null);
    setSql("-- Apna answer yahan likho\n");
    await refreshSchema();
  };

  const shown = result?.ok ? result.rows.slice(0, MAX_ROWS) : [];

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
        <button className="run-btn secondary" onClick={handleTryExercise} disabled={running}>
          🎯 Try an exercise
        </button>
      </div>

      {exercise && <ExercisePanel key={`${exercise.templateId}-${exercise.seed}`} exercise={exercise} sql={sql} onNew={handleTryExercise} />}

      {result && !result.ok && <p className="error" style={{ whiteSpace: "pre-wrap" }}>❌ {explainError(result.code, result.error)}</p>}
      {result?.ok && (
        <>
          <ResultTable columns={result.columns} rows={shown} />
          <p className="stats">
            {result.rows.length} rows · {result.ms.toFixed(1)} ms
            {result.rows.length > MAX_ROWS && ` · sirf pehli ${MAX_ROWS} rows dikha rahe hain`}
          </p>
        </>
      )}
    </div>
  );
};
