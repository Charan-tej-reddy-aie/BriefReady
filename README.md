# BriefReady — Round 2 working MVP

Evidence-first project brief review for CodeOfDuty. Built during Round 2 starting Dec 29, 2026 at 10 AM IST.

## Run locally

Python 3.11+ and Node.js 22+.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd frontend
npm install
npm run build
cd ..
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8782 --no-access-log
```

Open http://127.0.0.1:8782 . Use one of the three examples or paste a request. Review exact wording, edit status and draft text, mark checklist items, and copy the brief. No login or hosted model required.

Tests: `python -m unittest discover -v`. API docs at /api/docs.

## Public browser demo

Live: https://charan-tej-reddy-aie.github.io/BriefReady/ (public, no sign-in). Verified all three end-to-end workflows in fresh browser contexts.

The free GitHub Pages demo runs the identical `backend/engine.py` with Pydantic in a Web Worker via pinned Pyodide 0.28.0. The React review UI is unchanged; raw request text stays in browser memory and is not sent to an inference provider or server. The first analysis downloads the Python runtime and supporting packages from jsDelivr; later analyses reuse the worker. The normal local/deployable FastAPI service remains supported. Build the Pages bundle from `frontend` using `npm ci` and `npm run build -- --mode pages --base ./ --outDir ../docs`, then add an empty `docs/.nojekyll`.

## Architecture

React/Vite frontend -> FastAPI/Pydantic API -> deterministic clause segmentation and rule-based classification -> source-offset integrity check -> editable review cards, exclusions, checklist, priority questions and export. Source offsets are Python Unicode code points; the frontend uses Array.from to highlight safely. No external calls, no storage, no application-level raw request logging. The server processes a request in memory; users should avoid pasting confidential data. Production hosts may have their own logging policies.

## Limitations

English heuristic baseline. Exact spans show what was written, not whether it is true or agreed. Ambiguous, conflicting and conditional clauses are conservative; some valid commitments may be missed. Complex cross-sentence co-reference and semantic conflicts require human review. The product is neither an autonomous agent nor a contract generator. Metrics are synthetic tests, not customer results.

## AI use and team

ChatGPT assisted with design, implementation, testing and documentation. Dependency packages React, React DOM, Vite, FastAPI, Pydantic, Uvicorn and HTTPX are reused open-source software. No previously authored project source was copied. Team roles are proposed per the Round 1 plan; actual personal contributions must be recorded truthfully by the participants. No public repository or deployment claimed until verified.

See ROUND2_STATUS.md for the verified checkpoint, ADAPTION.md for the opt-in API comparison, and adaption_web_chat_comparison.json for the actual three-case web-chat experiment.

