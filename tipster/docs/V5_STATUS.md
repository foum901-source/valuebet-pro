# V5-Umbau: Stand je Kennung

Stand 2026-12-20, Branch `v5-redesign`. Diese Datei ist die dauerhaft lesbare Übersicht zu D01–D04, V01–V10, F01–F20 und X01–X15. Sie nennt je Punkt den tatsächlichen Stand, den Beleg und was noch fehlt. Nichts hier ist eine Aussage über Produktionsreife.

Begriffe: **umgesetzt** = gebaut und lokal geprüft. **Demo** = klickbar, aber nur mit erfundenen Beispieldaten. **Teil** = ein Teil läuft, der Rest ist genannt. **offen** = nicht gebaut. **ausgeschlossen** = bewusst nicht gebaut (Entscheidung NEIN).

## Wie geprüft wurde

- `npm run typecheck`, `npm test`, `npm run build`: die Zahlen des geprüften Commits stehen im Pull Request.
- Abläufe im Browser: `tools/e2e/flow.cjs` gegen zwei lokale Instanzen (`tools/e2e/run.sh`): Gastvorschau auf Port 3100 und ein freigegebenes Testgerät auf Port 3101 mit einer Test-Datenbank im Arbeitsspeicher. 41 Prüfungen, mit der Offline-Prüfung (`E2E_OFFLINE=1`, dauert gut drei Minuten) 42. Das Ergebnis des geprüften Commits steht im Pull Request.
- Unabhängige Prüfung des echten Diffs durch zwei Reviewer-Agenten, die den Code nicht geschrieben haben: einer für Korrektheit, Zugriffsschutz und Datenintegrität, einer für ehrliche Darstellung und Barrierefreiheit. Ihre Befunde und was daraus wurde, stehen im Abschnitt „Unabhängige Prüfung“.
- Bildschirmfotos in 390×844, 430×932, 820×1180, 834×1194, 1194×834, 1366×1024 und 1440×900, hell und dunkel, angesehen und nachgebessert. Auswahl in `docs/screenshots/v5/`.
- Alle lokalen Daten sind erfunden (`tools/mock-espn.mjs`, `tools/mock-supabase.mjs`). Die Form der ESPN-Antworten wurde am 19. und 20.12.2026 an echten Antworten abgelesen und in `tests/v5-daten.test.ts` nachgebaut.

Nicht geprüft: echtes iPad oder iPhone, Safari oder WebKit (in der Bauumgebung nicht vorhanden, alle Aufnahmen sind Chrome in den Gerätegrößen), echte Live-Spiele in Produktion, echte RSS-Quellen (aus der Bauumgebung nicht erreichbar), Verhalten bei vielen gleichzeitigen Besuchern, Push. `PUBLIC_PREVIEW` wurde in Produktion nicht angefasst; die Gastvorschau lief nur lokal.

## Ausgangszustand (D04)

Gemessen am Stand vor dem Umbau (Commit `55848e1`):

- Handy 390×844: 0 vollständige Ergebniszeilen vor dem Scrollen. Oben standen Titel, ein Tagesüberblick mit Modellwerten, Tagesleiste und Filter, darunter „Topspiele“.
- Die Startseite zeigte Modellquoten und Scheine direkt in der Tagesliste.
- „Analyse“ öffnete die Modellbilanz statt einer Analyse.
- Meine Tipps bestand aus Erklärkästen ohne nutzbaren Plan.
- Sportarten ohne Datenquelle waren nicht auffindbar.
- Reaktionszeit „Nach Liga“ vorher: eine verwertbare Messung mit 483 ms, vier weitere Läufe scheiterten an meinem Messskript. Der Vorher-Wert ist deshalb nur ein Anhaltspunkt.

## Vorher und nachher mit demselben Datenstand

Beide Fassungen frisch gestartet, leerer Zwischenspeicher, dieselben erfundenen Daten (je eine eigene Testquelle mit Zähler), Handy 390×844. Bilder: `vorher-gleiche-daten-*.webp` und `nachher-gleiche-daten-*.webp`. Kurzer Mitschnitt der Kernwege: `kernwege-390x844.mp4`.

| Messung | vorher (`55848e1`) | nachher |
|---|---|---|
| Vollständige Ergebniszeilen vor dem Scrollen | 0 | 3 |
| Erstes Spiel mit Stand beginnt bei | weiter unten (oben stehen drei Modellwerte) | 381 px |
| Erste Spielzeile da nach dem Aufruf, kalt | 1,31 s | 1,42 s |
| Dasselbe, zweiter Aufruf | 0,54 s | 0,58 s |
| Layout-Verschiebung beim Laden (CLS) | 0,038 | 0,008 |
| Abrufe bei der Quelle, erster Aufruf | 149 | 164 |
| Abrufe bei der Quelle, identischer zweiter Aufruf | 0 | 0 |
| Abrufe bei der Quelle, dritter Aufruf nach 12 Sekunden | 1 | 14 |
| Quoten auf der Startseite | ja | nein |

Einordnung: Die Ladezeit ist lokal praktisch gleich. Wiederholte identische Aufrufe kosten in beiden Fassungen keinen Abruf bei der Quelle. Neu ist, dass der Server laufende Spiele frisch nachlädt, damit die erste Ansicht keinen alten Stand zeigt. Das sind im Testdatensatz 14 Abrufe je Zehn-Sekunden-Fenster (26 laufende Spiele in 14 Wettbewerben), und zwar unabhängig von der Zahl der Besucher, weil der Abruf zehn Sekunden für alle geteilt wird. Gemessen wurde auf einem Rechner ohne echtes Netz; die Werte sagen nichts über ein Handy im Mobilfunk.

## Zwei Entwürfe für die Startseite (D04)

| | A: dichte Liste | B: Kampfplakat zuerst |
|---|---|---|
| Aufbau | Datum, Sportarten, Filter, sofort die Liste | ein redaktionelles Plakat zum Hauptkampf, darunter die Liste |
| 390×844, vollständige Einträge vor dem Scrollen | 4 | 3 |
| 430×932 | 5 | 4 |
| Erster Eintrag beginnt bei | 315 px | 444 px |
| 1194×834 | 5 | 5 |

Gemessen im Demo-Sportabend (`/demo` und `/demo?variante=b`). Gewählt und gebaut ist **A**: D01 verlangt die Liste als erstes Element und mindestens drei vollständige Einträge, B liegt auf dem kleinsten Handy genau an dieser Grenze und schiebt jede Bedienung nach unten. Das Plakat bleibt dort, wo es etwas erklärt: als Kopf des Kampfabends und der Kampfseiten. B ist zum Vergleich weiter unter `/demo?variante=b` aufrufbar.

Die echte Heute-Seite hat zusätzlich die Tagesleiste und zeigt auf 390×844 drei vollständige Einträge, auf 430×932 vier. Die Umschalter sind seit der Prüfung der Touchziele 44 px hoch; das kostet in Entwurf A einen Eintrag auf dem kleinsten Handy (vier statt fünf).

## D01–D04

| Kennung | Stand | Beleg | Offen |
|---|---|---|---|
| D01 Heute | umgesetzt | `app/page.tsx`, `components/Today.tsx`, `lib/sport.ts`. E2E: 3 vollständige Einträge auf 390×844, Auswahl bleibt über eine Datenaktualisierung erhalten, „Zurück“ stellt Filter und Position wieder her, Nachrichten stehen unter der Liste und entfallen im Live-Filter. Tests „Heute: Filter, Sortierung, Auswahl“. | Mit Tagesleiste sind es auf dem kleinsten Handy genau drei Einträge, nicht mehr. |
| D02 Layout | umgesetzt | Fünf Ziele unten (`lib/navtree.ts`, Test „Navigation (V5)“). iPad quer: Leiste 88 px, Liste 400 px, Detail daneben (E2E gemessen). Eine Fläche je Block mit feinen Trennlinien, eine gemeinsame Zeile (`components/EventRow.tsx`). Teamnamen 16 px, Listenstände 21 px, Detailstände 40 bis 56 px. | Kein Test auf echtem Gerät. |
| D03 Match Center | umgesetzt für echte Fußball-, NBA- und NHL-Spiele, Demo für die übrigen Sportarten | `app/spiel/[id]/page.tsx`, `components/MatchLive.tsx`, `components/MatchHead.tsx`, `components/parts.tsx`. Kopf mit Teilnehmern, Stand, Phase und Datenstand, „Was habe ich verpasst?“ (`lib/visit.ts`), nur vorhandene Module. | Aufstellungen nur, wenn die Quelle sie liefert. Kein Spielverlauf für NBA und NHL (Quelle liefert in der Tagesübersicht keinen). |
| D04 Vorgehen | umgesetzt | Diese Datei, Vorher-Bilder, Entwurfsvergleich, Liste der Verbesserungen unten, kleine lokale Commits. | |

## V01–V10 (Videokorrekturen)

| Kennung | Stand | Beleg | Offen |
|---|---|---|---|
| V01 Filter in Heute | umgesetzt | Filter und Sortierung wirken ohne Serverumweg. E2E lokal: Sortierung Median 33 ms, Sportfilter Median 14 ms (je 5 Messungen, Grenze 100 ms). „Gerade läuft kein Fußball“ mit nächstem bestätigtem Start, Ladefehler und fehlende Abdeckung getrennt. Tests `nextConfirmed`, `applyFilter`, `blocksByTime`, `blocksByComp`. | Messung nur lokal auf einem Rechner, nicht auf einem Handy im Mobilfunk. |
| V02 Live-Zentrale | umgesetzt | Phasen vor Beginn, live, Pause, beendet, verlegt, abgesagt, unterbrochen und „Daten verzögert“ (`lib/ev.ts`, `isStale`). Basketball mit Viertel und Restzeit, Stand je Team, echte Abrufzeit des Stands. Nach dem Anpfiff wird keine Analyse mehr neu gerechnet; gezeigt wird nur die vor Beginn gespeicherte Vorhersage, klar als solche benannt. iPad: Liste links, Spiel rechts, bis zu vier Felder parallel (E2E: null, ein und vier Live-Events, langsame Verbindung, offline). | Gegen echte Live-Spiele in Produktion noch nicht beobachtet. Die gespeicherte Vorhersage trägt kein eigenes Datum, nur „vor Spielbeginn gespeichert“. |
| V03 Ligen und Tabellen | umgesetzt | Eine Teamkomponente (`components/Crest.tsx`) in Tabelle, Zeile, Suche und Detail. Monogramm ohne Bild, ohne Bildfreigabe oder wenn das Bild nicht lädt. Bildadressen nur von den Bildservern der Quelle. E2E: Kopfzeile bleibt beim Scrollen stehen, auf dem Handy bleiben Platz, Verein, Spiele, Differenz und Punkte, Tipp auf den Verein öffnet das Profil. | Wappen sieht nur, wer ein freigegebenes Gerät hat. Für die öffentliche Vorschau bleiben Monogramme, bis die Bildrechte geklärt sind (Schalter `TEAM_LOGOS=1`). |
| V04 Spielplan | umgesetzt | Fortlaufende Liste für heute und 29 weitere Tage, in zwei Abschnitten nachgeladen, ohne Weiterblättern, mit letztem Termin in den Daten (`app/ligen/[slug]/page.tsx`, `lib/days.ts`). Vereinsprofil mit kommenden Spielen und Glocke (`app/team/[slug]/[id]/page.tsx`). Tests: Tag 30, Zeitzonenwechsel, Doppelte. E2E: „Zurück“ erhält Sportart, Sortierung und Position; ein verlegtes Spiel steht in eigenem Block und nie als beendet; fehlen Tage, sagt der Abschluss „unvollständig geladen“ statt „keine Spiele“. | Verlegungen erscheinen, sobald die Quelle sie meldet. Vereinsprofil: eigener Wettbewerb 30 Tage, andere angebundene Wettbewerbe 7 Tage. |
| V05 Orientierung | umgesetzt | Gezeichnete Icons für sieben Sportarten und alle Bereiche (`components/SportIcon.tsx`). „Ligen und Tabellen“ öffnet die Übersicht, der Pfeil klappt nur ein und aus, die Gruppe der offenen Liga bleibt bei Direktlink und Neuladen offen (`components/LeagueNav.tsx`, `components/Shell.tsx`). | |
| V06 Nachrichten | umgesetzt | Großer Aufmacher, darunter kompakte Meldungen mit Quelle, Zeit und passender Partie, keine doppelten Artikel (`lib/news.ts`, `app/nachrichten/page.tsx`, Tests „Nachrichten (V06)“). | Der Aufmacher ist die neueste Meldung mit Bild, keine redaktionelle Wertung. Eine Partie wird nur verknüpft, wenn die Überschrift einen Verein eindeutig nennt, der Anstoß höchstens 36 Stunden von der Meldung entfernt liegt und kein Wort auf ein anderes Team des Vereins deutet (Frauen, Nachwuchs, zweite Mannschaft). Die Zuordnung ist automatisch und kann im Einzelfall danebenliegen, das steht auf der Seite. Lokal mit zwei erfundenen Testfeeds geprüft, die echten Feeds waren aus der Bauumgebung nicht erreichbar. |
| V07 Meine Tipps | umgesetzt | Persönlicher Tagesplan (`components/MyTips.tsx`, `lib/track.ts`). E2E: Glocke allein erzeugt einen Eintrag ohne Tipp, bleibt nach Neuladen, Entfernen der Glocke löscht den Stern nicht, „Auf diesem Gerät“. Leerer Plan zeigt sofort die Auswahl kommender Events. | Gespeichert im Browser dieses Geräts, kein Abgleich zwischen Geräten. |
| V08 Analyse und Premium | umgesetzt | Analyse öffnet die Analyse eines Spiels und eine Auswahl, Modellbilanz liegt unter „Modellgüte“. Kernaussage, drei Faktoren, Gegenargument, Datenstand, Unsicherheit, Einfach und Detailliert, „Was hat sich geändert?“, Vergleich (`lib/analyse.ts`, `components/AnalyseView.tsx`). NBA ohne Heimbonus an neutralem Ort (Test „NBA-Modell an neutralem Ort“). Unter jeder Analyse steht „Einfaches Modell, nicht validiert“. Keine Häufigkeitsaussagen; ein Spiel ohne klaren Favoriten heißt „Offenes Spiel“; Eishockey wird als reguläre Spielzeit benannt (Tests „Analyse in Worten“). Quoten nur unter `/analysen/werkzeuge` für freigegebene Geräte (E2E: Startseite ohne Quoten, Gast gesperrt, auch bei abgewandelter Schreibweise des Pfads). | Das Modell ist einfach und nicht validiert. Analysen gibt es nur vor dem Spiel. |
| V09 Kampfsport | Demo | Von Heute über MMA zum Demo-Kampfabend „Arena 08“: Fightcard, Vergleich, Glocke am Vorkampf, eigene Rundenwertung, „Termin geschätzt“ gegen tatsächlichen Start (`components/FightNight.tsx`, `lib/fight.ts`). Die normale Ansicht sagt, dass keine Datenquelle angebunden ist, und nennt OKTAGON MMA, GMC, UFC und PFL als Ziel. | Keine echten Kämpfe. Anbieter und Rechte sind nicht geklärt. |
| V10 Farbe und Größe | umgesetzt | Zartes Grün „Führt“ und zartes Rot „Liegt zurück“ nur im laufenden Spiel bei eindeutiger Führung, sonst neutral (`lead`, Tests „Statusfarben“). Gleich breite Ziffern, keine schwarzen Titelbalken mehr. E2E: Touchziele mindestens 44×44 auf 15 Seiten, Handy und iPad quer, einschließlich aller Umschalter. | In der schmalen Handyliste stehen Farbe und Pfeil, der Text „Führt“ steht im Spielkopf, in breiten Zeilen und für Vorleseprogramme. |

## F01–F20

| Kennung | Entscheidung | Stand | Beleg und Dateien | Offen |
|---|---|---|---|---|
| F01 Meine Tipps | JA | umgesetzt | wie V07 | Push gibt es nicht: „In der App gemerkt · Push aus“. |
| F02 Sportarten ausblenden | NEIN | ausgeschlossen | Es gibt keine solche Einstellung. | |
| F03 TV- und Streamingführer | NEIN | ausgeschlossen | Nicht vorhanden. | |
| F04 Bis zu vier Live-Events | JA | umgesetzt | `components/Today.tsx` (Parallel verfolgen, Tauschfrage beim fünften) | Statistik je Feld, gespeichertes Layout. |
| F05 Verzögerung von Meldungen | NEIN | ausgeschlossen | Nicht vorhanden. | |
| F06 Kampferinnerung | JA | Demo | `lib/fight.ts` (`reminderFor`, `dueOnStart`), Tests „Kampfabend“ | Echte Fightcards, Push. |
| F07 Eigene Rundenwertung | JA | Demo | `lib/fight.ts` (`callRound`, `lockCard`, `cardTotals`), `components/FightNight.tsx` | Offizielle Wertungen aus einer Quelle, Community-Auswertung. |
| F08 Direktvergleich | JA | Demo, bei Fußball Form und direkte Duelle echt | `components/DemoCenter.tsx`, `components/MatchFacts.tsx` | Frei wählbare Teams und Personen. |
| F09 Wer käme jetzt weiter? | JA | offen | | Regelwerke je Wettbewerb. |
| F10 E-Sport und Patches | JA | Demo (Teil) | Demo-Events mit Serie, Karten und Rangliste. | Patch-Vergleich, Datenquelle. |
| F11 KI-Sportpodcast | JA | offen | | Sprachausgabe kostet Geld und braucht eine Freigabe. |
| F12 Einsteiger und Experten | JA | umgesetzt | Umschalter Einfach und Detailliert, gleiche Zahlen, kein Sprachmodell | Tiefere Daten (Aufstellung, Ausfälle). |
| F13 Was wäre, wenn? | JA | offen | | Validierte Modelle. |
| F14 Änderungen gelesener Analysen | JA | umgesetzt auf dem Gerät | `changedSince`, `readSnap` in `lib/analyse.ts` | Hinweis von außen, Verlauf auf dem Server. |
| F15 Creator-Video-Feed | JA | offen | | Videospeicher, Moderation, Recht. |
| F16 Widersprüchliche Creator-Aussagen | JA | Demo (Teil) | Thesenprüfung mit „Eingetroffen“, „Nicht eingetroffen“, „Offen“, „Meinung“ (`lib/thesis.ts`, Tests „Creator-Thesen“) | Gegenüberstellung zweier Aussagen. |
| F17 Creator-Programm | BEDINGT | gesperrt | Regeln der Thesenprüfung unter `/analysen/creator`. | Programm (Bewerbung, Profil, Rechte) nicht gebaut. Bezahlkanäle: Entscheidung von Noah offen, nichts dazu eingebaut. |
| F18 Private Live-Räume | JA | offen | | Moderation, Datenschutz, Echtzeitkanal. |
| F19 Premium auf Zeit für Credits | JA | offen | Der Shop ist geschlossen: `POST /api/credits` antwortet mit 409 und bucht nichts ab. | Prämie, Vorgangs-ID, Prüfung gegen Doppelbuchung. |
| F20 Jahresrückblick | JA | offen | | Ein Jahr Nutzungsdaten. |

## X01–X15

| Kennung | Stand | Anmerkung |
|---|---|---|
| X01 KI-Sportassistent | Teil | Besteht für freigegebene Geräte. Neu: Unter jeder Antwort steht gemessen, ob die Websuche lief, mit Fundstellen (`readWeb` in `lib/ai.ts`). Die Zahl „Selbsteinschätzung der KI“ stammt vom Sprachmodell und ist so beschriftet; ob sie bleiben soll, entscheidet Noah. Einstieg über konkrete Fragen im Event fehlt. |
| X02 Universelle Suche | Teil | Suche in Heute über Teams und Wettbewerbe, ohne Akzente und Umlaute. Athleten, Creator und der Sprung zum nächsten Spiel fehlen. |
| X03 Spieler-Ratings | offen | |
| X04 Momentum | offen | |
| X05 Community-Ligen | offen | |
| X06 Sportkalender | Teil | Meine Tipps zeigt gemerkte Events aller Sportarten nach Tagen. Kalenderexport fehlt. |
| X07 Verletzungsradar | offen | Keine verifizierte Quelle. |
| X08 Premium auf Probe | offen | Hängt an F19. |
| X09 Modellhistorie | unverändert | Besteht unter „Modellgüte“, in diesem Umbau nicht neu geprüft. |
| X10 Widgets | offen | |
| X11 Sprachen | offen | Nur Deutsch. |
| X12 Offizielle Highlights | offen | |
| X13 Transferzentrum | offen | |
| X14 Fight Night Center | Demo | wie V09 |
| X15 Persönliches Sportprofil | offen | |

## Verbesserungen gegenüber dem Stand davor

1. Die erste Ansicht ist der Sporttag, nicht mehr Titel und Nachrichten.
2. Auf 390×844 stehen drei vollständige Ergebniszeilen vor dem Scrollen, vorher keine.
3. Filter und Sortierung reagieren ohne Ladezeit.
4. Sportfilter ändern Titel, Zähler und Liste gemeinsam.
5. „Gerade läuft kein Fußball“ nennt den nächsten bestätigten Start.
6. Ladefehler, fehlende Abdeckung und „nichts los“ sind drei verschiedene Meldungen.
7. Netzfehler heißen „Quelle nicht erreichbar“ statt „fetch failed“.
8. Eine einzige Ergebniszeile für alle Listen.
9. Eine Liga ist eine durchgehende Fläche statt vieler Einzelkarten.
10. Fünf feste Ziele unten auf dem Handy.
11. Schmale Leiste links auf breiten Bildschirmen.
12. iPad: Liste links, geöffnetes Event rechts.
13. Die Auswahl rechts bleibt bei einer Datenaktualisierung stehen.
14. Bis zu vier Events parallel.
15. Neue Farbwelt: Elfenbein, Aubergine, Himbeerpink, Flieder.
16. Dunkles Design in dunklem Violett statt Schwarz.
17. Eigene Schrift (Barlow und Barlow Condensed), selbst ausgeliefert.
18. Ziffern gleich breit, Stände groß und ruhig.
19. Grün und Rot nur für Spielzustände, immer mit Symbol.
20. Keine schwarzen Titelbalken mehr.
21. Gezeichnete Icons statt Emojis, sieben Sportarten unterscheidbar.
22. Monogramme, wenn ein Wappen fehlt oder nicht lädt.
23. Spielkopf mit Phase, Datenstand und Quelle.
24. „Was habe ich verpasst?“ seit dem letzten Besuch.
25. Basketball zeigt Viertel und Restzeit, Eishockey das Drittel.
26. Vorab-Prognosen sind im laufenden Spiel als solche gekennzeichnet.
27. Tabellen mit Wappen, stehender Kopfzeile und Link zum Verein.
28. Spielplan als fortlaufende Liste über 30 Tage.
29. Vereinsprofil mit kommenden Spielen und letzten Ergebnissen.
30. Nachrichten mit großem Aufmacher und Link zur Partie, ohne Dubletten.
31. Meine Tipps als Tagesplan, Stern, Glocke und Tipp getrennt.
32. Der Tipp-Knopf erscheint nur, wo ein Tipp angenommen wird.
33. Analyse zeigt eine Analyse, die Modellbilanz heißt „Modellgüte“.
34. Analyse in zwei Tiefen und mit „Was hat sich geändert?“.
35. NBA-Modell ohne Heimbonus an neutralem Ort.
36. Quoten sind von der Startseite verschwunden und liegen in einem getrennten Werkzeug.
37. Alle sieben Sportarten sind sichtbar, auch ohne Datenquelle, mit ehrlichem Hinweis.
38. Demo-Sportabend und Demo-Kampfabend mit dauerhaftem Hinweis „Demo · Beispieldaten“.
39. Profil als Sammelstelle für Einstellungen, Premium, Shop, Datenquellen und Rechtliches.
40. Gäste der Vorschau lösen keine gesperrten Abfragen mehr aus.
41. Der Assistent zeigt gemessen an, ob er im Netz gesucht hat.
42. Die Liste „Was läuft, was kommt“ unterscheidet aktiv, Demo und in Vorbereitung.
43. Der Stand trägt die echte Abrufzeit bei der Quelle. Ist sie unbekannt oder älter als drei Minuten, steht im laufenden Spiel „verzögert“.
44. Verlegte, abgesagte und unterbrochene Spiele erscheinen nie als beendet.
45. Nach dem Anpfiff wird keine Analyse mehr aus der aktuellen Tabelle gerechnet.
46. Der Spoiler-Schutz wirkt in der neuen Oberfläche und lässt sich je Ansicht aufheben.
47. „Zurück“ stellt Sportart, Sortierung und Position wieder her.
48. Bei mehr als 30 Spielen im Zeitfenster werden die Stände reihum aktualisiert statt gar nicht.
49. Das Menü führt den Tastaturfokus, die Reiter lassen sich mit Pfeiltasten wechseln.

## Unabhängige Prüfung

Zwei Reviewer-Agenten haben den echten Diff gelesen (nur gelesen, nichts ausgeführt). Behoben wurde:

- Analyse nach dem Anpfiff: Sie kam aus der aktuellen Tabelle und hieß trotzdem „vor dem Spiel gerechnet“. Jetzt gibt es Analysen nur vor dem Spiel, danach nur die gespeicherte Vorhersage.
- Verlegte und abgesagte Spiele konnten als „beendet“ erscheinen (Nachrichten, Vereinsprofil, Match Center). Der Zustand kommt jetzt überall aus einer Funktion (`stateOf`).
- „STATUS_SUSPENDED“ wurde wegen der Buchstabenfolge PEN als „n. E.“ gelesen. Penalty- und Elfmeterschießen gelten nur noch bei den festen Meldungen der Quelle.
- „Stand HH:MM“ zeigte die Zeit des Seitenaufbaus. Jetzt trägt jeder Stand die Zeit des tatsächlichen Abrufs (`scoreboardDayStamped`), und ein Stand gilt nur als Paar.
- Die Werkzeugseite mit Quoten weist Gäste jetzt selbst ab, zusätzlich zur Pfadregel. Die Pfadregel prüft den dekodierten Pfad.
- Das Vereinsprofil lädt den Saisonspielplan nur noch für Nummern, die in Tabelle oder Spielplan der Liga vorkommen.
- Aussagen wie „Vorteil (50 %)“ und „in 5 von 10 solchen Spielen“ sind entfernt; das Fußball- und das Eishockey-Modell sind als nicht validiert gekennzeichnet.
- Nachrichten: Zeitfenster von 36 Stunden und Ausschlusswörter für andere Teams des Vereins.
- Erinnerungen per Telegram wurden als pünktlich versprochen. Der Text sagt jetzt, dass der Zeitgeber fehlt.
- Touchziele unter 44 px (Umschalter, Pillen, Zurück), fehlende Fokusführung im Menü, Reiter ohne Pfeiltasten, Tabellenköpfe ohne ausgeschriebene Namen.
- Demo: Der Hinweis bleibt beim Scrollen sichtbar, Demo-Meldungen tragen „Demo“, Demo-Einträge zählen in Meine Tipps nicht mit.
- Spoiler-Schutz und „Zurück“ waren in der neuen Oberfläche wirkungslos (eigene Funde beim Nachtesten).

Nicht behoben, bewusst offen:

- Die Seitensperre hat eine ältere Ausnahme für Adressen, die auf `.png`, `.jpg`, `.svg`, `.ico` oder `.webp` enden. Kein Weg zu geschützten Inhalten gefunden, die Regel sollte aber enger werden.
- Die Zahl „Selbsteinschätzung der KI“ im Assistenten bleibt, bis Noah entscheidet.
- Für `GET /api/tipp?mine=1` gibt es nur die Browser-Prüfung (Gast 401, Testgerät 200), keinen Test mit zwei Geräten.

## Offene Einschränkungen

- Kein Test auf einem echten iPad oder iPhone.
- Live-Verhalten nur gegen nachgebaute Antworten geprüft. Ob die Quelle unterbrochene Spiele so meldet, wie hier angenommen, ist offen.
- Das Analysemodell ist einfach und nicht validiert. Es gibt keine Aussage über Gewinn.
- Wappen kommen direkt von der Quelle und sind nur für freigegebene Geräte eingeschaltet. Bildrechte sind nicht geklärt.
- Recht: 18+, Glücksspiel- und Werberecht, Datenschutz, Nutzungsbedingungen von ESPN, OpenLigaDB und den RSS-Quellen, Name und Marke sind nicht anwaltlich geprüft. Vor einer Veröffentlichung nötig.
- Der sichtbare Name „ValueBet Pro“ ist ein Platzhalter (`lib/brand.ts`).
- Die ältere Werkzeugseite `/analysen/werkzeuge` nutzt die neuen Farben, aber noch die alten Karten.
- Erinnerungen per Telegram brauchen weiterhin einen Zeitgeber, den das kostenlose Hosting nicht bietet.
