import pg from "pg";
import { compare, invoiceKey } from "./compare.js";
import { Invoice, PurchaseOrder } from "./schema.js";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

export const pool = new pg.Pool({ connectionString: url });

// Values go in as $1, $2... and are never pasted into the SQL text,
// so text from a document cannot change the query.
async function insertDocument(
  db: pg.Pool | pg.PoolClient,
  kind: "purchase_order" | "invoice",
  docNumber: string,
  doc: PurchaseOrder,
  rawText: string,
): Promise<number> {
  const { rows } = await db.query(
    `insert into documents (kind, doc_number, po_number, vendor, raw_text, data)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [kind, docNumber, doc.poNumber, doc.vendor, rawText, doc],
  );
  return rows[0].id;
}

export function savePurchaseOrder(po: PurchaseOrder, rawText: string) {
  return insertDocument(pool, "purchase_order", po.poNumber, po, rawText);
}

export async function listFlags() {
  const { rows } = await pool.query(
    `select f.id, f.type, f.sku, f.basis,
            i.doc_number as "invoiceNumber", i.po_number as "poNumber", i.vendor,
            d.decision, d.reviewer, d.decided_at as "decidedAt"
     from flags f
     join documents i on i.id = f.invoice_id
     left join decisions d on d.flag_id = f.id
     order by f.id desc`,
  );
  return rows;
}

// "approved" means the flag is right; "rejected" means it is a false flag
export async function saveDecision(
  flagId: number,
  decision: "approved" | "rejected",
  reviewer: string,
): Promise<"saved" | "already_decided" | "no_flag"> {
  try {
    const result = await pool.query(
      `insert into decisions (flag_id, decision, reviewer)
       values ($1, $2, $3) on conflict (flag_id) do nothing`,
      [flagId, decision, reviewer],
    );
    return result.rowCount ? "saved" : "already_decided";
  } catch (error) {
    // 23503 is Postgres for "the row you point to does not exist"
    if ((error as { code?: string }).code === "23503") return "no_flag";
    throw error;
  }
}

// The invoice and its flags are saved together, or not at all
export async function saveInvoice(invoice: Invoice, rawText: string) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    // Two copies arriving at once must not both pass the duplicate check
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [
      invoiceKey(invoice),
    ]);

    const earlier = await client.query(
      `select 1 from documents
       where kind = 'invoice'
         and lower(trim(vendor)) = lower(trim($1))
         and lower(trim(doc_number)) = lower(trim($2))
       limit 1`,
      [invoice.vendor, invoice.invoiceNumber],
    );
    const seen = new Set(earlier.rows.length ? [invoiceKey(invoice)] : []);

    const found = await client.query(
      `select id, data from documents
       where kind = 'purchase_order'
         and lower(trim(po_number)) = lower(trim($1))
       order by id desc limit 1`,
      [invoice.poNumber],
    );
    const row = found.rows[0];
    const po = row ? PurchaseOrder.parse(row.data) : undefined;

    const flags = compare(po, invoice, seen);
    const invoiceId = await insertDocument(
      client,
      "invoice",
      invoice.invoiceNumber,
      invoice,
      rawText,
    );
    for (const flag of flags) {
      await client.query(
        `insert into flags (invoice_id, po_id, type, sku, basis)
         values ($1, $2, $3, $4, $5)`,
        [invoiceId, row?.id ?? null, flag.type, flag.sku ?? null, flag.basis],
      );
    }

    await client.query("commit");
    return { invoiceId, flags };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
