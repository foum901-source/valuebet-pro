# Free und Premium (Konzept, Stand 19.12.2026)
Entwurf. Nichts davon ist aktiv: `PLAN_GATING=false` in `lib/plan.ts`. Keine Zahlung gebaut.

## Grundidee
Premium lohnt sich allein durch das Abo. Belohnungen (Credits, Level, Serien) sind ein Bonus, kein Grund zum Zahlen und kein Glücksspiel.

## Free
Spiele, Modellwahrscheinlichkeiten, Tippspiel mit Punkten, Credits verdienen, Erinnerungen, Wochenrückblick, Community.
## Premium (Preis offen, 9 bis 25 EUR/Monat angedacht)
Marktquote zum Vergleich, Premium-Analyse (ausführlicher, mit Begründung und Unsicherheit), tiefe Statistik, frühere Aufstellungs-Hinweise, keine Werbung. Wer nie tippt, hat trotzdem den vollen Nutzen.

## Credits (Bonus)
Nur verdient (richtiger Tipp, Serien, Level), nie kaufbar, keine Auszahlung, kein Geldwert. Einlösbar in der App: Boost, Rahmen, 1 Monat Premium. Zahlen in `CREDIT_RULES`/`REWARDS`.

## Rechtlich (Einschätzung aus Recherche, KEINE Rechtsberatung)
- Bezahlabo für Analyse-Inhalte ist etwas anderes als bezahlte Teilnahme an einem Preisspiel. Geldpreise nur für zahlende Nutzer riskieren die Einstufung als Glücksspiel (Entgelt plus Zufall). Deshalb: keine Geldpreise, keine Echtgeld-Gutscheine, bis eine Anwältin zugestimmt hat.
- Credits einlösen gegen App-Funktionen ist der unkritischere Weg, solange sie nicht kaufbar oder auszahlbar sind.
- Analysen nicht als sichere Tipps oder Gewinnversprechen bewerben. Keine Bookmaker-Links. 18+.
- Offen für die Anwältin: Werbung (TikTok), Abo-Bedingungen und Widerruf, Impressum, Datenschutz, Nutzerinhalte.

## Ergänzung 19.12. 03:12 (Wunsch des Betreibers)
- Free soll großzügig sein, damit Nutzer davon erzählen: alle Spiele sehen, tägliche Tagesanalyse (Tagesüberblick) kostenlos, kostenloser Fortschrittspfad (Level, Serien, Credits).
- Premium zieht über echten, sichtbaren Mehrwert (siehe oben), nicht über Druck. Umgesetzt wird ein ehrlicher Upsell: Premium-Bereiche sind in Free als Vorschau mit klarer Beschreibung zu sehen ("Das bekommst du mit Premium"), ohne künstliche Verknappung, ohne Fake-Countdowns, ohne Schuldgefühle.
- Grund: Irreführende Dringlichkeit und Druck sind nach UWG angreifbar und kosten Vertrauen, das hier das Hauptkapital ist. Die Anwältin soll Preisangaben und Abo-Bedingungen prüfen.
- Marketing-Ideen (TikTok): Wochenrückblick-Karte, "Überraschung der Woche", Bilanz offen zeigen, auch Fehlschläge. Keine Gewinnversprechen.

## Pass (Ergänzung 19.12. 03:15)
Drei Ebenen: Free (alles Wichtige plus kostenloser Pfad), Premium (Analysen, Marktquote), optionaler Pass für Spieler (zweiter Belohnungspfad, gekauft, durch richtige Tipps erspielt). Config: `lib/pass.ts`, inaktiv.
Rechtlich kritisch: Bezahlter Pass plus erspielbare Echtgeld-Gutscheine kann als Glücksspiel gelten (Entgelt, Gewinn, Ausgang überwiegend vom Zufall abhängig; Sporttipps gelten eher als Zufall). Deshalb im Pass nur In-App-Belohnungen ohne Geldwert (Rahmen, Titel, Boosts, Credits, Premium-Tage). Gutscheine nur im kostenlosen Pfad, ohne Bezahlung, mit Teilnahmebedingungen, und erst nach Anwaltsfreigabe. Alternative: Anwalt fragt, ob ein Modell mit festen Schwellen (Skill-Meilensteine statt Verlosung) zulässig ist.
