# MAPOLY Lecture Material Store: Admin Portal Specification

Dec 23, 2026 · @perfect

## Overview

The admin controls the whole store: accounts, materials, withdrawals and accounting. The admin side uses the same website and database as the student and lecturer portals.

| Area | What the admin does |
| --- | --- |
| Students | View, correct, promote, reset and deactivate accounts |
| Lecturers | Create and manage accounts, view bank details |
| Materials | Add materials and assign lecturer, department, level and price |
| Withdrawals | Get notified, pay and update the status |
| Accounting | See money for the store, each lecturer and each material |

The first admin account is created by the developer. There is no public admin registration.

## Features and rules

Only a logged-in admin can use these features, and the server checks this on every request.

### Student accounts

- Students register themselves. The admin can search them by name, matric number, department or level.
- The admin can view each student’s purchases, downloads and transactions.
- The admin can correct name, phone, email, matric number, level and department.
- The admin can promote a whole department and level to the next level, after confirming.
- The admin can send a password reset email, or deactivate and reactivate an account.

### Lecturer accounts

- The admin creates an account with **name, email and password**.
- The password is temporary. The lecturer must change it at first login.
- The admin can edit name and email, set a new temporary password, or deactivate the account.
- The admin sees each lecturer’s bank name, account number and account name.
- Passwords are never shown after saving, for any account.

Accounts with sales or purchases are deactivated, never deleted, so the records stay complete.

### Materials

| Field | Rule |
| --- | --- |
| Title and course code | Required |
| Type | Note, Textbook, Workbook or Manual |
| Lecturer | Required. Earnings go to this lecturer |
| Department and level | Required. Only these students see the material |
| Price | Required, in naira, above 0 |
| File | Required, PDF only |
| Description | Optional. Page count is read from the file |

- The admin can edit a material, replace its file, or set it Active or Inactive.
- Inactive materials cannot be bought, but past buyers keep their downloads.
- A price change affects new sales only.
- A material with sales cannot be deleted.

### Withdrawals

1. A lecturer requests a withdrawal.
2. The admin gets an in-app notification and an email.
3. The admin checks the amount and bank details, then pays by bank transfer.
4. The admin marks it **Paid** and enters the payment reference, or **Rejected** or **Failed** with a reason.
5. The new status appears on the lecturer side, and the lecturer gets an email.

Only a Pending request can be changed. Rejected and Failed amounts return to the lecturer’s balance.

### Accounting

| View | Shows |
| --- | --- |
| Whole store | Total sales, platform charge, lecturers’ earnings, paid, pending and unpaid balance |
| Each lecturer | Materials, sales, earned, withdrawn, pending, available, history |
| Each material | Copies sold, sales, charge, lecturer’s earnings, buyers’ names and matric numbers |
| Transactions | Every student payment and every withdrawal |

- Every view filters by date, department and level where they apply.
- Lists and statements can be downloaded as CSV or PDF.
- The admin cannot type over balances or edit completed payments.

### Departments and settings

- Add, rename or deactivate departments.
- Set the platform charge percentage. It applies to new sales only.

## Screens and design

The admin side has 13 screens.

| Screen | What it shows | Main action |
| --- | --- | --- |
| 1. Login | Email, password, Forgot password link | Log in |
| 2. Dashboard | Totals, pending withdrawals, charts, recent sales | Review withdrawals |
| 3. Students | Search, filters, student list | Open or promote |
| 4. Student details | Profile, purchases, transactions | Save changes |
| 5. Lecturers | Lecturer list with earned and balance | Add lecturer |
| 6. Add lecturer | Name, email, temporary password | Create account |
| 7. Lecturer details | Profile, bank details, materials, accounting | Save changes |
| 8. Materials | Search, filters, sales per material | Add material |
| 9. Add or edit material | The material fields and PDF upload | Save material |
| 10. Withdrawals | Pending, Paid, Rejected and Failed requests | Update status |
| 11. Accounting | Store, lecturer and material totals | Download report |
| 12. Settings | Departments and platform charge | Save |
| 13. Profile | Admin’s name, email and password | Save changes |

### Dashboard charts

| Chart | Type |
| --- | --- |
| Sales for the last 12 months | Histogram (column chart) |
| Sales by department | Pie chart |
| Sales by material type | Pie chart |
| Top 10 materials by sales | Bar chart |

### Same design as the other portals

- Colours, font, spacing, buttons, inputs, status badges, chart style and error states are unchanged.
- Laptop: left sidebar with Dashboard, Students, Lecturers, Materials, Withdrawals, Accounting and Settings. Profile is at the top right.
- Phone: the same menu opens from a menu button, and tables become cards.
- A bell at the top shows the number of unread withdrawal requests.
- Ask for confirmation before deactivating, promoting or changing a withdrawal status.

## Data, API and security

### New and changed data

| Table | Key fields |
| --- | --- |
| admins | id, full\_name, email, password\_hash, created\_at |
| students, lecturers | add an active field to students; lecturers already have one |
| departments | add an active field |
| materials | add description, page\_count, created\_at, updated\_at |
| withdrawals | add processed\_by, processed\_at, payment\_reference |
| notifications | id, admin\_id, withdrawal\_id, read\_at, created\_at |
| settings | platform\_charge\_percent |
| audit\_logs | id, admin\_id, action, record, old\_value, new\_value, time, ip\_address |

### API endpoints

| Endpoint | Purpose |
| --- | --- |
| POST /admin/auth/login, /logout, /forgot-password, /reset-password | Account access |
| GET /admin/dashboard | Totals and charts |
| GET, PATCH /admin/students; POST /admin/students/promote | Manage students |
| GET, POST, PATCH /admin/lecturers | Manage lecturers |
| GET, POST, PATCH /admin/materials | Manage materials and files |
| GET, PATCH /admin/withdrawals | View and update status |
| GET /admin/accounting/lecturers/{id}, /materials/{id} | Accounting and export |
| GET, POST, PATCH /admin/departments | Manage departments |
| GET, PUT /admin/settings, /admin/profile | Settings and profile |

### Security rules

- Require a one-time email code at every admin login.
- End an idle admin session after 15 minutes.
- Record every account, material, price, status and setting change in the audit log.
- Show full bank account numbers only on lecturer and withdrawal details.
- Keep uploaded files in private storage.

## Acceptance checklist

- [ ] Students and lecturers cannot open any admin page
- [ ] A new material appears only to students in its department and level
- [ ] A new lecturer must change the temporary password before continuing
- [ ] A withdrawal request notifies the admin
- [ ] A status change shows on the lecturer side and updates the balance
- [ ] A Paid request cannot be changed or paid twice
- [ ] Lecturer and material totals add up to the store totals
- [ ] Every admin change is in the audit log

## Points to confirm before building

| Question | Used in this document |
| --- | --- |
| Can one material belong to several departments or levels? | No, one of each |
| Can the admin give a student extra downloads? | No |
| Is there more than one admin, with different permissions? | All admins have the same access |
