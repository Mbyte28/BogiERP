import { describe, expect, it } from "vitest";
import { aperturaCaja } from "./fechas";

describe("aperturaCaja", () => {
  const ahora = new Date("2026-11-29T12:00:00Z");

  it("muestra solo la hora si la caja se abrió hoy", () => {
    expect(aperturaCaja("2026-11-29T09:00:00Z", ahora)).toContain("Abierta desde las 09:00");
  });

  it("indica ayer si la caja se abrió el día anterior", () => {
    expect(aperturaCaja("2026-11-28T09:00:00Z", ahora)).toContain("Abierta desde ayer a las 09:00");
  });

  it("muestra fecha y hora si lleva más de un día", () => {
    expect(aperturaCaja("2026-11-25T09:00:00Z", ahora)).toContain("Abierta desde");
    expect(aperturaCaja("2026-11-25T09:00:00Z", ahora)).toContain("09:00");
  });
});
