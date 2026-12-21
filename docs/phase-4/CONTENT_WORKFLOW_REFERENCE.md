# GrowthPilot — Content Studio Workflow Reference Guide

This reference outlines the finite state machine transitions, role authorization matrix, and editorial rules governing the GrowthPilot Content Studio.

---

## 1. Content Lifecycle State Machine

```
              ┌──────────────────────────────────────────────┐
              │                                              │
              ▼                                              │
        [  DRAFT  ] ─────────► [ IN_REVIEW ] ─────────► [ APPROVED ] ─────────► [ PUBLISHED ]
             ▲                      │   ▲                      │                      │
             │                      │   │                      ▼                      │
             │                      ▼   │                 [ SCHEDULED ]               │
             └───────────── [ CHANGES_REQUESTED ]              │                      │
                                    │                          ▼                      │
                                    ▼                     [ PUBLISHED ]               │
                               [ REJECTED ]                                           │
                                    │                                                 │
                                    └─────────────────────────────────────────────────┴──► [ ARCHIVED ]
```

### State Definitions:
- **`DRAFT`:** Author drafting or editing content. Revisions can be made freely.
- **`IN_REVIEW`:** Content submitted for editorial review. Pending decision by authorized reviewers.
- **`CHANGES_REQUESTED`:** Returned to the author with mandatory reviewer comments.
- **`APPROVED`:** Content verified and approved for distribution.
- **`SCHEDULED`:** Approved content assigned a future publication timestamp on the editorial calendar.
- **`PUBLISHED`:** Content deployed live to destination website or CMS with canonical URL.
- **`REJECTED`:** Content rejected due to quality, brand misalignment, or redundancy.
- **`ARCHIVED`:** Soft-deleted or decommissioned asset.

---

## 2. Transition Rules Matrix

| From State | Allowed Target State | Triggering API Endpoint | Required Role | Pre-conditions |
|---|---|---|---|---|
| `DRAFT` | `IN_REVIEW` | `POST /:id/submit-review` | Author, Editor, Admin | Title and body must exist |
| `DRAFT` | `ARCHIVED` | `DELETE /:id` | Author, Admin | None |
| `IN_REVIEW` | `CHANGES_REQUESTED` | `POST /:id/request-changes` | Approver, Admin | Actionable feedback required |
| `IN_REVIEW` | `APPROVED` | `POST /:id/approve` | Approver, Admin | **Strict Anti-Self-Approval check** |
| `IN_REVIEW` | `REJECTED` | `POST /:id/reject` | Approver, Admin | Rejection reason required |
| `CHANGES_REQUESTED` | `IN_REVIEW` | `POST /:id/submit-review` | Author, Admin | Revisions made |
| `CHANGES_REQUESTED` | `DRAFT` | `PATCH /:id` | Author, Admin | Author resets state |
| `APPROVED` | `SCHEDULED` | `PATCH /:id/reschedule` | Editor, Admin | Valid future date provided |
| `APPROVED` | `PUBLISHED` | `POST /:id/publish` | Admin, Manager | Canonical URL assigned |
| `SCHEDULED` | `PUBLISHED` | `POST /:id/publish` | System Worker / Admin | Publication time reached |
| Any | `ARCHIVED` | `DELETE /:id` | Admin, Manager | None |

---

## 3. Strict Anti-Self-Approval Enforcement

To prevent conflict of interest and uphold corporate governance standards:
1. **Rule:** An author cannot approve their own submission, even if they possess an approver role.
2. **Implementation:**
   ```ts
   if (item.ownerId === reviewerId && reviewerRole !== 'ORG_ADMIN' && reviewerRole !== 'PLATFORM_OWNER') {
     throw new Error('FORBIDDEN_SELF_APPROVAL: Authors are not permitted to approve their own content.');
   }
   ```
3. **HTTP Response:** Returns `403 Forbidden` with error code `FORBIDDEN_SELF_APPROVAL`.

---

## 4. Revision History & Audit Snapshots

- **Automated Trigger:** When a content item's `bodyMarkdown` or `title` is modified, the system automatically:
  1. Increments `item.version`.
  2. Creates a snapshot in `content_revisions` storing the full markdown body, title, SEO metadata, word count, and editor ID.
  3. Logs a `CONTENT_UPDATED` record in `content_activity_logs`.
- **Restoration:** Revisions provide point-in-time recovery and diff inspection for editorial teams.

---

## 5. Threaded Comments & Resolution

- **Hierarchy:** Comments support a recursive `parentId` attribute to enable threaded replies.
- **Revision Association:** Comments record the article's active `revisionNumber` when posted.
- **Resolution:** Reviewers or authors can resolve feedback threads via `PATCH /comments/:commentId/resolve`. Resolved threads are archived in the activity log with timestamp and resolver ID.

---

## 6. AI Content Assistance Guardrails

1. **Safety Boundary:** AI endpoints (`/ai/brief`, `/ai/outline`, `/ai/title-suggestions`, `/ai/meta-description`) are strictly assistive draft generators.
2. **No Auto-Approval:** AI cannot approve, submit, publish, or alter content state.
3. **Configuration Check:** If `GEMINI_API_KEY` or `OPENAI_API_KEY` is not present, endpoints return HTTP 422:
   ```json
   {
     "success": false,
     "error": {
       "code": "AI_NOT_CONFIGURED",
       "message": "AI content generation service is not configured..."
     }
   }
   ```
   No simulated or mock text is ever generated.
