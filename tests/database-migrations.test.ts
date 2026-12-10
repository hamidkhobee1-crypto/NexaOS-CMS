import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { splitSqlStatements } from "../packages/database/src/sql-splitter.ts";

test("SQL splitter preserves CREATE TRIGGER bodies", async () => {
  const migration = await readFile("packages/database/migrations/0001_initial.sql", "utf8");
  const statements = splitSqlStatements(migration);
  const triggers = statements.filter((statement) => /^CREATE TRIGGER/i.test(statement));
  assert.equal(triggers.length, 4);
  assert.ok(triggers.every((statement) => /BEGIN[\s\S]*;[\s\S]*END$/i.test(statement)));
  assert.ok(statements.every((statement) => statement.endsWith(";") === false));
});

test("SQL splitter ignores semicolons inside string literals and comments", () => {
  const statements = splitSqlStatements("-- comment;\nCREATE TABLE sample (value TEXT DEFAULT 'a;b'); /* c; */ INSERT INTO sample(value) VALUES ('x;y');");
  assert.equal(statements.length, 2);
  assert.match(statements[0], /DEFAULT 'a;b'/);
  assert.match(statements[1], /'x;y'/);
});
