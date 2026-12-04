# Written reflection

**Acme Financial Services | DevSecOps technical assessment**  
Naveen Kumar Kalapala | 3 December 2026

## 1. Methodology and approach

I approached the assignment as a security consultant rather than treating it as a collection of scanning tools. My priority was to reduce the risk of insecure releases while keeping the solution manageable for a team of 15 developers and three DevOps engineers with no dedicated security team. I used the fictional company's exposed credentials, excessive cloud permissions and unreviewed releases to establish the risk priorities.

I implemented the controls incrementally on a feature branch of my OWASP Juice Shop fork. I validated each scanner independently before integrating them into a central GitHub Actions workflow. I retained the original application source and Dockerfile as a reference. Each security check produces evidence, and an aggregate Security Gate rejects any mandatory workflow outcome other than success. A branch ruleset makes the gate a required status check. Deployment is limited to an isolated container smoke test on the runner, in line with the interviewers' clarification.

## 2. Challenges and lessons learned

**SAST configuration and test discovery.** My initial Semgrep run returned exit code 7 because the rule configuration was missing. After adding the files, the test runner encountered a path-discovery error. I placed the matching rule and test files together and corrected the test command. The subsequent scan completed with nine blocking findings across 63 route files. I learned to distinguish scanner execution errors from an intentional policy failure and to verify the reports, not just the workflow colour.

**Dependency inventory.** Trivy initially produced an empty SBOM because Juice Shop excludes its npm lock files from version control. I added dependency resolution for both the backend and frontend with lifecycle scripts disabled and validated that both lock files contained dependency entries. The scan then reported 31 High/Critical findings and the CycloneDX SBOM contained 1,926 component entries. Retaining the non-empty SBOM assertion was important: an empty inventory must not provide false assurance.

**Container readiness.** The initial Docker build succeeded, but the HTTP smoke test failed with a connection reset. I improved the bounded retry mechanism and added container-state diagnostics. Both the original and hardened containers subsequently responded successfully. This reinforced the distinction between building an image, starting a process and confirming application readiness.

## 3. Trade-offs and security decisions

I selected Semgrep, Gitleaks and Trivy because they support the required controls with a manageable operational footprint. Trivy also generates both SBOMs, avoiding a separate inventory tool. Reusable workflows allow independent checks to execute in parallel and provide a foundation for standardisation across 40 services. The aggregate gate fails closed on non-successful outcomes when evaluated, and report uploads preserve available evidence after failures.

My two custom Semgrep rules are intentionally narrow regex-based checks, not comprehensive data-flow analysis. A dedicated fixture demonstrated one false-positive match, then zero findings after scoped suppression; the nine original application findings remained. For secrets, I demonstrated detection of a fake credential in a disposable branch and a subsequent clean scan. The commit-range approach is useful for new changes but does not certify historical commits as secret-free.

The upstream Dockerfile already uses a multi-stage build, a distroless runtime and non-root execution. I retained those protections, pinned both base images by digest, excluded sensitive build-context files and applied runtime capability, privilege and resource restrictions. Both images reported approximately 120 MB content size; I do not claim an image-size reduction. The hardened image scan found 39 High/Critical findings, including two OS findings, and generated a 592-component SBOM. Hardening reduces exposure but does not remediate intentional application vulnerabilities. Different scan dates and dependency scopes also prevent a direct comparison of source and image finding counts.

## 4. What I would improve with more time

My first priority would be protecting the security controls themselves: independently reviewed workflow and rule changes, centrally governed reusable workflows, verified immutable tool references and auditable, expiring exceptions. I would extend SAST beyond the routes directory using maintained rules and taint analysis. I would also adopt reviewed lock files and reproducible builds with npm ci, ensuring the dependency set scanned is the one packaged. Digest updates would be automated through reviewed pull requests, with continuous image rescanning.

I would run a separate historical secrets baseline, test read-only container filesystems and explicit writable paths, and validate resource limits under load. I would repair the inherited functional CI failures and demonstrate an all-checks-pass path using a separate safe fixture. The active ruleset and disabled merge button were observed, but inherited checks also affected mergeability; I would retain a completed PR-triggered required-check result as isolated enforcement evidence.

For Acme, I would contain exposed credentials and excessive IAM privileges first, then pilot the controls on critical services before wider enforcement. I would track adoption, remediation times, exception expiry and pipeline overhead, and adjust thresholds with developers during the calibration phase. WAF, DDoS protection and restrictive CORS remain proposed broader controls, not deployed components of this proof of concept.

## 5. Reflection and AI assistance

The key lesson was that detection, policy enforcement and developer adoption must work together. ChatGPT and Codex were used for technical guidance, examples, troubleshooting and documentation drafting. I manually applied the implementation changes and validated them through GitHub Actions. I would judge this solution by the evidence it produces and the risks it reduces, not by how many tools it runs or whether every workflow is green.
