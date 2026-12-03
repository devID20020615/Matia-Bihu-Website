# Firestore Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is unconditionally denied for both reads and writes.
2. **Verified Identity**: Every authenticated write and every privileged read mandates `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Role Hierarchy**:
   - `super_admin` (Bootstrapped runtime owner `nickdevdsx@gmail.com` or active `admins/{uid}` with `role == 'super_admin'`): full control over `site_state`, all `cms_*` collections, `admins`, `admin_invites`, `cms_revisions`, and reading/creating `cms_activity_logs`.
   - `admin` (active `admins/{uid}` with `role == 'admin'`): read/write/publish/delete across `site_state`, all `cms_*` content/media/revisions, read `admins` & `admin_invites`, create/read `cms_activity_logs`; cannot promote/demote/remove `admins` or `admin_invites`.
   - `editor` (active `admins/{uid}` with `role == 'editor'`): read/write `site_state/draft`, create/update `cms_*` items and `cms_media`, read/create `cms_activity_logs`; cannot publish (`site_state/published`), permanently delete records, rollback revisions, or touch `admins`/`admin_invites`.
4. **Public Read Surface Isolation**: Public (unauthenticated) visitors may ONLY read `site_state/published`, `cms_media`, and documents in `cms_artists`, `cms_reels`, `cms_moments`, `cms_committee`, `cms_blocks` where `status == 'published' && visible == true`. Drafts, archived items, `admins`, `admin_invites`, `cms_activity_logs`, and `cms_revisions` are strictly blocked from public access.
5. **Immutable Audit Trail**: `cms_activity_logs` documents can NEVER be updated or deleted—not even by a `super_admin`—and must match `incoming().actorUid == request.auth.uid` and `incoming().timestamp == request.time`.
6. **Temporal Integrity & Field Immutability**: `updatedAt`/`createdAt`/`timestamp` MUST equal `request.time`. `createdAt` on `admins` is immutable on update.
7. **Volumetric & ID Poisoning Guards**: Every single-document target validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), every string enforces explicit `.size() <= MAX`, and every schema checks `keys().hasAll(...) && keys().hasOnly(...)` to block shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Write to `site_state/published` with `email == 'nickdevdsx@gmail.com'` and `email_verified == false`.
2. **Self-Assigned Role Escalation**: Uninvited authenticated user creates `admins/{uid}` with `{ role: 'super_admin', active: true }`.
3. **Editor Publishing Bypass**: Authenticated `editor` attempts to update `site_state/published`.
4. **Editor Permanent Delete**: Authenticated `editor` attempts to delete a `cms_artists/{id}` document.
5. **Shadow Field Injection**: Authenticated `super_admin` creates `cms_artists/{id}` containing extra ghost key `isVerified: true`.
6. **PII Leak Attempt**: Non-admin authenticated user attempts `get` or `list` on `/admins/{otherUid}`.
7. **Activity Log Tampering**: Authenticated `super_admin` attempts to `update` or `delete` an existing `cms_activity_logs/{logId}`.
8. **Actor Spoofing in Audit Log**: Authenticated `admin` attempts to create `cms_activity_logs/{logId}` with `actorUid: 'someone-else'`.
9. **Client Timestamp Forgery**: Authenticated `admin` creates `cms_artists/{id}` with client-supplied `updatedAt` != `request.time`.
10. **ID Poisoning**: Authenticated `admin` creates `cms_moments/{id}` with a 200-character or slash/symbol-poisoned document ID.
11. **Oversized String / Resource Exhaustion**: Authenticated `admin` writes a 10,000-character string into `cms_committee/{id}.name.en` or a 1MB payload into `cms_media/{id}.url`.
12. **Draft Leakage to Public**: Unauthenticated user attempts `get` on `/site_state/draft` or `get` on a `cms_artists/{id}` document with `status == 'draft'`.
