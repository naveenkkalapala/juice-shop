# Acme Financial Services | Day 1 Risk Brief
**To:** Engineering Manager  
**From:** Security Consultant

The current release process allows security weaknesses to reach production without consistent prevention or detection. Prioritise credential exposure and cloud privileges first, then put repeatable release controls in place.

## Top five risks

### 01. Exposed credentials — Critical
**Rating rationale:** Secrets committed to Git can remain accessible even after deletion.
**Attack and business impact:** An attacker who obtains repository access could recover a valid password or cloud access key from current files or commit history. They could impersonate the application or a deployment identity, access sensitive financial data or alter services, leading to fraud, investigation costs and loss of customer trust.

### 02. Excessive cloud permissions — Critical
**Rating rationale:** Administrator permissions on every role turn a single compromise into a potential account-wide incident.
**Attack and business impact:** If an attacker compromises an application or pipeline identity, they could inherit administrator access and modify cloud resources or access data beyond the original service. They could disrupt multiple services or weaken monitoring, increasing the scale and cost of recovery.

### 03. Unreviewed and unscanned releases — Critical
**Rating rationale:** Direct merges and automated deployments allow unsafe changes to reach customers without an independent check.
**Attack and business impact:** An attacker using a compromised developer account could introduce malicious code into a release; ordinary coding mistakes could also pass undetected. Once deployed, the code could expose customer information or disrupt transactions, causing financial and reputational harm.

### 04. Vulnerable software and container images — High
**Rating rationale:** Untracked dependencies and unhardened images leave known weaknesses undetected and increase the potential impact.
**Attack and business impact:** An attacker could exploit a reachable flaw in a third-party package or runtime component to access data or execute unauthorised actions. Unnecessary software or excessive container privileges could increase the damage, while the lack of a software inventory delays identification of affected services.

### 05. Weak protection of internet-facing services — High
**Rating rationale:** Missing traffic protections and permissive browser access rules increase exposure to attacks and disruption.
**Attack and business impact:** An attacker could send abusive traffic or malicious requests directly to public services, degrading availability or exploiting application weaknesses. Overly permissive cross-origin resource sharing may also allow unintended websites to read responses where authentication and browser rules permit, increasing potential data exposure.

## Recommended remediation order

**Today — contain exposure.** Identify and revoke or rotate exposed credentials, review access logs and remove secrets from repositories safely. Reduce administrator privileges on exposed identities using tested, task-specific permissions.

**This week — protect releases.** Require reviewed pull requests, block new secrets and introduce automated code, dependency and image checks. Prioritise customer-facing and financially critical services.

**Next — reduce ongoing exposure.** Establish dependency inventories and hardened image standards; introduce web application filtering, distributed denial-of-service protection and explicit allowed browser origins. Assign control ownership to the Engineering Manager and DevOps team.
