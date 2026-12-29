export type JiraIssueSummary = {
  key: string;
  id: string;
  summary: string;
  status: string;
  issueType: string;
  priority: string | null;
  assignee: string | null;
  reporter: string | null;
  labels: string[];
  created: string | null;
  updated: string | null;
  description: string | null;
  url: string;
};

type JiraCreds = {
  baseUrl: string;
  user: string;
  password: string;
};

/**
 * Reads Jira credentials from the process environment at call time.
 * Hosted secrets are injected per request after modules load.
 */
export function readJiraCreds():
  | { ok: true; creds: JiraCreds }
  | { ok: false; error: string } {
  const baseUrl = (process.env.JIRA_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const user = (process.env.JIRA_USER ?? "").trim();
  const password = process.env.JIRA_PASSWORD ?? "";
  if (!baseUrl || !user || !password) {
    return {
      ok: false,
      error:
        "Missing JIRA_BASE_URL, JIRA_USER, or JIRA_PASSWORD. Set local .env or deployment secrets.",
    };
  }
  return { ok: true, creds: { baseUrl, user, password } };
}

/**
 * Performs an authenticated JSON request against the Jira REST API.
 */
export async function jiraFetchJson(
  creds: JiraCreds,
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<{ ok: true; data: unknown } | { ok: false; error: string; status?: number }> {
  const method = init?.method ?? "GET";
  const url = `${creds.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Basic ${Buffer.from(`${creds.user}:${creds.password}`).toString("base64")}`,
  };
  let body: string | undefined;
  if (init?.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.body);
  }
  let response: Response;
  try {
    response = await fetch(url, { method, headers, body });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `Jira network error: ${message}. If jira.tutk.com is internal-only, run the agent where that host is reachable.`,
    };
  }
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 500) };
    }
  }
  if (!response.ok) {
    const detail =
      data && typeof data === "object" && data !== null && "errorMessages" in data
        ? JSON.stringify((data as { errorMessages?: unknown }).errorMessages)
        : text.slice(0, 300);
    return {
      ok: false,
      status: response.status,
      error: `Jira HTTP ${response.status}: ${detail || response.statusText}`,
    };
  }
  return { ok: true, data };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function fieldString(fields: Record<string, unknown>, key: string): string | null {
  const value = fields[key];
  if (typeof value === "string") return value;
  const nested = asRecord(value);
  if (nested && typeof nested.name === "string") return nested.name;
  if (nested && typeof nested.displayName === "string") return nested.displayName;
  return null;
}

/**
 * Maps a Jira issue JSON payload into a compact summary for the model.
 */
export function summarizeIssue(baseUrl: string, issue: unknown): JiraIssueSummary | null {
  const root = asRecord(issue);
  if (!root || typeof root.key !== "string") return null;
  const fields = asRecord(root.fields) ?? {};
  const labels = Array.isArray(fields.labels)
    ? fields.labels.filter((x): x is string => typeof x === "string")
    : [];
  const description =
    typeof fields.description === "string"
      ? fields.description
      : fields.description == null
        ? null
        : JSON.stringify(fields.description).slice(0, 4000);
  return {
    key: root.key,
    id: typeof root.id === "string" ? root.id : String(root.id ?? ""),
    summary: typeof fields.summary === "string" ? fields.summary : "(no summary)",
    status: fieldString(fields, "status") ?? "unknown",
    issueType: fieldString(fields, "issuetype") ?? "unknown",
    priority: fieldString(fields, "priority"),
    assignee: fieldString(fields, "assignee"),
    reporter: fieldString(fields, "reporter"),
    labels,
    created: typeof fields.created === "string" ? fields.created : null,
    updated: typeof fields.updated === "string" ? fields.updated : null,
    description,
    url: `${baseUrl}/browse/${root.key}`,
  };
}
