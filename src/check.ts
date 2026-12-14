import { PurchaseOrder } from "./schema.js";

const sample = {
  poNumber: "PO-001",
  vendor: "Acme Supplies",
  lines: [
    { sku: "A4", description: "A4 paper", quantity: "ten", unitPrice: 5000 },
  ],
  total: 50000,
};

console.log(PurchaseOrder.parse(sample));
