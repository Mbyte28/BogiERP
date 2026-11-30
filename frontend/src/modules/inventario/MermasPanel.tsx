import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/DatePicker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cantidad, dinero, fecha, inventarioApi, type Merma, type Producto } from "@/lib/inventario";
import { REFRESCO_RAPIDO } from "@/lib/queryClient";
import { MermaForm } from "./MermaForm";

function mesActual(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "America/Lima",
  }).format(new Date());
}

export function MermasPanel() {
  const [mes, setMes] = useState(mesActual);
  const [abierto, setAbierto] = useState(false);
  const [productoInicial, setProductoInicial] = useState<number | null>(null);

  const mermas = useQuery({
    queryKey: ["mermas", mes],
    queryFn: () => inventarioApi.mermas(mes),
    refetchInterval: REFRESCO_RAPIDO,
  });
  const productos = useQuery({
    queryKey: ["productos-mermas"],
    queryFn: () => inventarioApi.productos({ size: 100 }),
    refetchInterval: REFRESCO_RAPIDO,
  });

  const lista = mermas.data ?? [];
  const opciones: Producto[] = productos.data?.items ?? [];
  const total = lista.reduce((suma, merma) => suma + Number(merma.total ?? 0), 0);
  const grupos = Array.from(
    lista.reduce((mapa, merma) => {
      const grupo = mapa.get(merma.productoId) ?? [];
      grupo.push(merma);
      mapa.set(merma.productoId, grupo);
      return mapa;
    }, new Map<number, Merma[]>()),
  ).map(([productoId, mermasProducto]) => ({
    productoId,
    mermas: mermasProducto.sort(
      (a, b) => new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime(),
    ),
  })).sort((a, b) => new Date(b.mermas[0].creadoEn).getTime() - new Date(a.mermas[0].creadoEn).getTime());
  const detalle = grupos.find((grupo) => grupo.productoId === productoInicial);

  function abrir(productoId: number | null = null) {
    setProductoInicial(productoId);
    setAbierto(true);
  }

  return (
    <Card>
      <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Mermas del mes</CardTitle>
        </div>
        <div className="flex flex-wrap items-center gap-2">
           <DatePicker id="mes-mermas" tipo="month" aria-label="Mes de las mermas" value={mes} onChange={setMes} className="h-11" />
          <Button type="button" size="sm" onClick={() => abrir()}>
            <Plus />
            <span className="hidden sm:inline">Registrar merma</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-field bg-app px-4 py-3">
          <span className="text-sm font-semibold text-ink-soft">Total del mes</span>
          <span className="text-base font-bold text-ink">{dinero(total)}</span>
        </div>

        {mermas.error && (
          <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
            {mermas.error instanceof Error
              ? mermas.error.message
              : "No se pudieron cargar las mermas."}
          </p>
        )}

        {mermas.isPending ? (
          <p className="py-6 text-center text-sm text-ink-soft">Cargando mermas…</p>
        ) : lista.length ? (
           <ul className="divide-y divide-line/70">
             {grupos.map((grupo) => {
               const merma = grupo.mermas[0];
               const varias = grupo.mermas.length > 1;
               return (
                 <li key={grupo.productoId} className="flex flex-wrap items-center gap-3 py-3 first:pt-0">
                   <div className="min-w-0 flex-1">
                     <div className="flex min-w-0 items-center gap-2">
                       <p className="truncate text-sm font-semibold text-ink">{merma.productoNombre}</p>
                       {varias && (
                         <Button
                           type="button"
                           variant="ghost"
                           size="icon"
                           aria-label={`Ver mermas de ${merma.productoNombre}`}
                           onClick={() => setProductoInicial(grupo.productoId)}
                         >
                            <History className="text-primary-600" />
                         </Button>
                       )}
                     </div>
                     <p className="text-xs text-ink-soft">
                       {fecha(merma.creadoEn)} · {merma.motivo}
                     </p>
                   </div>
                   <Badge variant="danger">
                     −{cantidad(merma.cantidad)} {merma.costoUnitario ? "registrada" : "sin costo"}
                   </Badge>
                   <span className="min-w-24 text-right text-sm font-bold text-ink">
                     {dinero(merma.total)}
                   </span>
                 </li>
               );
             })}
           </ul>
        ) : (
          <p className="py-6 text-center text-sm text-ink-soft">No hay mermas en este mes.</p>
        )}
      </CardContent>

      <Sheet open={abierto} onOpenChange={(estado) => !estado && setAbierto(false)}>
        <SheetContent
          side="bottom"
          title="Registrar merma"
          className="sm:inset-y-0 sm:bottom-auto sm:left-auto sm:right-0 sm:h-dvh sm:max-h-none sm:w-[min(100%,480px)] sm:rounded-l-3xl sm:rounded-t-none"
        >
          <MermaForm
            key={productoInicial ?? "general"}
            productos={opciones}
            productoIdInicial={productoInicial}
            onGuardado={() => setAbierto(false)}
            onCancelar={() => setAbierto(false)}
          />
        </SheetContent>
      </Sheet>

      <Sheet
        open={detalle !== undefined}
        onOpenChange={(estado) => !estado && setProductoInicial(null)}
      >
        {detalle && (
          <SheetContent side="center" title={`Historial de mermas de ${detalle.mermas[0].productoNombre}`}>
            <div className="mb-5 pr-10">
              <h2 className="text-lg font-bold tracking-tight text-ink">
                {detalle.mermas[0].productoNombre}
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                {detalle.mermas.length} mermas registradas este mes.
              </p>
            </div>
            <ul className="divide-y divide-line/70">
              {detalle.mermas.map((merma) => (
                <li key={merma.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div>
                    <p className="text-sm font-semibold text-ink">{fecha(merma.creadoEn)}</p>
                    <p className="text-xs text-ink-soft">{merma.motivo}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-ink">−{cantidad(merma.cantidad)}</p>
                    <p className="text-xs text-ink-soft">{dinero(merma.total)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SheetContent>
        )}
      </Sheet>
    </Card>
  );
}
