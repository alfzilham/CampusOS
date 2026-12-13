# MFA for staff and admin accounts (proposal)

Status: **proposal only, not implemented.** Multi-factor authentication is a backlog item from the threat model (compromised admin account) and needs the owner's approval and a migration before any code ships.

## Goal

A stolen password alone must not give access to an admin or lecturer account. Students may enroll voluntarily but are not forced.

## Why now

- Admin accounts can read every student record, change roles and see the audit log. One phished password is a full compromise.
- The threat model lists MFA as the mitigation for credential stuffing and admin account takeover; it is also a common penetration-test finding.
- `ac.id` email ownership is not a strong second factor.

## Options

| Option | Pros | Cons | Source of truth |
|---|---|---|---|
| TOTP authenticator app | Works offline, familiar, cheap | Shared secret can be phished, users lose devices | Better Auth `twoFactor` plugin |
| Passkeys / WebAuthn | Phishing-resistant, no shared secret | Browser/device support, recovery still needed | Better Auth `passkey` plugin |
| Email one-time code | No extra app | Depends on email, weaker against a compromised mailbox | Custom, not preferred as the only factor |

Recommended first step: **TOTP plus single-use recovery codes**, then add passkeys when Better Auth's plugin is reviewed. Email OTP only as a last-resort recovery path through support.

## Proposed behavior

1. Every account with role `admin` or `lecturer` must enroll at the next sign-in after the flag is on; a short grace period keeps them signed in.
2. Students may opt in from **Akun**.
3. Recovery codes are generated once, shown once and stored hashed. An admin can reset another account's MFA only through a documented, audited support flow that verifies identity.
4. Disabling MFA for an admin requires a second admin and is audited.
5. Sign-in challenge is rate limited per account and IP, like the password step.
6. Audit events: `mfa.enrolled`, `mfa.disabled`, `mfa.recovery_used`, `mfa.reset_requested`.

## Implementation sketch

- Enable the Better Auth `twoFactor` plugin and run its schema migration (additive).
- New flag `mfa` (off by default in production) so enrollment can be staged.
- Web: enrollment screen under **Akun**, challenge step on `/login`, recovery-code download.
- API: the session must carry the MFA-verified state before staff endpoints accept the request; enforce in the session helper, not only the UI.
- Mobile: the OAuth flow needs a challenge step; coordinate with the Mobile Agent and update `openapi.yaml`/`AUTHENTICATION.md`.
- Tests: challenge required, wrong code rejected and rate limited, recovery code single use, disabled MFA rejected for staff, admin reset audited.

## Open decisions (owner)

1. TOTP only, or TOTP plus passkeys?
2. Required for lecturers, or only admins?
3. Grace period length and the support process for lost devices.

## Acceptance criteria

- A staff account without a completed second factor cannot read staff or admin endpoints.
- Recovery works for a lost device without weakening another account.
- Flag off means no behavior change.
- Threat model, AUTHENTICATION.md, DEPLOYMENT.md and release notes updated.
