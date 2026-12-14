import { test } from "node:test";
import assert from "node:assert/strict";
import { compare, invoiceKey } from "./compare.js";

const po = {
  poNumber: "PO-001",
  vendor: "Acme Supplies",
  lines: [
    { sku: "A4", description: "A4 paper", quantity: 10, unitPrice: 5000 },
  ],
  total: 50000,
};
const invoice = { ...po, invoiceNumber: "INV-001" };
const types = (flags: { type: string }[]) => flags.map((f) => f.type);

test("matching invoice has no flags", () => {
  assert.deepEqual(compare(po, invoice), []);
});

test("flags wrong quantity and price", () => {
  const bad = {
    ...invoice,
    lines: [{ ...po.lines[0]!, quantity: 12, unitPrice: 5500 }],
    total: 66000,
  };
  assert.deepEqual(types(compare(po, bad)), [
    "price_mismatch",
    "quantity_mismatch",
  ]);
});

test("flags wrong total", () => {
  assert.deepEqual(types(compare(po, { ...invoice, total: 55000 })), [
    "wrong_total",
  ]);
});

test("flags duplicate invoice", () => {
  const seen = new Set([invoiceKey(invoice)]);
  assert.deepEqual(types(compare(po, invoice, seen)), ["duplicate_invoice"]);
});

test("flags an invoice whose PO is not on file", () => {
  assert.deepEqual(types(compare(undefined, invoice)), ["po_mismatch"]);
});
