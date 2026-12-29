# eng-workbench

研发全流程 Agent（需求评估 → 设计 → 验证 → 修复 → 审查 → 发版 → 上架），对接 Jira `jira.tutk.com`。

## 本地

```bash
cp .env.example .env   # 填入 JIRA_* ，勿提交
npm install
npx agent-sdk validate --dir .
npx agent-sdk dev
```

## 密钥

本地用 `.env`；托管部署声明在 `bot/agent.ts` 的 `hosting.secretNames`，部署后执行：

```bash
printf %s 'https://jira.tutk.com' | npx agent-sdk secret set eng-workbench JIRA_BASE_URL
printf %s 'your_user' | npx agent-sdk secret set eng-workbench JIRA_USER
printf %s 'your_password_or_token' | npx agent-sdk secret set eng-workbench JIRA_PASSWORD
```

`jira.tutk.com` 若仅内网可达，需在能访问该主机的环境运行，或打通托管侧出网。
