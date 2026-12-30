# How NeuralPrep fits your existing projects

On 2026-12-30 I reviewed the 11 repositories in [your public GitHub listing](https://github.com/nitishyadav108). Six list Express as a dependency. The table uses public dependency manifests and GitHub's language labels. It describes the stacks those files indicate, without assuming every package is used at runtime.

| Project | What carries over |
| --- | --- |
| [ai-resume-screening](https://github.com/nitishyadav108/ai-resume-screening) | Express 5, ES modules, React and Vite. NeuralPrep follows the same frontend/backend split with a server entry point, database configuration and services. Its existing relational data stays in MySQL. |
| [studentManagement2](https://github.com/nitishyadav108/studentManagement2/blob/main/package.json) | The closest database match. Both use Express and mysql2. Here, Express returns JSON for React and uses the promise API to await database results. |
| [studentManagement](https://github.com/nitishyadav108/studentManagement/blob/main/package.json) | Express, EJS, method-override and UUID. NeuralPrep's browser sends PUT requests directly with fetch. |
| [major_project](https://github.com/nitishyadav108/major_project/blob/main/package.json) | Express, EJS, Mongoose, Passport, sessions and Joi. In NeuralPrep the request checks are in [validators](../backend/validators) and the private single-learner app stays local. |
| [chat-module](https://github.com/nitishyadav108/chat-module/blob/main/package.json) | Express, EJS and Mongoose. The tutor also stores conversation history, using one SQL row per completed exchange. |
| [incident-analyzer](https://github.com/nitishyadav108/incident-analyzer/blob/main/package.json) | Express and dotenv. NeuralPrep keeps the existing private configuration files under the ignored .local directory. |
| [memorygame](https://github.com/nitishyadav108/memorygame), [html-portfolio](https://github.com/nitishyadav108/html-portfolio), [Personal-portfolio](https://github.com/nitishyadav108/Personal-portfolio), [Spotify-front-page](https://github.com/nitishyadav108/Spotify-front-page) | JavaScript, HTML and CSS projects. The review found no backend package manifests in these four public file lists. |
| [nitishyadav108](https://github.com/nitishyadav108/nitishyadav108) | The file listing was unavailable. Its stack is unverified. |

## Trace one action

Open [frontend/src/main.tsx](../frontend/src/main.tsx) and find `/api/dsa-session`. When you record a result, React sends the ordered list and the result together.

1. [apiRoutes.js](../backend/routes/apiRoutes.js) maps the URL to [studyController.js](../backend/controllers/studyController.js), which reads the request body and returns JSON.
2. [studyValidator.js](../backend/validators/studyValidator.js) checks the entry's type, date, minutes and status. [studyService.js](../backend/services/studyService.js) checks the list against the stored order.
3. [studyModel.js](../backend/models/studyModel.js) uses a single MySQL connection from [db.js](../backend/config/db.js). A transaction keeps the queue and result together. If another tab has already changed that result, the server undoes the attempted changes and returns HTTP 409.
4. [study.test.js](../backend/test/study.test.js) demonstrates that conflict with invented data. Run `./scripts/npm --backend test` from the project root to try it without touching your progress.
