# Visual Branding & Student Roster Guide

This guide explains how Super Administrators and Class Representatives (CRs) can customize the portal's visual identity, configure institutional constraints, and manage student roster enrollment.

---

## 1. Visual Branding Suite

The Classroom Management System features a built-in visual branding engine accessible at **/admin/branding**.

Any modifications made here are persisted directly in the `system_configs` database table and cached at the edge. Changes take effect across all student and admin views immediately without rebuilding or redeploying the application.

### Configurable Identity Fields

| Field | Description | Example Value |
|---|---|---|
| **Institution Name** | Full name of the university or college | Islamic University of Technology |
| **Short Name / Batch** | Cohort identifier shown in headers and badges | IPE-24 |
| **Department Name** | Academic department or faculty | Industrial & Production Engineering |
| **University Logo URL** | Public URL to the primary university crest | `https://your-cdn.com/university-logo.png` |
| **Department Logo URL** | Public URL to the department or batch emblem | `https://your-cdn.com/department-logo.png` |
| **Allowed Email Domain** | Institutional domain filter (comma-separated for multiples) | `iut-dhaka.edu, alumni.iut-dhaka.edu` |
| **White-Label License Key** | Dual-licensing key for commercial deployments | `SSL-WL-xxxx-xxxx-xxxx` |

### Updating Branding via Admin UI

1. Sign in with a `super_admin` account.
2. In the sidebar, navigate to **Identity & Branding** (`/admin/branding`).
3. Fill in your institution's details, logo URLs, and email domain.
4. Click **Save Identity Settings**.
5. The system saves the JSON payload to `SystemConfig` under the key `branding_config` and flushes cache keys.

---

## 2. Dual Licensing & White-Label Attribution

The software is distributed under a **Dual-Licensing Model**:

### Free Community / Open-Source Tier
- Anyone (any university class, batch, or student body) may deploy and self-host the system for free.
- The only condition is retaining the standard footer attribution:
  `Made with ❤️ by Syed Systems`
  (which links to the official Syed Systems website).

### Commercial White-Label Tier
- For institutions requiring complete white-label branding with all vendor attributions removed:
- Provide your valid `WHITE_LABEL_LICENSE_KEY` in your `.env` file or enter it in `/admin/branding`.
- When a verified key is detected, the Syed Systems footer is automatically hidden.

---

## 3. Student Enrollment Roster (Security Gatekeeper)

To protect academic resources, class discussions, and exam countdowns from unauthorized access, the portal enforces an **Enrollment Gatekeeper**.

Even if an individual signs in with a Google account matching your institution's domain, the authentication layer verifies that their email exists in the pre-approved student roster.

If an unenrolled student attempts to sign in, they are redirected to:
`/auth/error?reason=not_enrolled`
with instructions to contact their Class Representative.

### Managing the Roster at `/admin/users`

Super Admins and Class Representatives can manage the roster from the **User & Roster Management** console (`/admin/users`).

#### Adding a Student Manually
1. Navigate to **/admin/users**.
2. Under **Student Roster**, click **Add Student**.
3. Provide:
   - **Student ID**: Academic roll or matriculation number (e.g., `200021101`)
   - **Full Name**: Student's registered name
   - **Email Address**: Student's institutional Google email
4. Click **Enroll Student**.

#### Bulk Roster Import via CSV
When onboarding a new batch or semester cohort, you can import the entire student body using a standard CSV file:

1. Prepare a `.csv` file with headers:
   ```csv
   studentId,name,email
   200021101,John Doe,johndoe@university.edu
   200021102,Jane Smith,janesmith@university.edu
   200021103,Rahim Ahmed,rahim@university.edu
   ```
2. Navigate to **/admin/users**.
3. Under the **Enrollment Roster** tab, click **Import CSV Roster**.
4. Select your file and click **Upload & Sync**.
5. The server validates each row, upserts entries into the `student_enrollments` table, and displays a summary of added or updated records.

### Optional: Enabling Open Registration

If your institution prefers to allow any student with a valid `@university.edu` email to sign in without pre-enrollment:

Set the following variable in your `.env` or Vercel settings:
```env
ALLOW_OPEN_REGISTRATION="true"
```
When set to `true`, any user possessing a verified email on the `ALLOWED_DOMAIN` will be registered automatically upon their initial Google sign-in.
