# MCP-Enabled AI-Assisted Playwright E2E Testing Framework

## Table of contents

- [Overview](#overview)
- [AI agents and MCP architecture](#ai-agents-and-mcp-architecture)
  - [Components and dependencies](#components-and-dependencies)
  - [Why MCP is used and how it works](#why-mcp-is-used-and-how-it-works)
  - [Agent dependencies and control](#agent-dependencies-and-control)
  - [Agent types, responsibilities, and deliverables](#agent-types-responsibilities-and-deliverables)
  - [What happens when a locator fails](#what-happens-when-a-locator-fails)
  - [Human review checkpoints](#human-review-checkpoints)
  - [Failure example](#example-an-intermittent-appointment-radio-button-failure)
  - [Failure-repair sequence](#focused-failure-repair-sequence)
  - [Test planning and generation](#test-planning-and-generation-sequence)
  - [Efficiency and limitations](#efficiency-and-limitations)
- [Jenkins CI: GitHub push builds with ngrok](#jenkins-ci-trigger-builds-from-github-with-ngrok)
  - [Example Jenkins and Allure reports](#example-jenkins-and-allure-reports)

## Overview

This repository contains Playwright end-to-end tests, Jenkins CI integration, and MCP-enabled AI agents for test planning, generation, failure analysis, and validation. The repair workflow is human-reviewed; it does not automatically detect and replace changed locators while a test is running.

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

### Why MCP is used and how it works

MCP (Model Context Protocol) is the standard tool connection between the VS Code agent host and the configured Playwright Test server. It lets an agent use live browser and test-runner capabilities through named tools instead of relying only on pasted logs or implementing a separate integration for each agent.

MCP is useful when an agent needs to inspect a page, list or run tests, debug a failure, or collect browser/network evidence. It is not required for an agent to reason about static code or logs already provided by a human; without the MCP tools, however, the agent cannot use this configured live Playwright integration.

The request flow is:

1. A human selects an agent and gives it a bounded task and relevant inputs.
2. The VS Code host loads that agent's instructions and makes its configured tools available.
3. The agent decides whether to request an allowed tool, such as `test_debug` or `browser_snapshot`.
4. The host's MCP client sends the request to the local `playwright-test` server over stdio.
5. The server runs the corresponding Playwright operation and returns its result to the host, which provides it to the agent.
6. The agent uses the result to produce a report or, for an explicitly invoked agent with edit permission, a proposed file change.

MCP transports tool requests and results; it does not select agents, decide whether a failure should be healed, approve changes, or merge code.

```mermaid
flowchart LR
    H[Human] -->|selects agent and supplies task/evidence| IDE[VS Code agent host]
    IDE --> A[Role-specific agent]
    A -->|requests an allowed tool| IDE
    IDE <-->|MCP requests and results over stdio| M[Playwright Test MCP server]
    M --> P[Playwright runner and browser tools]
    P <--> APP[Application under test]
    P --> ART[Test output, screenshots, traces, reports]
    ART -->|human selects relevant evidence| H
    A -->|analysis, plan, test, or review report| H
    A -->|healer edits only when invoked| SRC[Test/page-object/helper files]
```

### Agent dependencies and control

The MCP server does **not** control the agents. Control is shared across these layers:

- **Human:** chooses which agent to run, provides task scope/evidence, decides whether to proceed after analysis, and makes the final change approval.
- **VS Code agent host:** loads the selected `.agent.md`, applies its tool configuration, mediates MCP calls, and provides any host-level tools such as file editing.
- **Agent/model:** follows its role instructions and chooses among tools made available to it. Its instructions guide behavior but are not, by themselves, a security boundary.
- **MCP client/server:** the client transports requests; the Playwright Test server executes the requested browser/test operation and returns results. Neither makes workflow or approval decisions.
- **Project/runtime:** live Playwright operations require Node.js/npm, the installed project dependencies and browser, a reachable application, and any required non-secret test data or environment configuration.

The agent definitions in `.github/agents/` list their intended tools, while `.vscode/mcp.json` configures the MCP server process. The host and server configuration determine which tools are actually available; the lists are not a substitute for reviewing permissions or protecting the machine.

| Agent | What it uses MCP for | Other dependency or boundary |
| --- | --- | --- |
| `playwright-test-planner` | Sets up a page, explores browser flows, and saves the test plan | Needs a reachable application; proposes scenarios, not test implementation |
| `playwright-test-generator` | Exercises the browser, reads the generation log, and writes the generated spec | Needs a human-reviewed plan and seed test |
| `playwright-failure-analyzer` | Lists/runs/debugs a targeted test and inspects browser evidence | Read-only; can also analyze artifacts supplied by a human |
| `playwright-test-healer` | Debugs/reruns a test and inspects the page or generates a locator | File edits use the host's edit tool; it only edits after invocation and only for a supported test defect |
| `playwright-safety-validator` | Lists/runs the affected test to check supplied validation evidence | Read-only; checks the provided diff and results, but does not approve or merge |

### Agent types, responsibilities, and deliverables

| Agent | When to use it | Typical deliverable | Editing behavior |
| --- | --- | --- | --- |
| `playwright-test-planner` | Designing coverage for an app or user journey | A structured plan with scenarios, steps, expected outcomes, assumptions, and failure conditions | Explores the app and saves a plan; does not implement tests |
| `playwright-test-generator` | Turning a reviewed plan scenario into a Playwright test | A single test spec based on the chosen plan item, seed test, and observed browser behavior | Creates the requested test file |
| `playwright-failure-analyzer` | Diagnosing a specific failed test | Classification, confidence, evidence, likely cause, whether a test-only fix is safe, and recommended next step | Read-only; does not change code |
| `playwright-test-healer` | Applying a small fix after a test defect is supported by evidence | A focused test/page-object/helper change and the exact affected-test rerun result | Can edit files after a human invokes it; does not automatically repair locators during test execution |
| `playwright-safety-validator` | Reviewing a proposed test fix and its evidence | PASS/FAIL/NOT RUN checks and a recommendation such as **APPROVE FOR HUMAN REVIEW** | Read-only; does not approve, commit, or merge |

### What happens when a locator fails

1. **Playwright reports the failure.** Tests use the locators in the source code. On CI, the configuration allows retries; screenshots and traces are retained for failures. A retry may make a flaky test pass, but retries do not change the locator. See [`playwright.config.ts`](playwright.config.ts).
2. **A human invokes the failure analyzer.** The read-only [failure analyzer](.github/agents/playwright-failure-analyzer.agent.md) reviews the test error and supplied evidence, then classifies the failure and recommends next steps. It does not edit the locator.
3. **A human decides whether to invoke the healer.** Only when evidence supports a test defect, the [test healer](.github/agents/playwright-test-healer.agent.md) can inspect the page and propose a focused test change, which may include updating a locator. The human reviews the diff and rerun result. This is assisted repair, not automatic runtime locator recovery.
4. **A human requests and reviews validation.** The read-only [safety validator](.github/agents/playwright-safety-validator.agent.md) checks the proposed diff and evidence, reports PASS/FAIL/NOT RUN checks, and may recommend approval for human review. It does not approve, commit, or merge; the final decision belongs to a human.

### Human review checkpoints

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

### Efficiency and limitations

The goal is to reduce repetitive investigation for testers, not to replace their judgment. MCP gives agents a consistent way to call the Playwright test and browser tools, so a human does not have to gather every detail manually before starting triage.

Potential efficiency benefits include:

- **Evidence gathering:** an agent can use the configured test and browser tools to inspect a targeted test, browser state, console/network details, and available artifacts.
- **Initial triage:** the analyzer organizes the observed facts into a classification, confidence, likely cause, and recommended next step. This can be quicker than manually correlating several logs and artifacts for a specific failure.
- **Focused repair and verification:** when a human confirms a test defect, the healer can make a limited change and rerun the affected test; the validator then checks the supplied diff and results against explicit criteria.
- **Less context switching:** the shared MCP connection lets agents use the same Playwright capabilities instead of relying only on pasted descriptions or separate manual browser sessions.

These are potential benefits, not a guarantee that an agent will diagnose an issue faster or more accurately than an experienced tester. The workflow depends on useful failure evidence, a reachable app, working MCP/browser tools, and human review. CI failures do not automatically invoke agents, and no agent automatically repairs locators during test execution, approves changes, or merges code.

To make a speed or quality claim for this project, measure it against a human-only baseline—for example, time to classify a failure, time to verified resolution, classification accuracy, and regressions introduced.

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

### Example Jenkins and Allure reports

These screenshots show Jenkins build history and job status, followed by the Allure report summary and a test's attached evidence.

**Jenkins build history**

![Jenkins build history showing recent build statuses](docs/images/jenkins-build-history.png)

**Jenkins job overview and Allure history trend**

![Jenkins job overview with Allure history trend](docs/images/jenkins-job-overview.png)

**Allure report summary**

![Allure report summary showing test results and retry information](docs/images/allure-report-summary.png)

**Allure test attachments**

![Allure test details with appointment screenshots attached](docs/images/allure-test-attachments.png)
