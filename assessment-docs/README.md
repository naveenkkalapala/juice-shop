# Acme Financial Services — DevSecOps technical assessment

**Practical DevSecOps Consulting | Implementation guide | Naveen Kumar Kalapala | 3 December 2026**

This proof of concept introduces security controls into GitHub Actions for OWASP Juice Shop, an intentionally vulnerable Node.js/Express application. The objective is to detect insecure changes, retain actionable evidence and prevent merges when mandatory security checks fail, without changing the target application's source code.

The implementation runs entirely on GitHub-hosted Ubuntu runners. The container is built and started temporarily for a local HTTP smoke test; there is no AWS deployment, registry publication or production release. This is consistent with the assessment clarification from the interviewers.

## 1. Start here

- [Implementation branch: assessment/1-security](https://github.com/naveenkkalapala/juice-shop/tree/assessment/1-security)
- [Pull request #1: assessment/1-security → master](https://github.com/naveenkkalapala/juice-shop/pull/1)
- [GitHub Actions runs](https://github.com/naveenkkalapala/juice-shop/actions)
- [Upstream OWASP Juice Shop](https://github.com/juice-shop/juice-shop)

**A red Security Gate is expected for this deliberately vulnerable application.** A successful scanner execution that returns blocking findings is different from a scanner configuration or execution error. Inspect the job logs and reports to distinguish the two. Do not merge the demonstration PR or disable a required security check to obtain a green result.

## 2. Architecture

![Implemented DevSecOps architecture](Acme_DevSecOps_Architecture_Final.png)

[Editable Draw.io source](Acme_DevSecOps_Architecture_Final.drawio)

The central `devsecops.yml` workflow is triggered by pushes to `assessment/**`, pull requests targeting `master` or `main`, and manual dispatch where available. It calls four reusable workflows in parallel. The Docker workflow contains two independent jobs for the baseline and hardened image. The aggregate `Security Gate` uses `needs` and `if: always()` to evaluate the four workflow outcomes; anything other than success is rejected. GitHub branch rules enforce the required status check independently of the scanning tools.

The hardened image is started only as an isolated test on the runner before the image vulnerability gate. The container is cleaned up after testing, and its image remains available for scanning. This is not a bypass of a production deployment gate.

## 3. Repository map

Paths below are relative to the repository root.

| Path | Responsibility |
|---|---|
| [`.github/workflows/devsecops.yml`](../.github/workflows/devsecops.yml) | Orchestration and aggregate Security Gate |
| [`.github/workflows/1-sast.yml`](../.github/workflows/1-sast.yml) | Semgrep tests, suppression demo and application scan |
| [`.github/workflows/day1-secrets.yml`](../.github/workflows/day1-secrets.yml) | Gitleaks commit-range scanning |
| [`.github/workflows/day1-sca.yml`](../.github/workflows/day1-sca.yml) | npm dependency resolution, CycloneDX SBOM and Trivy SCA |
| [`.github/workflows/day2-docker.yml`](../.github/workflows/day2-docker.yml) | Baseline/hardened build, smoke tests, runtime settings and image scan |
| [`.semgrep/rules/custom.yml`](../.semgrep/rules/custom.yml) | Two JavaScript/TypeScript custom detection rules |
| [`.semgrep/rules/custom.ts`](../.semgrep/rules/custom.ts) | Positive and negative rule test fixtures |
| [`.semgrep/demo/false-positive.ts`](../.semgrep/demo/false-positive.ts) | Scoped suppression demonstration |
| [`.gitleaks.toml`](../.gitleaks.toml) | Default rules extended with a fake AWS-key-shaped test rule |
| [`Dockerfile`](../Dockerfile) / [`.dockerignore`](../.dockerignore) | Original upstream baseline |
| [`Dockerfile.hardened`](../Dockerfile.hardened) / [`Dockerfile.hardened.dockerignore`](../Dockerfile.hardened.dockerignore) | Digest-pinned base images and hardened build context |
| `assessment-docs/` | Assessment documents and architecture |

## 4. Security policy and implementation

| Control | Enforcement and evidence |
|---|---|
| SAST — Semgrep | Two regex-based custom rules with `ERROR` severity mapped to the demonstration's High blocking policy. `--error` fails the job on unsuppressed findings. Positive/negative fixtures and a scoped false-positive demonstration accompany the scan. |
| Secrets — Gitleaks | Scans commits introduced relative to the target/default branch merge base. Findings fail the job; detected secret values are redacted. The disposable branch demonstration uses a known fake AWS example key only. |
| SCA — Trivy | Resolves backend and frontend npm lock files with lifecycle scripts disabled, checks that dependency entries exist, produces an SBOM and blocks High/Critical findings. Development dependencies are included. |
| Container — Docker and Trivy | Builds the original and hardened images, verifies the hardened image user and runtime settings, runs a bounded HTTP smoke test, generates an image SBOM and scans OS and application packages. High/Critical image findings fail the job. |
| Aggregate gate | All four reusable workflows must succeed. Failure, cancellation or skipping of a mandatory dependency does not satisfy the gate when evaluated. |
| Merge protection | Active `DevSecOps Production Protection` ruleset; empty bypass list; `Security Gate` is a required check. The demonstration PR targets `master` and is intentionally left unmerged. |

The custom SAST rules are `acme-sequelize-template-sql` (CWE-89) and `acme-hardcoded-password-comparison` (CWE-798). They match patterns, not complete exploitability or taint analysis. A `nosemgrep` annotation on a demonstration fixture shows a narrow suppression; the original application scan still blocks. Independent approval of suppression is a proposed governance improvement, not enforced by the fixture itself.

Trivy 0.76.2 is installed using release checksums, including a pinned checksum for the checksum manifest. Semgrep and several GitHub Actions references remain mutable; production hardening would pin and review those dependencies as well. The repository token is restricted to `contents: read`, and checkout does not persist credentials.

## 5. Observed results

These are historical results from successful scanner executions, not a guarantee of identical future counts. The scanners have different scopes and dates; do not sum findings as unique vulnerabilities.

| Evidence | Observed result |
|---|---|
| Semgrep application scan | 9 blocking findings; 2 rules; 63 route files scanned |
| False-positive test | 1 finding with suppression disabled; 0 with suppression enabled; application findings remain 9 |
| Gitleaks | Clean scan passed; 1 fake credential detected and blocked; later clean scan passed |
| Trivy dependency scan (29 Nov 2026) | 31 findings: 7 Critical, 24 High |
| Dependency SBOM | 1,926 CycloneDX 1.7 component entries |
| Trivy hardened image scan (2 Dec 2026) | 39 findings: 7 Critical, 32 High; 2 OS and 37 application findings |
| Image SBOM | 592 CycloneDX 1.7 component entries |
| Baseline and hardened container | Both built and passed the HTTP smoke test; both reported 528 MB disk usage and approximately 120 MB content size |
| Hardened runtime | UID 65532, all capabilities dropped, no-new-privileges, 2 GiB memory, 2 CPUs, PID limit 256 |
| Integrated workflow | SAST: failure; secrets: success; SCA: failure; container: failure; aggregate Security Gate: failure |
| Merge protection | Required check shown failing, active ruleset with empty bypass list, PR merge button disabled; inherited CI checks also present |

Example SAST findings occur in `routes/login.ts` and `routes/search.ts`. Dependency examples include `jsonwebtoken`, `lodash` and `marsdb`; the image scan also detected vulnerabilities in a Debian OpenSSL library. Findings require triage for reachability and exploitability; a scanner result alone is not proof that every vulnerable function is reachable.

The original Dockerfile already uses multi-stage builds, a distroless runtime, non-root execution and dependency minimisation. The additional changes are digest pinning, explicit build-context exclusions, runtime restrictions and independent image scanning/SBOM evidence. No image-size reduction or reduction in vulnerability counts is claimed.

## 6. How to review or reproduce

### Review without a local Docker or Node.js installation

1. Open the implementation branch and PR linked above.
2. Open Actions and select **DevSecOps Security Pipeline**. Choose the relevant run for the implementation branch or PR.
3. Expand SAST, secrets, SCA, both Docker jobs and the aggregate Security Gate. Verify findings, successful smoke tests and exit statuses.
4. Download the artifacts from the run's Summary page, if still retained. Verify the contents against the table below.
5. On PR #1, confirm the required Security Gate fails and the merge button is disabled. In repository settings (if authorised), inspect the active ruleset, target branch and required check. Other inherited Juice Shop CI jobs may also fail or be queued; verify the PR-triggered security check specifically.

### Inspect locally (Git Bash)

```bash
git clone https://github.com/naveenkkalapala/juice-shop.git
cd juice-shop
git switch assessment/1-security

git status
cat .github/workflows/devsecops.yml
diff -u Dockerfile Dockerfile.hardened
diff -u .dockerignore Dockerfile.hardened.dockerignore
```

The `diff` commands normally return exit code 1 when differences exist. They do not modify files. To initiate a new run, an authorised contributor can push a reviewed change to an assessment branch or open/update a PR targeting the fork's default branch. Do not send a PR to the upstream OWASP repository. Manual dispatch may not be available until the workflow is present on the default branch. Existing runs can be reviewed without changing repository state; rerunning an old run uses its original revision.

### Report artifacts

| Artifact | Files |
|---|---|
| `semgrep-report` | `semgrep.json`, `false-positive-detected.json`, `false-positive-reviewed.json` |
| `gitleaks-report` | `gitleaks.json` |
| `sca-and-sbom-reports` | `trivy-sca.json`, `sbom.cdx.json` |
| `container-security-reports` | `trivy-image.json`, `image-sbom.cdx.json` |

Report upload steps run even when the associated scan fails, provided the report was generated. Artifacts have finite retention (14 days in the configured SAST, SCA and container workflows). Keep reviewed copies of important evidence for the presentation. Redact personal email addresses, credentials and sensitive context before sharing; do not upload raw reports containing sensitive material to a public fork.

### Safe demonstration sequence

1. Show the integrated pipeline and aggregate gate.
2. Open Semgrep's application findings, custom rule tests and false-positive reports.
3. Show the saved Gitleaks clean/fake-credential/clean runs. If reproducing, use an isolated disposable branch and only a clearly fake credential; never merge it. A real leaked credential requires revocation/rotation and incident investigation, not just file deletion.
4. Open the Trivy SCA report and dependency SBOM, then show the hardened image's OS/application scan and image SBOM.
5. Show the hardened container's successful smoke test and runtime settings.
6. Show the active branch ruleset and blocked PR. Do not attempt to bypass the gate.

## 7. Assessment deliverables

| No. | Deliverable | Location |
|---|---|---|
| 0 | Risk brief | [PDF](Acme_Risk_Brief.pdf) / [Markdown](Acme_Risk_Brief.md) |
| 1 | Pipeline implementation | [Central workflow](../.github/workflows/devsecops.yml) and reusable workflows listed above |
| 2 | Hardened Dockerfile and comparison | [Dockerfile](../Dockerfile.hardened) / [PDF](Acme_Docker_Hardening.pdf) / [Markdown](Acme_Docker_Hardening.md) |
| 3 | Custom SAST rules and tests | [Rules](../.semgrep/rules/custom.yml) / [Tests](../.semgrep/rules/custom.ts) |
| 4 | Rollout plan for 40 microservices | [PDF](Acme_Rollout_Plan.pdf) / [Markdown](Acme_Rollout_Plan.md) |
| 5 | Presentation slides | [PowerPoint](Presentation.pptx) / [PDF](Presentation.pdf) |
| 6 | Written reflection | [PDF](Written_Reflection.pdf) / [Markdown](Written_Reflection.md) |

The rollout plan proposes full service coverage by week 8, followed by stabilisation, with critical-service prioritisation, staged enforcement and tracked exceptions. Its targets are proposals, not measured outcomes.

## 8. Limitations and next improvements

- **Coverage:** The current application SAST scan is restricted to `routes/` and two custom regex rules. Expand to maintained language-specific rules and taint analysis across relevant application code.
- **Reproducibility:** npm lock files are generated dynamically because upstream ignores them. Adopt reviewed lock files and `npm ci`; use the same resolved dependency set for source scanning and image builds. Establish managed updates for pinned base-image digests.
- **Policy integrity:** Protect workflow, rules and suppression changes with independent review, centrally governed policy and trusted workflow references. The current demonstration does not prove resistance to a contributor changing the gate itself. Review mutable tool/action references and pin verified versions or full commit SHAs.
- **Secrets:** The gate scans the introduced commit range, not the complete historical repository. Run a separate historical baseline and establish credential rotation and incident response. A clean branch-range scan does not certify all history as secret-free.
- **Runtime:** The image remains intentionally vulnerable. Smoke testing establishes basic HTTP availability, not full application correctness or security. Test read-only filesystems and restrictive writable paths before adoption. Resource limits are demo settings, not production sizing.
- **Enforcement:** The positive (all-checks-pass) integrated merge path has not been demonstrated on this deliberately vulnerable target. Capture the completed PR-triggered required check with the blocked merge state; inherited upstream checks can also affect mergeability. A single-user demo is not evidence of independent review in production.
- **Operations:** Repair or isolate inherited CI failures in the assessment fork without treating functional tests as unnecessary in production. Add continuous rescanning, managed remediation, auditable exceptions with expiry and monitoring for drift. AWS IAM, WAF, DDoS and CORS controls belong in the proposed broader rollout; they are not deployed in this proof of concept.

## 9. Attribution and AI assistance

OWASP Juice Shop is the upstream target application. Its original source and baseline Dockerfile are retained. ChatGPT and Codex were used for technical guidance, configuration examples, troubleshooting and drafting assessment documentation. I manually applied the implementation changes and executed the Git/GitHub Actions validation steps, using the resulting logs and reports as evidence. The assessment demonstrates my understanding of the controls, decisions and limitations; the original Juice Shop vulnerabilities are deliberately preserved.
