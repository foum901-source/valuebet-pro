#!/bin/bash
# Baut die App und startet sie zweimal lokal mit ERFUNDENEN Daten (nie gegen echte Quellen oder die echte Datenbank):
#   3100 = Gastvorschau (PUBLIC_PREVIEW=1 nur in diesem lokalen Prozess), 3101 = freigegebenes Testgerät mit Test-Datenbank im Arbeitsspeicher (PGlite).
# Beendet vorher nur die Prozesse, die dieses Skript selbst gestartet hat (PID-Datei).
cd "$(dirname "$0")/../.." || exit 1
PIDS=.next/e2e.pids; [ -f "$PIDS" ] && xargs -r kill < "$PIDS" 2>/dev/null; sleep 0.5; rm -rf .next/cache/fetch-cache
npm run build > /tmp/e2e-build.log 2>&1 || { echo "BUILD FEHLER (siehe /tmp/e2e-build.log)"; tail -30 /tmp/e2e-build.log; exit 1; }
: > "$PIDS"
node tools/mock-espn.mjs > /tmp/e2e-mock-espn.log 2>&1 & echo $! >> "$PIDS"
# Test-Datenbank: echte Postgres-Instanz im Speicher mit Produktionsschema und Migrationen (tools/pgrest.mjs). Konten A, B, C: Token a×64, b×64, c×64.
node tools/pgrest.mjs > /tmp/e2e-mock-db.log 2>&1 & echo $! >> "$PIDS"
TSDB_BASE=http://localhost:4010/tsdb ESPN_BASE=http://localhost:4010/apis RSS_BASE=http://localhost:4010/rss PUBLIC_PREVIEW=1 node node_modules/next/dist/bin/next start -p 3100 > /tmp/e2e-gast.log 2>&1 & echo $! >> "$PIDS"
TSDB_BASE=http://localhost:4010/tsdb ESPN_BASE=http://localhost:4010/apis RSS_BASE=http://localhost:4010/rss SUPABASE_URL=http://localhost:4020 SUPABASE_SECRET_KEY=test node node_modules/next/dist/bin/next start -p 3101 > /tmp/e2e-geraet.log 2>&1 & echo $! >> "$PIDS"
sleep 10; echo "bereit: 3100 Gastvorschau, 3101 freigegebenes Testgerät (Cookie tp_dev mit 64 Hex-Zeichen)"
