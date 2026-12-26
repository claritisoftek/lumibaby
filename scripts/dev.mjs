// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from "./build.mjs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { handle } from "../server.js";
export function database(file) {
  const db = new DatabaseSync(file);
  if (!db.prepare("select name from sqlite_master where name='content'").get())
    db.exec(readFileSync("drizzle/0000_shop.sql", "utf8"));
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      return {
        bind(...a) {
          args = a;
          return this;
        },
        first() {
          return stmt.get(...args);
        },
        all() {
          return { results: stmt.all(...args) };
        },
        run() {
          return { meta: stmt.run(...args) };
        },
      };
    },
  };
}
if (process.argv[1].endsWith("dev.mjs")) {
  await render();
  mkdirSync(".local", { recursive: true });
  const env = {
    DB: database(".local/data.sqlite"),
    ADMIN_EMAIL: "owner@localhost",
    BUCKET: {
      put(id, bytes, { httpMetadata }) {
        writeFileSync(".local/" + id, Buffer.from(bytes));
        writeFileSync(".local/" + id + ".type", httpMetadata.contentType);
      },
      get(id) {
        return (
          /^[a-f0-9-]{36}$/.test(id) &&
          existsSync(".local/" + id) && {
            body: readFileSync(".local/" + id),
            httpMetadata: {
              contentType: readFileSync(".local/" + id + ".type", "utf8"),
            },
          }
        );
      },
    },
  };
  function asset(path) {
    if (!/^\/[\w./-]+$/.test(path) || path.includes(".."))
      return new Response("Missing", { status: 404 });
    try {
      return new Response(
        readFileSync((path === "/motion.js" ? "dist" : "public") + path),
        {
          headers: {
            "content-type": {
              html: "text/html; charset=utf-8",
              css: "text/css",
              js: "text/javascript; charset=utf-8",
              webp: "image/webp",
              woff2: "font/woff2",
              svg: "image/svg+xml",
            }[path.split(".").pop()],
          },
        },
      );
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }
  createServer(async (req, res) => {
    const a = [];
    for await (const b of req) a.push(b);
    const headers = new Headers(req.headers);
    headers.delete("oai-authenticated-user-email");
    if (
      !process.env.LOCAL_ADMIN_PASSWORD ||
      headers.get("authorization") ===
        "Basic " +
          Buffer.from("admin:" + process.env.LOCAL_ADMIN_PASSWORD).toString(
            "base64",
          )
    )
      headers.set("oai-authenticated-user-email", env.ADMIN_EMAIL);
    if (
      req.url.startsWith("/admin") &&
      !headers.has("oai-authenticated-user-email")
    ) {
      res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Boutique"' });
      res.end();
      return;
    }
    const origin = "http://" + headers.get("host");
    const r = await handle(
      new Request(origin + req.url, {
        method: req.method,
        headers,
        body: a.length ? Buffer.concat(a) : undefined,
      }),
      env,
      asset,
    );
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  }).listen(
    Number(
      process.argv.includes("--port")
        ? process.argv[process.argv.indexOf("--port") + 1]
        : process.env.PORT || 5173,
    ),
    process.env.HOST || "127.0.0.1",
  );
}
