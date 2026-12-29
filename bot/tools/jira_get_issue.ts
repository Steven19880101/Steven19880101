import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { jiraFetchJson, readJiraCreds, summarizeIssue } from "../lib/jira";

export default defineTool({
  description:
    "Fetch one Jira issue by key (for example PROJ-123) from jira.tutk.com. Use before judging requirements or status.",
  effect: "read",
  inputSchema: z.object({
    key: z.string().min(1).describe("Jira issue key, e.g. ABC-12"),
  }),
  async execute({ key }) {
    const credsResult = readJiraCreds();
    if (!credsResult.ok) return { ok: false as const, error: credsResult.error };
    const path = `/rest/api/2/issue/${encodeURIComponent(key.trim())}`;
    const result = await jiraFetchJson(credsResult.creds, path);
    if (!result.ok) return { ok: false as const, error: result.error, status: result.status };
    const issue = summarizeIssue(credsResult.creds.baseUrl, result.data);
    if (!issue) return { ok: false as const, error: "Unexpected Jira issue payload." };
    return { ok: true as const, issue };
  },
});
