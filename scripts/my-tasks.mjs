#!/usr/bin/env node
/**
 * List unresolved Jira issues assigned to the current user.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function loadDotEnv(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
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
  console.error("Missing JIRA_BASE_URL, JIRA_USER, or JIRA_PASSWORD.");
  process.exit(2);
}

const jql =
  process.env.JIRA_MY_TASKS_JQL ??
  "assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC";
const maxResults = Number(process.env.JIRA_MY_TASKS_MAX ?? "50");
const auth = Buffer.from(`${user}:${password}`).toString("base64");
const qs = new URLSearchParams({
  jql,
  maxResults: String(maxResults),
  fields: "summary,status,issuetype,priority,updated,duedate,project",
});

let response;
try {
  response = await fetch(`${baseUrl}/rest/api/2/search?${qs}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`network_error=${message}`);
  process.exit(1);
}

const text = await response.text();
if (!response.ok) {
  console.error(`http=${response.status}`);
  console.error(text.slice(0, 400));
  process.exit(1);
}

const data = JSON.parse(text);
const issues = Array.isArray(data.issues) ? data.issues : [];
const nameOf = (obj) =>
  obj && typeof obj === "object" ? obj.name || obj.displayName || "" : "";

console.log(`total=${data.total ?? issues.length} returned=${issues.length}`);
console.log(`jql=${jql}`);
console.log("");
console.log("| Key | Type | Status | Priority | Summary | Updated | URL |");
console.log("| --- | --- | --- | --- | --- | --- | --- |");
for (const issue of issues) {
  const f = issue.fields || {};
  const summary = String(f.summary ?? "").replace(/\|/g, "\\|");
  const updated = typeof f.updated === "string" ? f.updated.slice(0, 10) : "";
  const url = `${baseUrl}/browse/${issue.key}`;
  console.log(
    `| ${issue.key} | ${nameOf(f.issuetype)} | ${nameOf(f.status)} | ${nameOf(f.priority)} | ${summary} | ${updated} | ${url} |`,
  );
}
