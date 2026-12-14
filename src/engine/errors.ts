// Postgres error codes (SQLSTATE) ko Hinglish mein samjhata hai.
const EXPLAIN: Record<string, string> = {
  "42601": "Syntax error: SQL ka grammar galat hai. Comma, bracket, quote ya keyword ki spelling check karo.",
  "42703": "Is naam ka column table mein nahi hai. Column ki spelling dekho (editor ke autocomplete se help lo).",
  "42P01": "Is naam ki table nahi mili. Table ka naam sahi likha hai?",
  "42883": "Ye function ya operator is type ke liye nahi hai. Types check karo (jaise text ko number se compare karna).",
  "42804": "Data type match nahi kar raha (jaise text ki jagah number).",
  "42803": "GROUP BY error: SELECT ka har column ya to GROUP BY mein ho ya aggregate (SUM, COUNT...) ke andar.",
  "42702": "Column ka naam ambiguous hai — do tables mein same naam. table.column likho.",
  "42P07": "Is naam ki table/index pehle se maujood hai.",
  "22012": "Zero se divide nahi kar sakte. NULLIF(x, 0) use karke dekho.",
  "22P02": "Value ka format galat hai (jaise number ki jagah text).",
  "23502": "NOT NULL column mein NULL daalne ki koshish hui.",
  "23505": "Duplicate value: ye PRIMARY KEY / UNIQUE column mein pehle se hai.",
  "23503": "Foreign key toot rahi hai: jo parent row chahiye wo maujood nahi (ya child rows abhi bachi hain).",
  "57014": "Query 3 second se zyada chali, isliye rok di gayi. Condition ya JOIN check karo.",
};

export function explainError(code: string | undefined, message: string): string {
  const hint = code ? EXPLAIN[code] : undefined;
  return hint ? `${hint}\n(Postgres ne kaha: ${message})` : `Postgres error: ${message}`;
}
