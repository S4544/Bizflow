# BizFlow AI Features

BizFlow embeds targeted AI assistants directly into existing business workflows rather than adding a generic global chatbot.

| Feature | Where in UI | Permission Required | What It Does | Human Approval Gate |
| :--- | :--- | :--- | :--- | :--- |
| **A. Smart Work Order Assistant** | `/work-orders/new` | `work_order:write` | Converts natural-language customer notes (EN/HI/MR) into structured title, template, work mode, priority, device details, **customer-reported symptoms**, **suggested technician inspection checklist**, and missing info. | User clicks **Apply to Form** and reviews/edits before saving. |
| **B. VoiceDesk Note Rewriter & Reply Drafter** | `/voice-desk` | `intake:use` | Rewrites rough voice/staff notes into clean internal notes, polite customer replies, or multilingual service updates (EN/HI/MR). | Output is loaded into an editable textarea; never auto-sent. |
| **C. Customer Communication Assistant** | `/work-orders/[id]` | `work_order:read` | Drafts Status Update, Appointment Confirmation, Repair Completed, Payment Reminder, Follow-Up, or Support Reply grounded strictly in verified database status & integer-paise balances. | Editable subject & body with Copy Draft button; never auto-sent. |
| **D. Business Insights & Trend Explainer** | `/command-centre` | `reports:view` | Explains verified deterministic ledger KPIs (revenue, collections, receivables, costs, operating profit, open jobs, low stock) for the selected reporting period. | Read-only analytical summary; AI never invents figures. |
| **E. Quotation & Estimate Assistant** | `/work-orders/[id]` | `work_order:write` | Matches relevant items from the tenant's configured `SparePart` and `Product` catalog and computes subtotals, GST, and grand total strictly in integer paise via `calculateQuotationTotals`. | Read-only quotation preview marked **Verify before approval**. |
| **F. Document & Media Intake Extraction** | `/voice-desk` | `intake:use` | Extracts structured fields from Marathi/Hindi/English text, voice notes, device photos, and PDFs into `AIIntakeDraft`. | Draft stays in `DRAFT` status until staff edits and confirms. |
| **G. Inventory & Operational Suggestions** | `/inventory` | `inventory:read` | Highlights out-of-stock & low-stock SKUs, prioritized restock recommendations, and operational observations from real stock records. | Read-only advisor; never modifies stock levels. |
| **Admin AI Governance & Monitoring** | `/settings` | `settings:manage` | Master enable/disable toggle, per-feature toggles, daily org & hourly user limits, Gemini connection status, token/error/rate-limit counters, and approximate cost estimate. | Restricted to `OWNER` / `MANAGER` roles. |
