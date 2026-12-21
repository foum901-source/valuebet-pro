# Sportdatenquellen (nur Verifiziertes, Rest offen)
| Sport | Quelle | Status |
|---|---|---|
| Fußball (Topligen, Pokale) | ESPN Site API (inoffiziell) | In Betrieb. Nutzungsbedingungen für kommerzielle Nutzung NICHT geprüft. |
| 3. Liga | OpenLigaDB (ODbL) | In Betrieb. Lizenz für kommerzielle Nutzung NICHT geprüft. Live-Stand grob. |
| NBA | ESPN | Spiele und Tabelle in Betrieb. Verletzungen/Ruhetage: keine Quelle. |
| NHL | ESPN | Spiele in Betrieb. DEL/DEL2: keine freie offizielle API gefunden. |
| WNBA, EuroLeague, BBL, MMA, Boxen, Tennis, E-Sport, Frauenfußball-Ligen | UNGEPRÜFT | Anbieter, Bedingungen, Abdeckung, Kosten je Sportart noch zu prüfen. Nichts davon ist angebunden. |
| Verletzungen, Aufstellungen (frühe), Wetter, Wettquoten-Beliebtheit | KEINE verifizierte Quelle | Nicht anzeigen, solange keine Quelle da ist. |

## Ergänzung V5 (Stand 2026-12-20)
- ESPN-Tagesübersicht: Am 19. und 20.12.2026 an echten Antworten abgelesen und in `tests/v5-daten.test.ts` nachgebaut: Status mit Abschnitt und Uhr, Abschnittsergebnisse, bei Fußball Tore und Karten, Mannschaftswerte (Fußball: Ballbesitz, Schüsse, Ecken, Fouls; NBA: Wurfquoten, Rebounds, Assists; NHL: Paraden), neutraler Spielort, Spielstätte. Nicht verwendet: die Formangabe der Quelle, weil ihre Reihenfolge unklar ist.
- Nachrichten: Sportschau (ARD) und kicker per RSS, nur Überschrift, Kurztext, Bild und Link. Nutzungsbedingungen nicht anwaltlich geprüft.
- MMA, Boxen, Tennis, E-Sport: weiterhin keine Datenquelle. Die App zeigt dafür ausschließlich die Demo mit erfundenen Paarungen und sagt das an jeder Stelle. OKTAGON MMA, GMC, UFC und PFL sind als Ziel genannt, nicht als Angebot.
- Vereinswappen: kommen von der ESPN-Bildadresse, nur für freigegebene Geräte. Bildrechte ungeklärt.

## Ergänzung V6.1 (Stand 2026-12-20): Nachrichten je Sportart und Rechte
- Deutsche Quellen je Sportart (`lib/providers/rss.ts`): Fußball von Sportschau (ARD) und kicker; Eishockey, Basketball, Tennis und Boxen von Sportschau (ARD). Für MMA und E-Sport gibt es keine Nachrichtenquelle.
- Adressen der neuen Sportschau-Feeds nach dem Muster `https://www.sportschau.de/<sportart>/index~rss2.xml`. Abruf am 20.12.2026: Eishockey 34 Meldungen, Boxen 9 Meldungen, beide RSS 2.0, Links auf sportschau.de, Bilder auf images.sportschau.de und Schwesterrechnern der ARD. Basketball und Tennis lagen nur als gespeicherte Fassung vor (07.12. und 27.11.2026). Durch die App in Produktion sind sie noch nicht geladen worden.
- Englische Meldungen von ESPN je Wettbewerb, neu auch NHL und NBA (dieselbe inoffizielle Schnittstelle wie bisher).
- Angezeigt werden nur Überschrift, Kurztext und Bild aus dem Feed, mit Quelle, Veröffentlichung und Abruf. Die App entfernt Formatierung, kürzt (Überschrift auf 200, Kurztext auf 240 Zeichen) und lässt Kurztexte unter 25 Zeichen oder gleich der Überschrift weg, sonst ändert sie nichts. Das gilt für die deutschen Feeds und für die englischen Meldungen von ESPN. Bilder nur von Quellen mit hinterlegten Bildadressen (zurzeit Sportschau, nicht kicker). Kein Artikeltext, keine KI-Zusammenfassung.
- Rechte, geprüft am 20.12.2026, nicht anwaltlich: kicker behält sich kommerzielles Text und Data Mining ausdrücklich vor (§ 44b UrhG) und untersagt automatisierten Zugriff ohne Erlaubnis (`https://www.kicker.de/robots.txt`, gespeicherte Fassung vom 19.12.2026). Für Sportschau wurde weder eine Erlaubnis noch ein Verbot gefunden, die Feeds tragen den Vermerk „WDR | sportschau.de“. Vor einer Veröffentlichung: Erlaubnis einholen oder die Quelle entfernen.
- Bilder lädt der Browser direkt von den Rechnern der Quelle (nur zugelassene Rechner, nur https, ohne Rückverweis). Das gehört in die Datenschutzhinweise.

## Ergänzung V6.2 (Stand 2026-12-21)
- Neu über OpenLigaDB (kostenlos, ohne Konto, Daten unter ODbL, Namensnennung „OpenLigaDB“): DEL (`del`, Saison 2026) und Frauen-Bundesliga (`ffb1`, Saison 2026). Am 20.12.2026 über WebFetch geprüft: gleiche Felder wie bei der 3. Liga, Saison gepflegt. In der DEL ist das Ergebnis mit resultTypeID 2 der Stand nach dem 3. Drittel; Verlängerung und Penaltyschießen stehen als eigene Ergebnisse daneben. Die App nimmt den Endstand nach Penaltyschießen, sonst nach Verlängerung, und schreibt „n. P.“ oder „n. V.“ dazu. Beide Wettbewerbe ohne Modellrechnung (nicht geprüft).
- UFC, OKTAGON, PFL: UFCalendar bietet eine Schnittstelle mit kostenlosem Zugang (laut Anbieter 100 Abrufe im Monat), braucht aber ein Konto und einen Schlüssel; Nutzungsbedingungen nicht geprüft. Cito API nennt OKTAGON mit 500 kostenlosen Abrufen im Monat, ebenfalls mit Konto. Nicht angebunden: neue Zugänge nur mit Noahs Ja.
- GMC (German MMA Championship): keine Datenquelle gefunden.
- Tennis: kostenlose Angebote sind Abgreifdienste fremder Seiten (Rechte ungeklärt) oder kostenpflichtig. Nicht angebunden.
- Weitere Basketballligen: OpenLigaDB führt keine aktuelle Basketballsaison. ESPN nicht geprüft. Nicht angebunden.
- Nachrichten: kicker seit V6.2 abgeschaltet (Vorbehalt für Text und Data Mining). Von fremden Quellen zeigt die App nur noch Überschrift, Quelle, Zeitpunkt und Link, höchstens zehn je Wettbewerb, keine Kurztexte und keine Bilder.
- Eigene Redaktion: Texte aus den Spieldaten, die die App ohnehin zeigt (ESPN, OpenLigaDB) und aus der eigenen Modellrechnung. Kein Sprachmodell, keine fremden Artikel.

## Ergänzung V7.4 (Stand 2026-12-21): Kampfsport, Tennis, DEL2
Alle Abrufe am 21.12.2026 im Browser an echten Antworten geprüft, Felder in `tests/v74-solo.test.ts` und `tests/v74-tsdb.test.ts` nachgebaut.
| Wettbewerb | Quelle | Was wir zeigen | Grenzen |
|---|---|---|---|
| UFC, PFL | ESPN (inoffiziell, ohne Konto), `mma/ufc` und `mma/pfl` | Jeder Kampf eines Abends mit Gewichtsklasse, Rundenzahl, Bilanz, Stand (Runde und Rundenzeit), Sieger und Siegart (KO/TKO, Aufgabe, Punkte) | Siegart steht nur als „inoffiziell“ in den Ereignissen der Quelle. Ohne Sieger heißt: Unentschieden oder kein Ergebnis, die Quelle unterscheidet das hier nicht. Termine nach US-Ostküstendatum. |
| ATP, WTA | ESPN, `tennis/atp` und `tennis/wta` | Einzel mit Turnier, Runde, Sätzen, Satzergebnissen mit Tiebreak, Platz | Doppel bewusst weggelassen (Menge). Ohne feste Uhrzeit („im Anschluss“) als geschätzt markiert. |
| OKTAGON | TheSportsDB (Community-Datenbank, öffentlicher Schlüssel „123“, ohne Konto), Liga 5702 | Kampfabende mit Hauptkampf, Ort | Nur der Abend, nicht jeder Kampf. Uhrzeit oft unbekannt. Ergebnisse trägt die Quelle nicht verlässlich ein, deshalb „Ergebnis nicht in der Quelle“. |
| Boxen | TheSportsDB, Liga 4445 | Große Kämpfe mit Paarung und Ort | Freier Schlüssel: höchstens drei Einträge je Tag. Kein Ergebnis. |
| DEL2 | TheSportsDB, Liga 4936 | Ganze Spieltage, Endstände mit „n. V.“/„n. P.“, Wappen der Quelle | Kein Live-Stand. Ergebnisse erst, wenn die Gemeinschaft sie einträgt. Vergangene Spiele ohne Ergebnis werden weggelassen, nie als beendet erfunden. |
| MMA- und Tennis-Nachrichten | ESPN `mma/ufc/news`, `tennis/atp/news`, `tennis/wta/news` | Überschrift, Zeitpunkt, Link (Englisch) | Wie die übrigen ESPN-Meldungen: keine Kurztexte, keine Bilder. |

Weiter ohne Quelle: E-Sport, GMC, Frauen 2. Bundesliga (TheSportsDB-Abdeckung nicht geprüft), Basketball-Bundesliga. UFCalendar hat keinen Gratistarif mehr (eigene Angabe, 21.12.2026), Cito API (OKTAGON, 500 Abrufe im Monat) braucht ein Konto: Das kann nur Noah anlegen.
Nutzungsbedingungen von ESPN und TheSportsDB für kommerzielle Nutzung sind NICHT geprüft.
Nachtrag V7.5 (21.12.2026): Tennis-Weltrangliste ATP und WTA (ESPN `tennis/<tour>/rankings`, Top 100, alle 12 Stunden) als Reiter „Weltrangliste“; Women's Super League (`eng.w.1`) und Champions League der Frauen (`uefa.wchampions`) bei ESPN geprüft und angebunden, ohne Modellrechnung.
