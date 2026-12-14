import { useState } from "react";
import { runSql } from "../db/db";
import { checkAnswer } from "../engine/checker";
import type { CheckResult, ExerciseInstance } from "../types";
import { ResultTable } from "./ResultTable";

type Props = {
  exercise: ExerciseInstance;
  sql: string; // editor ka current text
  onNew: () => void;
};

export const ExercisePanel = ({ exercise, sql, onNew }: Props) => {
  const [hints, setHints] = useState(0); // kitne hints khule
  const [result, setResult] = useState<CheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const check = async () => {
    setChecking(true);
    setResult(await checkAnswer({ exec: runSql }, exercise, sql));
    setChecking(false);
  };

  return (
    <div className="exercise">
      <div className="exercise-head">
        <b>🎯 Exercise</b>
        <span className={`badge ${exercise.difficulty}`}>{exercise.difficulty}</span>
        <span className="muted">
          {exercise.topic} · {exercise.kind} · theme: {exercise.themeId}
        </span>
        <button className="link-btn" onClick={onNew}>
          Naya exercise ↻
        </button>
      </div>
      <p className="prompt">{exercise.prompt}</p>
      {exercise.kind !== "ddl" && (
        <p className="muted">Tables editor mein loaded hain — pehle apni query Run karke data dekho, phir "Check" dabao.</p>
      )}

      <div className="btn-row">
        <button className="run-btn" onClick={check} disabled={checking}>
          {checking ? "Checking…" : "✔ Check my answer"}
        </button>
        <button className="run-btn secondary" onClick={() => setHints((h) => Math.min(3, h + 1))} disabled={hints >= 3}>
          💡 Hint ({hints}/3)
        </button>
      </div>
      <p className="muted">Har hint se XP kam hoga (XP system Phase 3 mein aayega).</p>
      {exercise.hints.slice(0, hints).map((h, i) => (
        <p key={i} className="hint">
          Hint {i + 1}: {h}
        </p>
      ))}

      {result && (
        <div className={result.correct ? "verdict ok" : "verdict bad"}>
          {result.feedback.map((f, i) => (
            <p key={i} style={{ whiteSpace: "pre-wrap" }}>
              {f}
            </p>
          ))}
          {result.expected && result.actual && (
            <div className="diff">
              <div>
                <b>Expected</b>
                <ResultTable columns={result.expected.columns} rows={result.expected.rows} />
              </div>
              <div>
                <b>Tumhara</b>
                <ResultTable columns={result.actual.columns} rows={result.actual.rows} />
              </div>
            </div>
          )}
        </div>
      )}

      {result?.correct && (
        <div>
          <button className="link-btn" onClick={() => setShowSolution((s) => !s)}>
            {showSolution ? "Solution chhupao" : "Solution dekho"}
          </button>
          {showSolution && (
            <pre className="solution">
              {exercise.referenceSql}
              {exercise.alternativeSql ? `\n\n-- Doosra tarika:\n${exercise.alternativeSql}` : ""}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
