// NUR FÜR LOKALE TESTS. Eine kleine PostgREST-Nachbildung über einer echten Postgres-Instanz im Speicher (PGlite).
// Schema: Abbild der Produktion (tools/schema/produktion.sql) plus die Migrationen aus docs/. So prüfen Abläufe echte Regeln
// (Eindeutigkeit, Prüfregeln, Funktionen), ohne die echte Datenbank zu berühren. Start: node tools/pgrest.mjs  (Port 4020)
// Testkonten: Gerätetoken "a"×64 (Nutzer A), "b"×64 (B), "c"×64 (C) sind freigegeben ohne Adminrechte. Jedes andere gültige Token
// wird wie beim bisherigen Testersatz als freigegebener Host angelegt (Gerät 00000000-0000-4000-8000-000000000001, Name "Tester").
import http from "node:http";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const here = new URL(".", import.meta.url);
// Zahlen wie PostgREST als JSON-Zahlen (numeric und bigint), nicht als Text.
const db = new PGlite({ parsers: { 1700: (v) => Number(v), 20: (v) => Number(v) } });
const strip = (s) => s.replaceAll("public.", "");
await db.exec(readFileSync(new URL("schema/produktion.sql", here), "utf8"));
for (const f of ["V62_DATENBANK.sql", "V7_SOCIAL_DATENBANK.sql"]) await db.exec(strip(readFileSync(new URL(`../docs/${f}`, here), "utf8")));
const sha = (t) => createHash("sha256").update(t).digest("hex");
const HOST = "00000000-0000-4000-8000-000000000001";
await db.query(`insert into devices (id, name, token_hash, status, is_admin) values ($1, 'Testgerät', 'host', 'freigegeben', true) on conflict do nothing`, [HOST]);
await db.query(`insert into profiles (device_id, nick) values ($1, 'Tester') on conflict do nothing`, [HOST]);
const ACC = { a: "00000000-0000-4000-8000-00000000000a", b: "00000000-0000-4000-8000-00000000000b", c: "00000000-0000-4000-8000-00000000000c" };
for (const [k, id] of Object.entries(ACC)) await db.query(`insert into devices (id, name, token_hash, status, is_admin) values ($1, $2, $3, 'freigegeben', false) on conflict do nothing`, [id, `Konto ${k.toUpperCase()}`, sha(k.repeat(64))]);
// Erfundene, ausgewertete Vorhersagen für die Modellgüte (wie im bisherigen Testersatz, fester Zufall). Keine echten Spiele.
{
  let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const lgs = ["ger.1", "eng.1", "esp.1", "ger.2", "uefa.champions", "nhl", "nba"], rows = [];
  for (let i = 0; i < 140; i++) {
    const lg = lgs[i % lgs.length], h = 0.25 + rnd() * 0.45, d = lg === "nba" ? 0 : Math.min(0.32, (1 - h) * (0.25 + rnd() * 0.3)), a = 1 - h - d, x = rnd();
    const won = x < h ? "Heimsieg" : x < h + d ? "Unentschieden" : "Auswärtssieg", kickoff = new Date(Date.UTC(2026, 10, 1 + Math.floor(i / 3), 19)).toISOString();
    for (const [sel, p] of [["Heimsieg", h], ["Unentschieden", d], ["Auswärtssieg", a]]) if (p > 0) rows.push([`test:${i}`, lg, sel, Math.round(p * 1000) / 1000, sel === won ? "gewonnen" : "verloren", kickoff]);
  }
  for (const r of rows) await db.query(`insert into predictions (fixture_id, league, home, away, kickoff, market, selection, odds, model_prob, status, source) values ($1,$2,'Heim','Gast',$6,'Ergebnis',$3,round(1/$4::numeric, 3),$4,$5,'modell') on conflict do nothing`, r);
}

const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error(`Name ${s}`); return `"${s}"`; };
function cond(col, raw, params) {
  const [op, ...rest] = raw.split("."), val = rest.join(".");
  const c = ident(col), p = (v) => { params.push(v); return `$${params.length}`; };
  switch (op) {
    case "eq": return val === "true" || val === "false" ? `${c} = ${val}` : `${c} = ${p(val)}`;
    case "neq": return val === "true" || val === "false" ? `${c} <> ${val}` : `${c} <> ${p(val)}`;
    case "gt": return `${c} > ${p(val)}`; case "gte": return `${c} >= ${p(val)}`;
    case "lt": return `${c} < ${p(val)}`; case "lte": return `${c} <= ${p(val)}`;
    case "like": return `${c}::text like ${p(val.replaceAll("*", "%"))}`;
    case "ilike": return `${c}::text ilike ${p(val.replaceAll("*", "%"))}`;
    case "is": return `${c} is ${val === "null" ? "null" : val === "true" ? "true" : "false"}`;
    case "in": { const items = val.replace(/^\(|\)$/g, "").match(/"[^"]*"|[^,]+/g) ?? []; if (!items.length) return "false"; return `${c}::text in (${items.map((x) => p(x.replace(/^"|"$/g, ""))).join(",")})`; }
    case "cs": return `${c} @> ${p(val.replace(/^\{|\}$/g, "").split(",").length ? `{${val.replace(/^\{|\}$/g, "")}}` : "{}")}`;
    case "not": { const inner = cond(col, val, params); return `not (${inner})`; }
    default: throw new Error(`Operator ${op}`);
  }
}
// Logische Gruppen wie PostgREST: or=(a.eq.1,and(b.eq.2,c.is.null)) beliebig geschachtelt.
function splitTop(s) { const out = []; let depth = 0, cur = ""; for (const ch of s) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch; } if (cur) out.push(cur); return out; }
function group(kind, inner, params) {
  const parts = splitTop(inner).map((x) => {
    const m = /^(and|or)\((.*)\)$/.exec(x);
    if (m) return group(m[1], m[2], params);
    const i = x.indexOf("."); return cond(x.slice(0, i), x.slice(i + 1), params);
  });
  return `(${parts.join(kind === "and" ? " and " : " or ")})`;
}
const orCond = (raw, params) => group("or", raw.replace(/^\(|\)$/g, ""), params);
function where(q, params) {
  const out = [];
  for (const [k, v] of q) {
    if (["select", "order", "limit", "offset", "on_conflict"].includes(k)) continue;
    if (k === "or") out.push(orCond(v, params)); else if (k === "and") out.push(group("and", v.replace(/^\(|\)$/g, ""), params)); else out.push(cond(k, v, params));
  }
  return out.length ? ` where ${out.join(" and ")}` : "";
}
const orderBy = (o) => (o ? ` order by ${o.split(",").map((x) => { const [c, dir, nulls] = x.split("."); return `${ident(c)} ${dir === "desc" ? "desc" : "asc"}${nulls === "nullslast" ? " nulls last" : nulls === "nullsfirst" ? " nulls first" : ""}`; }).join(", ")}` : "");
const cols = (s) => (!s || s === "*" ? "*" : s.split(",").map(ident).join(", "));
const status = (e) => { const c = e?.code; return c === "23505" ? 409 : c === "23503" ? 409 : c === "23514" || c === "23502" || c === "22P02" || c === "22001" ? 400 : c === "P0001" ? 400 : 400; };
const writes = [];

http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", async () => {
    res.setHeader("content-type", "application/json");
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/__writes") return res.end(JSON.stringify(writes));
    if (url.pathname === "/__sql" && req.method === "POST") { try { const r = await db.query(JSON.parse(body).q); return res.end(JSON.stringify(r.rows)); } catch (e) { res.statusCode = 400; return res.end(JSON.stringify({ message: String(e.message) })); } }
    const path = url.pathname.replace("/rest/v1/", ""), q = url.searchParams, prefer = req.headers.prefer ?? "", params = [];
    try {
      if (path.startsWith("rpc/")) {
        const fn = ident(path.slice(4)), args = body ? JSON.parse(body) : {}, names = Object.keys(args);
        const r = await db.query(`select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as r`, names.map((n) => args[n]));
        writes.push(`RPC ${path.slice(4)}`);
        return res.end(JSON.stringify(r.rows[0]?.r ?? null));
      }
      const table = ident(path);
      if (req.method === "GET") {
        // Wie der bisherige Testersatz: Jedes unbekannte gültige Gerätetoken ist der freigegebene Host.
        if (path === "devices" && q.get("token_hash")?.startsWith("eq.")) {
          const h = q.get("token_hash").slice(3), r = await db.query(`select id, name, status, is_admin, valid_until from devices where token_hash = $1`, [h]);
          if (r.rows.length) return res.end(JSON.stringify(r.rows));
          return res.end(JSON.stringify((await db.query(`select id, name, status, is_admin, valid_until from devices where id = $1`, [HOST])).rows));
        }
        const lim = q.get("limit") ? ` limit ${Math.min(10000, Number(q.get("limit")) | 0)}` : "", off = q.get("offset") ? ` offset ${Number(q.get("offset")) | 0}` : "";
        const r = await db.query(`select ${cols(q.get("select"))} from ${table}${where(q, params)}${orderBy(q.get("order"))}${lim}${off}`, params);
        return res.end(JSON.stringify(r.rows));
      }
      writes.push(`${req.method} ${path}`);
      const ret = prefer.includes("return=representation");
      if (req.method === "POST") {
        const rows = [].concat(body ? JSON.parse(body) : []);
        if (!rows.length) { res.statusCode = 201; return res.end(ret ? "[]" : ""); }
        const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))], conflict = q.get("on_conflict");
        const values = rows.map((r) => `(${keys.map((k) => { params.push(r[k] === undefined ? null : Array.isArray(r[k]) ? r[k] : typeof r[k] === "object" && r[k] !== null ? JSON.stringify(r[k]) : r[k]); return `$${params.length}`; }).join(",")})`).join(",");
        let sql = `insert into ${table} (${keys.map(ident).join(",")}) values ${values}`;
        if (prefer.includes("resolution=ignore-duplicates")) sql += conflict ? ` on conflict (${conflict.split(",").map(ident).join(",")}) do nothing` : " on conflict do nothing";
        else if (prefer.includes("resolution=merge-duplicates") && conflict) sql += ` on conflict (${conflict.split(",").map(ident).join(",")}) do update set ${keys.filter((k) => !conflict.split(",").includes(k)).map((k) => `${ident(k)} = excluded.${ident(k)}`).join(", ") || `${ident(keys[0])} = excluded.${ident(keys[0])}`}`;
        const r = await db.query(sql + (ret ? " returning *" : ""), params);
        res.statusCode = 201; return res.end(ret ? JSON.stringify(r.rows) : "");
      }
      if (req.method === "PATCH") {
        const set = body ? JSON.parse(body) : {}, keys = Object.keys(set);
        const assign = keys.map((k) => { params.push(set[k] !== null && typeof set[k] === "object" && !Array.isArray(set[k]) ? JSON.stringify(set[k]) : set[k]); return `${ident(k)} = $${params.length}`; }).join(", ");
        const r = await db.query(`update ${table} set ${assign}${where(q, params)}${ret ? " returning *" : ""}`, params);
        res.statusCode = ret ? 200 : 204; return res.end(ret ? JSON.stringify(r.rows) : "");
      }
      if (req.method === "DELETE") {
        const r = await db.query(`delete from ${table}${where(q, params)}${ret ? " returning *" : ""}`, params);
        res.statusCode = ret ? 200 : 204; return res.end(ret ? JSON.stringify(r.rows) : "");
      }
      res.statusCode = 405; res.end("{}");
    } catch (e) { console.error(`${req.method} ${req.url} -> ${e?.code ?? ""} ${String(e?.message ?? e).slice(0, 200)}`); res.statusCode = status(e); res.end(JSON.stringify({ code: e?.code ?? "PGRST", message: String(e?.message ?? e).slice(0, 300) })); }
  });
}).listen(Number(process.env.PGREST_PORT ?? 4020), () => console.log(`pgrest auf ${process.env.PGREST_PORT ?? 4020}`));
