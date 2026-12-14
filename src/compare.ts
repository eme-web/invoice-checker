import type { Invoice, PurchaseOrder } from "./schema.js";

export type Flag = {
  type:
    | "duplicate_invoice"
    | "po_mismatch"
    | "vendor_mismatch"
    | "unknown_item"
    | "price_mismatch"
    | "quantity_mismatch"
    | "missing_item"
    | "wrong_total";
  sku?: string;
  basis: string;
};

const clean = (s: string) => s.trim().toLowerCase();
const kobo = (n: number) => Math.round(n * 100);
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export const invoiceKey = (i: Invoice) =>
  `${clean(i.vendor)}|${clean(i.invoiceNumber)}`;

export function compare(
  po: PurchaseOrder | undefined,
  invoice: Invoice,
  seen: Set<string> = new Set(),
): Flag[] {
  const flags: Flag[] = [];

  if (seen.has(invoiceKey(invoice))) {
    flags.push({
      type: "duplicate_invoice",
      basis: `Invoice ${invoice.invoiceNumber} from ${invoice.vendor} was already received`,
    });
  }
  if (!po) {
    flags.push({
      type: "po_mismatch",
      basis: `No purchase order ${invoice.poNumber} is on file`,
    });
    return flags;
  }
  if (clean(po.poNumber) !== clean(invoice.poNumber)) {
    flags.push({
      type: "po_mismatch",
      basis: `Invoice quotes ${invoice.poNumber}; checked against ${po.poNumber}`,
    });
    return flags;
  }
  if (clean(po.vendor) !== clean(invoice.vendor)) {
    flags.push({
      type: "vendor_mismatch",
      basis: `PO vendor is ${po.vendor}; invoice vendor is ${invoice.vendor}`,
    });
  }

  // Add up quantities per SKU, so an item split over two lines is still caught
  const billed = new Map<string, number>();
  for (const line of invoice.lines) {
    const sku = clean(line.sku);
    billed.set(sku, (billed.get(sku) ?? 0) + line.quantity);

    const ordered = po.lines.find((l) => clean(l.sku) === sku);
    if (!ordered) {
      flags.push({
        type: "unknown_item",
        sku: line.sku,
        basis: `${line.description} is on the invoice but not on the PO`,
      });
    } else if (kobo(ordered.unitPrice) !== kobo(line.unitPrice)) {
      flags.push({
        type: "price_mismatch",
        sku: line.sku,
        basis: `PO price is ${naira(ordered.unitPrice)}; invoice price is ${naira(line.unitPrice)}`,
      });
    }
  }

  for (const line of po.lines) {
    const quantity = billed.get(clean(line.sku));
    if (quantity === undefined) {
      flags.push({
        type: "missing_item",
        sku: line.sku,
        basis: `${line.description} is on the PO but not on the invoice`,
      });
    } else if (quantity !== line.quantity) {
      flags.push({
        type: "quantity_mismatch",
        sku: line.sku,
        basis: `PO says ${line.quantity} units; invoice says ${quantity}`,
      });
    }
  }

  const sum = Math.round(
    invoice.lines.reduce((t, l) => t + kobo(l.unitPrice) * l.quantity, 0),
  );
  if (sum !== kobo(invoice.total)) {
    flags.push({
      type: "wrong_total",
      basis: `Lines add up to ${naira(sum / 100)}; invoice total says ${naira(invoice.total)}`,
    });
  }

  return flags;
}
