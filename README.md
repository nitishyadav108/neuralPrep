<h1 align="center"><img src="frontend/public/mark.svg" width="32" alt=""> NeuralPrep</h1>

<p align="center">A 26-week study planner for <strong>Java DSA</strong> and <strong>Oracle PL/SQL</strong>.</p>

<p align="center">
  <a href="#desktop">Desktop</a> ·
  <a href="#mobile">Mobile</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#how-to-run-neuralprep">How to run</a>
</p>

[![NeuralPrep dashboard with today’s plan, weekly study time, a 13-week activity chart and upcoming reviews](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png)

<p align="center"><em>Week 13 of a sample study plan. Select any screenshot to view it at full size.</em></p>

## Desktop

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/today.png"><img src="docs/screenshots/today.png" width="100%" alt="Two solved Java problems, a PL/SQL lab and a 45-minute focus timer"></a>
      <br><strong>Today</strong> · Plan a study session
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/topics.png"><img src="docs/screenshots/topics.png" width="100%" alt="Subject progress, upcoming reviews and the PL/SQL practice calendar"></a>
      <br><strong>Topics</strong> · Check streaks and reviews
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/sheets.png"><img src="docs/screenshots/sheets.png" width="100%" alt="The Arrays filter on a sheet of 453 practice problems"></a>
      <br><strong>Striver’s A2Z</strong> · Browse 453 DSA problems
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/log.png"><img src="docs/screenshots/log.png" width="100%" alt="Searchable results and a suggestion to retry Merge Intervals"></a>
      <br><strong>DSA log</strong> · Choose what to retry
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/insights.png"><img src="docs/screenshots/insights.png" width="100%" alt="Three Two Sum attempts, from 31 minutes to 11, with notes and complexity"></a>
      <br><strong>Problem intelligence</strong> · Compare attempts and mistakes
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/tutor.png"><img src="docs/screenshots/tutor.png" width="100%" alt="The offline guide gives a hint about a PL/SQL compilation error"></a>
      <br><strong>AI Tutor</strong> · Debug a PL/SQL block with hints
    </td>
  </tr>
</table>

## Mobile

<p align="center">
  <a href="docs/screenshots/mobile-dashboard.png"><img src="docs/screenshots/mobile-dashboard.png" width="32%" alt="Mobile dashboard with study time by subject"></a>
  <a href="docs/screenshots/mobile-today.png"><img src="docs/screenshots/mobile-today.png" width="32%" alt="Today’s Java problem list and result buttons on a phone"></a>
  <a href="docs/screenshots/mobile-insights.png"><img src="docs/screenshots/mobile-insights.png" width="32%" alt="Two Sum attempt history and next review on a phone"></a>
</p>

## Tech stack

| Layer | Technology |
| --- | --- |
| [Frontend](frontend/src/views) | React 19, TypeScript, Vite 7, CSS, Lucide |
| [API](backend/README.md) | Node.js 24, JavaScript, Express 5 |
| [Storage](backend/schema.sql) | MySQL 9, mysql2 |
| [Tutor](docs/GUIDE.md#optional-gemini-tutor) | Offline hints and solutions, optional Google Gemini |
| [Tests](frontend/tests) | Node.js test runner, Playwright, Chromium, in-memory SQLite |

NeuralPrep runs locally for one learner. Study records stay in MySQL. The tutor uses Gemini only after you opt in for an exercise.

[Setup and usage](docs/GUIDE.md) · [API and architecture](backend/README.md) · [Test commands](docs/GUIDE.md#commands-and-tests)

## How to run NeuralPrep

The scripts target **macOS on Apple silicon** with Node.js 24.19.0 and npm 11.17.0 in `/usr/local/bin`, plus Homebrew MySQL 9 in `/opt/homebrew/opt/mysql`. You can practice offline without a Gemini key.

### First run

Clone the repository with a GitHub account that has access. If you already have a copy, open its project folder in Terminal and skip this step.

```sh
git clone https://github.com/nitishyadav108/neuralPrep.git
cd neuralPrep
```

Install the frontend and backend packages, run the tests, and build the app.

```sh
./scripts/npm ci --ignore-scripts --no-audit
./scripts/npm --backend ci --ignore-scripts --no-audit
./scripts/build -o
```

### Start the app

Run this command from the project folder on the first run and each time you come back.

```sh
./scripts/start
```

Open **[http://127.0.0.1:8080](http://127.0.0.1:8080)** in your browser. The script starts the private MySQL database on port 33307 and serves the dashboard and API together.

Press **Ctrl+C** in Terminal to stop the app. To stop the project database too, run `./scripts/database stop` afterward.
