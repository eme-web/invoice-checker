// Uploads the made-up evaluation documents to a running app, for demos
import { readFile } from "node:fs/promises";

const { DEPLOY_URL, DEPLOY_PASSWORD, REVIEWER_NAME, REVIEWER_PASSWORD, PORT } =
  process.env;
const base = DEPLOY_URL || `http://127.0.0.1:${PORT || 3000}`;
const login = `${REVIEWER_NAME}:${DEPLOY_PASSWORD || REVIEWER_PASSWORD}`;
const authorization = `Basic ${Buffer.from(login).toString("base64")}`;

async function upload(path: string, file: string) {
  const text = await readFile(`data/eval/${file}`, "utf8");
  const response = await fetch(new URL(path, base), {
    method: "POST",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
  console.log(response.status, file);
  if (!response.ok) throw new Error(`Upload failed for ${file}`);
}

for (let n = 1; n <= 10; n++) {
  const id = String(n).padStart(2, "0");
  await upload("/purchase-orders", `${id}-po.txt`); // the PO has to be first
  await upload("/invoices", `${id}-inv.txt`);
}
