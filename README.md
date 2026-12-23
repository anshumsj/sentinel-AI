# SentinelAI

SentinelAI is a local banking retention demo. It ranks customers by predicted churn risk, explains the warning signs, and lets a reviewer approve or reject a suggested action. A server-side policy check blocks incentives above ₹2,000 and logs the attempt.

![SentinelAI review queue showing a customer with 87% estimated churn risk, balance history and a recommended callback](dashboard.png)

## Quick start

Install [Node.js 24](https://nodejs.org/) or newer. All dependencies are built into Node.js. The demo runs offline after download and requires no API keys.

```sh
git clone https://github.com/anshumsj/sentinel-AI.git
cd sentinel-AI
node server.mjs
```

Open [the retention desk](http://127.0.0.1:4317/). On Windows, you can also double-click **Start SentinelAI.cmd** in the cloned or extracted folder. Keep the terminal open while presenting. Press **Ctrl+C** to stop.

The first run creates a local SQLite database with 12 fictional customers. Decisions persist between sessions. Git ignores the database and its temporary files.

## How it works

| Stage | Implementation |
| --- | --- |
| Data | SQLite combines balance history, complaint counts, card activity and salary credits. |
| Risk | A logistic regression model estimates churn probability from four signals. |
| Investigation | The app ranks warning signs by their contribution to the score. |
| Strategy | Ordered rules select a follow-up such as a relationship manager callback. |
| Compliance | The server checks the incentive limit and requires a reviewer decision. |
| Evaluation | A simulated 30-day outcome appears alongside the action in the Outcomes tab. |

## Tests

```sh
node --test test.mjs
```

The tests use an isolated in-memory database. They cover scoring, input validation, blocked incentives, duplicate approvals, rejection and outcome tracking.

## Two-minute walkthrough

1. Start with **Aarav Mehta · CUS-10482**. “The model flags an 87% estimated churn risk. His balance fell from ₹1,85,000 to ₹55,500. He has three unresolved complaints, no card activity and a missing salary credit.”
2. Open **Evidence** for the model inputs and **Agent trace** for the workflow. “The strategy prioritizes service recovery. A relationship manager should review the complaints before discussing an offer.”
3. Return to **Overview**. Enter **5000** and click **Approve action**. “Even with reviewer approval, the server blocks the incentive above our fictional ₹2,000 limit and records the attempt.”
4. Change the amount to **1500**, approve and click **Simulate 30 days**. Open **Outcomes** and **Audit log**. “This example still churns. Approval does not guarantee retention. The demo tracks the outcome separately.”
5. Click **New investigation**. Set complaints to zero and leave the other defaults. Run the investigation to show how the risk and recommendation change. Reject this case to show the alternate branch.
6. Use the circular arrow in the header and confirm **Reset demo** before presenting again. This replaces all demo history with the 12 original cases.

## Technical scope

- **model.mjs** fits a logistic regression at startup using gradient descent on 3,000 reproducible synthetic examples. The labels come from a simulated probability distribution. The Evidence tab reports accuracy on another 500 synthetic examples. This checks the example pipeline only. Scores are uncalibrated for real customers.
- **server.mjs** runs a local HTTP API and SQLite database. The signals view uses a window function and joins account history with customer data. Each investigation and reviewer mutation runs in a transaction. Duplicate decisions and repeated outcome simulations are refused. GET /api reads the dashboard. POST /api accepts new, approve, reject, evaluate and reset operations.
- **app.js**, **index.html** and **style.css** implement the browser UI and balance chart. Review state and the event history persist in demo.sqlite beside the source. The audit log is resettable.
- The six named stages run in one process. Investigation ranks warning signs by model contribution, strategy uses ordered rules, and compliance enforces the fictional incentive cap. Outcome simulation uses a deterministic customer ID draw and the risk score. It does not estimate treatment effectiveness. The three seeded completed cases are examples.
- All records are fictional. There is no external LLM, distributed worker system, bank integration, user authentication or actual customer outreach. Keep this single-user demo on localhost and use only synthetic data.

