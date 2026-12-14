import { readFile } from "node:fs/promises";
import { compare } from "./compare.js";
import { extract } from "./extract.js";
import { Invoice, PurchaseOrder } from "./schema.js";

const po = await extract(
  PurchaseOrder,
  "purchase_order",
  await readFile("data/po-001.txt", "utf8"),
);
const invoice = await extract(
  Invoice,
  "invoice",
  await readFile("data/inv-001.txt", "utf8"),
);

console.log({ po, invoice });
console.log(compare(po, invoice));
