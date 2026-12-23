# MAPOLY Lecture Material Store: Student Portal Specification

Dec 23, 2026 · @Sunday

## Overview

The store is a website where MAPOLY students log in, buy lecture materials for their department and level, and download personal watermarked copies. This version specifies the student side. The lecturer and admin sides will be added later.

| User | What they do | Specified here |
| --- | --- | --- |
| Student | Registers, buys, downloads, views history and receipts | Yes |
| Lecturer | To be described | No |
| Admin | To be described | No |

Material types are Note, Textbook, Workbook and Manual. The site must work well on phones first, then on laptops. Until the admin side exists, the developer should load test materials and prices directly into the database.

## Student features and rules

A student only sees, buys and downloads what these rules allow. The server must enforce every rule, not just the screens.

### Registration and login

| Field | Rule |
| --- | --- |
| Full name | Required. Used on the watermark and receipts |
| Phone number | Required, 11 digits, unique |
| Matric number | Required, unique, used to log in |
| Level | Required, chosen from a list (ND1, ND2, HND1, HND2) |
| Department | Required, chosen from a list |
| Password and confirm password | At least 8 characters |

- Login uses matric number and password.
- After registration, the student can change only the password. Name, phone, matric number, level and department are read-only.
- Corrections and level promotion are done by the admin.

### Buying a material

1. The student opens Materials and sees only items assigned to their department and level.
2. The student opens an item and taps Buy.
3. The site shows a summary with the title and price in naira.
4. The student pays through the payment gateway.
5. The server confirms the payment with the gateway.
6. The item appears in My Materials with 3 downloads, and a receipt is created.

If payment fails or is cancelled, nothing is unlocked and the transaction shows as Failed. If confirmation is delayed, it shows as Pending and updates automatically. An item already owned shows Owned instead of Buy.

### Downloading

- Each purchase allows 3 downloads.
- Every page of the file is watermarked with the student’s full name and matric number.
- A download is counted only when the file is delivered successfully.
- At 0 remaining, the button is disabled and reads Download limit reached.
- Purchased items stay in My Materials after the student moves to a new level.

### History and receipts

- Transactions lists every payment with date, item, amount, reference and status.
- Every successful payment has a PDF receipt the student can download at any time. Receipt downloads are unlimited.

## UI/UX design system

Every page uses the same colours, type, spacing, layout and components below. Build them once as shared components and reuse them. The colours are proposed, so check them against the official MAPOLY logo.

### Colours

| Token | Value | Used for |
| --- | --- | --- |
| Primary | #0F5132 | Header, main buttons, active menu |
| Primary dark | #0A3B24 | Button hover and pressed |
| Accent | #F2A900 | Small highlights only |
| Background | #F6F8F6 | Page background |
| Surface | #FFFFFF | Cards, forms, tables |
| Text | #17211C | Headings and body |
| Muted text | #5B6660 | Hints and labels |
| Border | #DCE3DE | Card and input borders |
| Success | #1B7F4B | Successful status |
| Warning | #9A5B00 | Pending status, 1 download left |
| Danger | #B42318 | Errors, Failed status |

### Type, spacing and shape

| Item | Value |
| --- | --- |
| Font | Inter, with system sans-serif fallback |
| Page title | 24 px, bold |
| Section title | 18 px, semibold |
| Body and inputs | 16 px |
| Small labels | 13 px |
| Spacing steps | 4, 8, 12, 16, 24, 32 px |
| Corner radius | 8 px for inputs and buttons, 12 px for cards |
| Minimum tap target | 44 px high |
| Content width | 1120 px maximum |

### Layout

- Phone: top bar with logo and name, bottom navigation with 5 items.
- Laptop: left sidebar with the same 5 items, content on the right.
- The 5 items are Home, Materials, My Materials, Transactions and Profile.
- Material cards show 1 column on phones, 2 on tablets and 3 on laptops.

### Components

| Component | Rule |
| --- | --- |
| Buttons | Primary (filled green), Secondary (green outline), Disabled (grey). One primary button per area |
| Inputs | Label above, error message below in Danger colour |
| Material card | Type badge, title, course code, lecturer, price, Buy or Owned |
| Status badge | Successful, Pending or Failed, always with the word, never colour alone |
| Download counter | Text such as 2 of 3 downloads left, with 3 dots |
| Feedback | Loading skeletons, short success messages, clear error with a Try again button |
| Empty state | One sentence and one button, such as Browse materials |

All text must meet WCAG AA contrast. Forms must work with a keyboard.

## Screens

The student side has 11 screens. All logged-in screens share the same header and navigation.

| Screen | What it shows | Main action |
| --- | --- | --- |
| 1. Register | Logo, the 7 form fields, link to Login | Create account |
| 2. Login | Matric number, password with show/hide, Forgot password link | Log in |
| 3. Forgot password | Matric number, one-time code sent to the phone, new password | Reset password |
| 4. Home | Greeting, department and level, counts of owned items and downloads left, newest materials | Browse materials |
| 5. Materials | Search, type filter (All, Note, Textbook, Workbook, Manual), card grid | Open an item |
| 6. Material details | Title, course code, lecturer, type, page count, description, price | Buy, or Go to My Materials |
| 7. Checkout and result | Summary, then Successful, Pending or Failed | Pay now, then Download or Try again |
| 8. My Materials | Each owned item, purchase date, downloads left | Download |
| 9. Transactions | Date, item, amount, reference, status. Cards on phones, table on laptops | View receipt |
| 10. Receipt | MAPOLY header, receipt number, student name, matric number, department, level, item, amount, reference, date, status | Download PDF |
| 11. Profile | Read-only details, change password form, Log out | Update password |

Before a download, show a confirmation: “This will use 1 of your 2 remaining downloads.” Change password asks for the current password, the new one and a confirmation.

Screen designs: [MAPOLY Lecture Store Screens](https://claude.ai/artifact/5bTusk1pdBEZQ4R9Mz7xji). Text in square brackets and the prices shown are sample placeholders.

## Data, security and payments

Original files and prices stay on the server, where students cannot reach or change them. A suggested stack is React, FastAPI (Python) and PostgreSQL, though the developer may propose another.

### Main data

| Table | Key fields |
| --- | --- |
| students | id, full\_name, phone, matric\_no, department\_id, level, password\_hash, created\_at |
| departments | id, name |
| materials | id, title, course\_code, type, department\_id, level, lecturer\_id, price, file\_path, active |
| transactions | id, student\_id, material\_id, amount, reference, status, created\_at, paid\_at |
| purchases | id, student\_id, material\_id, transaction\_id, downloads\_used, max\_downloads (3) |
| download\_logs | id, purchase\_id, time, ip\_address, result |

### Main API endpoints

| Endpoint | Purpose |
| --- | --- |
| POST /auth/register, /auth/login, /auth/logout | Account access |
| POST /auth/forgot-password, /auth/reset-password | Password reset by one-time code |
| GET /materials, /materials/{id} | Items for the student’s department and level |
| POST /payments/initiate | Start payment using the server’s price |
| POST /payments/webhook | Gateway confirmation |
| GET /me/materials | Owned items and downloads left |
| GET /me/materials/{id}/download | Watermark and deliver the file |
| GET /me/transactions, /me/receipts/{id} | History and PDF receipts |
| PUT /me/password | Change password |

### Security rules

- Use HTTPS. Hash passwords with bcrypt or Argon2.
- Lock or slow login after 5 wrong attempts.
- Store material files in private storage with no public link.
- Accept PDF files only, and watermark a fresh copy on the server for each download.
- Check department, level and ownership on every request.
- Update the download count in one database transaction, so two quick taps cannot exceed the limit.

### Payments

Use a Nigerian gateway such as Paystack, Flutterwave or Remita. Verify each webhook signature, then check the amount and reference before unlocking. A repeated webhook must not create a second purchase. Never store card details.

## Acceptance checklist

- [ ] A student cannot open another department’s or level’s material, even by typing the link
- [ ] A material unlocks only after the server verifies payment
- [ ] A fourth download is refused
- [ ] Every page of a downloaded file shows the student’s name and matric number
- [ ] A failed download does not reduce the count
- [ ] Profile details cannot be changed, only the password
- [ ] Every successful payment has a downloadable receipt
- [ ] All screens use the same design system and work on a 360 px phone
