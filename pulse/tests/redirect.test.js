import test from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../lib/redirect.js";

test("safeNextPath keeps local dashboard destinations", () => {
  assert.equal(safeNextPath("/dashboard/users?active=1#list"), "/dashboard/users?active=1#list");
});

test("safeNextPath rejects external and malformed destinations", () => {
  assert.equal(safeNextPath("https://example.com"), "/dashboard");
  assert.equal(safeNextPath("//example.com"), "/dashboard");
  assert.equal(safeNextPath("/\\example.com"), "/dashboard");
  assert.equal(safeNextPath(null, "/"), "/");
});
