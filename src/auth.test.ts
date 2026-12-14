import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { basicAuth } from "./auth.js";

const header = (login: string) =>
  `Basic ${Buffer.from(login).toString("base64")}`;

test("only the right login gets through", async () => {
  const app = express();
  app.use(basicAuth("reviewer", "test-password"));
  app.get("/", (_req, res) => {
    res.send(res.locals.reviewer);
  });
  const server = app.listen(0); // any free port
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as { port: number };

  const status = async (authorization?: string) => {
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      headers: authorization ? { authorization } : {},
    });
    await response.text();
    return response.status;
  };

  try {
    assert.equal(await status(), 401);
    assert.equal(await status(header("reviewer:wrong")), 401);
    assert.equal(await status(header("reviewer:test-password")), 200);
  } finally {
    server.close();
  }
});
