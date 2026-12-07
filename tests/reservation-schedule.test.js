import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));

test("expired inventory reservations are checked every 15 minutes in Bogota time", () => {
  assert.equal(config.crons, undefined);
  assert.deepEqual(config.schedules?.["release-expired-reservations"], {
    schedule: "*/15 * * * *",
    timezone: "America/Bogota",
    path: "/api/cron/release-reservations",
    requestMethod: "GET",
  });
});

test("reservation cleanup is disabled on preview deployments", () => {
  const route = readFileSync(new URL("../src/app/api/cron/release-reservations/route.ts", import.meta.url), "utf8");
  assert.match(route, /VERCEL_ENV && process\.env\.VERCEL_ENV !== "production"/);
});
