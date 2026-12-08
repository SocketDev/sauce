# Socket Policy Configuration

> **Enterprise only** - free tier users cannot configure policies. Skip this section if on the free tier.

Configure Socket policies to control which issues are flagged during scans and CI checks.

## Repository-Level Policy (`socket.yml`)

Create `socket.yml` in the repository root with `version: 2` and these default issue rules, then adjust the values with the user:

<details><summary>The default socket.yml issue rules and what error/warn/ignore mean</summary>

```text
version: 2
issueRules:
  # CVE severity thresholds
  criticalCVE: error # Block on critical CVEs
  highCVE: warn # Warn on high CVEs
  mediumCVE: ignore # Ignore medium CVEs

  # Supply-chain alerts
  installScripts: error # Block packages with install scripts
  networkAccess: warn # Warn on unexpected network access
  shellAccess: warn # Warn on shell execution
  filesystemAccess: ignore # Ignore filesystem access alerts
  envVarsAccess: warn # Warn on environment variable reads
  obfuscatedCode: error # Block obfuscated code

  # Malware
  malware: error # Always block malware

  # License compliance
  gplLicense: warn # Warn on GPL licenses
  noLicense: warn # Warn on packages with no license
  nonPermissiveLicense: warn # Warn on restrictive licenses

projectIgnorePaths:
  - 'test/**'
  - 'tests/**'
  - 'examples/**'
  - 'docs/**'
  - '__fixtures__/**'
```

Issue rule values:

- `error` - fail the check / block the PR
- `warn` - report but don't fail
- `ignore` - suppress entirely

</details>

## Dashboard Policy Management (Enterprise)

For enterprise customers, policies can also be managed via the Socket dashboard:

- **Organization-level**: `https://socket.dev/dashboard/org/{ORG}/settings/policies`
- **Repository-level**: `https://socket.dev/dashboard/org/{ORG}/repo/{REPO}/settings/policies`

## Policy Priority Order

When multiple policies exist, they are applied in this order (highest priority first):

1. Repository `socket.yml` in repo root
2. Organization-level dashboard policy
3. Socket defaults

Repository-level settings override organization-level settings, which override defaults.
