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

test("SQL splitter keeps triggers that are preceded by comments and contain CASE", () => {
  const statements = splitSqlStatements(
    "-- guard comment;\nCREATE TRIGGER trg_guard BEFORE UPDATE ON store_orders\nWHEN NEW.payment_status = 'paid'\nBEGIN\n  SELECT CASE WHEN EXISTS (SELECT 1 FROM items) THEN RAISE(ABORT, 'NO') END;\nEND;",
  );
  assert.equal(statements.length, 1);
  assert.match(statements[0], /CREATE TRIGGER trg_guard/);
  assert.match(statements[0], /END$/);
});

test("every migration splits into statements without transaction-like fragments", async () => {
  const files = [
    "0001_initial.sql",
    "0002_visual_store_media_extensions.sql",
    "0003_theme_system.sql",
    "0004_media_files.sql",
    "0005_site_tool_modules.sql",
    "0006_media_object_bytes.sql",
  ];
  for (const file of files) {
    const source = await readFile(`packages/database/migrations/${file}`, "utf8");
    const statements = splitSqlStatements(source);
    assert.ok(statements.length > 0, `${file} produced no statements`);
    for (const statement of statements) {
      assert.doesNotMatch(
        statement,
        /^\s*(?:BEGIN|COMMIT|ROLLBACK|END)\b/i,
        `${file} produced a transaction-like fragment: ${statement.slice(0, 60)}`,
      );
    }
  }
  const stock = splitSqlStatements(await readFile("packages/database/migrations/0002_visual_store_media_extensions.sql", "utf8"));
  const triggers = stock.filter((statement) => /\bCREATE\s+TRIGGER\b/i.test(statement));
  assert.equal(triggers.length, 4);
  assert.ok(triggers.every((statement) => /END$/i.test(statement)));
});
