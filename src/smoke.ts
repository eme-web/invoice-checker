// Calls the running API the way a client would, using the made-up documents
import { readFile } from "node:fs/promises";

const base = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const login = `${process.env.REVIEWER_NAME}:${process.env.REVIEWER_PASSWORD}`;
const authorization = `Basic ${Buffer.from(login).toString("base64")}`;

async function call(path: string, body?: object) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { authorization, "content-type": "application/json" },
    ...(body && { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  console.log(response.status, path);
  return data;
}

const noLogin = await fetch(`${base}/flags`);
console.log(noLogin.status, "/flags without a login");

await call("/purchase-orders", {
  text: await readFile("data/po-001.txt", "utf8"),
});
const { flags } = await call("/invoices", {
  text: await readFile("data/inv-001.txt", "utf8"),
});
console.log(flags);

const [newest] = await call("/flags");
console.log(newest);
await call(`/flags/${newest.id}/decision`, { decision: "approved" });
await call(`/flags/${newest.id}/decision`, { decision: "rejected" });
