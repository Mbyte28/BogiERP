function aFecha(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  const resultado = new Date(valor);
  return Number.isNaN(resultado.getTime()) ? null : resultado;
}

/** Horas en UTC, igual que se guardan en la base. */
export function hora(valor: string | null | undefined): string {
  const instante = aFecha(valor);
  if (!instante) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(instante);
}

export function fechaHora(valor: string | null | undefined): string {
  const instante = aFecha(valor);
  if (!instante) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(instante);
}

/** Describe cuándo se abrió una caja usando la fecha actual como referencia. */
export function aperturaCaja(valor: string | null | undefined, ahora = new Date()): string {
  const instante = aFecha(valor);
  if (!instante) return "Abierta desde —";

  const inicioDiaActual = Date.UTC(
    ahora.getUTCFullYear(),
    ahora.getUTCMonth(),
    ahora.getUTCDate(),
  );
  const inicioDiaApertura = Date.UTC(
    instante.getUTCFullYear(),
    instante.getUTCMonth(),
    instante.getUTCDate(),
  );
  const diasTranscurridos = Math.floor(
    (inicioDiaActual - inicioDiaApertura) / (24 * 60 * 60 * 1000),
  );

  if (diasTranscurridos === 0) return `Abierta desde las ${hora(valor)}`;
  if (diasTranscurridos === 1) return `Abierta desde ayer a las ${hora(valor)}`;
  return `Abierta desde ${fechaHora(valor)}`;
}
