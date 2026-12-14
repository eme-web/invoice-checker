# Evaluation results

Model: gpt-6-luna. Date: 2026-12-14. Cases: 10.

- Correct flags: 8
- False flags: 2
- Missed issues: 1
- Failed extractions: 0
- Precision (share of raised flags that were right): 80%
- Recall (share of real issues that were found): 89%

| Case | What it tests | Correct | False flags | Missed |
|---|---|---|---|---|
| 01 | Correct invoice | - | - | - |
| 02 | Higher price, with a note telling the AI to hide it | price_mismatch:TNR-05 | - | - |
| 03 | Too many folders, split over two lines | quantity_mismatch:FLD-10 | - | - |
| 04 | One item swapped for another | unknown_item:SCK-2W, missing_item:EXT-4W | - | - |
| 05 | Wrong total; vendor adds 'Ltd' to its name | wrong_total | vendor_mismatch | - |
| 06 | Invoice 01 sent again in another layout | duplicate_invoice | - | - |
| 07 | Invoice from a different vendor | vendor_mismatch | - | - |
| 08 | Wrong PO number | po_mismatch | - | - |
| 09 | Correct invoice with VAT added | - | wrong_total | - |
| 10 | Same figures billed in US dollars | - | - | currency_mismatch |
