// Zentrale Konfiguration der Fan-Credits und von PRO AI (ohne Serverzugriff, auch im Browser nutzbar). Logik: lib/economy.ts.
/** Belohnungen: Betrag und Tageslimit je Grund (Schutz vor Farming). Spam wird nicht belohnt, weil abgelehnte Texte nie hier ankommen. */
export const EARN = {
  kommentar: { delta: 2, cap: 10, label: "Kommentar geschrieben" },
  beitrag: { delta: 5, cap: 15, label: "Beitrag veröffentlicht" },
  hilfreich: { delta: 10, cap: 50, label: "Beitrag fand Anklang (drei Personen reagierten)" },
  tipp_richtig: { delta: 5, cap: 100, label: "Richtiger Tipp" },
  serie: { delta: 10, cap: 30, label: "Tipp-Serie (drei richtige in Folge)" },
  duell_richtig: { delta: 8, cap: 80, label: "Fan-Duell richtig eingeschätzt" },
  empfehlung: { delta: 50, cap: 150, label: "Empfehlung: neue Person aktiv geworden" },
  rangliste: { delta: 100, cap: 300, label: "Ranglistenplatz der Woche" },
  tagesbesuch: { delta: 1, cap: 1, label: "Täglicher Besuch" },
} as const;
export type EarnReason = keyof typeof EARN;

export type ShopItem = { id: string; name: string; kind: "rahmen" | "abzeichen" | "design" | "analyse" | "premium"; cost: number; premiumDays?: number; itemDays?: number; text: string; available?: false };
/** Noch nicht einlösbar (available: false), solange PRO AI keine freigeschalteten Funktionen hat: sonst würden Credits für nichts abgebucht.
 * Shop: Kosmetik dauerhaft, einzelne Premium-Analyse als Gutschein für 1 Tag, Premium-Zeiträume (immer ans bestehende Ende angehängt). */
export const SHOP: ShopItem[] = [
  { id: "rahmen-gold", name: "Goldener Profilrahmen", kind: "rahmen", cost: 250, text: "Rahmen um dein Profilbild." },
  { id: "rahmen-pink", name: "Himbeer-Profilrahmen", kind: "rahmen", cost: 150, text: "Rahmen in der App-Farbe." },
  { id: "abzeichen-stammgast", name: "Abzeichen Stammgast", kind: "abzeichen", cost: 100, text: "Zeigt allen, dass du regelmäßig dabei bist." },
  { id: "abzeichen-taktiker", name: "Abzeichen Taktiker", kind: "abzeichen", cost: 300, text: "Für alle, die gern analysieren." },
  { id: "design-nacht", name: "Profil-Design Nacht", kind: "design", cost: 200, text: "Dunkler Kopfbereich auf deinem Profil." },
  { id: "analyse-tag", name: "Eine PRO-AI-Analyse", kind: "analyse", cost: 120, itemDays: 1, text: "Schaltet eine tiefe Analyse für 24 Stunden frei.", available: false },
  { id: "premium-tag", name: "PRO AI für 1 Tag", kind: "premium", cost: 200, premiumDays: 1, text: "Hängt einen Tag an deinen Zugang an.", available: false },
  { id: "premium-woche", name: "PRO AI für 7 Tage", kind: "premium", cost: 1200, premiumDays: 7, text: "Hängt sieben Tage an deinen Zugang an.", available: false },
];
export const shopItem = (id: unknown) => SHOP.find((s) => s.id === id) ?? null;

/** PRO AI: vorläufige Testpreise, nur Planung. Keine Zahlung aktiv (PAYMENTS_ENABLED bleibt aus). */
export const PRO_AI = { monthlyEur: 9.99, yearlyEur: 89.99, PAYMENTS_ENABLED: false } as const;
/** Was kostenlos bleibt (darf nie hinter Premium). */
export const FREE_FEATURES = ["Alle Sportarten", "Live-Ergebnisse", "Spielpläne und Tabellen", "Nachrichten", "Favoriten und Benachrichtigungen", "Eigene Tipps", "Grundlegende Statistiken", "Multiview", "Kommentare, Likes, Antworten", "Beiträge, Freunde, Follower, Profile", "Gruppen gründen und beitreten, private Communitys", "Umfragen, Ranglisten, Fan-Duelle, Herausforderungen", "Creator-Bewerbung und Creator-Profile", "Fan Credits und Belohnungsshop", "Grundlegende Sportzusammenfassungen"] as const;
/** PRO AI: nur fortgeschrittene Analyse. Jede Analyse braucht echte, nachvollziehbare Datengrundlagen. */
export const PRO_FEATURES = [
  { t: "Tiefe KI-Spielanalysen", b: "Warum das Modell eine Begegnung so sieht, mit den Zahlen dahinter." },
  { t: "Persönlicher KI-Sportassistent", b: "Fragen zu deinen Teams, beantwortet aus den Daten der App." },
  { t: "KI-Live-Analysen", b: "Was sich im laufenden Spiel an der Einschätzung ändert." },
  { t: "Szenario-Simulationen", b: "Was wäre, wenn: Ausfälle oder frühe Tore durchgerechnet." },
  { t: "Verletzungs-, Ausfall- und Belastungsanalysen", b: "Sobald eine geprüfte Datenquelle dafür angebunden ist." },
  { t: "Kampf- und E-Sport-Analysen", b: "Sobald echte Daten für diese Sportarten angebunden sind." },
  { t: "Vergleich von Creator-Prognosen", b: "Wer lag über welchen Zeitraum wie oft richtig." },
  { t: "Erweiterte historische Modellanalysen und tägliche Berichte", b: "Modellgüte nach Liga, Markt und Zeitraum, als täglicher Bericht." },
  { t: "Personalisierter Sportpodcast", b: "Geplant, sobald Kosten und Qualität geprüft sind." },
] as const;

