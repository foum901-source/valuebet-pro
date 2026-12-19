import { describe, it, expect } from "vitest";
import { parseFavs, toggleFav, MAX_FAVS } from "../lib/favs";
describe("Favoriten", () => {
  it("liest kaputte/fremde Daten defensiv", () => {
    expect(parseFavs(null)).toEqual([]); expect(parseFavs("kaputt")).toEqual([]); expect(parseFavs('{"a":1}')).toEqual([]);
    expect(parseFavs('["eng.1","eng.1",5,"<script>","ger.1"]')).toEqual(["eng.1", "ger.1"]);
  });
  it("schaltet um und lehnt ungültige Kennungen ab", () => {
    expect(toggleFav([], "eng.1")).toEqual(["eng.1"]); expect(toggleFav(["eng.1"], "eng.1")).toEqual([]);
    expect(toggleFav(["a"], "<x>")).toEqual(["a"]);
  });
  it("begrenzt die Anzahl", () => {
    const big = Array.from({ length: MAX_FAVS }, (_, i) => `l${i}`);
    expect(toggleFav(big, "neu")).toHaveLength(MAX_FAVS);
    expect(parseFavs(JSON.stringify([...big, "extra"]))).toHaveLength(MAX_FAVS);
  });
});
