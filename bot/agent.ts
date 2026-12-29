import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    egressDomains: ["jira.tutk.com"],
    secretNames: ["JIRA_BASE_URL", "JIRA_USER", "JIRA_PASSWORD"],
  },
});
