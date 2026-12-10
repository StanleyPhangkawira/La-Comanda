# La Comanda — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/courseSaves/{courseId}` belongs exclusively to `userId == request.auth.uid`. No user may read, list, create, update, or delete another user's profile or course save.
2. **Verified Email Mandate**: All client write operations (`create`, `update`, `delete`) require `request.auth.token.email_verified == true`.
3. **Master Gate (Parent Existence)**: A `/users/{userId}/courseSaves/{courseId}` document can only be created, read, or updated when the parent `/users/{userId}` document exists and its `uid == request.auth.uid`.
4. **Course ID Integrity**: `courseId` path variable and `data.courseId` field MUST both belong to `['es', 'de', 'ja']` and strictly equal each other.
5. **Immutable Identity & Creation Time**: `uid`, `courseId` (on saves), and `createdAt` can never be mutated on update.
6. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
7. **Zero Shadow Fields & Bounded Volumes**: Every write enforces strict key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), explicit types, and strict size/numeric upper bounds.
8. **Zero PII Exposure & Zero Collection Enumeration**: No email/phone/address is stored on `/users/{userId}`, and `allow list: if false` is enforced on every collection.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Identity Spoofing on Profile Create**: User `uid_attacker` creates `/users/uid_victim` with `uid: "uid_victim"` (or `/users/uid_attacker` with `uid: "uid_victim"`).
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/uid_alice`.
3. **Shadow Field Injection (Ghost Field)**: Owner attempts to create or update `/users/uid_alice` with an undeclared field `isAdmin: true` or `role: "superadmin"`.
4. **Client-Spoofed Timestamp**: Owner attempts to create `/users/uid_alice` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
5. **Immortal Field Tampering**: Owner attempts to update `/users/uid_alice/courseSaves/es` by changing `createdAt` or `uid`.
6. **ID Poisoning**: Owner attempts to access `/users/../../admin` or a 200-char junk `userId`, or `/users/uid_alice/courseSaves/invalid_course`.
7. **Orphaned CourseSave Write (Master Gate Bypass)**: Owner attempts to write `/users/uid_alice/courseSaves/es` before `/users/uid_alice` exists.
8. **Cross-User Read (PII / Save Leak)**: Authenticated user `uid_bob` attempts `get` on `/users/uid_alice` or `/users/uid_alice/courseSaves/es`.
9. **Collection Scraping (`list`)**: Authenticated user attempts `list` on `/users` or `/users/uid_alice/courseSaves`.
10. **Value Poisoning on Whitelisted Key**: Owner attempts to update `/users/uid_alice/courseSaves/es` setting `tips: -500` or `tips: "infinite"` or `lastShiftNumber: 9999`.
11. **Array & String Overflow (Denial of Wallet)**: Owner attempts to save `displayName` of 500 characters or `wrongQuestions` with 51 elements or `expertShifts: ["not_an_int"]`.
12. **CourseId Mismatch**: Owner attempts to create `/users/uid_alice/courseSaves/es` with payload `courseId: "ja"`.
