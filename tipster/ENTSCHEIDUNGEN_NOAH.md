# Entscheidungen von Noah (Stand 2026-12-19, 21:55)

Quelle: Noahs Antworten im Chat. Alles hier ist eine Produktentscheidung, keine rechtliche Freigabe.

## Festgelegt
- Sportarten in Version 1: Fussball, NBA, NHL.
  - Offen/ungeprueft: NBA-Modell ist nicht gebaut, NHL-Tipps sind im Code bewusst deaktiviert. Bis ein Modell geprueft ist, zeigen wir dort nur Spiele und Daten, keine Tipps.
- Altersgrenze: ganze App ab 18 (bis ein Anwalt etwas anderes sagt).
- Start: privat mit 5 bis 10 Testern, erst danach oeffentlich.
- Bezahlen: NICHT "erst alles kostenlos". Stattdessen kurze Testphase (1 bis 3 Tage), danach abgespeckte Free-Version, Premium schaltet mehr frei.
  - Grund (Noah): Wer alles gratis sieht, screenshottet die Quoten und kuendigt nie. Mit mehreren Accounts wuerde man Testphasen wiederholen.

## Ergaenzt 21:55 bis 22:05
- Testphase: 3 Tage voller Zugriff, pro Geraet eine, E-Mail bestaetigen. Ganz verhindern laesst sich Missbrauch nie.
- Free danach (Livescore-aehnlich): Tagesspiele, Ergebnisse, Aufstellungen (Quelle noch ungeprueft), Spielanalyse OHNE Quoten und OHNE Wahrscheinlichkeiten. Dazu Free Pass, Tippspiel, Punkte (Store-Punkte), Rangliste.
- Premium: Analyse mit Wahrscheinlichkeiten aus mehreren Richtungen, nur fuer verifizierte Volljaehrige (Noah will Ausweispruefung). Spaeter Creator-Inhalte in derselben App.
- Store-Punkte sollen sich in Premium-Monate und spaeter ggf. Gutscheine/Geld einloesen lassen (Noah zahlt sie selbst am Monatsende).

## Offene Punkte / Warnungen von Claude
- Ausweispruefung braucht einen externen Anbieter (kostet pro Pruefung, neues Konto, Datenschutz). Nur nach Noahs Zustimmung. Wir speichern keine Ausweisdaten selbst.
- Punkte nur fuer das Eintragen (Aktivitaet) sind unkritischer. Doppelte Punkte fuer richtige Tipps naeher an Gewinnspiel/Glücksspielrecht: Anwalt entscheidet. Bis dahin nur Premium-Tage/Kosmetik, Gutscheine/Geld bleiben inaktive Konfiguration.
- Tipps von Nutzern verbessern unser Poisson-Modell nicht. Sie bringen Bindung und eine Vergleichs-Rangliste. Gegen Spam-Tipps: nur verschiedene Spiele zaehlen, Tageslimit.
- Monatliches Gutschein-Budget muss gedeckelt sein (Noah ist knapp bei Kasse).
- Altersgrenze: Tippspiel/Punkte-Einloesung ab 18 vorgeschlagen, Anwalt prueft.
- Preis und Tarife (9 bis 25 EUR/Monat waren genannt) noch offen.

## Ergaenzt 22:10 (Noah)
- Ausweispruefung bei Premium-Abo: Noah ja (Zahlung und Pruefung beim Abschluss). Umsetzung erst nach seiner Zustimmung zu Anbieter und Kosten.
- Altersbestaetigung ("ich bin 18") zum Start fuer Tester, Ausweis erst bei Premium-Start.
- Free/Livescore-Teil nicht ab 18, Premium (mit Quoten/Wahrscheinlichkeiten) ab 18.
- Punkte nur fuer Aktivitaet (z. B. Tipps eintragen, Wochen-Serie), Rangliste gegen die Community, Gewinn der Rangliste z. B. Premium-Monate (auch zum Verschenken). Gutscheine/Geld erst bei Einnahmen und mit Budgetdeckel.
- Community-Tipp (Durchschnitt aller Nutzer) und Nutzer-Analyse neben der KI-Analyse. Unsinns-Tipps (z. B. 10:0) per festen Regeln ausfiltern, nicht per KI.
- Creator-Analysen spaeter.

## Warnung von Claude (22:12)
- Rechenbeispiel Noah: 50 Punkte/Tag, nach 30 Tagen 50 EUR pro Nutzer. Das ist mehr als ein Premium-Abo einbringt und laesst sich mit Fake-Accounts abgreifen. Einloesewerte muessen klein sein und ein festes Monatsbudget haben.
- Punkte gegen Geldwert nur 18+ und nach Anwaltscheck.

## Hinweise
- Gating ist im Code vorbereitet, aber aus (`PLAN_GATING=false`), bis Noah die offenen Punkte entschieden hat.
- Kein Bezahlen, keine Preise und keine Werbung nach aussen ohne Noahs Freigabe und Anwaltscheck.
