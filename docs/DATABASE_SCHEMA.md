# Database Schema Architecture

This document provides a comprehensive reference for the PostgreSQL database schema used by the **Classroom Management System**.

The schema is defined in Prisma format at [`prisma/schema.prisma`](../prisma/schema.prisma) and as raw PostgreSQL SQL DDL at [`prisma/schema.sql`](../prisma/schema.sql).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Account : "authenticates via"
    User ||--o{ Session : "holds active"
    User ||--o{ Announcement : "publishes"
    User ||--o{ FileUpload : "uploads"
    User ||--o{ AssignmentSubmission : "submits"
    User ||--o{ PushToken : "registers devices"
    User ||--o{ PollVote : "casts"
    User ||--o{ StudyGroupMember : "joins"
    User ||--o{ AuditLog : "triggers"

    StudentEnrollment ||--o| User : "validates access gate"

    Course ||--o{ AnnouncementCourse : "tagged in"
    Course ||--o{ Exam : "schedules"
    Course ||--o{ FileUpload : "categorizes"
    Course ||--o{ RoutineSlot : "scheduled in"

    Announcement ||--o{ AnnouncementCourse : "links"
    Exam ||--o{ AssignmentSubmission : "receives"
    Poll ||--o{ PollVote : "tallies"
    StudyGroup ||--o{ StudyGroupMember : "contains"
    ConnectedDrive ||--o{ FileUpload : "stores"
    SharedDrive ||--o{ SharedDriveFolder : "syncs"
```

---

## 2. Table Specifications

### 2.1 User & Identity Layer

#### `users`
Represents all system users (Students, Admins, Super Admins).
- `id` (Text, Primary Key, CUID)
- `email` (Text, Unique) - Institutional email address
- `name` (Text) - User's display name
- `avatarUrl` (Text, Nullable) - Google profile image URL
- `studentId` (Text, Unique, Nullable) - University student roll/matriculation ID
- `phone` (Text, Nullable) - Contact number
- `bio` (Text, Nullable) - Bio text
- `nickname` (Text, Nullable) - Preferred nickname
- `bloodGroup` (Text, Nullable) - Blood group for emergency contacts
- `gender` (Text, Nullable)
- `dob` (Text, Nullable) - Date of birth
- `lastLogin` (Timestamp, Nullable) - Last active timestamp
- `passwordHash` (Text, Nullable) - Bcrypt password hash for credentials login
- `twoFactorSecret` (Text, Nullable) - Base32 TOTP secret for 2FA
- `twoFactorEnabled` (Boolean, Default: false)
- `role` (`Role` Enum: `student`, `admin`, `super_admin`)
- `createdAt` / `updatedAt` (Timestamp)

#### `student_enrollments`
The security gatekeeper roster. Only emails listed here are allowed to complete Google OAuth registration (unless `ALLOW_OPEN_REGISTRATION=true`).
- `id` (Text, Primary Key, CUID)
- `studentId` (Text, Unique) - Official student roll ID
- `email` (Text, Unique) - Official email address
- `name` (Text) - Registered full name
- `section` (Text, Nullable, Default: 'ALL') - Section or cohort group
- `createdAt` / `updatedAt` (Timestamp)

#### `accounts` & `sessions`
NextAuth v5 session persistence and OAuth account links.
- `accounts`: Stores provider tokens (`refresh_token`, `access_token`, `expires_at`, `scope`)
- `sessions`: Stores active session tokens and expiry dates

---

### 2.2 Academic Core Layer

#### `courses`
Academic courses, subjects, and sessional labs.
- `id` (Text, Primary Key, CUID)
- `code` (Text, Unique) - Course code (e.g. `CSE-1101`)
- `name` (Text) - Full course title
- `creditHours` (Float) - Credit weight (e.g. 3.0, 1.5)
- `teacherName` (Text, Nullable) - Course instructor
- `semester` (Integer) - Semester number
- `courseType` (`CourseType` Enum: `THEORY`, `LAB`, `SESSIONAL`)
- `isActive` (Boolean, Default: true)

#### `routine_slots`
Weekly timetable periods.
- `id` (Text, Primary Key, CUID)
- `dayOfWeek` (Integer) - 0 (Sunday) to 6 (Saturday)
- `startTime` (Text) - Format `HH:mm` (e.g. `08:00`)
- `endTime` (Text) - Format `HH:mm` (e.g. `09:15`)
- `room` (Text, Nullable) - Room or lab identifier
- `section` (Text, Nullable) - Section tag (`A`, `B`, or `ALL`)
- `courseCode` (Text) - Associated course code
- `courseName` (Text) - Display name
- `teacherName` (Text, Nullable)
- `weekParity` (Text, Default: 'ALL') - `'ALL'`, `'ODD'`, or `'EVEN'`
- `isActive` (Boolean, Default: true)

#### `routine_overrides`
Dynamic daily rescheduling adjustments made by Class Representatives.
- `id` (Text, Primary Key, CUID)
- `date` (Text) - ISO date string (`YYYY-MM-DD`)
- `slotId` (Text, Nullable) - Original slot ID if modifying existing
- `isCancelled` (Boolean, Default: false) - Marks class cancelled
- `isRescheduled` (Boolean, Default: false) - Marks class rescheduled
- `newStartTime` (Text, Nullable)
- `newEndTime` (Text, Nullable)
- `newRoom` (Text, Nullable)
- `reason` (Text, Nullable) - Explanation for students

---

### 2.3 Announcements, Exams & Files

#### `announcements` & `announcement_courses`
Urgent broadcast notices and course notifications.
- `id` (Text, Primary Key, CUID)
- `title` (Text) - Headline
- `body` (Text) - Rich markdown or HTML content
- `type` (`AnnouncementType` Enum: `general`, `exam`, `file_update`, `routine_update`, `urgent`, `event`, `course_update`)
- `isPublished` (Boolean, Default: false)
- `publishedAt` (Timestamp, Nullable)
- `authorId` (Text, Foreign Key -> `users.id`)

#### `exams` & `assignment_submissions`
Upcoming quizzes, midterms, finals, and assignment submissions.
- `id` (Text, Primary Key, CUID)
- `title` (Text) - Assessment title
- `courseId` (Text, Foreign Key -> `courses.id`)
- `examDate` (Timestamp) - Exam date and time
- `duration` (Integer, Nullable) - Duration in minutes
- `room` (Text, Nullable) - Exam hall / venue
- `syllabus` (Text, Nullable) - Syllabus outline
- `type` (`ExamType` Enum: `EXAM`, `ASSIGNMENT`)
- `submissionLink` (Text, Nullable)
- `submissionMethod` (Text, Nullable)
- `isActive` (Boolean, Default: true)

#### `file_uploads`
Metadata index of lecture materials stored in Google Drive.
- `id` (Text, Primary Key, CUID)
- `name` (Text) - Original file name
- `driveId` (Text, Unique) - Google Drive File ID
- `driveUrl` (Text) - Direct view URL
- `downloadUrl` (Text, Nullable) - Streaming download URL
- `mimeType` (Text) - MIME type (e.g. `application/pdf`)
- `sizeBytes` (BigInt) - File size in bytes
- `category` (`FileCategory` Enum: `lecture_notes`, `assignment`, `past_paper`, `syllabus`, `other`, `resource`, `software`)
- `courseId` (Text, Foreign Key -> `courses.id`, Nullable)
- `uploadedById` (Text, Foreign Key -> `users.id`)

---

### 2.4 Device Notifications & System Config

#### `push_tokens`
Encrypted device tokens registered by students for push notifications.
- `id` (Text, Primary Key, CUID)
- `token` (Text, Unique) - FCM registration token
- `userId` (Text, Foreign Key -> `users.id`, Nullable)
- `deviceType` (Text, Default: 'web') - `'android'`, `'ios'`, `'desktop'`
- `createdAt` / `updatedAt` (Timestamp)

#### `system_configs`
Dynamic key-value settings for branding, university identity, and dual-licensing.
- `id` (Text, Primary Key, CUID)
- `key` (Text, Unique) - Config identifier (e.g., `INSTITUTION_NAME`, `WHITE_LABEL_LICENSE_KEY`)
- `value` (Text) - Configuration value
- `updatedAt` (Timestamp)

---

## 3. Applying the Schema to PostgreSQL

### Option A: Using Prisma ORM
```bash
npx prisma db push
```

### Option B: Using Raw SQL (Supabase SQL Editor / Docker psql)
Execute the script located at [`prisma/schema.sql`](../prisma/schema.sql):
```bash
psql -h localhost -U postgres -d classroom_db -f prisma/schema.sql
```
