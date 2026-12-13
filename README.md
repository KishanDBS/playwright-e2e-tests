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

## Jenkins CI

The Jenkins pipeline uses `githubPush()` and runs when GitHub sends a push event for the repository. A local commit alone does not trigger a build; it must be pushed. This requires the Jenkins GitHub plugin and a GitHub repository webhook pointed at `https://<jenkins-url>/github-webhook/`, configured for push events. Run the Jenkins job once after changing the trigger so Jenkins loads it. This triggers for pushes by any author; pull request builds require a multibranch pipeline or separate job configuration.

## AI self-healing workflow

The custom agents in `.github/agents/` support a staged, human-reviewed workflow. Test execution and failure artifact collection are handled by Playwright; the AI agents analyze or review the evidence.

### Agent sequence

1. **Run the failing test** (Playwright, not an agent) and inspect its report/artifacts:

   ```sh
   npx playwright test tests/e2e/appointment.spec.ts --project=firefox
   ```

2. **Analyze** with `playwright-failure-analyzer`. Give it the failing test, error output, and relevant trace/screenshot. It returns a classification, evidence, confidence, and whether a test-only fix is safe.
3. **Stop if it is not safe to heal.** For an application, environment, data, or unknown failure, investigate that cause rather than changing the test.
4. **Heal only a confirmed test defect** with `playwright-test-healer`. Provide the analyzer’s findings and ask for the smallest relevant test/page-object/helper change. Do not use the healer to hide product defects or weaken assertions.
5. **Validate** by rerunning the affected test and relevant regressions, then type-check:

   ```sh
   npx playwright test tests/e2e/appointment.spec.ts --project=firefox
   npx tsc --noEmit
   ```

6. **Review with `playwright-safety-validator`.** Provide the proposed diff, analyzer report, and exact validation results. Treat any **FAIL** or **NOT RUN** check as unresolved; review the final diff yourself before opening a PR.

Use the **Planner → Generator** agents separately when designing and creating new tests; they are not part of the failure-repair sequence. The workflow does not automatically create or merge PRs. Never provide `.env` files, credentials, or other secrets to agents.
