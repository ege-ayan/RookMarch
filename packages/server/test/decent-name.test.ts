import { describe, expect, it } from "vitest";

import { isDecentName } from "#/match/decent-name.ts";

describe("decent names", () => {
  it.each([
    "Ege",
    "Şükrü Öz",
    "Dick Winters",
    "Scunthorpe",
    "Sikorsky",
    "Assassin",
    "As5",
    "Klasik Müzik",
    "Şık Adam",
    "ŞIK",
    "Got You",
    "Pic Nic",
    "Amina",
    "Nazım",
    "Kanal 7",
    "Therapist",
    "Torpedo",
    "Hancock",
    "Cockpit",
    "Saltwater",
    "Ashitaka",
    "Peter Grape",
    "Cuma",
    "Ali 1988",
    "Иван",
    "🎖️",
  ])("lets %j play", (name) => {
    expect(isDecentName(name)).toBe(true);
  });

  it.each([
    "fuck",
    "xXFuCkErXx",
    "F.U.C.K",
    "f u c k",
    "fuuuuck",
    "Fück",
    "ｆｕｃｋ",
    "n1gg3r",
    "b!tch",
    "a$$",
    "Ass Man",
    "BigAss",
    "shitty",
    "Adolf Hitler",
    "H1tler88",
    "x1488",
    "orospu",
    "OROSPU",
    "0r0spu cocugu",
    "amk",
    "a.m.k",
    "AMINA KOY",
    "s1k",
    "sik31",
    "s i k",
    "Siktir Git",
    "SİKİK",
    "Göt",
    "PİÇ",
    "yavşak",
    "yavsak",
    "хуй",
  ])("refuses %j", (name) => {
    expect(isDecentName(name)).toBe(false);
  });
});
