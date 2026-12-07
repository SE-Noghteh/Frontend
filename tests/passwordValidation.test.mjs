// Run with Node.js 22: node --experimental-strip-types --test tests/passwordValidation.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getParentPasswordError,
  getPasswordError,
  passwordRules,
} from "../src/utils/passwordValidation.ts";

test("all roles share the same four password requirements", () => {
  const cases = [
    ["Abcdef1!", true],
    ["Abcd12#", false],
    ["abcdef1!", false],
    ["ABCDEF1!", false],
    ["Abcdefg!", false],
    ["Abcdef12", false],
    ["Abcdef1 ", false],
    ["Abcdef1_", true],
    ["Abcdef1-", true],
    ["آبپتثج1!", false],
    ["Abcdef۱!", false],
    ["Ab1!😀😀😀", false],
    ["Ab1!😀😀😀😀", true],
    ["", false],
    ["Abcdef1!more", true],
  ];
  for (const [password, valid] of cases) {
    assert.equal(!getPasswordError(password), valid, password);
    assert.equal(!getParentPasswordError(password), valid, password);
  }
});

test("ASCII punctuation is accepted but letters, digits and spaces are not symbols", () => {
  const special = passwordRules.find((rule) => rule.key === "special");
  for (let code = 32; code <= 126; code++) {
    const character = String.fromCharCode(code);
    assert.equal(special.check(character), code !== 32 && !/[A-Za-z0-9]/.test(character), character);
  }
});

test("parent retains the existing UTF-8 byte limit", () => {
  assert.equal(getParentPasswordError("Ab1!" + "x".repeat(68)), undefined);
  assert.ok(getParentPasswordError("Ab1!" + "x".repeat(69)));
  assert.equal(getParentPasswordError("Ab1!" + "آ".repeat(34)), undefined);
  assert.ok(getParentPasswordError("Ab1!" + "آ".repeat(35)));
  assert.equal(getPasswordError("Ab1!" + "x".repeat(69)), undefined);
});
