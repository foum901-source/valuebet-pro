# V6.1: Personalisierung und Nachrichten

> Teilweise überholt durch V6.2 (`docs/V62_STATUS.md`): keine Detailansicht mehr neben der Übersicht, Sportauswahl strikt ohne Rückfall auf andere Sportarten, fremde Meldungen nur mit Überschrift, kicker abgeschaltet.

Stand 20.12.2026. Auftrag: Nachricht von Noah vom 20.12.2026, 18:55 Uhr („UPDATE V6.1 – PERSONALISIERUNG UND NEWS“).

Die dort genannte Masterprompt-Datei V6.1 lag nicht vor, an der Nachricht hing kein Anhang. Umgesetzt ist deshalb, was in der Nachricht steht, mit den vier Entscheidungen, die Noah danach getroffen hat. Die Kennungen R13 und R09 stammen aus seiner Nachricht, ihr genauer Wortlaut ist hier nicht bekannt. Sobald die Datei da ist, wird alles damit abgeglichen.

## Entscheidungen von Noah (20.12.2026)

| Frage | Entscheidung |
|---|---|
| Wie stark wirkt die Sportauswahl? | Überall nur die eigenen Sportarten. Ein Schalter zeigt sofort den Rest, ohne die Auswahl zu ändern. |
| Wann fragt die App? | Beim ersten Öffnen, überspringbar, vorausgewählt „Alle Sportarten“. |
| Was zeigt eine Meldung in der App? | Kurztext der Quelle und zusätzlich eine KI-Kurzfassung. Die KI-Kurzfassung ist nicht gebaut, siehe unten. |
| Auslieferung | Direkt nach `main`, ein Push nach grünen Prüfungen. |

Das ändert die frühere Entscheidung F02 („Sportarten dauerhaft ausblenden: nein“): Die Auswahl gilt jetzt als Standard in der ganzen App. Der Kern von F02 bleibt: Jede Sportart ist mit einem Tipp erreichbar.

## R13 Persönliche Sportauswahl

| Was | Wie | Beleg |
|---|---|---|
| Eine, mehrere oder alle Sportarten wählen | Dialog „Meine Sportarten“ (`components/SportPicker.tsx`). Solange „Alle“ gilt, wählt ein Tipp genau eine Sportart, weitere kommen mit je einem Tipp dazu. | `tests/v6-auswahl.test.ts`, Ablaufprüfungen R13 |
| Abfrage beim ersten Öffnen | Erscheint einmal, überspringbar. Ein Tipp neben den Dialog schließt ihn nur, gemerkt wird erst mit „Überspringen“, Escape oder „Übernehmen“. Auf der Zugangsseite erscheint sie nicht. | Ablaufprüfungen R13 |
| Speicherung | Nur auf dem Gerät: Cookie `tp_sports` mit den Kürzeln der Sportarten. Nichts in der Datenbank. Freigegebene Geräte lassen den Cookie vom Server setzen (`app/api/auswahl`), damit er ein Jahr hält; Safari verwirft im Browser gesetzte Cookies nach wenigen Tagen. | `lib/prefs.ts`, `components/Viewer.tsx`, Ablaufprüfung „Testgerät“ |
| Heute und Live | Sportleiste: „Auswahl“, „Meine“, „Alle“, dann die eigenen Sportarten. Liste, Zähler, Live-Abfragen und Ladefehler folgen der Auswahl. | `components/Today.tsx` |
| Schalter „Alle“ | Zeigt sofort alle Sportarten, ändert die Auswahl nicht, steht in der Adresse (`alle=1`) und übersteht Neuladen und Zurück. | `lib/prefs.ts` `allOn`, Ablaufprüfungen |
| Jede Sportart bleibt erreichbar | Direktlink auf eine Sportart oder ein Event außerhalb der Auswahl schaltet auf „Alle“. Die Suche bietet bei null Treffern die Suche in allen Sportarten an. | Ablaufprüfungen |
| Gemerktes bleibt sichtbar | Stern, Glocke, Tipp und eigenes Team zählen immer zu „Meine“, auch aus einer nicht gewählten Sportart. Favoriten gelten über alle Sportarten. | `inScope(…, keep)`, Ablaufprüfungen |
| Ligen und Menü | Nur die Wettbewerbe der eigenen Sportarten, dazu der Weg zu allen. Die Sportart einer direkt geöffneten Liga bleibt sichtbar. | `app/ligen/page.tsx`, `components/LeagueNav.tsx`, `components/Shell.tsx` |
| Nachrichten | Sportleiste und Meldungen folgen der Auswahl. Neu: Sportschau-Feeds für Eishockey, Basketball, Tennis und Boxen, dazu NHL und NBA von ESPN. | `lib/providers/rss.ts`, `lib/news.ts` |
| Meine Tipps, Analysen | Vorschläge und analysierbare Spiele zuerst aus den eigenen Sportarten. Gibt es dort nichts, kommen alle. | `components/MyTips.tsx`, `app/analysen/page.tsx` |
| Ändern | Erster Eintrag der Sportleiste, Profil, Einstellungen und Menü. | Ablaufprüfungen |
| Sportarten ohne Datenquelle | Im Dialog als „nur Demo“ gekennzeichnet. Wer nur solche wählt, sieht den Hinweis, die Demo und den Weg zu allen, keine leere Seite. | Ablaufprüfung „Nur eine Sportart ohne Datenquelle“ |

## R09 Nachrichten zuerst in der App, fremde Seiten nur nach Bestätigung

| Was | Wie | Beleg |
|---|---|---|
| Meldung öffnet in der App | Leseansicht mit Überschrift, Bild und Kurztext aus dem Feed der Quelle (Formatierung entfernt, Kurztext auf 240 Zeichen gekürzt, sehr kurze oder doppelte Kurztexte weggelassen, sonst nichts geändert). Schmal ersetzt sie die Liste, breit steht sie rechts neben der Liste. | `components/NewsReader.tsx`, `app/nachrichten/page.tsx` |
| Quelle und Datenstand immer sichtbar | Jede Zeile nennt Quelle und Veröffentlichung. Leseansicht, Nachrichtenseite und die Meldungen in Heute nennen zusätzlich den Abruf („Abgerufen 19:54 Uhr · vor 3 Min.“). | Ablaufprüfungen R09 |
| Dazu in der App | Die automatisch zugeordnete Partie und weitere Meldungen zum selben Verein. Beides kommt aus getesteten Regeln, nichts aus einem Sprachmodell. | `lib/news.ts` `matchFor`, `relatedNews` |
| Fremde Seite nur nach Bestätigung | In keiner Seite steht ein Link mit fremder Adresse. Ein Knopf öffnet den Dialog „Du verlässt die App“ mit der Zieladresse. Erst „Seite öffnen“ öffnet sie in einem neuen Fenster ohne Zugriff auf die App. | `components/Ext.tsx`, `lib/extern.ts`, Ablaufprüfungen R09 |
| Gilt überall | Auch die Fundstellen des Assistenten laufen über die Bestätigung. Titel aus dem Netz stehen nicht als Name der Quelle im Dialog. | `tests/v6-extern.test.ts` |
| Absicherung | Suche im Quelltext nach direkten fremden Zielen (eine Heuristik) und Prüfung im Browser auf 16 Seiten: kein Link, Formular oder Bildbereich mit fremder Adresse. | `tests/v6-extern.test.ts`, `tools/e2e/flow.cjs` |

## KI-Kurzfassung: nicht gebaut, Rechte nicht geklärt

Noah hat die KI-Kurzfassung gewählt, mit dem Hinweis, dass vorher die Rechte geprüft werden. Die Prüfung am 20.12.2026 ergab:

| Quelle | Befund | Fundstelle |
|---|---|---|
| kicker | Behält sich die Nutzung der Inhalte für kommerzielles Text und Data Mining ausdrücklich vor (§ 44b UrhG) und untersagt automatisierten Zugriff ohne ausdrückliche Erlaubnis. KI-Dienste sind dort ausgesperrt. | `https://www.kicker.de/robots.txt`, gespeicherte Fassung vom 19.12.2026 |
| Sportschau (ARD) | Keine ausdrückliche Erlaubnis und kein ausdrückliches Verbot gefunden. Die Feeds tragen den Rechtevermerk „WDR \| sportschau.de“. | Feed `https://www.sportschau.de/eishockey/index~rss2.xml`, abgerufen am 20.12.2026 |
| ESPN | Inoffizielle Schnittstelle, Nutzungsrechte ungeklärt (wie bisher). | `docs/SPORTS_DATA_SOURCES.md` |

Folge: Für keine Quelle ist eine KI-Verarbeitung freigegeben, für kicker ist sie ausdrücklich vorbehalten. Deshalb gibt es keine KI-Kurzfassung und auch keinen vorbereiteten Schalter dafür. Eine Kurzfassung des ganzen Artikels bräuchte außerdem den Artikeltext der Quelle, also eine Lizenz. Aus dem Kurztext allein könnte eine KI nichts sagen, was dort nicht schon steht.

Wege, über die Noah entscheidet: Erlaubnis bei den Quellen anfragen, einen lizenzierten Nachrichtendienst buchen (kostet Geld) oder KI nur für Texte aus eigenen Daten einsetzen. Ich bin kein Anwalt; die Einordnung ersetzt keine Rechtsberatung.

Hinweis über V6.1 hinaus: Der Vermerk von kicker betrifft auch die bisherige Anzeige von Überschrift und Kurztext aus dem Feed. Ob das im privaten Test zulässig ist, kann ich nicht beurteilen. Vor einer Veröffentlichung braucht es die Erlaubnis von kicker oder die Quelle kommt raus.

## Beim Prüfen gefunden und behoben

### Wechsel innerhalb einer Seite blieben ohne Wirkung

Befund: Ein Tipp auf eine Meldung, auf „Alle Meldungen“, auf eine Sportart oder einen Tag tat immer wieder nichts. Die Antwort des Servers war da, die Ansicht wechselte aber erst mit der nächsten Aktualisierung der Seite, im Versuch nach 29 Sekunden. Das betraf nicht nur V6.1: Der Auslöser (`app/loading.tsx`) ist seit dem 19.12.2026 in Produktion.

Warum es vorher niemand sah: Die Abläufe starten in einem neuen Browser. Dort lädt die Seite wegen der Zeitzone einmal neu, und danach tritt der Fehler nicht auf. Ein Gerät, das die App schon einmal offen hatte, lädt nicht neu. Die neue Ablaufprüfung spielt deshalb ein wiederkehrendes Gerät.

Gemessen am 20.12.2026 (lokal, Chrome ohne Fenster, wiederkehrendes Gerät, erfundene Daten, je Versuch höchstens 2,5 s). Gezählt ist, wie oft der Wechsel ankam:

| Stand | Meldung öffnen | Zurück zur Liste | Sportart wechseln | Tag wechseln |
|---|---|---|---|---|
| mit `app/loading.tsx` (bisher) | 9 von 18 | 4 von 8 | 16 von 18 | 9 von 10 |
| Platzhalter als Suspense im Layout | 16 von 20 | 16 von 20 | 19 von 20 | 20 von 20 |
| kein Ladezustand um die Seite (jetzt) | 140 von 140 | 140 von 140 | 140 von 140 | 140 von 140 |
| Gegenprobe: `loading.tsx` zurück, aber mit dem Sicherheitsnetz | 30 von 30 | 30 von 30 | 30 von 30 | 30 von 30 |

Die Zeile „jetzt“ stammt aus vier Builds ohne Ladezustand (20, 40, 40 und 40 Versuche je Spalte). Dazu kamen 240 von 240 Wechseln zwischen Bereichen und Reitern und 60 von 60 mit auf ein Sechstel gedrosselter Rechenleistung. Im letzten Build dauerte der längste Wechsel 219 ms, gedrosselt 625 ms.

Belegt: Mit zusätzlichen Ausgaben im Router von Next.js 15.5.31 war zu sehen, dass die Daten ankommen und eingesetzt werden, die Ansicht aber nicht wechselt, bis irgendeine andere Aktualisierung kommt (im Versuch die Uhr der Seite, die alle 30 Sekunden tickt). Vermutet nach Lesen des Codes, nicht bewiesen: Das mitgelieferte React 19.2-canary verliert ein Wecksignal, das während des Zeichnens eintrifft, wenn um die Seite ein Ladezustand liegt, der schon Inhalt zeigt. Eine Reparatur in der App habe ich nicht gefunden.

Behebung in zwei Schichten:
1. Kein Ladezustand um die Seite (keine `app/loading.tsx`, kein Suspense im Layout). Damit trat der Fehler in keinem von 860 Wechseln auf.
2. Ein Sicherheitsnetz, falls ein Wechsel doch hängt: Solange ein Wechsel aussteht, stößt der angetippte Link die Darstellung an (nach 150 ms, dann alle 400 ms), dazu einmal pro Sekunde die Seite selbst (`components/Pending.tsx`). Die Gegenprobe in der Tabelle zeigt, dass das Netz allein den Fehler abfängt: mit dem alten Auslöser 120 von 120, längster Wechsel 417 ms.

Ein Test verhindert, dass der Ladezustand zurückkommt (`tests/v6-navigation.test.ts`), eine Ablaufprüfung wiederholt 40 Wechsel als wiederkehrendes Gerät.

Was sich dadurch für Nutzer ändert:
- Beim Wechsel zwischen Bereichen bleibt die alte Ansicht stehen, bis die neue fertig ist. Der graue Platzhalter dazwischen entfällt. Lokal dauerte ein Wechsel im Mittel 100 bis 270 ms.
- Jeder Link der App zeigt nach dem Antippen den Fortschritt (`components/Link.tsx`): Der Eintrag der Navigation färbt sich sofort, nach 150 ms läuft ein schmaler Balken, Vorlesehilfen hören „Lädt“.
- Beim allerersten Aufbau erscheint kein Platzhalter mehr, die Seite kommt fertig an. Lokal mit Testdaten kam das erste Byte nach 64 ms (Heute), 44 ms (Nachrichten), 70 ms (Liga) und 7 ms (Profil). In Produktion ist das nicht gemessen und wird länger dauern.
- Nebeneffekt: Die Navigation lädt die fünf Bereiche nicht mehr bei jedem Seitenaufruf vor. Das spart Aufrufe beim Server.

Die Alternative, falls Noah den grauen Platzhalter zurückhaben möchte: `loading.tsx` wieder einsetzen und sich auf das Sicherheitsnetz verlassen (Gegenprobe oben). Dann hängt etwa jeder zweite Wechsel kurz und wird nach 0,15 bis 0,4 Sekunden weitergeschoben. Ich empfehle den jetzigen Stand, weil der Fehler dort gar nicht erst entsteht.

Restrisiko: Zwei kleinere Ladezustände innerhalb von Seiten bleiben (Meldungen unter Heute, weitere Spieltage einer Liga). Für sie gilt das Sicherheitsnetz. Auf echten Geräten ist nichts davon gemessen.

### Ohne Freigabe weder Navigation noch Abfrage

Adressen mit Bild-Endung und alles, was mit `/zugang` oder `/favicon.ico` beginnt, lässt die Zugangsprüfung aus (bekannte Lücke aus V5, zeigt keine Inhalte). Dort sah ein Besucher ohne Freigabe bisher den Rahmen der App und mit V6.1 zusätzlich die Abfrage der Sportarten. Jetzt erscheinen Navigation, Schein-Leiste und Dialoge nur noch, wo die Prüfung gelaufen ist (`gateRuns` in `lib/publicPreview.ts`, `components/AppControls.tsx`). Ein Test hält die Regel mit dem matcher in `middleware.ts` gleich. Die Ursache selbst, die Ausnahme im matcher, ist nicht angefasst und bleibt als Härtung offen.

## Wie geprüft wurde

- `npm run typecheck`: ohne Fehler.
- `npm test`: 355 von 355 Tests in 39 Dateien bestanden (47 davon neu für V6.1).
- `npm run build`: erfolgreich.
- Abläufe im Browser: 100 von 100 bestanden, davon 58 neu, mit Offline-Fall. Alle Zeilen in `docs/V6_PRUEFUNG.md`. Der Testbrowser hat dabei keinen Weg nach außen.
- Wiederholte Wechsel als wiederkehrendes Gerät: 860 von 860 ohne Ladezustand, 120 von 120 in der Gegenprobe (Tabelle oben).
- Unabhängige Prüfung des echten Diffs durch den Agenten `uep3-review` (Modell Opus): 12 Punkte, davon zwei als wichtig eingestuft. Acht sind behoben und vom selben Agenten nachgeprüft, einer geht an Noah (KI-Kurzfassung), drei brauchten keine Änderung. Die Prüfung deckte Kernlogik, Sicherheit und Dialoge ab. Nicht abgedeckt waren die Feed-Liste, einzelne Unterseiten und die Tests selbst; dort gelten Tests und eigene Durchsicht.
- Zweite unabhängige Prüfung desselben Agenten für alles, was danach dazukam (Navigation ohne Ladezustand, Rückmeldung am Link, Anzeige nur nach Zugangsprüfung, Datenquellen-Seite): 9 Punkte, keiner hoch, 3 mittel. Daraus entstanden der gemeinsame Link mit Rückmeldung für alle Links, das Sicherheitsnetz, die Beobachtung des Zwischenzustands, der Abgleich der Zugangsregel mit dem laufenden Server und der genauere Wortlaut zu den Kurztexten.
- Nachkontrolle desselben Agenten: 7 Punkte, einer mittel als Vermutung (der Anstoß könne einen langsamen Wechsel selbst ausbremsen). Dazu nachgelesen und gemessen: Im mitgelieferten React unterbricht eine Aktualisierung dieser Art einen laufenden Wechsel nicht, und mit auf ein Sechstel gedrosselter Rechenleistung kamen 60 von 60 Wechseln an. Übernommen wurden die feste Region für Ansagen an Vorlesehilfen, der Anstoß in einem kleinen Blatt statt im ganzen Baustein, das Entfernen von Auszeichnung auch bei den englischen Meldungen und strengere Prüfungen.
- Was nach der Nachkontrolle noch geändert wurde (eben diese Punkte), hat kein Dritter mehr gesehen. Dafür gelten die Tests, die Abläufe und meine eigene Durchsicht.
- Bildschirmfotos in `docs/screenshots/v6/` (Chrome in Gerätegröße, erfundene Daten): erste Abfrage, Heute mit Auswahl, Ligen, Nachrichten als Liste und als geöffnete Meldung, Bestätigung, hell und dunkel, Handy und iPad. Die Rückmeldung am angetippten Link wurde mit künstlich verzögerter Antwort angesehen (Navigation unten, Leiste links, Meldung), ohne abgelegtes Bild.

## Behobene Befunde der unabhängigen Prüfung

1. Gemerktes aus einer nicht gewählten Sportart stand nur unter Favoriten. Jetzt zählt es immer zu „Meine“.
2. Ältere Adresse `/nachrichten?l=eng.1` bei einer Auswahl ohne Fußball zeigte Fußball, die Sportleiste aber „Meine“. Jetzt gilt dann der Schalter „Alle“.
3. Im Bestätigungsdialog stand der Titel einer Fundstelle als Name der Quelle. Ein fremder Titel hätte eine falsche Herkunft vortäuschen können. Jetzt steht dort nur die Adresse.
4. Die Suche im Quelltext ist als Heuristik beschrieben und erkennt mehr Muster.
5. Ein versehentlicher Tipp neben die erste Abfrage beendet sie nicht mehr für immer.
6. Direktlink auf ein Event außerhalb der Auswahl zeigte rechts ein Event, das links fehlte. Jetzt schaltet er auf „Alle“.
7. Die Schnittstelle der Auswahl verlangt die Herkunft der eigenen Seite.
8. Der Bestätigungsdialog schließt erst nach dem Tipp, damit der Link sicher ausgelöst wird.

## Nicht geprüft und offen

- Echtes iPad und iPhone, Safari und die installierte App. Der Bestätigungsdialog, der vom Server gesetzte Cookie und die Wechsel ohne Ladezustand sind nur in Chrome geprüft.
- Wie lange der erste Aufbau in Produktion ohne Platzhalter dauert, ist nicht gemessen.
- Die App hinter der Gerätefreigabe in Produktion mit echten Daten und echten Feeds. Die neuen Sportschau-Feeds wurden am 20.12.2026 als RSS 2.0 abgerufen (Eishockey, Boxen) oder in gespeicherter Fassung gesehen (Basketball vom 07.12., Tennis vom 27.11.), aber nicht durch die App in Produktion geladen.
- Die Auswahl gilt je Gerät. Zwei Geräte derselben Person wählen getrennt. Eine Speicherung am Gerätekonto bräuchte eine Änderung an der Datenbank und Noahs Freigabe.
- Für MMA und E-Sport gibt es keine Nachrichtenquelle, für MMA, Boxen, Tennis und E-Sport keine Spieldaten.
- Bilder der Meldungen kommen direkt von den Servern der Quelle (nur zugelassene Rechner, ohne Rückverweis). Das gehört in die Datenschutzhinweise.
- Rechtliche Prüfung der Quellen vor einer Veröffentlichung, siehe oben.
- Die Masterprompt-Datei V6.1 fehlt weiterhin.
