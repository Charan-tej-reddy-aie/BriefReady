# BriefReady — Round 2 checkpoint

Started after 10 AM IST on Dec 29, 2026. The local React/Vite + FastAPI/Pydantic MVP runs at http://127.0.0.1:8782 using Start_BriefReady.cmd. The local Git history begins after the official window opened. Public source is https://github.com/Charan-tej-reddy-aie/BriefReady. The browser-only GitHub Pages release passed the same three end-to-end tests locally; live access is verified separately after deployment.

## Completed and validated
- Paste arbitrary plain-text request; preserve input snapshot; produce explicitly grounded confirmed wording, unclear statements and missing decisions.
- Exact evidence offsets, source highlight, explicit exclusions, conditional and vague wording, basic conflicting budget values and positive/negative features.
- Editable values, statuses and questions; separate user edits from source; checklist and ranked questions; copy full brief, checklist or questions.
- Responsive desktop/mobile interface, no login, no hosted model dependency, no client text persistence.
- 11 automated API/unit tests, 24 authored synthetic development cases with 49/49 expected checks and 49/49 exact quotes, 3 Playwright end-to-end tests. These are development checks, not a general accuracy estimate or customer study.
- Adaption sponsor web-chat experiment with 3 fictional inputs: 8/8 quotes exact; first case correct, but case 2 labels a contradictory exclusion confirmed and case 3 omits injection-like text. Baseline chosen for deterministic evidence and safe defaults. No paid top-up, subscription, fine-tuning or client-text transfer. Default Adaption chat model not identified; optional API script provided separately and not yet run.

## Changes since Round 1
- Retained the proposed React/Vite and FastAPI/Pydantic stack; added conservative basic conflict gating and explicit exclusion handling to ensure core workflow is safe enough to review.
- Kept model-assisted experimentation separate so the judge demo functions independently of sponsor credits and user requests stay within the application.
- The planned comparison with manual review and real users has not yet been performed; report only actual synthetic checks.

## Three substantial Round 3 improvements (proposed)
1. Richer conflict-aware scope review: linked conflicting statements, normalize dates/currency, cross-sentence co-reference and guided resolution; test mixed conditions and dependencies.
2. Review history and provenance: reversible edits, explicit human confirmations and version comparison/export with evidence links; optional local/session-only persistence with consent.
3. Domain-aware question ranking and accessibility: project-specific field templates, keyboard/screen reader improvements, independent labeled adverse examples, plus consented user review; measure precision/recall and practical time savings only if actually tested.

## Team and submission
Planned workstreams: NLP/backend; frontend and coordination; product research/testing. AI assistance has contributed to planning, code, testing and reporting. Each member must verify and record their actual work; no unverified individual contribution claim. The application can be reviewed now; before submission, obtain team approval, deploy to an accessible URL, publish source repo (no keys or personal details), test both in signed-out session, replace report placeholders, and clarify leader-only versus individual form requirement in the official group. See the official event group for the confirmed submission cutoff.
