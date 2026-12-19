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

## Aufgaben, Einladungen, Pass+ (Ergänzung 19.12. 03:20)
- Missionen statt Glücksspiel: feste Aufgaben (Tag/Woche) bringen Credits. Config `lib/aufgaben.ts`, inaktiv.
- Einladungen: beide 1 Premium-Monat, sobald die eingeladene Person einen Monat bezahlt hat und nicht erstattet wurde; Deckel 6 Monate/Jahr; nur eine Stufe (kein Schneeball). Rechtlich prüfen lassen (Werberecht, Abo-Bedingungen).
- Follower-Pflicht auf Plattformen: Plattform-Regeln (TikTok/Instagram verbieten oft Belohnung für Follows oder verlangen Kennzeichnung) und Werbekennzeichnung klären, deshalb zunächst nur freiwillige Bonus-Aufgabe, nicht Voraussetzung.
- Echtgeld-Auszahlung pro Spiel (wie bei Token-Seiten): nicht bauen. Steuer, Zahlungsdienste-Recht, Jugendschutz und Plattform-Regeln machen das ohne Fachleute zu riskant.
- Pass+ als eigenes Produkt (kaufbar, auch für Free-Nutzer): Pfad aus Aufgaben, Credits und Rahmen/Titeln; Belohnungen ohne Geldwert. Gutscheine nur nach Anwaltsfreigabe.
- Bindung ja, Sucht-Mechanik nein: kein Dauerdruck, keine Verlust-Angst-Timer, keine Streak-Strafen, die zum Spielen nötigen. Das zielt auf ein Publikum mit Glücksspiel-Nähe und ist ethisch und rechtlich (Jugend-/Spielerschutz) heikel; Streaks bleiben Bonus, kein Verlust.

## Kosmetik und VIP (Ergänzung 19.12. 03:23)
Optional und nur Optik: Namensfarben, VIP-Abzeichen, Avatare, Rahmen (`lib/kosmetik.ts`, inaktiv). Kaufbar mit Credits oder später für Geld. Kein Vorteil bei Punkten oder Analysen. Analysen bleiben nur im Abo.
Credits gegen echte Waren (z. B. PSN-Gutschein): bewusst noch NICHT gebaut. Das ist Auszahlung mit Geldwert, wenn auch über Aufgaben statt Zufall: vorher Anwalt (Werbe-/Glücksspielrecht, Steuer, Jugendschutz, Anbieter-Bedingungen der Gutscheine). Wenn freigegeben, kommt es als weiterer Eintrag in `REWARDS`, nur im Pfad mit festen Aufgaben.
Besprechung mit Noah morgen ab 19 Uhr.

## Designs und Profilbilder (Ergänzung 19.12. 03:26)
- Akzent-Designs (Gold, Stadion, Ozean, Rubin, Karbon) sind gebaut, pro Gerät wählbar unter Einstellungen. Später: Teil des Premium-/VIP-Pakets oder per Credits freischalten (Kosmetik, kein Vorteil).
- Profilbilder mit echten Prominenten (z. B. Fußballstars): NICHT bauen. Persönlichkeits- und Bildrechte, Lizenzen und Marken (Vereine, Verbände) machen das ohne Verträge angreifbar. Stattdessen: eigene, erwachsen gestaltete Avatare (abstrakte Sport-Silhouetten, Wappen-Stil, Trikotnummern, Stadionlicht), kein Kinder-Comic-Look, Ton: seriös, locker, modern.
