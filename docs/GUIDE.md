# NeuralPrep guide

[Back to the screenshot gallery](../README.md)

A private study tracker for Java DSA and Oracle PL/SQL. React and TypeScript run in the browser. Node.js and Express 5 serve the interface and API at one local address. The backend uses JavaScript, ES modules and mysql2 with the existing private MySQL database. The study day changes at midnight in India.

## Run this workspace

The scripts target Apple silicon Macs with Node 24.19.0 and npm 11.17.0 in `/usr/local/bin` and Homebrew MySQL 9 in `/opt/homebrew/opt/mysql`.

**First run after cloning** — From the project root, restore the frontend and backend packages, build the app and start it.

```sh
./scripts/npm ci --ignore-scripts --no-audit
./scripts/npm --backend ci --ignore-scripts --no-audit
./scripts/build -o
./scripts/start
```

**Returning to an existing setup** — Run `./scripts/start` and open [NeuralPrep](http://127.0.0.1:8080). The script starts the project database if necessary and runs Node. If a copy is already running, open the URL directly. Stop the foreground app with Ctrl+C. To stop only this project's database after stopping the app, use `./scripts/database stop`. Verify its version and schema with `./scripts/database status`.

## Commands and tests

| Command | Purpose |
| --- | --- |
| `./scripts/restart` | Check the listener on 8080 belongs to this workspace, stop that app if present, then run `./scripts/start`. Use `./scripts/restart --check` for the identity check alone. |
| `./scripts/build -o` | Run frontend tests, TypeScript checks, Vite build and Node tests offline |
| `./scripts/build` | Same steps using the installed packages with normal npm settings |
| `./scripts/npm ci --ignore-scripts --no-audit` | Restore frontend packages from the lockfile when needed |
| `./scripts/npm --backend ci --ignore-scripts --no-audit` | Restore backend packages from backend/package-lock.json |
| `./scripts/npm run dev` | Run Vite at 127.0.0.1 port 5173 with API requests forwarded to Node on 8080 |
| `./scripts/npm --backend test` | Run Node tests with in-memory SQLite, a simulated MySQL connection and a simulated tutor |
| `./scripts/npm test` | Run TypeScript study logic and guide tests |
| `./scripts/browser-test` | Test the built UI and Express API on port 18080 using in-memory SQLite and local Chromium. See .local/screens for test captures |

After application changes run `./scripts/build -o && ./scripts/restart`. Node serves the compiled files directly from `frontend/dist`. Browser tests require the project browser installed by `./scripts/npm exec --offline -- playwright-core install chromium --only-shell`.

## What language do the scripts use?

In `./scripts/start`, `./` means the current directory, `scripts/` is the folder and `start` is the executable file. Run it from the project root. Its first line, `#!/bin/sh`, tells macOS to use the POSIX shell to read the commands. This works even when your interactive terminal uses zsh. These launchers do not need a `.sh` extension.

| File | Language | What it does |
| --- | --- | --- |
| [start](../scripts/start) | Shell | Checks for an existing app, starts the private database if needed and runs Node. |
| [restart](../scripts/restart) | Shell | Checks the app identity and readiness before replacing the project server. |
| [environment.sh](../scripts/environment.sh) | Shell with a JavaScript version check | Supplies paths and project-local cache settings to the other scripts. They load this file automatically. |
| [database](../scripts/database) | Shell with embedded JavaScript and SQL | Manages the private MySQL process. On a new installation Node creates credentials and MySQL reads [schema.sql](../backend/schema.sql). |
| [npm](../scripts/npm) | Shell | Runs npm in the frontend or, with `--backend`, in the backend. |
| [build](../scripts/build) | Shell | Calls the npm commands for tests, TypeScript checks and Vite. |
| [browser-test](../scripts/browser-test) | Shell | Starts [the isolated Node server](../backend/test/server.js) and runs [the JavaScript browser tests](../frontend/tests/browser.mjs). |
| [setup-gemini](../scripts/setup-gemini) | Shell | Launches [the JavaScript setup prompt](../backend/setup-gemini.js) or its synthetic self-test. |

The last line of `start` is `exec /usr/local/bin/node backend/server.js`. The shell hands control to the Node.js program at `/usr/local/bin/node`. Node then runs the JavaScript in [backend/server.js](../backend/server.js).

## Find your way around MVC

Start with the [MVC file guide](../backend/README.md) for a walkthrough of saving a DSA result. The [project stack review](STACK-REVIEW.md) relates the code to earlier Express projects.

| Responsibility | Where to look |
| --- | --- |
| **Model** reads and writes study entries and tutor history | [backend/models](../backend/models) |
| **View** displays the six React screens and their reusable controls | [frontend/src/views](../frontend/src/views) and [components](../frontend/src/components) |
| **Controller** reads the HTTP request, calls a service and sends JSON back to React | [backend/controllers](../backend/controllers) |
| Routes match a URL and HTTP method to a controller | [apiRoutes.js](../backend/routes/apiRoutes.js) |
| Services apply study and tutor rules | [backend/services](../backend/services) |
| Validators check incoming dates, titles, settings and consent | [backend/validators](../backend/validators) |

| API | Purpose |
| --- | --- |
| `GET /api/study` | Read the study day, first visit and active entries. Initialize the learner only on the first visit. |
| `PUT /api/entries` | Save one entry, or submit a result with attempt details and receive the changed entries. |
| `PUT /api/dsa-session` | Append questions and optionally save a result with attempt details in the same transaction. |
| `GET /api/tutor/:exercise` | Read local configuration status and recent history for arrays or plsql. |
| `POST /api/tutor/:exercise` | Require explicit consent before the optional Gemini call. See [tutorService.js](../backend/services/tutorService.js) and [gemini.js](../backend/providers/gemini.js). |

If Chrome shows a blank page after an update, open [Dashboard in a fresh tab](http://127.0.0.1:8080/?reload=1#dashboard) or press **Command + Shift + R**. Keep site data so your draft and timer survive. When a script fails to start, the updated home page has a **reload Dashboard** link.

## Storage and boundaries

- `.local/mysql/data` holds real learner data. Keep the entire private `.local/mysql` directory safe, including its credentials. Never erase, reinstall over or reset it as a troubleshooting step. It is separate from cached tools.
- The installed MySQL 9.7.1 binaries run with private settings and no system service registration. The socket lives under .local/mysql. The application uses the neuralprep account with TLS on 127.0.0.1 port 33307. The original server can remain stopped. Oracle PL/SQL examples are for study only.
- Node reads the existing password file and trusts the private MySQL certificate authority. Keep the original filenames. Avoid printing files under .local/mysql. Only first-time provisioning uses `backend/schema.sql`. Startup checks tables without altering the schema. If local socket access is restricted, a status check may report offline even when the server is running.
- The installed /usr/local/bin/node and npm are selected in child processes only. The npm cache, temp directory and browser installs are under .local. The project scripts never require shell profile changes.
- Do not expose this single-user application to a network. It has no multi-user authentication. Guided hints and solutions run locally. Gemini is optional and starts switched off.

## Optional Gemini tutor

1. From your own interactive terminal in the project root, run `./scripts/setup-gemini`. Paste the API key at the hidden prompt and press Return. Never put the key in a command argument, source file, browser chat or assistant message. This saves an owner-only file under the ignored .local/secrets directory. To deliberately rotate a key, run `./scripts/setup-gemini --replace`.
2. Open [AI Tutor](http://127.0.0.1:8080/#tutor) and select **Use Gemini**. The local check verifies file presence and permissions. It does not validate the key with Google. If prompted, select **Check again** after saving. No restart is necessary.
3. Read the sharing notice. Select **Enable for this exercise** and send a harmless question such as “What does DECLARE do?” A successful Gemini answer verifies the full connection. Select **Go offline** to return to written practice. Changing exercises or reloading also returns to offline mode.

When enabled, a question, hint or solution request sends the displayed example, the new message and up to three recent Gemini exchanges for that exercise to Google. The backend requests stateless processing via `store=false`. [Google's data-use and pricing rules](https://ai.google.dev/gemini-api/docs/pricing) still apply. Free-tier content may be used to improve Google products. Keep personal, work and confidential information out of questions. This app does not change billing settings.

Successful Gemini exchanges are retained in the private tutor_turn table. The app shows the latest 16 per exercise. The single-user backend allows one active request, five attempts per rolling minute per process and 30 saved answers per study day. Google can impose additional limits. No automatic retries or automatic forwarding of offline questions. If the provider is unavailable, your draft stays in the input so you can choose to continue offline.

## How progress works

Dashboard shows two practice cards. **Practice DSA** and **Practice PL/SQL** open the matching session, example and idle timer. Switching subjects preserves a running, paused or finished timer. Choosing a subject never records progress. The study chart and reviews include only these two tracks. Older unrelated records are left in the database.

**Today** starts with 30 minutes per subject and a single 10-minute break. Workdays start at 8 PM and off days at 10 AM by default. Select **Personalize** to adjust your workdays, times and priority. A saved schedule takes precedence. Automatic splits the budget evenly and a selected priority receives about two thirds. Each budget is 60–480 minutes in five-minute steps and must finish by midnight. Completed blocks keep their recorded minutes. **Follow schedule** removes a single-day override.

When you switch days, Today immediately previews the new hours. Wait for the save confirmation. If NeuralPrep cannot confirm the change within eight seconds, it shows the last confirmed plan. Select **Reload** to see what was saved before trying again.

**Next 7 days** previews both sessions for the coming week. Open **Topics** and select the week to see 26 weeks of Java questions and Oracle PL/SQL exercises. Your first visit sets the start date.

**Today → DSA in Java** defaults to the Java problem assignments from the supplied practice list from December 28, 2026 through February 12, 2027. Open-ended practice days use concrete suggestions. Other days rotate the 230-question bank. Already solved titles are skipped. **Add another problem** extends your list.

To pick your own questions, select **Choose a problem**. Search the 230 curriculum titles, A2Z practice problems, your DSA log and earlier lists. For a new question, type its title and select **Use my title**. Choose several at once if you like. Before the list is saved or the session is completed, you can remove initial suggestions with **×** and replace them. Select **Save selection** to keep your choices. Later additions go at the end of the list.

Choose **Solved**, **Attempted** or **Revisit** under each question when you have a result. Saving a selection alone gives no credit or study minutes. The first result or addition also saves today's list in order. It stays visible across refreshes and Workday or Off day switches. A fresh list starts the next study day. Changing a result updates the same DSA log entry and preserves your notes. You can also record results directly in **DSA log → Add problem**.

Check off blocks in Today or Dashboard. A completed focus countdown offers a Log session action. For each track on a given day, study time uses the larger of logged focus minutes and completed plan minutes to avoid counting overlapping work twice. Browser storage keeps the running countdown and unsaved session-note draft in that browser. Explicitly save notes to sync them to MySQL.

Recording more DSA results adds no study minutes. Check off the session separately to record its planned minutes. Use **Topics** to record completed topics. Solved problems and completed topics enter the review queue automatically. Oracle PL/SQL has its own calendar, streak and syntax checklist. Reviews use 1, 3, 7, 14 and 30 day intervals. Two starter prompts appear before any personal reviews. Check a bookmark on the tutor to schedule that example. Topic progress and dashboard totals start from the learner's own records.

The client reads GET /api/study and saves validated records through PUT /api/entries. PUT /api/dsa-session saves the day's ordered questions and an optional result in a single transaction. Revision checks reject stale updates with HTTP 409. The learner database contains no fabricated activity. Browser tests use their own process and in-memory records.

## Problem intelligence

Open **Insights** beside a question in the [DSA log](http://127.0.0.1:8080/#dsa), Today or Striver’s A2Z. **History** shows each saved attempt. **My solutions** compares your Java code, and **Mistakes** collects the pitfalls you recorded.

- Choose **Log attempt** whenever you try again, including a second attempt on the same day. **Edit latest** corrects the most recent result. The quick status buttons in Today count the first result on a new day as another attempt and treat further changes that day as corrections.
- Enter minutes, time complexity, confidence and a mistake if useful. Only solved attempts compete for best complexity. The time comparison uses the first and latest attempts when both have a duration. Blank fields stay unknown. These minutes never increase study hours.
- Your existing log contributes one known result per question. Older edit counts cannot tell us how many times you tried. History survives title edits, and each problem counts at most once towards solved totals.
- For solved problems, missing confidence or 1–2 stars schedules the first review tomorrow. Three, four and five stars schedule it in 3, 7 and 14 days. A review recorded on or after the latest result keeps its chosen interval.
- **Practice next** prioritizes Revisit, unfinished attempts and due reviews. Lower confidence, a recorded mistake and older dates break ties. Otherwise you get the next unsolved question from the active practice source. **Add to Today** opens a selection for you to confirm. Recommendations run locally and never change your plan automatically.

## Striver’s A2Z

Open [DSA sheets](http://127.0.0.1:8080/#sheets) to browse the 2026-12-30 snapshot of [takeUforward’s A2Z index](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet). The 20 topics contain 453 practice problems and 42 lesson entries. The same hashing lesson appears in two topics and shares one completion. Lessons have their own counter and never increase your solved count. Search and progress work locally. Practice, LeetCode and video links open externally only when selected. Some links require a provider account or subscription. There is no external progress sync.

- To try an individual question, select **+ Today**, review your selection and save it. To keep your existing plan, leave **My plan** selected.
- For automatic suggestions, choose **Striver’s A2Z** under **Daily questions**. This prioritizes A2Z retries followed by unsolved problems in sheet order. Your saved list and completed blocks remain in place. Dashboard and Topics then show A2Z problem progress. Choose **My plan** to restore the original schedule and 230-problem goal. PL/SQL is independent.
- **Log result** opens the shared DSA record. Add notes and optionally expand **Java solution** to save code as text. The stored field has a 4,000-character limit including code formatting. The app never runs your solution. Solved problems enter the existing review schedule.
- The index in `frontend/src/a2zData.ts` uses local titles and public resource identifiers. The 132 matching problems in the original bank share progress. Both the API and browser use `shared/dsa-key.js` for known alternate titles. Include `shared/` with the backend when moving this project.
