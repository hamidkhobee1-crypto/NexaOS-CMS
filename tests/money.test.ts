import test from "node:test";
import assert from "node:assert/strict";
import { currencyFractionDigits, formatMinorAmount, minorAmountToInput, parseMoneyToMinor } from "../packages/platform/src/commerce/money.ts";

test("currency minor units follow ISO currency fraction digits", () => {
  assert.equal(currencyFractionDigits("USD"), 2);
  assert.equal(currencyFractionDigits("JPY"), 0);
  assert.equal(currencyFractionDigits("KWD"), 3);
});

test("money parsing rejects fractional precision that the currency cannot represent", () => {
  assert.equal(parseMoneyToMinor("19.95", "USD"), 1995);
  assert.equal(parseMoneyToMinor("19", "JPY"), 19);
  assert.equal(parseMoneyToMinor("1.234", "KWD"), 1234);
  assert.equal(parseMoneyToMinor("1.25", "JPY"), null);
  assert.equal(parseMoneyToMinor("1.2345", "KWD"), null);
  assert.equal(parseMoneyToMinor("1e4", "USD"), null);
});

test("money formatting and input conversion use the same minor-unit scale", () => {
  assert.equal(minorAmountToInput(1234, "KWD"), "1.234");
  assert.equal(minorAmountToInput(1234, "JPY"), "1234");
  assert.match(formatMinorAmount(1234, "KWD", "en-US"), /1\.234/);
});
