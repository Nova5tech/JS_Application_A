# QuarryBooks Application A — Client User Guide

**Prepared for:** Jetty Satyanarayana & Others (Stone Crushing Unit)  
**Application:** Nova5 QuarryBooks — Official Accounting & Inventory (Desktop)  

---

## Quick Navigation Guide

- **My Dashboard** (`Overview > My Dashboard`): Today's sales, collections, payments, cash & bank balances, overdue alerts, and quick action buttons.
- **Sales & Dispatch** (`Operations & Plant > Sales & Dispatch`): Create GST Sales Invoices and Delivery Challans.
- **Purchases & Inward** (`Operations & Plant > Purchases & Inward`): Record Raw Boulder Weighbridge Inward slips and Supplier Purchase Bills.
- **Accounts & Banking** (`Accounts & Masters > Accounts & Banking`): Record Money Received, Money Paid, Bank Transfers, Adjustments, Cheques (PDC), and Bank Reconciliation (BRS).
- **Debtors & Creditors** (`Accounts & Masters > Debtors & Creditors`): Check pending customer receivables, pending supplier payables, and payment planner.
- **Financial & Statutory Reports** (`Accounts & Masters > Reports`): View Trial Balance, Income & Expenses (P&L), Balance Sheet, Cash Book, Bank Book, GSTR-1, GSTR-3B, HSN, and TDS Register.
- **Masters** (`Accounts & Masters > Masters`): Manage Customers, Suppliers, Materials, Vehicles, Ledgers, and Bank Accounts.
- **Admin & Backup** (`System > Administration`): Manage Users, Roles, Period Lock, Audit Log, and Backup/Restore.

---

## 1. How to Create a Customer
1. Click **Masters** in the left sidebar.
2. Open the **Parties (Customers & Suppliers)** tab and click **Add Party**.
3. Select Party Type: **Customer**.
4. Enter Customer Name (e.g., *Sri Venkateswara Constructions*), Phone Number, GSTIN (15 digits, e.g., `37AAAAJ1234A1Z5`), Credit Limit (e.g., `₹5,00,000`), and Credit Days (e.g., `30`).
5. Click **Save**.

## 2. How to Create a Supplier
1. Click **Masters** in the left sidebar.
2. Open **Parties (Customers & Suppliers)** and click **Add Party**.
3. Select Party Type: **Supplier** (e.g., *Kakinada Diesel Depot* or *Sri Balaji Explosives*).
4. Enter Phone Number, GSTIN, Credit Days, and Opening Balance (if any).
5. Click **Save**.

## 3. How to Create a Sales Invoice
1. Click **New GST Invoice** on the Dashboard (or go to **Sales & Dispatch > Sales Invoices** and click **New Sales Invoice**).
2. Select the **Customer** from the searchable dropdown.
3. Select the **Material** (e.g., *20mm Graded Aggregate*), enter **Quantity** (e.g., `25 MT`) and **Rate** (e.g., `₹480`).
4. Enter **Vehicle Number** (e.g., `AP39TY1234`), **Driver Name**, and **Delivery Site**.
5. Verify the GST calculation (CGST + SGST for Andhra Pradesh, or IGST for interstate) and check if any Credit Limit warning appears.
6. Click **Save Invoice**. The customer's outstanding balance updates automatically.

## 4. How to Enter a Purchase Bill
1. Go to **Purchases & Inward > Purchase Bills** and click **New Purchase Bill**.
2. Select the **Supplier**, enter the **Supplier Invoice Number** and **Invoice Date**.
3. Enter the **Taxable Amount** and **GST Rate** (e.g., 5% for boulders, 18% for spares/diesel).
4. Click **Save Bill**.

## 5. How to Record Money Received (Customer Payment)
1. Go to **Accounts & Banking** and stay on the **Money Received (Receipt)** tab.
2. Select the **Receipt Date**, **Customer**, and **Receiving Account** (e.g., *SBI Current A/c* or *Main Cash-in-Hand*).
3. Enter **Amount Received** (e.g., `₹60,000`), choose **Payment Method** (`NEFT`, `RTGS`, `UPI`, `Cheque / PDC`, or `Cash`), and enter the **UTR / Cheque Number**.
4. In the **Pending Customer Invoices** table below, enter how much of this payment settles each invoice (any extra amount is automatically kept as **Customer Advance**).
5. Click **Save Receipt**.

## 6. How to Record Money Paid (Supplier or Expense Payment)
1. Go to **Accounts & Banking** and click the **Money Paid (Payment)** tab.
2. Choose **Supplier Bill** (to pay a supplier) or **Direct / Operating Expense** (e.g., *Electricity & Crusher Power Tariff*, *Repairs & Maintenance*).
3. Select the **Supplier / Expense Head**, **Paying Account** (Bank or Cash), **Amount Paid**, **Payment Method**, and **Reference / Cheque Number**.
4. If paying a supplier, allocate the amount against their **Pending Supplier Bills** below.
5. Click **Save Payment**.

## 7. How to Transfer Money Between Accounts (Contra Entry)
1. Go to **Accounts & Banking** and click **Transfer Money (Contra)**.
2. Select **From Account** (e.g., *SBI Current A/c*) and **To Account** (e.g., *Main Cash-in-Hand* or *HDFC Bank*).
3. Enter **Transfer Amount** (e.g., `₹10,000`), **Date**, and **Description**.
4. Click **Save Transfer**.

## 8. How to Record an Expense
- **With a Supplier GST Bill:** Use **Purchases & Inward > Purchase Bills** so Input GST Credit is recorded.
- **Direct Cash/Bank Expense (no GST bill):** Use **Accounts & Banking > Money Paid (Payment)** and select **Direct / Operating Expense**.

## 9. How to Check Pending Customer Payments (Debtors)
1. Go to **Debtors & Creditors** (or click **Money to Receive (Debtors)** on the Dashboard).
2. View each customer's **Total Receivable**, **Available Credit**, and ageing (`0–30`, `31–60`, `61–90`, `90+ Days`).
3. Click **View Bills** next to any customer to see invoice-by-invoice balances, print, or export CSV.

## 10. How to Check Pending Supplier Payments (Creditors)
1. Go to **Debtors & Creditors** and click **Money to Pay (Creditors)**.
2. Click the **Payment Planner** tab and filter by **Overdue**, **Due Today**, or **Due This Week** to plan payouts.

## 11. How to Match Bank Transactions (Bank Reconciliation / BRS)
1. Go to **Accounts & Banking** and click **Match Bank (BRS)**.
2. Select your **Bank Account** (e.g., *SBI Current A/c*), enter your **Bank Statement Balance**, and click **Load BRS**.
3. Review the **Pending Clearance** rows and click **Mark Cleared** once a cheque or transfer appears on your bank statement.
4. Check that **Reconciliation Difference** becomes `₹0.00`.

## 12. How to Check Business Profit
1. Go to **Reports** in the left sidebar.
2. Click **Income & Expenses (P&L)**.
3. Select your **From Date** and **To Date** and click **Refresh Report** to see **Sales Revenue**, **Direct Costs**, **Gross Profit**, and **Net Profit Before Tax**.

## 13. How to Download Accounting Reports
1. Go to **Reports** and select any report tab (**Trial Balance**, **P&L**, **Balance Sheet**, **Cash Book**, **Bank Book**, **GSTR-1**, **GSTR-3B**, **HSN Summary**, **TDS Register**, **Stock Valuation**).
2. Click **Export Excel / CSV** to download a spreadsheet, or **Print / PDF** to print.

## 14. How to Take a Backup
1. Log in as **Super Admin** and go to **Administration** in the left sidebar.
2. Open the **Backup & Restore** tab and click **Create Encrypted Backup**.
3. Store a copy of the `.qbenc` backup file on your external USB drive weekly.
