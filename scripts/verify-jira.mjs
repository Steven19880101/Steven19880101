#!/usr/bin/env node
/**
 * Verify Jira reachability and Basic auth using JIRA_* from the environment
 * or a local .env file. Never prints the password.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadDotEnv(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv(resolve(process.cwd(), ".env"));

const baseUrl = (process.env.JIRA_BASE_URL ?? "").replace(/\/+$/, "");
const user = process.env.JIRA_USER ?? "";
const password = process.env.JIRA_PASSWORD ?? "";

if (!baseUrl || !user || !password) {
  console.error("Missing JIRA_BASE_URL, JIRA_USER, or JIRA_PASSWORD (.env or env).");
  process.exit(2);
}

const auth = Buffer.from(`${user}:${password}`).toString("base64");
const url = `${baseUrl}/rest/api/2/myself`;

let response;
try {
  response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`network_error=${message}`);
  console.error("Hint: run this on a Mac that can reach the corporate Jira host.");
  process.exit(1);
}

console.log(`http=${response.status}`);
const text = await response.text();
if (!response.ok) {
  console.error(text.slice(0, 300));
  process.exit(1);
}

const data = JSON.parse(text);
console.log(`displayName=${data.displayName ?? ""}`);
console.log(`name=${data.name ?? data.key ?? ""}`);
console.log(`active=${data.active === true}`);
