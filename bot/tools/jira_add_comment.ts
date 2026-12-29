import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { jiraFetchJson, readJiraCreds } from "../lib/jira";

export default defineTool({
  description:
    "Add a comment to a Jira issue. Call only when the user explicitly asks to write back to Jira.",
  effect: "write",
  inputSchema: z.object({
    key: z.string().min(1).describe("Jira issue key, e.g. ABC-12"),
    body: z.string().min(1).describe("Comment body in plain text"),
  }),
  dryRunResult: ({ key }) => ({
    ok: true as const,
    dryRun: true as const,
    key,
    message: "Comment not posted in dry-run.",
  }),
  async execute({ key, body }) {
    const credsResult = readJiraCreds();
    if (!credsResult.ok) return { ok: false as const, error: credsResult.error };
    const result = await jiraFetchJson(
      credsResult.creds,
      `/rest/api/2/issue/${encodeURIComponent(key.trim())}/comment`,
      { method: "POST", body: { body } },
    );
    if (!result.ok) return { ok: false as const, error: result.error, status: result.status };
    const data =
      result.data && typeof result.data === "object"
        ? (result.data as { id?: string; created?: string })
        : {};
    return {
      ok: true as const,
      key: key.trim(),
      commentId: typeof data.id === "string" ? data.id : null,
      created: typeof data.created === "string" ? data.created : null,
      url: `${credsResult.creds.baseUrl}/browse/${key.trim()}`,
    };
  },
});
