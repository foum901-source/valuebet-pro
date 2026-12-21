import { Top } from "@/components/Ui";
const OFFEN = (t: string) => <b style={{ color: "var(--bad)" }}>[{t}: vom Betreiber auszufüllen]</b>;
export default function Rechtliches() {
  return (<>
    <Top refresh="off" /><div className="hero"><small>Rechtliches</small><h1>Impressum, Datenschutz, Hinweise</h1></div>
    <div className="note" style={{ marginBottom: 12 }}><b>Entwurf, keine Rechtsberatung.</b> Dieser Text ist ein Gerüst. Vor dem öffentlichen Start muss ihn eine Anwältin oder ein Anwalt (Glücksspiel-, Werbe-, Datenschutz- und Telemedienrecht) prüfen. Rote Felder sind leer, weil sie nur der Betreiber kennt.</div>
    <h2>Impressum (Angaben nach § 5 DDG)</h2>
    <div className="card">Betreiber: {OFFEN("Vor- und Nachname bzw. Firma")}<br />Anschrift: {OFFEN("ladungsfähige Anschrift")}<br />Kontakt: {OFFEN("E-Mail")}, {OFFEN("Telefon oder Kontaktformular")}<br />Falls vorhanden: {OFFEN("Umsatzsteuer-ID")}<div className="mu" style={{ marginTop: 6 }}>Wer eine Anschrift im Ausland angibt oder wohnt, sollte mit der Anwältin klären, was für die Erreichbarkeit nötig ist.</div></div>
    <h2>Was die App ist und was nicht</h2>
    <div className="card">ValueBet Pro zeigt Modellrechnungen und Statistiken zu Sportspielen. Das ist Information, keine Wettberatung und keine Aufforderung zum Wetten. Es gibt keine Gewinn- oder Treffergarantie. Wahrscheinlichkeiten können falsch sein, auch bei guter Datenlage. Die App nimmt keine Wetten an und vermittelt keine. Quoten werden nur als Marktquote zum Vergleich genannt. Glücksspiel kann süchtig machen. Die App richtet sich nur an Personen ab 18 Jahren. Hilfe bei Spielsucht: BZgA-Beratungstelefon 0800 1 37 27 00 (kostenfrei).</div>
    <h2>Tippspiel und Community</h2>
    <div className="card">Das Tippspiel arbeitet nur mit Punkten ohne Geldwert. Es gibt keinen Einsatz und keine Auszahlung. Kommentare und Tipp-Begründungen sind Beiträge von Nutzern. Beleidigungen und Links sind nicht erlaubt, Verstöße führen zu Pausen. Beiträge können gemeldet werden. {OFFEN("Teilnahmebedingungen, falls Preise vergeben werden: erst nach anwaltlicher Prüfung")}</div>
    <h2>Datenschutz (Entwurf)</h2>
    <div className="card">
      <b>Verantwortlicher:</b> siehe Impressum.<br /><br />
      <b>Was gespeichert wird:</b> Eine Geräte-Kennung im Cookie, damit dein Gerät freigegeben bleibt. Dein gewählter Anzeigename. Deine Tipps, Likes, Kommentare, Reaktionen, Abstimmungen und Erinnerungen. Wenn du Telegram verknüpfst, deine Telegram-Chat-Kennung, damit Nachrichten ankommen. Lokal im Browser: Merkliste, Zuletzt angesehen, Notizen, Darstellung.<br /><br />
      <b>Nicht gespeichert:</b> Passwörter, Zahlungsdaten, Standort.<br /><br />
      <b>Dienstleister:</b> Hosting Vercel, Datenbank Supabase, Telegram (nur bei Verknüpfung), OpenAI (nur bei Nutzung der KI-Funktion; deine Eingabe wird dorthin gesendet), Sportdaten von ESPN und OddsPapi. {OFFEN("Standorte, Auftragsverarbeitung, Rechtsgrundlagen und Speicherdauer mit Anwalt festlegen")}<br /><br />
      <b>Deine Rechte:</b> Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch, Beschwerde bei der Aufsichtsbehörde. Anfragen an die Kontaktadresse im Impressum.
    </div>
    <h2>Offene Punkte vor dem Start</h2>
    <div className="card">
      <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
        <li>Anwaltliche Prüfung: Glücksspiel- und Werberecht (Analyse-Inhalte, Quotenanzeige, Bezahlstufe, Preise).</li>
        <li>Impressum und Datenschutz vervollständigen und prüfen lassen. Eine Online-Kanzlei mit Festpreis ist dafür eine Möglichkeit.</li>
        <li>Pflichten für Nutzerinhalte (Melde- und Löschverfahren, Moderation) klären.</li>
        <li>Altersangabe 18+ und Umgang mit Minderjährigen klären.</li>
        <li>Preise oder Echtgeld-Gutscheine erst nach Freigabe durch die Anwältin.</li>
      </ul></div>
  </>);
}
