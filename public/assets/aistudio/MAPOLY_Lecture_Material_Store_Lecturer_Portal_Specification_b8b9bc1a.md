# MAPOLY Lecture Material Store: Lecturer Portal Specification

Dec 23, 2026 · @perfect

## Overview

The lecturer side is an accounting portal: lecturers see their materials, buyers and earnings, and withdraw their money. It works with the student portal and uses the same website and database.

| Lecturers can | Lecturers cannot |
| --- | --- |
| View their own materials | Upload, edit, price or delete materials |
| See each buyer’s name and matric number | See another lecturer’s materials or money |
| See earnings, balance, transactions and charts | Change sales or balance records |
| Add bank details and withdraw | Change their name or department |
| Update email, phone and password | Change a student’s details |

The admin creates lecturer accounts and adds materials. The admin side will be specified separately.

## Features and rules

The server must enforce every rule: a lecturer only ever receives their own records.

### Login

- The admin creates the account with the lecturer’s name, email, phone number and department.
- The lecturer receives an emailed link to set a password. The link expires after 24 hours, works once and verifies the email.
- Login uses email and password.
- Forgot password sends a one-time code to the email, with the same rules as the student portal.

### Materials and buyers

- **My Materials** lists each material with title, course code, type, department, level, price, copies sold, total earned and status (Active or Inactive).
- Opening a material shows its own accounting: copies sold, total sales, platform charge, lecturer’s earnings and a monthly chart.
- Below it is the buyer list: student name, matric number, purchase date and amount paid.
- The list can be searched by name or matric number, filtered by date and downloaded as CSV or PDF.

### Money

| Figure | Meaning |
| --- | --- |
| Total sales | All successful payments for the lecturer’s materials |
| Total earned | Total sales minus platform charges |
| Total withdrawn | Withdrawals already paid |
| Pending withdrawal | Requested but not yet paid |
| Available for withdrawal | Total earned minus total withdrawn and pending withdrawal |

Pending and failed payments never count. Each sale keeps the price and charge that applied when it was paid.

### Bank account

- The lecturer adds or updates the bank name, account number (10 digits) and account name.
- The bank is chosen from a list. The payment gateway looks up the account name, so it is not typed by hand.
- One account is active at a time.
- Saving a change requires the password and a code sent by email. An email alert follows.

### Withdrawal

1. The lecturer taps Withdraw and enters an amount up to the available balance.
2. The site shows the amount and bank account, and asks for the password.
3. The request is saved as **Pending** and the amount is held.
4. The admin pays it and it becomes **Paid**. A rejected or failed request returns the money to the balance.

A verified email and a saved bank account are required. Only one request can be pending at a time.

### Transaction history

It lists every sale and withdrawal with date, type, material or bank account, student (for sales), amount, reference, status and balance after. It can be filtered by type and date and downloaded as CSV or PDF.

### Profile

- The lecturer can change email, phone number and password.
- A new email takes effect only after its verification link is tapped.
- Changing email or password requires the current password, and an alert goes to the old email.
- Name and department are read-only. Only the admin corrects them.

## Charts and design

The portal has four charts, all drawn from the lecturer’s real sales records.

| Chart | Type | Shows | Where |
| --- | --- | --- | --- |
| Monthly earnings | Histogram (column chart) | Earnings for each of the last 12 months | Dashboard |
| Earnings by material | Pie chart | Share from the top 5 materials, the rest as Others | Dashboard |
| Sales by type | Pie chart | Copies sold as Note, Textbook, Workbook or Manual | Dashboard |
| Material sales | Histogram (column chart) | Copies sold each month for one material | Material accounting |

- Each chart has a title, labelled values in naira or copies, and details on tap or hover.
- The Dashboard has a date filter: 30 days, 12 months or All time. It updates the two pie charts.
- Pie slices use #0F5132, #F2A900, #2E7D9A, #8A4F7D, #C4622D and #5B6660, always with a text legend and percentages.
- With no sales, a chart shows “No sales yet” instead of an empty graph.

### Same design as the student portal

Colours, font, spacing, corners, buttons, inputs, status badges, loading and error states are the shared ones in the Student Portal Specification. Status words here are Pending, Paid, Rejected and Failed for withdrawals.

- Phone: top bar and bottom navigation. Laptop: left sidebar.
- The 5 menu items are Dashboard, Materials, Withdraw, Transactions and Profile.
- Tables become stacked cards on phones. Charts fit the screen width.

## Screens

The lecturer side has 10 screens.

| Screen | What it shows | Main action |
| --- | --- | --- |
| 1. Login | Email, password with show/hide, Forgot password link | Log in |
| 2. Set password | New password and confirm, from the emailed link | Save password |
| 3. Forgot password | Email, one-time code, new password | Reset password |
| 4. Dashboard | Available balance, total earned, total withdrawn, copies sold, 3 charts, recent sales | Withdraw |
| 5. My Materials | Search, type filter, material cards with sales and earnings | Open a material |
| 6. Material accounting | Summary figures, monthly chart, buyer list | Download list |
| 7. Withdraw | Balance, bank account, amount, past requests | Request withdrawal |
| 8. Bank account | Bank, account number, looked-up account name | Save account |
| 9. Transactions | Sales and withdrawals with filters and balance | Download statement |
| 10. Profile | Name and department (read-only), email status, phone, password, Log out | Save changes |

## Data, API and security

### New and changed data

| Table | Key fields |
| --- | --- |
| lecturers | id, full\_name, email, email\_verified\_at, phone, department\_id, password\_hash, active, created\_at |
| bank\_accounts | id, lecturer\_id, bank\_code, bank\_name, account\_number, account\_name, active, created\_at |
| withdrawals | id, lecturer\_id, bank\_account\_id, amount, reference, status, requested\_at, paid\_at, note |
| earnings | id, lecturer\_id, material\_id, transaction\_id (unique), gross, charge, net, created\_at |
| transactions (student side) | amount stays fixed after payment |

An earnings record is created once, when the server verifies a student’s payment. The balance is calculated from earnings and withdrawals and is never typed in. The student side’s email token table must also accept lecturer accounts.

### API endpoints

| Endpoint | Purpose |
| --- | --- |
| POST /lecturer/auth/login, /logout, /set-password, /forgot-password, /reset-password | Account access |
| GET /lecturer/dashboard | Totals and chart data |
| GET /lecturer/materials, /materials/{id} | Own materials and accounting |
| GET /lecturer/materials/{id}/buyers | Buyer list and export |
| GET /lecturer/transactions | History and statement |
| GET, PUT /lecturer/bank-account | View or update bank account |
| GET, POST /lecturer/withdrawals | View or request withdrawals |
| GET, PUT /lecturer/profile, PUT /lecturer/password | Profile and password |

### Security rules

- Check the lecturer’s role and ownership on every request.
- Use the same HTTPS, password hashing and login limits as the student portal.
- Create a withdrawal in one database transaction, so two quick taps cannot spend the same money.
- Show only the last 4 digits of a saved account number.
- Log every bank account change and withdrawal with time and IP address.
- Buyer names and matric numbers are for the material’s lecturer and the admin only.

## Acceptance checklist

- [ ] A lecturer cannot open another lecturer’s material, buyers or money, even by typing the link
- [ ] Buyer list and totals match the successful payments
- [ ] A repeated payment confirmation does not add earnings twice
- [ ] A withdrawal above the available balance is refused
- [ ] A rejected or failed withdrawal returns to the balance
- [ ] A bank account change requires the password and emailed code
- [ ] All four charts match the figures in the tables
- [ ] Every screen works on a 360 px phone

## Points to confirm before building

| Question | Used in this document |
| --- | --- |
| Does the platform or school take a share of each sale? | A setting the admin controls, starting at 0% |
| Who pays the payment gateway fee? | Not decided |
| How are withdrawals paid? | Admin approves and pays each request |
| Is there a minimum withdrawal? | None |
| Who uploads materials and sets prices? | The admin |
