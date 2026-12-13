# Playwright Installation>>>

## Steps

1. **Check if Node.js is installed:**

```sh
node -v
```

- Returns a valid node version (e.g. `v22.16.0`). If not, install Node.js first.

2. **Navigate to your project directory:**

```sh
cd /path/to/your/project
```

3. **Initialize Playwright:**

```sh
npm init playwright@latest
```

- When prompted:
  - Select `TypeScript` as the language
  - Choose to install **all browsers**

4. **Verify Playwright installation:** 👍

```sh
npx playwright --version
```

- Shows the installed Playwright version.

---

## Jenkins CI: Trigger builds from GitHub with ngrok

The Jenkins pipeline declares the `githubPush()` trigger in the `Jenkinsfile`. To start a build after a push, Jenkins must receive a GitHub webhook. This section describes using ngrok when Jenkins is running locally on your computer.

### Prerequisites

- Jenkins is running and accessible locally (for example, `http://localhost:8080/`).
- The Jenkins GitHub plugin is installed.
- The pipeline job uses the repository's `main` branch and `Jenkinsfile`.
- ngrok is installed and authenticated with an ngrok account.
- Jenkins authentication is enabled. A tunnel makes the Jenkins port reachable from the internet; do not expose an unauthenticated Jenkins instance.

### Start the ngrok tunnel

1. Install ngrok for Windows using the [official ngrok setup guide](https://ngrok.com/docs/share-localhost/quickstart/).
2. In PowerShell, add your ngrok authtoken from the [ngrok dashboard](https://dashboard.ngrok.com/get-started/your-authtoken):

   ```powershell
   ngrok config add-authtoken YOUR_AUTHTOKEN
   ```

   Replace `YOUR_AUTHTOKEN` locally. Never commit or share the token.

3. Make sure Jenkins is running on port `8080`, then start the tunnel:

   ```powershell
   ngrok http 8080
   ```

4. Keep this terminal and the Jenkins service running. Copy the HTTPS **Forwarding** URL shown by ngrok, for example `https://your-assigned-domain.ngrok-free.app`.

The tunnel is available only while ngrok is running and the computer is online. If Jenkins uses a different local port, replace `8080` in the command.

### Add the GitHub webhook

1. Open the repository on GitHub and go to **Settings → Webhooks → Add webhook**.
2. Enter the ngrok HTTPS forwarding URL followed by Jenkins's webhook path:

   ```text
   https://YOUR-NGROK-DOMAIN/github-webhook/
   ```

   For example, if ngrok shows `https://your-assigned-domain.ngrok-free.app`, use `https://your-assigned-domain.ngrok-free.app/github-webhook/`. Do not append the repository's `.git` URL.

3. Set **Content type** to `application/json`.
4. Leave **Secret** blank unless matching webhook-secret validation has also been configured.
5. Keep **Enable SSL verification** and **Active** selected.
6. Select **Just the push event**, then click **Add webhook**.

### Verify the webhook

1. In Jenkins, run the pipeline manually once after adding `githubPush()` so Jenkins loads the trigger from the `Jenkinsfile`.
2. In GitHub, open the webhook and inspect **Recent Deliveries**. The initial `ping` confirms GitHub can reach the endpoint, but does not start a build.
3. Push a commit to `main` and confirm a new Jenkins build starts. A local commit by itself does not trigger the webhook; push it to GitHub.

If delivery fails, inspect the delivery's response and confirm that Jenkins, ngrok, and the GitHub plugin are running/configured. A `404` can indicate an incorrect webhook path or missing plugin; `502` or a timeout can indicate Jenkins or the tunnel is unavailable. An unauthenticated request to Jenkins's homepage may return `403`; check the actual webhook delivery response when diagnosing push-trigger failures.

To stop the tunnel, press `Ctrl+C` in the terminal running ngrok. For a permanent CI endpoint, use a secured Jenkins server with a stable HTTPS URL rather than relying on a local computer and tunnel. Pull request builds require a multibranch pipeline or separate job configuration.

## AI agents and MCP architecture

The agents in `.github/agents/` provide focused assistance for planning, generating, diagnosing, and reviewing Playwright tests. They are instructions and tool permissions for an AI agent host (such as VS Code Copilot); they are not background workers that automatically run when CI fails. A person chooses and invokes each agent at the appropriate workflow gate.

### Components and dependencies

- **Agent host:** VS Code with support for repository custom agents and MCP tools. The host loads the agent instructions from `.github/agents/` and presents their outputs and any proposed file edits for human review.
- **Agent definitions:** Each `.agent.md` file describes one role, its allowed tools, and its safety rules. The failure analyzer and safety validator are read-only; the healer can edit relevant files; planner and generator have browser and test-generation tools.
- **MCP client and server:** The workspace MCP configuration in `.vscode/mcp.json` and the agent definitions connect to a `playwright-test` MCP server over stdio. The configured command is `npx playwright run-test-mcp-server`. The MCP server exposes Playwright test and browser tools to the host; it is the tool bridge, not the AI model or an autonomous workflow engine.
- **Project runtime:** Node.js/npm, the dependencies in `package.json`/`package-lock.json` (including `@playwright/test` and TypeScript), and the installed Playwright browser binaries. Install dependencies and the configured Firefox browser with:

  ```sh
  npm ci
  npx playwright install firefox
  ```

- **Test inputs and evidence:** The app under test must be reachable, and tests may need environment variables or data files. Playwright produces evidence such as test output, screenshots, traces, and report files. Share only the artifacts needed for the task; never provide `.env` files or secret values to an agent.

The repository also has a separate `vscode/mcp.json` (without a leading dot) that names the general `@playwright/mcp` server. That is distinct from the `playwright-test` server used by the custom agent definitions described here.

### How the MCP connection works

The host starts the configured MCP server as a local process. An agent requests a specific tool (for example, listing tests, debugging a failed test, or inspecting a page); the MCP client sends that request to the server and returns the structured result to the agent. The agent then summarizes evidence or decides its next allowed step. MCP does not itself decide to heal a failure, approve a code change, or merge a pull request.

```mermaid
flowchart LR
    H[Human] -->|selects agent and supplies task/evidence| IDE[VS Code agent host]
    IDE --> A[Role-specific agent]
    IDE <-->|MCP requests and results over stdio| M[Playwright Test MCP server]
    M --> P[Playwright runner and browser tools]
    P <--> APP[Application under test]
    P --> ART[Test output, screenshots, traces, reports]
    ART -->|human selects relevant evidence| H
    A -->|analysis, plan, test, or review report| H
    A -->|healer edits only when invoked| SRC[Test/page-object/helper files]
```

### Agent roles and deliverables

| Agent | When to use it | Typical deliverable | Editing behavior |
| --- | --- | --- | --- |
| `playwright-test-planner` | Designing coverage for an app or user journey | A structured plan with scenarios, steps, expected outcomes, assumptions, and failure conditions | Explores the app and saves a plan; does not implement tests |
| `playwright-test-generator` | Turning a reviewed plan scenario into a Playwright test | A single test spec based on the chosen plan item, seed test, and observed browser behavior | Creates the requested test file |
| `playwright-failure-analyzer` | Diagnosing a specific failed test | Classification, confidence, evidence, likely cause, whether a test-only fix is safe, and recommended next step | Read-only; does not change code |
| `playwright-test-healer` | Applying a small fix after a test defect is supported by evidence | A focused test/page-object/helper change and the exact affected-test rerun result | Can edit files, but its instructions prohibit changes for app, data, environment, or uncertain failures |
| `playwright-safety-validator` | Reviewing a proposed test fix and its evidence | PASS/FAIL/NOT RUN checks and a recommendation such as **APPROVE FOR HUMAN REVIEW** | Read-only; does not approve, commit, or merge |

### Failure analysis and repair: human decision gates

```mermaid
flowchart TD
    T[Human or CI runs Playwright test] --> E[Playwright creates failure output and artifacts]
    E --> H1{Human selects analyzer and supplies relevant evidence}
    H1 --> F[Failure analyzer: classify and report evidence]
    F --> H2{Human reviews cause and safety recommendation}
    H2 -->|App, data, environment, or unknown| STOP[Stop healing; investigate the real cause]
    H2 -->|Confirmed test defect; human chooses to proceed| HEAL[Human invokes healer with bounded fix request]
    HEAL --> R[Healer edits a focused file and reruns the affected test]
    R --> H3{Human reviews diff and exact test result}
    H3 -->|Evidence or fix is insufficient| STOP
    H3 -->|Ready for independent review| V[Human invokes read-only safety validator]
    V --> H4{Human makes final approve/reject decision}
    H4 -->|Approve| CHANGE[Human commits or opens a PR]
    H4 -->|Reject or unresolved checks| STOP
```

Human involvement is required at each decision point:

1. **Choose the scope and provide evidence.** A failure does not automatically launch an agent. Run the test, then give the analyzer the failed test name, error, and relevant screenshot/trace or report.
2. **Decide whether healing is appropriate.** Review the analyzer's classification and evidence. If it identifies an application defect, bad test data, infrastructure/environment issue, or unknown cause, stop and investigate that cause. Do not ask the healer to make the test pass by weakening it.
3. **Authorize and inspect any change.** Only invoke the healer for a supported test defect. Review its diff and rerun result yourself.
4. **Request validation and make the final decision.** Give the validator the proposed diff, analysis, and exact test results. Treat **FAIL** and **NOT RUN** as unresolved. Even **APPROVE FOR HUMAN REVIEW** is a recommendation, not automatic approval; a human decides whether to commit or open a PR.

Agents do not automatically commit, create PRs, merge changes, or replace human review. Keep credentials and other secrets out of prompts, screenshots, logs, and reports.

### Example: an intermittent appointment radio-button failure

If `appointment.spec.ts` reports that Playwright could not select the `None` radio option, provide the analyzer with that error and the failed attempt's trace/screenshot. It should classify the issue from evidence and state its confidence and safe-to-heal recommendation. If a retry passed, that is evidence of a possible flaky behavior, not proof that the test itself is defective. A human should inspect the trace or reproduce the issue before deciding whether to invoke the healer. If the evidence points to the app or environment, stop the test-repair path and investigate that instead.

### Focused failure-repair sequence

1. Run the affected test and collect its error and artifacts:

   ```sh
   npx playwright test tests/e2e/appointment.spec.ts --project=firefox
   ```

2. Invoke `playwright-failure-analyzer` with the test name, output, and relevant artifacts. Review its report before proceeding.
3. If (and only if) the evidence supports a test defect, explicitly invoke `playwright-test-healer` with the bounded fix request and analyzer findings.
4. Rerun the affected test and type-check:

   ```sh
   npx playwright test tests/e2e/appointment.spec.ts --project=firefox
   npx tsc --noEmit
   ```

5. Invoke `playwright-safety-validator` with the diff, analyzer report, and exact validation results. Review its report and the final diff yourself before committing or opening a PR.

### Test-planning and generation sequence

Use the planner and generator separately from failure repair:

1. A human chooses the feature and scope, then invokes `playwright-test-planner` to explore the app and produce a test plan.
2. A human reviews and adjusts the plan; the generator should not be treated as approval of the scenarios.
3. A human selects a plan item and invokes `playwright-test-generator` with the plan and an appropriate seed test.
4. Review the generated spec, run it locally, and correct or reject it as needed before committing.

### What makes the workflow useful

The roles and tool restrictions keep work focused: the analyzer gathers evidence without editing, the healer is limited to a confirmed test defect, and the validator independently checks the patch and reported test results. MCP gives agents a consistent way to call the same Playwright test/browser tools rather than relying only on pasted descriptions. This can reduce manual context switching and keep diagnosis targeted, but it does not guarantee a correct fix or provide a measured speed-up. Human triage, review, and final approval remain essential.
