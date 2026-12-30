# NeuralPrep MVC file guide

Start at [server.js](server.js) to see what runs when you enter [`./scripts/start`](../scripts/start). It checks the React build, opens the project database and starts Express on port 8080. [app.js](app.js) connects the controllers and services to Express. [apiRoutes.js](routes/apiRoutes.js) lists all five API endpoints.

## Follow the Solved button

1. **View** — [Today.tsx](../frontend/src/views/Today.tsx) displays [DsaPractice.tsx](../frontend/src/components/DsaPractice.tsx). Its `mark` function sends the selected result and the ordered problem list to `save` in [main.tsx](../frontend/src/main.tsx).
2. **Route** — [apiRoutes.js](routes/apiRoutes.js) sends `PUT /api/dsa-session` to `saveDsaSession`. Express adds the `/api` prefix in [app.js](app.js).
3. **Controller** — [studyController.js](controllers/studyController.js) passes the JSON body to the service, then sends the saved entries back to React.
4. **Service** — [studyService.js](services/studyService.js) calls [studyValidator.js](validators/studyValidator.js) to check the input. It preserves the order of saved problems, checks for duplicates using [shared title matching](../shared/dsa-key.js) and saves the list and result in one transaction.
5. **Model** — [studyModel.js](models/studyModel.js) runs the SQL using the connection from [db.js](config/db.js). If the saved revision is newer than the one sent by the browser, the transaction rolls back. The browser gets HTTP 409 and reloads the saved study plan.
6. **View update** — On success, [main.tsx](../frontend/src/main.tsx) applies the returned entries. Today, the DSA log and A2Z all use that shared state.

## How Problem Intelligence saves attempts

The [editor](../frontend/src/components/ProblemEditor.tsx) sends `{result, attempt}` to `PUT /api/entries`. From Today, logging an attempt includes `day` and `problems` and uses `PUT /api/dsa-session` to keep the ordered list and result together. Both forms return the changed entries. Ordinary single-entry saves still return one entry.

The [attempt validator](validators/attemptValidator.js) checks the mode (`new` or `edit`), duration, complexity, confidence and mistake. The [attempt service](services/attemptService.js) runs inside the existing learner lock and transaction. It checks the result revision before writing. A quick mark on a later date or an explicit retry archives the prior result. Corrections update the latest attempt.

The current `dsa` row remains the source for progress, notes and Java code. Server-managed `attempt` rows use the stable result ID in the title field and store metrics in JSON. A `try-` ID holds current metrics. An `attempt-` ID includes a padded revision for same-day ordering and a unique suffix. A matching `solution-` row preserves the previous notes and code when present, keeping all 4,000 characters available. These rows have zero study minutes. See [shared helpers](../shared/attempt.js) and [attempt tests](test/attempts.test.js).

The client [assembles history](../frontend/src/attempts.ts) and [ranks practice suggestions](../frontend/src/intelligence.ts) from these records. The [review queue](../frontend/src/study.ts) supplies the same revision date to all views.

## Where to make a change

| Task | Files |
| --- | --- |
| Change an endpoint or its response | [API routes](routes/apiRoutes.js), [study controller](controllers/studyController.js), [tutor controller](controllers/tutorController.js) |
| Change a study rule or field check | [Study service](services/studyService.js), [study validator](validators/studyValidator.js), [shared checks](validators/common.js) |
| Adjust the study day or calendar boundary | [India study day](utils/studyDay.js) |
| Read or write learner and session records | [Study model](models/studyModel.js) |
| Change tutor consent, limits or history | [Tutor validator](validators/tutorValidator.js), [tutor service](services/tutorService.js), [tutor model](models/tutorModel.js) |
| Change the optional external AI request | [Gemini provider](providers/gemini.js) |
| Change local access rules or error responses | [Local access](middleware/localAccess.js), [error handler](middleware/errorHandler.js), [HTTP error](utils/httpError.js) |
| Change how Express serves the built React app | [Frontend routes](routes/frontendRoutes.js) |
| Change a screen or a reusable control | [React views](../frontend/src/views), [React components](../frontend/src/components) |
| Check database configuration or the initial table definitions | [Connection pool](config/db.js), [new database schema](schema.sql) |

## Test a change

From the project root, run `./scripts/npm --backend test`. [Controller tests](test/controllers.test.js) follow requests through the services and models. [Study tests](test/study.test.js) cover transaction conflicts. [Tutor tests](test/gemini.test.js) use a simulated provider.

Run `./scripts/build -o` and then `./scripts/browser-test` to check the complete flow in Chromium. The [browser test server](test/server.js) uses the same Express app with [in-memory SQLite](test/memory.js) and a disabled provider. It runs on port 18080 and leaves the learner database alone.
