# Security Specification — Swami Vivekanand Pani Vapar Sanstha Portal

## 1. Data Invariants
1. **Strict PII Isolation**: No unauthenticated user or non-admin user can `get`, `list`, `update`, or `delete` any document in `/applications`, `/applications/{id}/landRecords`, or `/application_receipts`. Only verified Admins (`isAdmin()`) have read/manage access.
2. **Farmer Intake Validation**: Public application creation (`allow create`) requires `consentAccepted == true`, initial `status == 'pending'`, empty `officeRemarks == ''`, server timestamp `createdAt == request.time`, valid 10-digit mobile, masked Aadhaar format `XXXX-XXXX-NNNN`, encrypted Aadhaar/DOB payloads, bounded `landRecords` array (`size >= 1 && size <= 25`), and exact allowlisted keys (zero ghost fields).
3. **Atomic Receipt & Land Records**: Documents in `/application_receipts/{receiptId}` and `/applications/{applicationId}/landRecords/{recordId}` can only be created atomically alongside a valid parent `/applications/{applicationId}` verified via `existsAfter(...)`.
4. **Admin Privilege Protection**: Non-admins cannot create or escalate entries in `/admins/{adminId}` or modify `/institution_settings/{settingId}`. Bootstrapped admin verification strictly enforces `request.auth.token.email_verified == true`.
5. **Immutable Audit Fields**: Once created, `applicationNumber`, `createdAt`, `consentAccepted`, `submittedIsoDate`, and `aadhaarEncrypted` cannot be altered during admin status/remarks updates.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Application Read (`get`)**: Anonymous user tries `get(/applications/app-001)`.
2. **Unauthenticated Application List (`list`)**: Anonymous user tries `list(/applications)` to scrape farmer mobile/address PII.
3. **Non-Admin Authenticated Read**: Signed-in non-admin user (`random@gmail.com`) tries `get(/applications/app-001)`.
4. **Email Spoofing Attack**: Unverified user claiming `email: 'nikhilthote39@gmail.com'` with `email_verified: false` tries `list(/applications)`.
5. **Shadow / Ghost Field Injection**: Public create on `/applications/app-ghost` adding `"isVerified": true` or `"role": "admin"`.
6. **Status Shortcutting on Create**: Public create on `/applications/app-autoapprove` submitting `"status": "approved"` instead of `"pending"`.
7. **Consent Bypass**: Public create submitting `"consentAccepted": false`.
8. **Backdated Timestamp Spoofing**: Public create supplying client timestamp instead of `request.time`.
9. **ID Poisoning / Denial of Wallet**: Public create with document ID > 128 chars or containing invalid symbols (`../admin`).
10. **Orphaned Receipt Creation**: Public create on `/application_receipts/rcpt-orphan` referencing non-existent `applicationId`.
11. **Self-Assigned Admin Escalation**: Signed-in regular user tries `create(/admins/{ownUid}, { role: 'admin' })`.
12. **Unauthorized Settings Tampering**: Non-admin user tries `update(/institution_settings/default, { whatsappNumber: '9999999999' })`.
