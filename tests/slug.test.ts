import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath, slugSchema } from "../lib/slug";

test("safeNextPath מקבל רק נתיבי ניהול פנימיים", () => {
  assert.equal(safeNextPath("/dashboard/items?x=1"), "/dashboard/items?x=1");
  assert.equal(safeNextPath("/admin"), "/admin");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/login", "/admin/login", "/bella-vita", "", null, undefined]) {
    assert.equal(safeNextPath(bad as string), null, String(bad));
  }
});

test("slugSchema דוחה כתובות לא תקינות ושמורות", () => {
  assert.ok(slugSchema.safeParse("bella-vita").success);
  for (const bad of ["ab", "a--b", "-a-b", "admin", "dashboard", "a b", "../x"]) {
    assert.ok(!slugSchema.safeParse(bad).success, bad);
  }
});
