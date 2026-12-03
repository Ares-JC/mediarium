import { describe, expect, test } from "vitest";

import { splitTitle } from "./split-title";

describe("splitTitle", () => {
  test("puts the part shared with the English title on top", () => {
    expect(
      splitTitle(
        "Demon Slayer: Kimetsu no Yaiba – Castillo infinito",
        "Demon Slayer: Kimetsu no Yaiba Infinity Castle",
      ),
    ).toEqual({ franchise: "Demon Slayer: Kimetsu no Yaiba", subtitle: "Castillo infinito" });
  });

  test("drops the 'y' that joins a saga and its part", () => {
    expect(
      splitTitle("Harry Potter y el cáliz de fuego", "Harry Potter and the Goblet of Fire"),
    ).toEqual({ franchise: "Harry Potter", subtitle: "El cáliz de fuego" });
  });

  test("doesn't cut a title mid-sentence", () => {
    expect(splitTitle("Deadpool y Wolverine", "Deadpool & Wolverine")).toBeNull();
    expect(splitTitle("Tom y Jerry: la película", "Tom and Jerry")).not.toEqual(
      expect.objectContaining({ franchise: "Tom" }),
    );
  });

  test("leaves short titles alone", () => {
    expect(splitTitle("Alien: Romulus", "Alien: Romulus")).toBeNull();
    expect(splitTitle("One Piece", "One Piece")).toBeNull();
  });

  test("waits for the English title before splitting", () => {
    expect(splitTitle("El señor de los anillos: La comunidad del anillo", null)).toBeNull();
  });

  test("splits long titles at a colon when TMDB has no English title", () => {
    expect(splitTitle("El señor de los anillos: La comunidad del anillo", "")).toEqual({
      franchise: "El señor de los anillos",
      subtitle: "La comunidad del anillo",
    });
  });
});
