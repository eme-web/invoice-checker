import { fileURLToPath } from "node:url";
import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import { basicAuth } from "./auth.js";
import { listFlags, saveDecision, saveInvoice, savePurchaseOrder } from "./db.js";
import { extract } from "./extract.js";
import { Invoice, PurchaseOrder } from "./schema.js";

const { REVIEWER_NAME, REVIEWER_PASSWORD } = process.env;
if (!REVIEWER_NAME || !REVIEWER_PASSWORD) {
  throw new Error("REVIEWER_NAME and REVIEWER_PASSWORD must be set");
}

const Upload = z.object({ text: z.string().trim().min(1).max(20_000) });
const Decision = z.object({ decision: z.enum(["approved", "rejected"]) });
const FlagId = z.coerce.number().int().positive().max(2_147_483_647);

const app = express();
app.use((_req, res, next) => {
  // Only run our own scripts, and don't let other sites frame the page
  res.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
  next();
});
app.use(basicAuth(REVIEWER_NAME, REVIEWER_PASSWORD)); // every route needs a login
app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));
app.use(express.json());

app.post("/purchase-orders", async (req, res) => {
  const body = Upload.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Send JSON with a non-empty text field" });
    return;
  }
  const po = await extract(PurchaseOrder, "purchase_order", body.data.text);
  const id = await savePurchaseOrder(po, body.data.text);
  res.status(201).json({ id, po });
});

app.post("/invoices", async (req, res) => {
  const body = Upload.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Send JSON with a non-empty text field" });
    return;
  }
  const invoice = await extract(Invoice, "invoice", body.data.text);
  const result = await saveInvoice(invoice, body.data.text);
  res.status(201).json({ ...result, invoice });
});

app.get("/flags", async (_req, res) => {
  res.json(await listFlags());
});

app.post("/flags/:id/decision", async (req, res) => {
  const id = FlagId.safeParse(req.params.id);
  const body = Decision.safeParse(req.body);
  if (!id.success || !body.success) {
    res.status(400).json({ error: "Send a decision: approved or rejected" });
    return;
  }
  // The reviewer comes from the login, never from the request body
  const outcome = await saveDecision(
    id.data,
    body.data.decision,
    res.locals.reviewer,
  );
  if (outcome === "no_flag") {
    res.status(404).json({ error: "No such flag" });
  } else if (outcome === "already_decided") {
    res.status(409).json({ error: "This flag already has a decision" });
  } else {
    res.status(201).json({ flagId: id.data, decision: body.data.decision });
  }
});

// Log the details on the server; send the caller nothing internal
const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error.type ? error.status : 500; // bad JSON or too large
  if (status === 500) console.error(error);
  res.status(status).json({ error: "Request failed" });
};
app.use(onError);

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
app.listen(port, host, () => console.log(`Listening on http://${host}:${port}`));
