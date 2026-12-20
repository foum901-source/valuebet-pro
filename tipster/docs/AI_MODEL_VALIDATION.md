# Modellvalidierung
- Statistische Modelle rechnen, generative KI erklärt nur anhand vorhandener Daten. Keine erfundenen Wahrscheinlichkeiten.
- Fußball: Poisson aus Tabellenwerten, geschätzt, nicht validiert gegen zeitlich getrennte Daten.
- NBA (`lib/engine/basketball.ts`): Punkteschnitt mit Schrumpfung (5 Pseudospiele), Heimvorteil 2,5 und Streuung 12 sind unbelegte Setzungen. NICHT VALIDIERT. Ausgeschlossen von Bilanz, Tippspiel, Favoritenlisten, Teilen-Karte.
- Offen: zeitlich getrennte Tests (Brier, Log Loss, Kalibrierung, Stichprobengröße) gegen Basismodelle; neutrale Austragungsorte; Heimvorteil/Streuung empirisch bestimmen; Verletzungen/Ruhetage erst mit verlässlicher Quelle.
- Jede Analyse zeigt künftig: Datenstand, Quellen, Datenqualität, fehlende Infos, Modellversion, Einflussfaktoren, Unsicherheit, historische Güte.
