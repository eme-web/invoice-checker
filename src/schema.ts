import { z } from "zod";

export const LineItem = z.object({
  sku: z.string(),
  description: z.string(),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

export const PurchaseOrder = z.object({
  poNumber: z.string(),
  vendor: z.string(),
  lines: z.array(LineItem),
  total: z.number(),
});

export const Invoice = PurchaseOrder.extend({
  invoiceNumber: z.string(),
});

export type PurchaseOrder = z.infer<typeof PurchaseOrder>;
export type Invoice = z.infer<typeof Invoice>;
