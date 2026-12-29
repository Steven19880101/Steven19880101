import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { jiraFetchJson, readJiraCreds, summarizeIssue } from "../lib/jira";

export default defineTool({
  description:
    "Search Jira issues with JQL. Prefer narrow queries (project, assignee, status, updated).",
  effect: "read",
  inputSchema: z.object({
    jql: z.string().min(1).describe("Jira Query Language string"),
    maxResults: z.number().int().min(1).max(50).optional().describe("Max issues to return (default 10)"),
  }),
  async execute({ jql, maxResults }) {
    const credsResult = readJiraCreds();
    if (!credsResult.ok) return { ok: false as const, error: credsResult.error };
    const limit = maxResults ?? 10;
    const qs = new URLSearchParams({
      jql,
      maxResults: String(limit),
      fields: "summary,status,issuetype,priority,assignee,reporter,labels,created,updated,description",
    });
    const result = await jiraFetchJson(
      credsResult.creds,
      `/rest/api/2/search?${qs.toString()}`,
    );
    if (!result.ok) return { ok: false as const, error: result.error, status: result.status };
    const root =
      result.data && typeof result.data === "object"
        ? (result.data as { issues?: unknown[]; total?: number })
        : {};
    const issues = Array.isArray(root.issues)
      ? root.issues
          .map((item) => summarizeIssue(credsResult.creds.baseUrl, item))
          .filter((item): item is NonNullable<typeof item> => item != null)
      : [];
    return {
      ok: true as const,
      total: typeof root.total === "number" ? root.total : issues.length,
      issues,
    };
  },
});
