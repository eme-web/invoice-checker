// Creates any missing tables. Safe to run on every start.
import { readFile } from "node:fs/promises";
import { pool } from "./db.js";

const schema = new URL("../db/schema.sql", import.meta.url);
await pool.query(await readFile(schema, "utf8"));
await pool.end();
console.log("Database tables are ready");
