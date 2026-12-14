import { useEffect, useMemo, useRef } from "react";
import CodeMirror, { keymap, Prec } from "@uiw/react-codemirror";
import { sql, PostgreSQL } from "@codemirror/lang-sql";
import type { DbSchema } from "../types";

type SqlEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  schema: DbSchema; // information_schema se aaya hua — autocomplete yahi use karta hai
};

export const SqlEditor = ({ value, onChange, onRun, schema }: SqlEditorProps) => {
  // Stale-closure fix: keymap sirf ek baar bani, par ref hamesha latest onRun point karta hai
  const runRef = useRef(onRun);
  useEffect(() => {
    runRef.current = onRun;
  }, [onRun]);

  const extensions = useMemo(
    () => [
      sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
      Prec.highest(
        // eslint-disable-next-line react-hooks/refs -- ref sirf key press par padha jaata hai, render mein nahi
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              runRef.current();
              return true;
            },
          },
        ]),
      ),
    ],
    [schema],
  );

  return (
    <CodeMirror className="editor" value={value} onChange={onChange} extensions={extensions} height="180px" />
  );
};
