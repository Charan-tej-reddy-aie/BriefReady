# Optional sponsor-credit experiment

The MVP does not depend on an API key or hosted model. This optional evaluation compares the baseline with Adaption on three fixed synthetic cases. It never processes real client requests, and no provider result is claimed until requests succeed.

1. Sign in to https://adaptionlabs.ai and confirm sponsor credits are available for inference.
2. Create an API key via Settings → API keys (https://docs.adaptionlabs.ai/introduction/create-api-keys). Keep it secret; do not send it in chat or commit it to Git.
3. Double-click Adaption_Evaluation.cmd. After reviewing the scope, type YES and paste the key at the hidden input prompt. The key is kept in process memory only (or read from your configured ADAPTION_API_KEY environment variable). At most three calls to gemma-4-31b-it, each capped at 768 output tokens; no tools, no stored responses, no retry. Published price checked Dec 29 is 0.09 input and 0.34 output credits per million tokens; actual account eligibility/price must be confirmed.
4. Review adaption_synthetic_results.json. It is ignored by Git. Compare missed/risky confirmations and rejected quotes, not just exact span validity. These are development cases, not independent results.

Docs: https://docs.adaptionlabs.ai/inference-stacks/models and https://docs.adaptionlabs.ai/api/resources/responses/methods/create.
