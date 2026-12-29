# eng-workbench

研发全流程 Agent（需求评估 → 设计 → 验证 → 修复 → 审查 → 发版 → 上架），对接内网 Jira `jira.tutk.com`。

## 优先：Mac 本地会话

`jira.tutk.com` 仅内网可达。**请在能访问公司网的 Mac 上跑本地会话**，不要依赖 Cursor 托管 Playground 调 Jira。

```bash
git clone https://github.com/Steven19880101/Steven19880101.git
cd Steven19880101
cp .env.example .env          # 填入 JIRA_*，勿提交
npm install
npx agent-sdk login           # 本机首次需要 Cursor 登录
npm run verify:jira           # 期望看到 http=200 与你的 displayName
npm run dev                   # 打开本地 Playground（终端会打印 URL）
```

一次性对话也可：

```bash
npm run chat -- "用 jira_get_issue 读一下 PROJ-123"
```

### `.env` 必填

```bash
JIRA_BASE_URL=https://jira.tutk.com
JIRA_USER=steven_yang
JIRA_PASSWORD=你的密码或Personal_Access_Token
```

## 托管部署（次要）

托管 agent 仍可对话，但默认**访问不到**内网 Jira。仅在已打通出网、或不需要 Jira 工具时使用：

- Playground：https://cursor.com/dashboard/deployed-agents/eng-workbench/playground
- 管理：https://cursor.com/dashboard/deployed-agents/eng-workbench

密钥（托管侧）：

```bash
printf %s 'https://jira.tutk.com' | npx agent-sdk secret set eng-workbench JIRA_BASE_URL
printf %s 'steven_yang' | npx agent-sdk secret set eng-workbench JIRA_USER
printf %s '你的密码或Token' | npx agent-sdk secret set eng-workbench JIRA_PASSWORD
```
