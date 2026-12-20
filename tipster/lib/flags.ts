/** Länder-Symbole für Listen. Emojis statt Logos: Für Liga-Logos gibt es noch keine geprüfte Quelle mit Nutzungsrecht. */
const FLAGS: Record<string, string> = {
  Deutschland: "🇩🇪", Spanien: "🇪🇸", England: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", Italien: "🇮🇹", Frankreich: "🇫🇷", Niederlande: "🇳🇱", Portugal: "🇵🇹", Türkei: "🇹🇷", USA: "🇺🇸",
  Schottland: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", Belgien: "🇧🇪", Österreich: "🇦🇹", Schweiz: "🇨🇭", Griechenland: "🇬🇷", Dänemark: "🇩🇰", Schweden: "🇸🇪", Norwegen: "🇳🇴",
  Brasilien: "🇧🇷", Argentinien: "🇦🇷", Mexiko: "🇲🇽", International: "🌍", Eishockey: "🏒", Basketball: "🏀",
};
export const flagOf = (country: string): string => FLAGS[country] ?? "⚽";
