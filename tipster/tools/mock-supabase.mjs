// NUR FÜR LOKALE TESTS. Ersetzt die Datenbank durch einen Speicher im Arbeitsspeicher: Jedes Gerät gilt als freigegeben (Host),
// Tipps und Erinnerungen werden nur hier gehalten. So lassen sich Abläufe mit Testkonto prüfen, ohne echte Daten zu berühren.
// Start: node tools/mock-supabase.mjs   App: SUPABASE_URL=http://localhost:4020 SUPABASE_SECRET_KEY=test
import http from "node:http";
const mem = { tips: [], reminders: [], writes: [] };
const eq = (q, k) => { const v = q.get(k); return v?.startsWith("eq.") ? decodeURIComponent(v.slice(3)) : undefined; };
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x"), table = url.pathname.replace("/rest/v1/", ""), q = url.searchParams;
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.method === "GET") {
      if (table === "devices") return res.end(JSON.stringify(q.get("token_hash") ? [{ id: "00000000-0000-4000-8000-000000000001", name: "Testgerät", status: "freigegeben", is_admin: process.env.MOCK_ADMIN !== "0", valid_until: null }] : []));
      if (table === "profiles") return res.end(JSON.stringify([{ nick: "Tester", device_id: "00000000-0000-4000-8000-000000000001" }]));
      if (table === "tips") { const f = eq(q, "fixture_id"); return res.end(JSON.stringify(mem.tips.filter((t) => !f || t.fixture_id === f))); }
      if (table === "reminders") { const f = eq(q, "fixture_id"); return res.end(JSON.stringify(mem.reminders.filter((t) => !f || t.fixture_id === f))); }
      return res.end("[]");
    }
    mem.writes.push(`${req.method} ${table}`);
    try {
      const row = body ? JSON.parse(body) : null;
      if (req.method === "POST" && row && (table.startsWith("tips") || table.startsWith("reminders"))) { const key = table.startsWith("tips") ? "tips" : "reminders"; mem[key] = [...mem[key].filter((t) => t.fixture_id !== row.fixture_id), row]; }
      if (req.method === "DELETE" && table === "reminders") mem.reminders = mem.reminders.filter((t) => t.fixture_id !== eq(q, "fixture_id"));
    } catch { /* ungültiger Körper wird ignoriert */ }
    if (url.pathname === "/__writes") return res.end(JSON.stringify(mem.writes));
    res.statusCode = 201; res.end("");
  });
}).listen(4020, () => console.log("mock-supabase auf 4020"));
