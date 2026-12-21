# Designsystem (Version 5)

Stand 2026-12-20. Die Werte stehen in `app/v5.css` (wird nach `app/globals.css` geladen). Ältere Seiten übernehmen die neue Farbwelt, weil die alten Namen (`--s1`, `--gold` und so weiter) neu belegt sind.

## Farben

| Rolle | Hell | Dunkel |
|---|---|---|
| Hintergrund | Elfenbein `#FBF6EB` | Dunkles Violett `#171020` |
| Fläche, Fläche 2 | `#FFFCF6`, `#F3ECDD` | `#261A34`, `#31233F` |
| Linie | `#E6DDCB` | `#3A2B4B` |
| Text, gedämpft | Aubergine `#20152F`, `#6A6073` | `#FBF6EB`, `#B3A8C0` |
| Akzent | Himbeerpink `#B40756` | `#FF77AC` |
| Analysebereiche | Flieder `#E7DDFB` | `#3A2A52` |
| Führt | Grün `#1F6B3A` auf `#E2F0E1` | `#8BE0AE` auf `#17362A` |
| Liegt zurück | Rot `#A32330` auf `#F8E1E0` | `#FFA3AE` auf `#40192A` |
| Navigationsleiste | Aubergine `#20152F` | `#0F0A16` |

Regeln:

- Grün und Rot stehen nur für Spielzustände: „Führt“ und „Liegt zurück“ im laufenden Spiel bei eindeutiger Führung, Sieg und Niederlage in Ergebnislisten. Bei Gleichstand und vor Beginn bleibt alles neutral. Jede Statusfläche trägt zusätzlich ein Symbol oder Text.
- Es gibt keine grüne Markenfläche. Bestätigungen und Prüfungsergebnisse (zum Beispiel „Eingetroffen“) sind fliederfarben oder neutral.
- Jede Sportart hat eine kleine Akzentfarbe für ihr Icon (`--sp`). Sie ist nie Fläche und nie Statusfarbe.
- Die frühere Auswahl einer eigenen Akzentfarbe ist entfernt. Die Farben sind Teil der Marke.

## Kontrast

Berechnet nach WCAG 2 aus den Werten oben. Alle Paare liegen über 4,5 : 1.

| Paar | Vordergrund | Hintergrund | Verhältnis |
|---|---|---|---|
| Text auf Elfenbein | #20152F | #FBF6EB | 16.11 : 1 |
| Text auf Fläche | #20152F | #FFFCF6 | 16.95 : 1 |
| Gedämpft auf Elfenbein | #6A6073 | #FBF6EB | 5.51 : 1 |
| Gedämpft auf Fläche 2 | #6A6073 | #F3ECDD | 5.05 : 1 |
| Gedämpft auf Flieder | #6A6073 | #E7DDFB | 4.57 : 1 |
| Text auf Flieder | #20152F | #E7DDFB | 13.34 : 1 |
| Himbeerpink auf Elfenbein | #B40756 | #FBF6EB | 6.27 : 1 |
| Himbeerpink auf Flieder | #B40756 | #E7DDFB | 5.20 : 1 |
| Weiß auf Himbeerpink (Knopf) | #FFFFFF | #B40756 | 6.76 : 1 |
| Führt | #1F6B3A | #E2F0E1 | 5.52 : 1 |
| Liegt zurück | #A32330 | #F8E1E0 | 5.93 : 1 |
| Warnung auf Elfenbein | #8A5A00 | #FBF6EB | 5.50 : 1 |
| Leiste: gedämpft | #B8ADC6 | #20152F | 8.13 : 1 |
| Leiste: aktiv | #FF77AC | #20152F | 7.02 : 1 |
| Dunkel: Text auf Fläche | #FBF6EB | #261A34 | 15.22 : 1 |
| Dunkel: gedämpft auf Fläche 2 | #B3A8C0 | #31233F | 6.43 : 1 |
| Dunkel: gedämpft auf Flieder | #B3A8C0 | #3A2A52 | 5.68 : 1 |
| Dunkel: Pink auf Fläche | #FF77AC | #261A34 | 6.63 : 1 |
| Dunkel: Knopftext auf Pink | #20152F | #FF77AC | 7.02 : 1 |
| Dunkel: Führt | #8BE0AE | #17362A | 8.37 : 1 |
| Dunkel: Liegt zurück | #FFA3AE | #40192A | 7.98 : 1 |

Das knappste Paar ist gedämpfter Text auf Flieder (4,57 : 1). Dort keine kleineren Schriftgrößen als 12 px verwenden.

## Schrift

- Text: **Barlow** 400, 500, 600. Überschriften, Stände und Uhrzeiten: **Barlow Condensed** 700, für Titel kursiv.
- Beide stehen unter der SIL Open Font License 1.1 (`app/fonts/OFL-Barlow.txt`) und werden von der App selbst ausgeliefert. Es gibt keinen Abruf bei Dritten.
- Ziffern sind gleich breit (`tabular-nums`).
- Größen: Teamnamen in Listen 16 px, Stände in Listen 21 px, Stände im Spielkopf 40 bis 56 px, Seitentitel 30 bis 36 px.

## Formensprache

- Das Erkennungszeichen ist die Schräge: der pinke, geneigte Strich unter Titeln, die geneigte Statusfahne im Spielkopf, die beiden Balken der Marke.
- Flächen sind flach, ohne Schatten und ohne Verläufe. Eine Liga oder ein Tag ist eine durchgehende Fläche mit feinen Trennlinien.
- Icons sind gezeichnet (`components/SportIcon.tsx`), Strichstärke 1,7. Keine Emojis in der Bedienung.
- Wappen: `components/Crest.tsx` ist die eine Teamkomponente. Ohne Bild, ohne Bildfreigabe oder wenn das Bild nicht lädt, erscheint ein Monogramm aus zwei Buchstaben in einer von vier Tönungen.

## Layout

| Breite | Aufbau |
|---|---|
| unter 760 px | eine Spalte, fünf Ziele unten: Heute, Meine Tipps, Analysen, Community, Profil |
| ab 760 px | Liste (höchstens 400 px) und daneben das geöffnete Event, Ziele weiter unten |
| ab 1100 px | Leiste links mit 88 px, Liste, Detailfläche |

Touchziele sind mindestens 44×44 px. Bewegung ist sparsam und wird bei „Bewegung reduzieren“ abgeschaltet. Der Fokusring ist sichtbar.

## Bilder

- Vereinswappen kommen direkt von der Datenquelle und sind nur für freigegebene Geräte eingeschaltet (`lib/media.ts`). Für die öffentliche Vorschau bleiben Monogramme, bis die Bildrechte geklärt sind. Der Schalter dafür ist `TEAM_LOGOS=1`.
- Nachrichtenbilder kommen nur von den zugelassenen Hosts der jeweiligen Quelle.
- Eigene Fotografie gibt es nicht.

## Ergänzung V6.1
- Sportleiste (Heute, Live, Nachrichten): erster Eintrag „Auswahl“ mit feiner Trennlinie, danach „Meine“ und „Alle“ (Heute, Live) oder die Sportarten und ein Schalter am Ende (Nachrichten). Aktiv ist der schräge Balken in Himbeerpink wie bisher.
- Dialoge (`.v-dlg`): schmal von unten mit runden oberen Ecken, breit als Karte in der Mitte. Titel in der Display-Schrift, zwei Knöpfe nebeneinander, links der ruhige, rechts der Hauptknopf. Mindesthöhe der Knöpfe 48 px.
- Auswahlfelder (`.v-pk`): Icon in der Farbe der Sportart, Name, Kreis rechts. Gewählt: Rand in Himbeerpink, Fläche in Flieder, Haken im Kreis. Sportarten ohne Daten tragen den Zusatz „nur Demo“.
- Leseansicht (`.v-read`): Bild oben, Zeile mit Sportart, Quelle und Zeit, Überschrift in der Display-Schrift, Kurztext in 16,5 px, darunter „Dazu in der App“ und der Knopf zur Quelle mit dem Zeichen für fremde Seiten.
- Rückmeldung nach dem Antippen (`.v-pend`, in jedem Link): Der angetippte Eintrag der Navigation nimmt sofort die aktive Farbe an, der bisher aktive wird ruhig. Dauert das Laden länger als 150 ms, läuft ein 3 px hoher Balken in Himbeerpink: oben am Eintrag der unteren Navigation, rechts am Eintrag der Leiste, sonst am unteren Rand des Links. Bei reduzierter Bewegung steht der Balken still. Vorlesehilfen hören „Lädt“ aus einer festen Region im Layout. Einen grauen Platzhalter zwischen zwei Ansichten gibt es nicht mehr.
- Breit stehen Liste und geöffnete Meldung nebeneinander. Der Aufmacher der Liste ist dann eine Textkarte, damit kein Bild doppelt erscheint.

## Ergänzung V6.2
- Übersichten nutzen die ganze Fläche. Breit stehen Wettbewerbsblöcke in Spalten (ab 360 px je Spalte), die Zeilen sind breit etwas dichter (54 px statt 60 px).
- Oben rechts steht „Vor 3 Minuten aktualisiert“ mit einem Kreispfeil; ein Tipp holt die Ansicht neu, während des Ladens dreht sich der Pfeil. Auf dem Handy steht der Text in der Zusammenfassung unter den Filtern, oben nur der Pfeil.
- Modellgüte: eine große Zahl in Himbeerpink, darunter ein Satz mit Anzahl, Zeitraum und Vergleich mit Raten. Balkenpaare erwartet (hell, umrandet) gegen tatsächlich (pink). Fachkennzahlen in einem aufklappbaren Kasten.
- Redaktion: Karten mit Art und Wettbewerb (mit Flagge) über der Überschrift in der Display-Schrift; aufgeklappt jeder Satz mit kleinen Belegen darunter.
- Schnelltipp: Dialog mit drei großen Knöpfen untereinander; der aktuelle Tipp ist gefüllt.
- Kommentare: Kasten unter dem Match Center, Antworten eingerückt mit Linie links, Reaktionen als runde Knöpfe (mindestens 44 × 44).
