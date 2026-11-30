import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { fechaHora } from "@/lib/fechas";
import { historialApi } from "@/lib/historial";
import { cantidad, dinero } from "@/lib/inventario";
import { DetalleCaja } from "@/modules/caja/DetalleCaja";

const TAMANO = 30;

export default function HistorialPage() {
  const [pagina, setPagina] = useState(0);
  const [seleccionada, setSeleccionada] = useState<number | null>(null);

  const cajas = useQuery({
    queryKey: ["historial", "cajas", pagina],
    queryFn: () => historialApi.cajas({ page: pagina, size: TAMANO }),
  });
  const detalle = useQuery({
    queryKey: ["historial", "caja", seleccionada],
    queryFn: () => historialApi.detalle(seleccionada as number),
    enabled: seleccionada !== null,
  });

  const items = cajas.data?.items ?? [];
  const total = cajas.data?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / TAMANO));
  const errorDetalle = detalle.error instanceof Error ? detalle.error.message : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cajas registradas</CardTitle>
          <p className="text-sm text-ink-soft">
            Ordenadas de la más reciente a la más antigua.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {cajas.error && (
            <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
              {cajas.error instanceof Error
                ? cajas.error.message
                : "No se pudo cargar el historial."}
            </p>
          )}

          {cajas.isPending ? (
            <p className="py-8 text-center text-sm text-ink-soft">Cargando cajas…</p>
          ) : items.length ? (
            <>
              <ul className="divide-y divide-line/70">
                {items.map((caja) => (
                  <li key={caja.cajaId}>
                    <button
                      type="button"
                      onClick={() => setSeleccionada(caja.cajaId)}
                      aria-label={`Ver caja del ${fechaHora(caja.abiertaEn)}`}
                      className="flex min-h-16 w-full items-center gap-3 py-3 text-left transition-colors hover:bg-app"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink">
                            {fechaHora(caja.abiertaEn)}
                          </span>
                          <Badge variant={caja.abierta ? "warning" : "success"}>
                            {caja.abierta ? "Abierta" : "Cerrada"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">
                          {caja.cerradaEn
                            ? `Cerrada el ${fechaHora(caja.cerradaEn)}`
                            : "En curso"}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-ink">{dinero(caja.totalDinero)}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {caja.totalVentas} {caja.totalVentas === 1 ? "venta" : "ventas"} ·{" "}
                          {cantidad(caja.totalUnidades)} uni / {cantidad(caja.totalKilos)} kg
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-sm text-ink-soft">
                  {total} {total === 1 ? "caja" : "cajas"}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Página anterior"
                    disabled={pagina === 0}
                    onClick={() => setPagina((actual) => Math.max(0, actual - 1))}
                  >
                    <ChevronLeft />
                  </Button>
                  <span className="min-w-16 text-center text-sm font-semibold text-ink">
                    {pagina + 1} / {totalPaginas}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Página siguiente"
                    disabled={pagina + 1 >= totalPaginas}
                    onClick={() => setPagina((actual) => actual + 1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">
              Aún no hay cajas registradas.
            </p>
          )}
        </CardContent>
      </Card>

      <Sheet
        open={seleccionada !== null}
        onOpenChange={(abierta) => !abierta && setSeleccionada(null)}
      >
        <SheetContent
          side="center"
          title={seleccionada === null ? "Detalle de caja" : `Caja #${seleccionada}`}
          showClose={false}
          className="w-[min(96vw,1100px)] max-w-none overflow-hidden p-4 sm:p-6"
        >
          <div className="max-h-[calc(85dvh-2rem)] space-y-4 overflow-y-auto pr-2 sm:max-h-[calc(85dvh-3rem)] sm:pr-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                Caja #{seleccionada}
              </h2>
              {detalle.data?.resumen && (
                <p className="mt-1 text-sm text-ink-soft">
                  Abierta el {fechaHora(detalle.data.resumen.abiertaEn)}
                </p>
              )}
            </div>

            {errorDetalle && (
              <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                {errorDetalle}
              </p>
            )}

            <DetalleCaja
              resumen={detalle.data?.resumen}
              ventas={detalle.data?.ventas ?? []}
              cargandoResumen={detalle.isPending}
              cargandoVentas={detalle.isPending}
              errorResumen={errorDetalle}
              errorVentas={errorDetalle}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
