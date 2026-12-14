import { readFile } from "node:fs/promises";
import { pool, saveInvoice, savePurchaseOrder } from "./db.js";
import { extract } from "./extract.js";
import { Invoice, PurchaseOrder } from "./schema.js";

const poText = await readFile("data/po-001.txt", "utf8");
const invoiceText = await readFile("data/inv-001.txt", "utf8");

const po = await extract(PurchaseOrder, "purchase_order", poText);
const invoice = await extract(Invoice, "invoice", invoiceText);

await savePurchaseOrder(po, poText);
console.log(await saveInvoice(invoice, invoiceText));
await pool.end();
