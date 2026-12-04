# Acme Financial Services | DevSecOps Rollout Plan
**Part 2 · Deliverable 4 · Security Consultant to Engineering Manager**

**Decision requested:** Approve an eight-week rollout of mandatory release controls across 40 microservices, followed by two weeks of stabilisation and ongoing assurance. Protect customer data and financial transactions first while keeping routine delivery moving.

## 1. Service prioritisation

Classify services in week 1 with their owners. A service is **Tier 0 (critical)** if any of these criteria applies:

- Processes payments, money movement or transaction authorisation.
- Stores, processes or exposes sensitive personal or financial data.
- Controls authentication, authorisation, credentials, signing keys or privileged cloud access.
- Has an internet-facing attack path with material financial, confidentiality or availability impact.
- Is a shared dependency whose compromise or outage could materially disrupt several critical services.

**Tier 1 (high):** Other internet-facing services, business-essential integrations and services with significant privileges or sensitive downstream access. **Tier 2 (standard):** Remaining lower-impact internal services. Reassess when exposure, data or dependencies change. The actual tier counts are unknown; the pilot and wave sizes below are planning assumptions, not an existing inventory.

## 2. Phased approach

| Phase / timeline | Services and controls | Enforcement / exit criteria |
|---|---|---|
| **0 · Days 1–3** Contain exposure | All 40: inventory owners, repositories and data flows; rotate exposed credentials and investigate access; replace broad administrator permissions with tested least-privilege roles; protect production branches. | Immediate containment and reviewed PRs. Escalate unresolved active exposure; do not wait for scanner rollout. |
| **1 · Weeks 1–2** Pilot | 3–5 representative Tier 0 services (e.g. payments, identity and customer data); Semgrep, Gitleaks, Trivy dependency and image scans, SBOM, hardened images and smoke tests. | Block new secrets immediately on onboarded repos; warn on SAST/SCA/image findings during calibration. Promote verified new Critical/High findings to block after readiness review. |
| **2 · Weeks 3–5** Critical cohort | Remaining Tier 0, then Tier 1 in risk order. Shared reusable workflows, approved base images, training and exception register. | Required gate for new verified Critical/High issues; existing Critical/High debt must be fixed or individually risk-accepted. All Tier 0 onboarded by week 5 target. |
| **3 · Weeks 6–8** Estate coverage | Remaining services, in waves of roughly 5–8 where capacity allows; adjust wave size to inventory and remediation load. | Same mandatory baseline for all 40; enforce reviewed PRs and required checks. Target 100% coverage by week 8. |
| **4 · Weeks 9–10+** Stabilise | Tune rules, retire exceptions, review incident readiness; phase in AWS identity federation, edge protections, and additional assurance. | Weekly metrics, monthly exception review, quarterly control review; continue monitoring newly disclosed vulnerabilities. |

*The timeline and wave sizes are proposed targets, subject to discovery, capacity and risk. Never defer urgent containment to meet a wave target.*

<!-- PAGE -->

## 3. Adoption strategy and enforcement

Use the Juice Shop implementation as a reference, not a production-ready template. DevOps owns a versioned reusable GitHub Actions workflow with Semgrep (code), Gitleaks (secrets), Trivy (dependencies and images), CycloneDX software inventories, hardened builds, smoke tests and an aggregate Security Gate. Pin tool and action versions; keep configuration and exception files under independent review. Use stack-specific rules and package scanners for non-Node.js services.

| Control | Initial mode | Mature release policy |
|---|---|---|
| Secrets | Block new credible secrets from onboarding; scan history separately. | Block confirmed secrets; revoke/rotate and investigate exposure. |
| SAST / SCA / image scan | Warn-only for a short calibration window (up to 2 weeks per cohort). | Block new Critical/High findings and unaccepted existing Critical/High debt; track Medium/Low in backlog. |
| Hardened image / SBOM / smoke test | Establish working build and inventory; measure before/after. | Require approved image baseline, non-root runtime, valid SBOM and successful smoke test. |
| Branch / aggregate gate | Require pull requests and review from onboarding. | Require successful mandatory checks; fail closed on scanner error, cancellation, missing report or skipped required job. |

**Promotion criteria:** Service owner identified; scans execute and produce valid evidence on representative PRs; existing findings triaged; developers know remediation and exception paths; Engineering Manager approves enforcement. No blanket baseline suppression. Report all existing debt and distinguish accepted risk from a false positive. A production release must use the same scanned image digest; isolated test execution is not release approval.

### Operating model for a small team

| Owner | Responsibilities |
|---|---|
| Engineering Manager | Accountable for rollout, priorities, release policy, resourcing and escalations; coordinates business risk approval. |
| 3 DevOps engineers | One primary template owner, one onboarding lead, one operations/triage lead; rotate roles to avoid single points of failure. |
| 15 developers / service owners | Own dependency and code remediation, PR reviews, inventory accuracy and service-specific testing. Nominate one champion per squad. |
| Security Consultant | Design and tune controls, coach teams, review disputed findings and exceptions during engagement; hand off runbooks and training to named owners. |

**Developer experience:** Run independent scans in parallel, provide actionable PR summaries and remediation examples, offer short pairing sessions and a shared support channel. Use caching and avoid redundant builds; never hide scanner failures for speed. Reserve capacity for remediation in each sprint and keep a weekly onboarding/triage clinic.

**When a developer pushes back:** Ask what is blocked and the delivery impact. Reproduce the finding together, validate severity and reachability, and help identify a safe fix. If the gate is noisy, refine the rule with regression tests; if the risk is real but the deadline is immovable, use the approved exception path. Do not disable the rule or bypass protection informally. Escalate unresolved conflicts to the Engineering Manager and risk owner.

<!-- PAGE -->

## 4. Exception handling and escalation

| Step | Required action |
|---|---|
| 1 · Intake | Developer opens a tracked request with service/tier, finding ID, path or package version/image digest, evidence, business impact, proposed fix and deadline. |
| 2 · Validate | Service owner and consultant or designated independent reviewer assess context, exploitability and impact. Classify as false positive, true positive or uncertain (keep blocked until resolved when blocking policy applies). |
| 3 · Decide | False positive: document evidence and approve a rule-specific, location-specific suppression. True positive: remediate or obtain explicit risk acceptance from the Engineering Manager and appropriate business risk owner. Reviewer must not approve their own request. |
| 4 · Control | Record scope, compensating controls, owner, approval, expiry and remediation ticket. Suggested exception maximum: 7 days for Critical and 30 days for High, subject to risk approval. No routine exceptions for active credential exposure. |
| 5 · Revalidate | Recheck at expiry or material change; expired exceptions automatically return to blocking in the target design. Review the register weekly. Escalate overdue items and emergency release requests; no undocumented bypass. |

The lab demonstrates a rule-specific Semgrep suppression, not an enforced exception approval system. For production, protect workflow/rule/exception changes with independent reviews and a controlled exception mechanism. A real exposed credential must be revoked or rotated even if Git history is cleaned.

## 5. Weekly management scorecard

| Metric (definition) | Proposed target / action |
|---|---|
| Adoption: services with active required security workflow / 40 | 100% of Tier 0 by week 5; 40/40 by week 8. |
| Release coverage: releases with valid scans and SBOM / all releases | 100% for onboarded services; investigate missing evidence. |
| New Critical/High findings blocked | Track weekly by service and control; investigate any escape into production. |
| Remediation time: median and overdue count for verified findings | Triage Critical within 1 working day; target fix within 7 days Critical / 30 days High, faster for active exploitation. |
| False-positive rate: reviewed false positives / reviewed findings | Establish pilot baseline, reduce noisy rules without reducing true-positive detection. |
| Delivery overhead: p95 PR security-check duration and merge lead time | Target p95 added scan time ≤ 10 min; compare against pre-rollout lead time and tune if delivery degrades. |
| Exceptions: open, expired and overdue by tier | Zero expired exceptions permitted; review weekly. |

**Management review:** DevOps publishes a weekly dashboard and risk register; the Engineering Manager reviews blocked releases, overdue debt, delivery friction and the next cohort. If a wave misses its readiness criteria, pause expansion and fix the control, not the security policy.

## 6. Parallel cloud risk reduction

The pipeline is one layer, not a complete security programme. In parallel, prioritise AWS least-privilege roles and short-lived deployment identities, managed secret storage and rotation, web application filtering and distributed denial-of-service protection on public endpoints, and explicit allowed cross-origin browser policies. These are proposed production controls, not AWS deployments performed in the Juice Shop assessment.
