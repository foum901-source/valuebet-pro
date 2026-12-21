// Pflichtabläufe V7.1/V7.2 auf API-Ebene mit drei getrennten Testkonten (A, B, C) gegen die lokale App (3101) und die Test-Datenbank.
// Start: node tools/e2e/social-api.mjs   Ausgabe: OK/FEHL je Schritt, Exit-Code 1 bei einem Fehler. Nichts erreicht echte Dienste.
const BASE = process.env.BASE ?? "http://localhost:3101", DB = process.env.DB ?? "http://localhost:4020";
const tok = { A: "a".repeat(64), B: "b".repeat(64), C: "c".repeat(64), H: "ab".repeat(32) };
let fails = 0, oks = 0;
const ok = (name, cond, detail = "") => { if (cond) oks++; else fails++; console.log(`${cond ? "OK  " : "FEHL"} ${name}${detail ? ` · ${detail}` : ""}`); };
async function call(who, path, method = "GET", body) {
  const r = await fetch(BASE + path, { method, headers: { cookie: `tp_dev=${tok[who]}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
  let j = null; try { j = await r.json(); } catch { /* leer */ }
  return { status: r.status, j };
}
const sql = async (q) => (await fetch(`${DB}/__sql`, { method: "POST", body: JSON.stringify({ q }) })).json();
const stamp = Date.now().toString(36).slice(-4);
const nick = { A: `Anna${stamp}`, B: `Ben${stamp}`, C: `Cleo${stamp}` };

// Profile anlegen
for (const k of ["A", "B", "C"]) { const r = await call(k, "/api/profil", "POST", { nick: nick[k] }); ok(`Profil ${k} angelegt`, r.status === 200, `${r.status} ${r.j?.text ?? ""}`); }

// 1) A schreibt einen Beitrag, B kommentiert, C liked den Kommentar, A antwortet, B wird benachrichtigt
const post = await call("A", "/api/beitraege", "POST", { kind: "text", body: `Was für ein Derby heute! Test ${stamp}` });
ok("A veröffentlicht einen Beitrag", post.status === 200 && !!post.j?.id, `${post.status} ${post.j?.text ?? ""}`);
const pid = post.j?.id;
const seenByB = await call("B", `/api/beitraege?id=${pid}`);
ok("B sieht den Beitrag", seenByB.status === 200 && seenByB.j?.posts?.[0]?.id === pid);
const feedB = await call("B", "/api/beitraege?tab=fuerdich");
ok("Beitrag steht im Feed von B (Für dich)", feedB.j?.posts?.some((p) => p.id === pid), `${feedB.j?.posts?.length ?? 0} Beiträge`);
const cB = await call("B", "/api/kommentar", "POST", { p: pid, body: `Stark geschrieben, @${nick.A}` });
ok("B kommentiert den Beitrag", cB.status === 200 && !!cB.j?.id, `${cB.status} ${cB.j?.text ?? ""}`);
const likeC = await call("C", "/api/kommentar", "POST", { a: "react", id: cB.j?.id, emoji: "like" });
ok("C markiert den Kommentar mit Gefällt mir", likeC.status === 200, `${likeC.status} ${likeC.j?.text ?? ""}`);
const replyA = await call("A", "/api/kommentar", "POST", { p: pid, parent: cB.j?.id, body: "Danke dir, Ben!" });
ok("A antwortet auf den Kommentar", replyA.status === 200, `${replyA.status} ${replyA.j?.text ?? ""}`);
const notB = await call("B", "/api/aktivitaet");
ok("B erhält eine Benachrichtigung über die Antwort", notB.j?.items?.some((n) => n.kind === "reply" && n.von === nick.A), JSON.stringify(notB.j?.items?.map((n) => n.kind)));
const notA = await call("A", "/api/aktivitaet");
// Kommentar mit Erwähnung am eigenen Beitrag: genau eine Meldung (keine doppelte für Kommentar und Erwähnung)
ok("A erhält genau eine Meldung für Kommentar mit Erwähnung", notA.j?.items?.filter((n) => n.von === nick.B && (n.kind === "reply" || n.kind === "mention")).length === 1, JSON.stringify(notA.j?.items?.map((n) => n.kind)));
const notBc = await call("B", "/api/aktivitaet");
ok("B erhält eine Benachrichtigung über das Gefällt mir von C", notBc.j?.items?.some((n) => n.kind === "reaction" && n.von === nick.C));
const thread = await call("C", `/api/kommentar?p=${pid}&sort=beliebt`);
const ben = thread.j?.comments?.find((c) => c.id === cB.j?.id);
ok("Kommentar zeigt 1 Gefällt mir und die Antwort darunter", ben?.r?.like === 1 && thread.j?.comments?.some((c) => c.parent === cB.j?.id), JSON.stringify(ben?.r));
// Doppelte Gefällt-mir zählen einmal
await call("C", "/api/kommentar", "POST", { a: "react", id: cB.j?.id, emoji: "like" });
const t2 = await call("C", `/api/kommentar?p=${pid}`);
ok("Zweimal Gefällt mir zählt einmal", t2.j?.comments?.find((c) => c.id === cB.j?.id)?.r?.like === 1);
// Bündeln: noch eine Reaktion auf denselben Beitrag erzeugt keine zweite ungelesene Meldung
await call("B", "/api/beitraege", "POST", { a: "react", id: pid, emoji: "fire" });
await call("C", "/api/beitraege", "POST", { a: "react", id: pid, emoji: "like" });
const nA2 = await call("A", "/api/aktivitaet");
const reacts = nA2.j?.items?.filter((n) => n.kind === "reaction" && n.ziel?.id === pid && !n.gelesen) ?? [];
ok("Reaktionen auf denselben Beitrag werden gebündelt", reacts.length === 1 && reacts[0].anzahl === 2, JSON.stringify(reacts));

// 2) A gründet eine private Gruppe, B fragt an, A bestätigt, C sieht nichts Privates
const g = await call("A", "/api/gruppen", "POST", { a: "create", name: `Derby Runde ${stamp}`, visibility: "private", description: "Unsere private Tipprunde" });
ok("A gründet eine private Gruppe (ohne Betreiberfreigabe)", g.status === 200 && !!g.j?.slug, `${g.status} ${g.j?.text ?? ""}`);
const slug = g.j?.slug;
const reqB = await call("B", "/api/gruppen", "POST", { a: "join", slug });
ok("B stellt eine Beitrittsanfrage", reqB.j?.status === "requested", JSON.stringify(reqB.j));
const nAreq = await call("A", "/api/aktivitaet");
ok("A wird über die Anfrage benachrichtigt", nAreq.j?.items?.some((n) => n.kind === "group_request"));
const preB = await call("B", `/api/beitraege?gruppe=${slug}`);
ok("B sieht vor der Bestätigung keine Gruppeninhalte", preB.status === 404);
const appr = await call("A", "/api/gruppen", "POST", { a: "approve", slug, nick: nick.B });
ok("A bestätigt den Beitritt", appr.status === 200, `${appr.status} ${appr.j?.text ?? ""}`);
const gpB = await call("B", "/api/beitraege", "POST", { kind: "text", body: `Mein Tipp für Samstag: Heimsieg ${stamp}`, gruppe: slug });
ok("B schreibt einen Gruppenbeitrag", gpB.status === 200, `${gpB.status} ${gpB.j?.text ?? ""}`);
const reactA = await call("A", "/api/beitraege", "POST", { a: "react", id: gpB.j?.id, emoji: "clap" });
ok("A reagiert auf den Gruppenbeitrag", reactA.status === 200);
const cSee = await call("C", `/api/beitraege?gruppe=${slug}`), cOne = await call("C", `/api/beitraege?id=${gpB.j?.id}`), cDetail = await call("C", `/api/gruppen?slug=${slug}`);
ok("C darf private Inhalte nicht sehen (Liste, Einzelbeitrag, Mitglieder)", cSee.status === 404 && cOne.status === 404 && cDetail.j?.sichtbar === false && !cDetail.j?.liste, `${cSee.status}/${cOne.status}/${cDetail.j?.sichtbar}`);
const cFeed = await call("C", "/api/beitraege?tab=fuerdich");
ok("Privater Gruppenbeitrag taucht im Feed von C nicht auf", !cFeed.j?.posts?.some((p) => p.id === gpB.j?.id));
const cComment = await call("C", "/api/kommentar", "POST", { p: gpB.j?.id, body: "Darf ich das?" });
ok("C kann privat nicht kommentieren", cComment.status === 404);
const leave = await call("B", "/api/gruppen", "POST", { a: "leave", slug });
ok("B verlässt die Gruppe", leave.status === 200);
const afterB = await call("B", `/api/beitraege?gruppe=${slug}`), afterOne = await call("B", `/api/beitraege?id=${gpB.j?.id}`);
ok("B verliert den Zugriff (auch auf den eigenen Gruppenbeitrag)", afterB.status === 404 && afterOne.status === 404);

// 3) Blockieren: B blockiert C, dann sieht B die Kommentare von C nicht und C kann B nicht benachrichtigen
const cc = await call("C", "/api/kommentar", "POST", { p: pid, body: `Ich sehe das anders ${stamp}` });
await call("B", "/api/social", "POST", { a: "block", nick: nick.C });
const thB = await call("B", `/api/kommentar?p=${pid}`);
ok("Blockierte Kommentare sind für B unsichtbar", !thB.j?.comments?.some((c) => c.id === cc.j?.id));
const fol = await call("C", "/api/social", "POST", { a: "follow", nick: nick.B });
ok("C kann B nach Blockierung nicht folgen", fol.status === 404);
await call("B", "/api/social", "POST", { a: "unblock", nick: nick.C });

// 4) Folgen und Freundschaft
const f1 = await call("C", "/api/social", "POST", { a: "follow", nick: nick.A });
const fr = await call("C", "/api/social", "POST", { a: "friend", nick: nick.A });
const acc = await call("A", "/api/social", "POST", { a: "accept", nick: nick.C });
const prof = await call("C", `/api/profil?nick=${nick.A}`);
ok("Folgen und Freundschaft gespeichert", f1.status === 200 && fr.status === 200 && acc.j?.freund === true && prof.j?.beziehung?.folge === true && prof.j?.beziehung?.freund === true, JSON.stringify(prof.j?.beziehung));
// Privates Profil: B (nicht befreundet) sieht keine Beiträge von A, C (befreundet) schon
await call("A", "/api/profil", "POST", { is_private: true });
const pb = await call("B", `/api/beitraege?profil=${nick.A}`), pc = await call("C", `/api/beitraege?profil=${nick.A}`);
ok("Privates Profil: nur Freunde sehen Beiträge", pb.j?.privat === true && pc.j?.posts?.length > 0, `B privat=${pb.j?.privat}, C ${pc.j?.posts?.length}`);
await call("A", "/api/profil", "POST", { is_private: false });

// 5) Bearbeiten und Löschen, Rechte
const editB = await call("B", "/api/beitraege", "PATCH", { id: pid, body: "fremd" });
ok("Fremden Beitrag bearbeiten verboten", editB.status === 403);
const editA = await call("A", "/api/beitraege", "PATCH", { id: pid, body: `Was für ein Derby heute! (ergänzt) ${stamp}` });
ok("Eigenen Beitrag bearbeiten", editA.status === 200);
const delC = await call("C", `/api/beitraege?id=${pid}`, "DELETE");
ok("Fremden Beitrag löschen verboten", delC.status === 403);

// 6) Umfrage und Melden
const poll = await call("A", "/api/beitraege", "POST", { kind: "umfrage", body: `Wer wird Meister? ${stamp}`, optionen: ["Bayern", "Leverkusen", "Dortmund"] });
const pollId = (await call("B", `/api/beitraege?id=${poll.j?.id}`)).j?.posts?.[0]?.poll?.id;
const v1 = await call("B", "/api/umfrage", "POST", { poll: pollId, option: 1 }), v2 = await call("C", "/api/umfrage", "POST", { poll: pollId, option: 1 });
const res = (await call("A", `/api/beitraege?id=${poll.j?.id}`)).j?.posts?.[0]?.poll;
ok("Umfrage: Stimmen echt gezählt", v1.status === 200 && v2.status === 200 && res?.counts?.[1] === 2 && res?.total === 2, JSON.stringify(res?.counts));
const rep = await call("B", "/api/beitraege", "POST", { a: "report", id: poll.j?.id, reason: "Test-Meldung" });
const modH = await call("H", "/api/moderation");
ok("Meldung landet bei der Moderation", rep.status === 200 && modH.j?.meldungen?.some((m) => m.id === poll.j?.id), `${rep.status} ${modH.status}`);
const modB = await call("B", "/api/moderation");
ok("Normale Nutzer sehen keine Moderation", modB.status === 403);
const dec = await call("H", "/api/moderation", "POST", { a: "decide", typ: "post", id: poll.j?.id, entscheidung: "zurueckweisen", reason: "Test" });
const log = await call("H", "/api/moderation?protokoll=1");
ok("Entscheidung wird protokolliert", dec.status === 200 && log.j?.protokoll?.some((l) => l.target_id === poll.j?.id));

// 7) Creator-Bewerbung und Prüfung
const ap = await call("C", "/api/creator", "POST", { a: "apply", name: "Cleo Taktik", sport: "Fußball", channel: "youtube.com/@cleo", sample: "Meine Analyse zum Pressing von Leverkusen in der Rückrunde, mit Zahlen.", contact: "cleo@example.com" });
ok("C bewirbt sich als Creator", ap.status === 200, `${ap.status} ${ap.j?.text ?? ""}`);
const apps = await call("H", "/api/creator?pruefen=1");
const myApp = apps.j?.bewerbungen?.find((x) => x.profil === nick.C);
const decide = await call("H", "/api/creator", "POST", { a: "decide", id: myApp?.id, status: "approved" });
const cr = await call("C", "/api/creator");
ok("Admin prüft und gibt frei, C ist Creator mit Dashboard", decide.status === 200 && cr.j?.rolle === "creator" && !!cr.j?.dashboard, `${decide.status} ${cr.j?.rolle}`);

// 8) Credits: richtige Rechnung, atomar, keine doppelte Buchung
await sql(`insert into credit_ledger (device_id, delta, reason, idem_key) values ('00000000-0000-4000-8000-00000000000b', 300, 'test', 'seed-b-${stamp}')`);
const k = `k${stamp}abcdef`;
const [r1, r2] = await Promise.all([call("B", "/api/credits", "POST", { item: "abzeichen-stammgast", key: k }), call("B", "/api/credits", "POST", { item: "abzeichen-stammgast", key: k })]);
const bal = await call("B", "/api/credits");
const redeemRows = await sql(`select count(*)::int n from credit_ledger where device_id='00000000-0000-4000-8000-00000000000b' and reason='redeem'`);
ok("Gleichzeitiges Einlösen bucht nur einmal", r1.status === 200 && r2.status === 200 && redeemRows[0]?.n === 1 && bal.j?.gegenstaende?.some((x) => x.item_id === "abzeichen-stammgast"), `Abbuchungen ${redeemRows[0]?.n}, Kontostand ${bal.j?.balance}`);
const notyet = await call("A", "/api/credits", "POST", { item: "premium-woche", key: `p${stamp}abcdef` });
ok("PRO AI lässt sich noch nicht einlösen (keine Abbuchung für nichts)", notyet.status === 409 && /Vorbereitung/.test(notyet.j?.text ?? ""));
const poor = await call("A", "/api/credits", "POST", { item: "rahmen-gold", key: `q${stamp}abcdef` });
ok("Zu wenig Credits wird abgelehnt", poor.status === 409, `Status ${poor.status}`);
const prem = await call("B", "/api/credits", "POST", { item: "abzeichen-stammgast", key: `z${stamp}abcdef` });
ok("Schon Vorhandenes wird nicht doppelt verkauft", prem.status === 409);

// 9) Betreiber-Dashboard nur für Admins, mit echten Zahlen
const op = await call("H", "/api/betreiber"), opB = await call("B", "/api/betreiber");
ok("Betreiber-Dashboard: Admin ja, Nutzer nein", op.status === 200 && op.j?.werte?.beitraege >= 3 && opB.status === 403, JSON.stringify(op.j?.werte?.beitraege));


// V7-Prüfungen nach den Reviews: Einladungen, Rollen, Moderation, private Tipps
const pub = await call("A", "/api/gruppen", "POST", { a: "create", name: `Offene Runde ${stamp}`, visibility: "private" });
const ps = pub.j?.slug;
const link1 = await call("A", "/api/gruppen", "POST", { a: "invite_link", slug: ps, max: 1 });
const [acc1, acc2] = await Promise.all([call("B", "/api/gruppen", "POST", { a: "accept_invite", code: link1.j?.code }), call("C", "/api/gruppen", "POST", { a: "accept_invite", code: link1.j?.code })]);
const uses = await sql(`select uses from group_invites where code='${link1.j?.code}'`);
ok("Einladung mit max. 1 Nutzung: gleichzeitig nur eine Annahme", [acc1.status, acc2.status].filter((s) => s === 200).length === 1 && uses[0]?.uses === 1, `${acc1.status}/${acc2.status}, uses ${uses[0]?.uses}`);
const inGroup = acc1.status === 200 ? "B" : "C";
await call("A", "/api/gruppen", "POST", { a: "role", slug: ps, nick: nick[inGroup], role: "admin" });
const other = inGroup === "B" ? "C" : "B";
const link2 = await call("A", "/api/gruppen", "POST", { a: "invite_link", slug: ps, max: 5 });
await call(other, "/api/gruppen", "POST", { a: "accept_invite", code: link2.j?.code });
await call("A", "/api/gruppen", "POST", { a: "role", slug: ps, nick: nick[other], role: "admin" });
const demote = await call(inGroup, "/api/gruppen", "POST", { a: "role", slug: ps, nick: nick[other], role: "member" });
ok("Admin kann anderen Admin nicht herabstufen", demote.status === 403, `Status ${demote.status}`);
await call("A", "/api/gruppen", "POST", { a: "remove", slug: ps, nick: nick[other] });
const back = await call(other, "/api/gruppen", "POST", { a: "accept_invite", code: link2.j?.code });
ok("Entfernte Person kommt nicht per altem Link zurück", back.status === 403 || back.status === 410, `Status ${back.status}`);
const modAdmin = await call("B", "/api/moderation", "POST", { a: "sperre_befristet", nick: nick.A, stunden: 2 });
ok("Normale Nutzer können nicht sperren", modAdmin.status === 403);
const hostNick = (await call("H", "/api/profil")).j?.profil?.nick ?? (await call("H", "/api/profil", "POST", { nick: `Host${stamp}` }), `Host${stamp}`);
await call("H", "/api/moderation", "POST", { a: "rolle", nick: nick.C, rolle: "mod" });
const modVsAdmin = await call("C", "/api/moderation", "POST", { a: "sperre_befristet", nick: hostNick, stunden: 2 });
ok("Moderator kann keinen Admin sperren", modVsAdmin.status === 403, `Status ${modVsAdmin.status}`);
await call("H", "/api/moderation", "POST", { a: "rolle", nick: nick.C, rolle: "user" });
const fx = `ger.1:99${Date.now().toString().slice(-6)}`, ko = new Date(Date.now() + 864e5).toISOString();
await sql(`insert into tips (device_id, fixture_id, pick, prob, kickoff) values ('00000000-0000-4000-8000-00000000000a','${fx}','H',0.5,'${ko}'),('00000000-0000-4000-8000-00000000000b','${fx}','A',0.3,'${ko}')`);
await sql(`update profiles set tips_public=false where device_id='00000000-0000-4000-8000-00000000000a'`);
await sql(`update profiles set tips_public=true, is_private=false where device_id='00000000-0000-4000-8000-00000000000b'`);
const tipsC = await call("C", `/api/tipp?f=${encodeURIComponent(fx)}`), names = (tipsC.j?.tips ?? []).map((x) => x.nick);
ok("Tippliste: private Tipps verborgen, öffentliche sichtbar", tipsC.status === 200 && names.includes(nick.B) && !names.includes(nick.A) && tipsC.j?.privat === 1, `${tipsC.status} · ${JSON.stringify(names)} · privat ${tipsC.j?.privat}`);
console.log(`\n${oks} OK, ${fails} FEHL`);
process.exit(fails ? 1 : 0);
