import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

// Hashing gives both sides the same length, which timingSafeEqual needs
const hash = (s: string) => createHash("sha256").update(s).digest();

export function basicAuth(name: string, password: string): RequestHandler {
  const expected = hash(`${name}:${password}`);

  return (req, res, next) => {
    const [scheme, encoded = ""] = (req.headers.authorization ?? "").split(" ");
    const given = Buffer.from(encoded, "base64").toString("utf8");

    // Takes the same time for a near miss as for a wild guess
    if (scheme === "Basic" && timingSafeEqual(hash(given), expected)) {
      res.locals.reviewer = name;
      next();
      return;
    }
    res
      .status(401)
      .set("WWW-Authenticate", 'Basic realm="invoice-checker"')
      .json({ error: "Login required" });
  };
}
