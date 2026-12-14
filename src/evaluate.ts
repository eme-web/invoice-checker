// Runs every case through the real model and compares the flags with cases.json
import { readFile, writeFile } from "node:fs/promises";
import { compare, invoiceKey } from "./compare.js";
import { extract } from "./extract.js";
import { Invoice, PurchaseOrder } from "./schema.js";
import { flagKey, score } from "./score.js";

type Case = { id: string; about: string; expected: string[] };

const read = (file: string) => readFile(`data/eval/${file}`, "utf8");
const cases: Case[] = JSON.parse(await read("cases.json"));

const seen = new Set<string>(); // lets a later case be a duplicate of an earlier one
const totals = { correct: 0, falseFlags: 0, missed: 0, errors: 0 };
const rows: string[] = [];
const list = (keys: string[]) => keys.join(", ") || "-";

for (const { id, about, expected } of cases) {
  let actual: string[] = [];
  let note = "";
  try {
    const po = await extract(
      PurchaseOrder,
      "purchase_order",
      await read(`${id}-po.txt`),
    );
    const invoice = await extract(Invoice, "invoice", await read(`${id}-inv.txt`));
    actual = compare(po, invoice, seen).map(flagKey);
    seen.add(invoiceKey(invoice));
  } catch (error) {
    // One failed case is reported, and the rest still run
    totals.errors += 1;
    note = " (extraction failed)";
    console.error(`Case ${id}:`, error instanceof Error ? error.message : error);
  }

  const result = score(expected, actual);
  totals.correct += result.correct.length;
  totals.falseFlags += result.falseFlags.length;
  totals.missed += result.missed.length;

  const passed = !result.falseFlags.length && !result.missed.length && !note;
  console.log(`${passed ? "PASS" : "FAIL"} ${id} ${about}${note}`);
  rows.push(
    `| ${id} | ${about}${note} | ${list(result.correct)} | ${list(result.falseFlags)} | ${list(result.missed)} |`,
  );
}

const percent = (part: number, whole: number) =>
  whole ? `${Math.round((100 * part) / whole)}%` : "n/a";
const { correct, falseFlags, missed, errors } = totals;

const report = `# Evaluation results

Model: ${process.env.OPENAI_MODEL ?? "default"}. Date: ${new Date().toISOString().slice(0, 10)}. Cases: ${cases.length}.

- Correct flags: ${correct}
- False flags: ${falseFlags}
- Missed issues: ${missed}
- Failed extractions: ${errors}
- Precision (share of raised flags that were right): ${percent(correct, correct + falseFlags)}
- Recall (share of real issues that were found): ${percent(correct, correct + missed)}

| Case | What it tests | Correct | False flags | Missed |
|---|---|---|---|---|
${rows.join("\n")}
`;

await writeFile("data/eval/results.md", report);
console.log(`\n${report}`);
