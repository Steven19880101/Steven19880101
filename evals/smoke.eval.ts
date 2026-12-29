import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Agent calls jira_get_issue when given an issue key.",
  async test(t) {
    await t.send(
      "请用 jira_get_issue 工具读取 DEMO-1 的信息，然后用一句话总结标题。不要编造。",
    );
    t.succeeded();
    t.calledTool("jira_get_issue");
  },
});
