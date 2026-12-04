# Acme Financial Services — Docker hardening comparison

**Deliverable 2 | OWASP Juice Shop | 3 December 2026**

The upstream Juice Shop Dockerfile already uses a multi-stage build, a minimal distroless runtime and a non-root user. I retained these protections and focused on base-image integrity, build-context exclusions and runtime restrictions. The original Dockerfile remains available for comparison.

## Before and after

| Control | Original | Hardened | Security benefit |
|---|---|---|---|
| Build and runtime base | Multi-stage Node.js 24 builder; distroless Debian 13 runtime. | Retained both; pinned their OCI index digests. | Reduces unexpected base-image changes; requires managed updates. |
| Runtime user | UID 65532, non-root. | Retained UID 65532; workflow asserts image user. | Retains least privilege; avoids claiming an upstream control as new. |
| Installed software | Production dependency installation; frontend build dependencies removed; upstream SBOM. | Retained upstream minimisation and added independent image SBOM. | Avoids unnecessary tools in the runtime; improves inventory evidence. |
| Build context | Excludes .git, .github and several development directories; no explicit .env pattern. | Dockerfile-specific ignore file adds .env patterns, scanner fixtures, demo file, reports and Docker config exclusions. | Reduces accidental inclusion of sensitive or irrelevant files; not a substitute for secret scanning. |
| Linux capabilities | No explicit capability drop in baseline run. | --cap-drop=ALL | Reduces available privileged kernel operations. |
| Privilege escalation | No explicit no-new-privileges flag. | no-new-privileges: true (security option) | Prevents gaining new privileges through exec. |
| Resource boundaries | No explicit CPU, memory or PID limits. | 2 CPUs; 2 GiB memory; PID limit 256. | Constrains resource exhaustion; demo values require production sizing. |
| Network exposure | Published to runner loopback only. | Same 127.0.0.1:3000 binding. | Retains isolated test access; no dedicated AWS deployment. |
| Image vulnerability policy | Baseline build and smoke test only; no baseline scan evidence. | Trivy OS and library scan; High/Critical findings fail the job. | Prevents release approval when qualifying findings remain. |

## Observed results

| Metric | Baseline | Hardened |
|---|---|---|
| Disk usage (Docker CLI) | 528 MB | 528 MB |
| Content size (Docker CLI) | 120 MB | 120 MB |
| Configured runtime user | 65532 | 65532 |
| HTTP smoke test | Pass | Pass (5 seconds) |
| High/Critical image findings | Not measured | 39 (7 Critical / 32 High) |
| Image SBOM entries | Not measured | 592 (577 npm, 14 OS packages, 1 OS component) |

The hardened workflow logged CapDrop=["ALL"], SecurityOpt=["no-new-privileges:true"], Memory=2147483648, NanoCpus=2000000000 and PidsLimit=256. It completed the HTTP smoke test. The later Trivy image scan correctly failed with exit code 1; the JSON report contains 2 High Debian findings and 37 Node.js findings (7 Critical, 30 High). Both image reports were generated.

## Trade-offs and limitations

- The image size is effectively unchanged at the displayed precision. This is not a size-reduction exercise, and the baseline and hardened builds were not a controlled dependency comparison.
- A successful HTTP smoke test confirms basic readiness, not full functional or security testing. Juice Shop is deliberately vulnerable; the test container is temporary and isolated within the GitHub runner.
- Digest pinning does not establish publisher authenticity or guarantee patching. Schedule reviewed digest updates, verify provenance and rescan on changes. Dynamic npm dependency resolution still limits reproducibility.
- The full application directory is still copied into the runtime image, and the runtime filesystem remains writable. Selective copying, stricter file permissions and read-only operation are future improvements requiring compatibility tests.
- The comparison uses the original Dockerfile and workflow snippets discussed during implementation, plus observed GitHub Actions results. The final repository diff was not independently inspected here; confirm the pinned FROM lines and Dockerfile-specific ignore rules before submission.

## Implementation and evidence

Dockerfile (original); Dockerfile.hardened; Dockerfile.hardened.dockerignore; .github/workflows/day2-docker.yml; .github/workflows/devsecops.yml. Evidence: container-security-reports.zip (trivy-image.json and image-sbom.cdx.json) and the baseline/hardened GitHub Actions screenshots.
