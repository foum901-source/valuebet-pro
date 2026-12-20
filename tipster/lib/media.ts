/** Vereinswappen kommen vom Datenanbieter, eine Bildfreigabe ist nicht belegt. Freigegebene Testgeräte sehen sie wie bisher.
 *  In der öffentlichen Vorschau erscheinen stattdessen Monogramme, bis der Besitzer nach geklärten Rechten TEAM_LOGOS=1 setzt. */
export const logosOn = (guest: boolean, env: string | undefined = process.env.TEAM_LOGOS) => !guest || env === "1";
