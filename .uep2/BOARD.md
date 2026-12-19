# Mission Board

**Ziel:** ValueBet Pro (tipster) zu einer vertrauenswürdigen, schnellen Analyse-App mit nachprüfbarer Modellgüte ausbauen
**Scope:** Nur Ordner tipster; Pushs und Deployments nach grünen Prüfungen erlaubt; kein Geld, keine neuen Zugänge, nichts löschen, altes Projekt valuebet-pro unberührt
**Modus:** autopilot | **Freigabe:** ja
**Stop:** ca. 2 Stunden ab 19.12.2026 00:45 oder bei Unsicherheit, fehlgeschlagenen Tests, Risiko; Design erst am Ende
**Fortschritt:** 0/8 erledigt (Status, keine Qualitätsgarantie)

**Nächster Vorschlag:** Sicherheit und Datenschutz prüfen

- [ ] **M1 – Sicherheit und Datenschutz prüfen** [todo; P1]
  - [ ] Zugang, Admin-API, Cookie, Middleware geprüft
  - [ ] Supabase-Sicherheitsprüfung (Advisors) ohne offene kritische Funde
  - [ ] Keine Schlüssel im Code
- [ ] **M2 – Vertrauen in die Zahlen: Alter und Quelle sichtbar** [todo; P2]
  - Abhängig von: M1
  - [ ] Quote und Modellwerte zeigen Alter
  - [ ] Veraltete Daten markiert
  - [ ] Tests für Fehlerfälle
- [ ] **M3 – News und Aufstellungen aus öffentlichen Quellen** [todo; P3]
  - Abhängig von: M1
  - [ ] Quelle, Zeit, Link je Eintrag
  - [ ] Fehlerfall getestet
  - [ ] Keine kopierten Volltexte
- [ ] **M4 – Modell v2 nur bei Nachweis** [todo; P4]
  - Abhängig von: M2
  - [ ] Chronologischer Holdout
  - [ ] Brier besser als Basis, sonst nicht ausgeliefert
- [ ] **M5 – Favoriten und Merkliste** [todo; P5]
  - Abhängig von: M2
  - [ ] Funktion getestet
- [ ] **M6 – Zuverlässigkeit: Ausfallschutz, Gesundheits-Check, KI-Kostenwächter** [todo; P6]
  - Abhängig von: M2
  - [ ] Tests
  - [ ] Limit dokumentiert
- [ ] **M7 – Design dunkel und installierbare App-Ansicht** [todo; P7]
  - Abhängig von: M5
  - [ ] Build grün
  - [ ] Icon und Manifest vorhanden
- [ ] **M8 – Dokumentation und Abschlussbericht** [todo; P8]
  - Abhängig von: M1
  - [ ] Status-Dateien aktuell
  - [ ] Bericht

Automatische Prüfung bestätigt nur Struktur und vorhandene Nachweisreferenzen; nicht deren Wahrheit.
