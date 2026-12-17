/**
 * Split a SQLite migration into executable statements without breaking
 * CREATE TRIGGER bodies (including CASE expressions inside them and
 * triggers preceded by SQL comments), quoted strings, or SQL comments.
 * This intentionally supports the SQL subset used by NexaOS migrations.
 */
export function splitSqlStatements(source: string): string[] {
  const statements: string[] = [];
  let statement = "";
  let quote: "'" | '"' | "`" | "]" | null = null;
  let lineComment = false;
  let blockComment = false;
  let triggerBodyDepth = 0;
  let caseDepth = 0;
  let isTrigger = false;

  const flush = (): void => {
    const value = statement.trim();
    if (value) statements.push(value);
    statement = "";
    quote = null;
    triggerBodyDepth = 0;
    caseDepth = 0;
    isTrigger = false;
  };

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (lineComment) {
      statement += character;
      if (character === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      statement += character;
      if (character === "*" && next === "/") {
        statement += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (quote) {
      statement += character;
      if (character === quote || (quote === "]" && character === "]")) {
        if (next === quote && quote !== "]") {
          statement += next;
          index += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (character === "-" && next === "-") {
      statement += "--";
      index += 1;
      lineComment = true;
      continue;
    }
    if (character === "/" && next === "*") {
      statement += "/*";
      index += 1;
      blockComment = true;
      continue;
    }
    if (character === "'" || character === '"' || character === "`") {
      quote = character;
      statement += character;
      continue;
    }
    if (character === "[") {
      quote = "]";
      statement += character;
      continue;
    }

    if (/[A-Za-z_]/.test(character)) {
      let end = index + 1;
      while (end < source.length && /[A-Za-z0-9_]/.test(source[end])) end += 1;
      const word = source.slice(index, end);
      // A trigger definition may be preceded by SQL comments, so look for
      // CREATE TRIGGER anywhere in the accumulated statement, not only at
      // its beginning.
      if (/\bCREATE\s+TRIGGER\b/i.test(statement) || /\bCREATE\s+(?:TEMP|TEMPORARY)\s+TRIGGER\b/i.test(statement)) {
        isTrigger = true;
      }
      if (isTrigger) {
        const upper = word.toUpperCase();
        if (upper === "CASE") {
          caseDepth += 1;
        } else if (upper === "BEGIN") {
          triggerBodyDepth += 1;
        } else if (upper === "END") {
          // END closes an inner CASE expression before it can close the body.
          if (caseDepth > 0) caseDepth -= 1;
          else if (triggerBodyDepth > 0) triggerBodyDepth -= 1;
        }
      }
      statement += word;
      index = end - 1;
      continue;
    }

    if (character === ";") {
      if (isTrigger && triggerBodyDepth > 0) {
        statement += character;
      } else {
        flush();
      }
      continue;
    }
    statement += character;
  }

  if (quote || blockComment) throw new Error("Unterminated quoted value or block comment in SQL migration.");
  if (lineComment) lineComment = false;
  flush();
  return statements;
}
