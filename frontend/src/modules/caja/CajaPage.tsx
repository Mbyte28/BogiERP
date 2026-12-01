import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cajaApi } from "@/lib/caja";
import { aperturaCaja } from "@/lib/fechas";
import { dinero } from "@/lib/inventario";
import { REFRESCO_RAPIDO } from "@/lib/queryClient";
import { DetalleCaja } from "./DetalleCaja";

export default function CajaPage() {
  const cliente = useQueryClient();
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState<"abierta" | "cerrar">("abierta");
  const [mensaje, setMensaje] = useState<string | null>(null);

  const caja = useQuery({
    queryKey: ["caja", "actual"],
    queryFn: cajaApi.actual,
    refetchInterval: REFRESCO_RAPIDO,
  });
  const id = caja.data?.caja?.cajaId ?? null;
  const abierta = caja.data?.abierta === true;
  const resumen = useQuery({
    queryKey: ["caja", id, "resumen"],
    queryFn: () => cajaApi.resumen(id as number),
    enabled: abierta && id !== null,
    refetchInterval: REFRESCO_RAPIDO,
  });
  const ventas = useQuery({
    queryKey: ["caja", id, "ventas"],
    queryFn: () => cajaApi.ventas(id as number),
    enabled: abierta && id !== null,
    refetchInterval: REFRESCO_RAPIDO,
  });
  const abrir = useMutation({
    mutationFn: cajaApi.abrir,
    onSuccess: async () => {
      setMensaje(null);
      await cliente.invalidateQueries({ queryKey: ["caja"] });
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });
  const cerrar = useMutation({
    mutationFn: cajaApi.cerrar,
    onSuccess: async () => {
      setMensaje(null);
      setConfirmarCierre(false);
      setEstadoSeleccionado("abierta");
      await cliente.invalidateQueries({ queryKey: ["caja"] });
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });

  return (
    <div className="space-y-6">
      {mensaje && (
        <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
          {mensaje}
        </p>
      )}

      {caja.isPending ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-soft">
            Cargando caja…
          </CardContent>
        </Card>
      ) : !abierta ? (
        <Card className="border-danger/20">
          <CardHeader>
            <Badge variant="danger" className="w-fit px-4 py-2 text-sm">Caja cerrada</Badge>
            <CardTitle className="mt-1 text-xl">No hay caja abierta</CardTitle>
            <p className="text-sm text-ink-soft">
              Abre la caja para comenzar a registrar ventas.
            </p>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              disabled={abrir.isPending}
              onClick={() => abrir.mutate()}
            >
              {abrir.isPending ? "Abriendo…" : "Abrir caja"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-start gap-4 px-1 py-2">
            <div>
              <div role="group" aria-label="Estado de caja" className="inline-flex gap-1 rounded-full bg-app p-1">
                <button
                  type="button"
                  aria-pressed={estadoSeleccionado === "abierta"}
                  onClick={() => setEstadoSeleccionado("abierta")}
                  className={`min-h-11 rounded-full px-5 text-sm font-semibold transition-colors ${
                    estadoSeleccionado === "abierta"
                      ? "bg-[#ac59db] text-white"
                      : "text-ink-soft hover:bg-primary-50"
                  }`}
                >
                  Caja abierta
                </button>
                <button
                  type="button"
                  aria-pressed={estadoSeleccionado === "cerrar"}
                  onClick={() => {
                    setEstadoSeleccionado("cerrar");
                    setConfirmarCierre(true);
                  }}
                  className={`min-h-11 rounded-full px-5 text-sm font-semibold transition-colors ${
                    estadoSeleccionado === "cerrar"
                      ? "bg-danger text-white"
                      : "text-ink-soft hover:bg-primary-50"
                  }`}
                >
                  Cerrar caja
                </button>
              </div>
              <p className="mt-2 text-sm text-ink-soft">
                {aperturaCaja(resumen.data?.abiertaEn)}
              </p>
            </div>
          </div>

          <DetalleCaja
            resumen={resumen.data}
            ventas={ventas.data ?? []}
            cargandoResumen={resumen.isPending}
            cargandoVentas={ventas.isPending}
            errorResumen={
              resumen.error instanceof Error ? resumen.error.message : null
            }
            errorVentas={ventas.error instanceof Error ? ventas.error.message : null}
          />
        </div>
      )}

      <Sheet
        open={confirmarCierre}
        onOpenChange={(estado) => {
          setConfirmarCierre(estado);
          if (!estado) setEstadoSeleccionado("abierta");
        }}
      >
        <SheetContent
          side="bottom"
          title="Cerrar caja"
          showClose={false}
          className="h-fit max-h-fit sm:inset-y-0 sm:left-1/2 sm:right-auto sm:top-1/2 sm:h-fit sm:w-[min(100%,420px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
        >
          <h3 className="text-lg font-bold text-ink">¿Cerrar la caja?</h3>
          <p className="mt-1 text-sm text-ink-soft">
            Se registrará el cierre con {resumen.data?.totalVentas ?? 0} ventas y{" "}
            {dinero(resumen.data?.totalDinero)}. Después podrás verla en el historial.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setConfirmarCierre(false);
                setEstadoSeleccionado("abierta");
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={cerrar.isPending}
              onClick={() => cerrar.mutate()}
            >
              {cerrar.isPending ? "Cerrando…" : "Cerrar caja"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
