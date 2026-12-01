import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Building,
  CheckCircle2,
  ClipboardList,
  DoorStairwell,
  House,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { ElegirMedioSheet } from "@/components/pago/ElegirMedioSheet";
import { ConfirmarVentaSheet } from "@/components/pago/ConfirmarVentaSheet";
import { FormaPago } from "@/components/pago/FormaPago";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ApiError } from "@/lib/api";
import { cajaApi } from "@/lib/caja";
import {
  clientesApi,
  type Departamento,
  type Envio,
  type NivelDeuda,
  type SolicitudPagoEnvio,
} from "@/lib/clientes";
import { fechaHora } from "@/lib/fechas";
import { cantidad, dinero } from "@/lib/inventario";
import { REFRESCO_RAPIDO } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  efectivoDesdeTransferencia,
  pagoValido,
  transferencia as calcularTransferencia,
  type MedioTransferencia,
  type MetodoPago,
} from "@/lib/venta";

const ESTILO_CAMPO =
  "h-11 w-full rounded-field border border-line bg-app px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40";

type Hoja =
  | { tipo: "envios"; departamento: Departamento }
  | { tipo: "deudas" };
type PeriodoEnvios = "dia" | "semana" | "mes";

type CuadroDatos = {
  clave: number;
  titulo: string;
  subtitulo: string;
  pie: string;
  conDeuda: boolean;
  etiqueta: string;
  Icono: LucideIcon;
  alSeleccionar: () => void;
};

function mensajeDe(error: unknown, respaldo: string): string {
  return error instanceof Error ? error.message : respaldo;
}

const AVISO_UBICACION_ELIMINADA =
  "Esa ubicación ya no existe. Se actualizó el edificio; elígela de nuevo para continuar.";

function esUbicacionEliminada(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    /departamento|piso/i.test(error.message)
  );
}

function Cuadro({ datos }: { datos: CuadroDatos }) {
  const Icono = datos.Icono;
  return (
    <button
      type="button"
      aria-label={datos.etiqueta}
      onClick={datos.alSeleccionar}
      className={cn(
        "flex aspect-square min-h-28 w-60 max-w-full flex-col items-center justify-center gap-1 rounded-card border px-2 py-3 text-center shadow-card outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary-500/40",
        datos.conDeuda ? "border-danger bg-danger/10" : "border-success/70 bg-success/10",
      )}
    >
      <Icono size={30} strokeWidth={1.6} aria-hidden="true" className="text-primary-500" />
        <span
          aria-hidden="true"
          className={cn(
    "h-3 w-3 rounded-full",
            datos.conDeuda ? "bg-danger" : "bg-success-strong",
          )}
        />
      <span className="text-sm font-bold text-ink">{datos.titulo}</span>
      <span className="text-xs text-ink-soft">{datos.subtitulo}</span>
      <span
        className={cn(
          "mt-1 text-[11px] font-semibold leading-tight",
          datos.conDeuda ? "text-[#c75f53]" : "text-[#3d8f83]",
        )}
      >
        {datos.pie}
      </span>
    </button>
  );
}

function FilaEnvio({
  envio,
  pagando,
  onPagar,
}: {
  envio: Envio;
  pagando: boolean;
  onPagar: () => void;
}) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-ink">{envio.nombreProducto}</span>
          <Badge variant={envio.estado === "PAGADO" ? "success" : "danger"}>
            {envio.estado === "PAGADO" ? "Pagado" : "Activo"}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-ink-soft">
          {cantidad(envio.cantidad)} {envio.tipoVenta === "KILO" ? "kg" : "uni"} ×{" "}
          {dinero(envio.precioUnitario)} · {fechaHora(envio.creadoEn)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className="text-sm font-bold text-ink">{dinero(envio.subtotal)}</span>
        {envio.estado === "PENDIENTE" && (
          <Button type="button" size="sm" variant="secondary" disabled={pagando} onClick={onPagar}>
            {pagando ? "Pagando…" : "Marcar como pagado"}
          </Button>
        )}
      </div>
    </li>
  );
}

export default function ClientesPage() {
  const queryClient = useQueryClient();
  const [torre, setTorre] = useState<number | null>(null);
  const [piso, setPiso] = useState<number | null>(null);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [envioPagando, setEnvioPagando] = useState<Envio | null>(null);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("EFECTIVO");
  const [recibido, setRecibido] = useState("");
  const [efectivo, setEfectivo] = useState("");
  const [transferencia, setTransferencia] = useState("");
  const [periodoEnvios, setPeriodoEnvios] = useState<PeriodoEnvios>("mes");
  const [elegirMedio, setElegirMedio] = useState(false);
  const [confirmarVenta, setConfirmarVenta] = useState(false);
  const [medioPendiente, setMedioPendiente] = useState<MedioTransferencia | null>(null);
  const [ventaFinalizada, setVentaFinalizada] = useState(false);
  const [totalVentaFinalizada, setTotalVentaFinalizada] = useState(0);

  const [torresTexto, setTorresTexto] = useState("1");
  const [pisosTexto, setPisosTexto] = useState("1");
  const [deptosTexto, setDeptosTexto] = useState("1");
  const [errorConfig, setErrorConfig] = useState<string | null>(null);

  const [editando, setEditando] = useState(false);
  const [editarTorres, setEditarTorres] = useState("1");
  const [editarPisos, setEditarPisos] = useState("1");
  const [editarDeptos, setEditarDeptos] = useState("1");
  const [confirmarEdicion, setConfirmarEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const [bloqueo, setBloqueo] = useState<string | null>(null);

  function reiniciarPorCambioExterno() {
    setHoja(null);
    setTorre(null);
    setPiso(null);
    setErrorAccion(null);
    setAviso(AVISO_UBICACION_ELIMINADA);
    void queryClient.invalidateQueries({ queryKey: ["clientes"] });
  }

  const config = useQuery({
    queryKey: ["clientes", "config"],
    queryFn: clientesApi.configuracion,
  });
  const configurado = config.data?.configurado ?? false;

  const caja = useQuery({
    queryKey: ["caja", "actual"],
    queryFn: cajaApi.actual,
    refetchInterval: REFRESCO_RAPIDO,
  });
  const cajaAbierta = caja.data?.abierta === true;

  const torres = useQuery({
    queryKey: ["clientes", "torres"],
    queryFn: clientesApi.torres,
    enabled: configurado && torre === null,
  });
  const pisos = useQuery({
    queryKey: ["clientes", "pisos", torre],
    queryFn: () => clientesApi.pisos(torre as number),
    enabled: configurado && torre !== null && piso === null,
  });
  const departamentos = useQuery({
    queryKey: ["clientes", "departamentos", torre, piso],
    queryFn: () => clientesApi.departamentos(torre as number, piso as number),
    enabled: configurado && torre !== null && piso !== null,
  });

  const nivel: NivelDeuda = piso !== null ? "piso" : torre !== null ? "torre" : "edificio";
  const deudas = useQuery({
    queryKey: ["clientes", "deudas", nivel, torre, piso, periodoEnvios],
    queryFn: () => clientesApi.deudas(nivel, torre ?? undefined, piso ?? undefined, periodoEnvios),
    enabled: configurado && hoja?.tipo === "deudas",
    placeholderData: keepPreviousData,
  });

  const idEnvios = hoja?.tipo === "envios" ? hoja.departamento.id : null;
  const envios = useQuery({
    queryKey: ["clientes", "envios", idEnvios, periodoEnvios],
    queryFn: () => clientesApi.fiados(idEnvios as number, periodoEnvios),
    enabled: idEnvios !== null,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const error = pisos.error ?? departamentos.error ?? envios.error;
    if (esUbicacionEliminada(error)) reiniciarPorCambioExterno();
  }, [pisos.error, departamentos.error, envios.error]);

  const configurar = useMutation({
    mutationFn: clientesApi.configurar,
    onSuccess: async () => {
      setErrorConfig(null);
      await queryClient.invalidateQueries({ queryKey: ["clientes", "config"] });
    },
    onError: (error) => {
      setErrorConfig(mensajeDe(error, "No se pudo configurar el edificio."));
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["clientes", "config"] });
      }
    },
  });

  const reconfigurar = useMutation({
    mutationFn: clientesApi.reconfigurar,
    onSuccess: async () => {
      setEditando(false);
      setConfirmarEdicion(false);
      setErrorEdicion(null);
      setBloqueo(null);
      setTorre(null);
      setPiso(null);
      setAviso("Estructura del edificio actualizada.");
      await queryClient.invalidateQueries({ queryKey: ["clientes"] });
    },
    onError: (error) => {
      setConfirmarEdicion(false);
      const mensaje = mensajeDe(error, "No se pudo actualizar la estructura del edificio.");
      setErrorEdicion(mensaje);
      if (error instanceof ApiError && error.status === 409) setBloqueo(mensaje);
    },
  });

  const pagar = useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: SolicitudPagoEnvio }) =>
      clientesApi.pagar(id, datos),
    onSuccess: async () => {
      setTotalVentaFinalizada(totalPago);
      setEnvioPagando(null);
      setElegirMedio(false);
      setRecibido("");
      setEfectivo("");
      setTransferencia("");
      setErrorAccion(null);
      setAviso("Envío pagado y venta registrada.");
      setVentaFinalizada(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["clientes"] }),
        queryClient.invalidateQueries({ queryKey: ["caja"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["historial"] }),
      ]);
    },
    onError: (error) => {
      if (esUbicacionEliminada(error)) {
        setEnvioPagando(null);
        reiniciarPorCambioExterno();
        return;
      }
      setErrorAccion(mensajeDe(error, "No se pudo pagar el envío."));
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: ["caja"] });
      }
    },
  });

  const totalPago = Number(envioPagando?.subtotal ?? 0);

  function alCambiarEfectivo(valor: string) {
    setEfectivo(valor);
    setTransferencia(
      valor === "" ? "" : String(calcularTransferencia(totalPago, Number(valor))),
    );
  }

  function alCambiarTransferencia(valor: string) {
    setTransferencia(valor);
    setEfectivo(
      valor === "" ? "" : String(efectivoDesdeTransferencia(totalPago, Number(valor))),
    );
  }

  const puedePagar =
    envioPagando !== null &&
    cajaAbierta &&
    pagoValido(metodoPago, totalPago, Number(recibido), Number(efectivo));

  function abrirPago(envio: Envio) {
    setAviso(null);
    setErrorAccion(null);
    setEnvioPagando(envio);
    setMetodoPago("EFECTIVO");
    setRecibido("");
    setEfectivo("");
    setTransferencia("");
    setElegirMedio(false);
  }

  function cerrarPago(abierto: boolean) {
    if (abierto) return;
    setEnvioPagando(null);
    setElegirMedio(false);
    setErrorAccion(null);
  }

  function confirmarPago() {
    if (!envioPagando || !puedePagar) return;
    if (metodoPago === "EFECTIVO") {
      setConfirmarVenta(true);
    } else {
      setElegirMedio(true);
    }
  }

  function procesarPago() {
    if (!envioPagando || !puedePagar) return;
    setConfirmarVenta(false);
    if (metodoPago === "EFECTIVO") {
      pagar.mutate({
        id: envioPagando.id,
        datos: {
          metodoPago,
          efectivoRecibido: Number(recibido),
          montoEfectivo: null,
          medioTransferencia: null,
        },
      });
    } else if (medioPendiente) {
      pagar.mutate({
        id: envioPagando.id,
        datos: {
          metodoPago,
          efectivoRecibido: null,
          montoEfectivo: metodoPago === "AMBOS" ? Number(efectivo) : null,
          medioTransferencia: medioPendiente,
        },
      });
    }
  }

  function confirmarMedio(medio: MedioTransferencia) {
    if (!envioPagando) return;
    setElegirMedio(false);
    setMedioPendiente(medio);
    setConfirmarVenta(true);
  }

  function enviarConfiguracion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valores = [Number(torresTexto), Number(pisosTexto), Number(deptosTexto)];
    if (
      valores.some((valor) => !Number.isInteger(valor) || valor < 1) ||
      valores[2] > 99
    ) {
      setErrorConfig(
        "Ingresa valores enteros positivos; los departamentos por piso deben estar entre 1 y 99.",
      );
      return;
    }
    setErrorConfig(null);
    configurar.mutate({
      torres: valores[0],
      pisosPorTorre: valores[1],
      deptosPorPiso: valores[2],
    });
  }

  function abrirEditor() {
    setEditarTorres(String(config.data?.torres ?? 1));
    setEditarPisos(String(config.data?.pisosPorTorre ?? 1));
    setEditarDeptos(String(config.data?.deptosPorPiso ?? 1));
    setErrorEdicion(null);
    setBloqueo(null);
    setConfirmarEdicion(false);
    setEditando(true);
  }

  function enviarEdicion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valores = [Number(editarTorres), Number(editarPisos), Number(editarDeptos)];
    if (
      valores.some((valor) => !Number.isInteger(valor) || valor < 1) ||
      valores[2] > 99 ||
      valores[0] * valores[1] * valores[2] > 10000
    ) {
      setErrorEdicion(
        "Ingresa valores enteros positivos, hasta 99 departamentos por piso y un máximo de 10000 departamentos.",
      );
      return;
    }
    setErrorEdicion(null);
    setBloqueo(null);
    setConfirmarEdicion(true);
  }

  function confirmarCambiosEdicion() {
    const valores = [Number(editarTorres), Number(editarPisos), Number(editarDeptos)];
    reconfigurar.mutate({
      torres: valores[0],
      pisosPorTorre: valores[1],
      deptosPorPiso: valores[2],
    });
  }

  function abrirEnvios(departamento: Departamento) {
    setAviso(null);
    setErrorAccion(null);
    setHoja({ tipo: "envios", departamento });
  }

  function cerrarHoja(abierto: boolean) {
    if (abierto) return;
    setHoja(null);
    setAviso(null);
    setErrorAccion(null);
  }

  function cuadros(): CuadroDatos[] {
    if (torre !== null && piso !== null) {
      return (departamentos.data ?? []).map((departamento) => ({
        clave: departamento.id,
        titulo: `Depto ${departamento.numero}`,
        subtitulo: `${departamento.fiadosPendientes} ${
          departamento.fiadosPendientes === 1 ? "envío" : "envíos"
        }`,
        pie: departamento.conDeuda ? dinero(departamento.totalPendiente) : "Al día",
        conDeuda: departamento.conDeuda,
        etiqueta: `Ver envíos de ${departamento.etiqueta}`,
        Icono: House,
        alSeleccionar: () => abrirEnvios(departamento),
      }));
    }
    if (torre !== null) {
      return (pisos.data ?? []).map((item) => ({
        clave: item.piso,
        titulo: `Piso ${item.piso}`,
        subtitulo: `${item.departamentos} departamentos`,
        pie: item.departamentosConDeuda > 0
          ? `${item.departamentosConDeuda} con deuda · ${dinero(item.totalPendiente)}`
          : "Al día",
        conDeuda: item.departamentosConDeuda > 0,
        etiqueta: `Ver piso ${item.piso} de la torre ${torre}`,
        Icono: DoorStairwell,
        alSeleccionar: () => {
          void queryClient
            .prefetchQuery({
              queryKey: ["clientes", "departamentos", torre, item.piso],
              queryFn: () => clientesApi.departamentos(torre, item.piso),
            })
            .finally(() => setPiso(item.piso));
        },
      }));
    }
    return (torres.data ?? []).map((item) => ({
      clave: item.torre,
      titulo: `Torre ${item.torre}`,
      subtitulo: `${item.departamentos} departamentos`,
      pie: item.departamentosConDeuda > 0
        ? `${item.departamentosConDeuda} con deuda · ${dinero(item.totalPendiente)}`
        : "Al día",
      conDeuda: item.departamentosConDeuda > 0,
      etiqueta: `Ver torre ${item.torre}`,
      Icono: Building,
      alSeleccionar: () => setTorre(item.torre),
    }));
  }

  if (config.isPending) {
    return <p className="py-8 text-center text-sm text-ink-soft">Cargando edificio…</p>;
  }

  if (config.error) {
    return (
      <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
        {mensajeDe(config.error, "No se pudo cargar la configuración del edificio.")}
      </p>
    );
  }

  if (!configurado) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
            Configura el edificio
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Define la cantidad de torres, pisos y departamentos. Solo se hace una vez.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Datos del edificio</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={enviarConfiguracion} className="space-y-4">
              <div>
                <label htmlFor="config-torres" className="text-xs font-semibold text-ink">
                  Torres
                </label>
                <input
                  id="config-torres"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  required
                  value={torresTexto}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setTorresTexto(evento.target.value);
                  }}
                   className={cn(ESTILO_CAMPO, "mt-2 bg-surface")}
                />
              </div>
              <div>
                <label htmlFor="config-pisos" className="text-xs font-semibold text-ink">
                  Pisos por torre
                </label>
                <input
                  id="config-pisos"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  required
                  value={pisosTexto}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setPisosTexto(evento.target.value);
                  }}
                   className={cn(ESTILO_CAMPO, "mt-2 bg-surface")}
                />
              </div>
              <div>
                <label htmlFor="config-deptos" className="text-xs font-semibold text-ink">
                  Departamentos por piso
                </label>
                <input
                  id="config-deptos"
                  type="number"
                  min="1"
                  max="99"
                  step="1"
                  inputMode="numeric"
                  required
                  value={deptosTexto}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setDeptosTexto(evento.target.value);
                  }}
                   className={cn(ESTILO_CAMPO, "mt-2 bg-surface")}
                />
              </div>
              {errorConfig && (
                <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                  {errorConfig}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={configurar.isPending}>
                {configurar.isPending ? "Configurando…" : "Configurar edificio"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const nivelActual = torre === null ? torres : piso === null ? pisos : departamentos;
  const items = cuadros();
  const titulo = piso !== null
    ? `Torre ${torre} · Piso ${piso}`
    : torre !== null
      ? `Torre ${torre}`
      : null;

  return (
    <div className="space-y-6">
      <div>
        <div>
          {titulo && (
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">{titulo}</h2>
          )}
        </div>
      </div>

      {aviso && hoja === null && (
        <p role="status" className="rounded-field bg-success/15 px-4 py-3 text-sm text-[#3d8f83]">
          {aviso}
        </p>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <CardTitle>{piso !== null ? "Departamentos" : torre !== null ? "Pisos" : "Torres"}</CardTitle>
             <div className="flex flex-wrap items-center gap-4 text-xs text-ink-soft">
               <span className="inline-flex items-center gap-2">
                 <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-danger" />
                 Envío activo
               </span>
               <span className="inline-flex items-center gap-2">
                 <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-success-strong" />
                 Departamento al día
               </span>
             </div>
          </div>
           <div className="flex shrink-0 items-center gap-2">
            {torre !== null && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={piso !== null ? "Volver a pisos" : "Volver a torres"}
                onClick={() => (piso !== null ? setPiso(null) : setTorre(null))}
              >
                <ArrowLeft />
                <span className="hidden md:inline">
                  {piso !== null ? "Volver a pisos" : "Volver a torres"}
                </span>
              </Button>
             )}
             <Button type="button" variant="secondary" size="sm" aria-label="Sistema de torres" onClick={abrirEditor}>
               <Settings2 />
               <span className="hidden sm:inline">Sistema de torres</span>
             </Button>
             <Button
              type="button"
               size="sm"
              aria-label="Revisar envíos"
              onClick={() => {
                setAviso(null);
                setErrorAccion(null);
                setHoja({ tipo: "deudas" });
              }}
            >
              <ClipboardList />
              <span className="hidden sm:inline">Revisar envíos</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {nivelActual.error && (
            <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
              {mensajeDe(nivelActual.error, "No se pudo cargar esta información.")}
            </p>
          )}
          <div className="flex min-h-[24rem] items-center justify-center rounded-field border border-line/60 bg-app/40 p-4">
            {nivelActual.isPending ? (
              <div className="flex w-full max-w-[47.5rem] flex-wrap justify-center gap-5">
                {[0, 1, 2].map((indice) => (
                  <div
                    key={indice}
                    className="aspect-square min-h-28 w-60 max-w-full rounded-card border border-line bg-surface/70"
                  />
                ))}
              </div>
            ) : items.length ? (
              <div className="flex w-full max-w-[47.5rem] flex-wrap justify-center gap-5">
                {items.map((datos) => (
                  <Cuadro key={datos.clave} datos={datos} />
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-ink-soft">Aún no hay datos para mostrar.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Sheet open={hoja !== null} onOpenChange={cerrarHoja}>
        {hoja && (
          <SheetContent
            side="bottom"
             title={hoja.tipo === "deudas" ? "Historial de envíos" : hoja.departamento.etiqueta}
            className="overflow-y-auto"
          >
            <div className="mb-4 pr-10">
              <h3 className="text-lg font-bold tracking-tight text-ink">
                 {hoja.tipo === "deudas" ? "Historial de envíos" : hoja.departamento.etiqueta}
              </h3>
            </div>

            {aviso && (
              <p className="mb-3 rounded-field bg-success/15 px-4 py-3 text-sm text-[#3d8f83]">
                {aviso}
              </p>
            )}
            {errorAccion && envioPagando === null && (
              <p role="alert" className="mb-3 rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                {errorAccion}
              </p>
            )}

            {hoja.tipo === "envios" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={hoja.departamento.conDeuda ? "danger" : "success"}>
                    {hoja.departamento.conDeuda ? "Con envíos activos" : "Al día"}
                  </Badge>
                 <span className="text-sm text-ink-soft">
                    {hoja.departamento.fiadosPendientes} activo(s) ·{" "}
                    {dinero(hoja.departamento.totalPendiente)}
                 </span>
                 <div
                   role="group"
                   aria-label="Periodo de envíos"
                   className="flex w-full gap-2 rounded-full bg-app p-1 sm:w-fit"
                 >
                   {(["dia", "semana", "mes"] as const).map((periodo) => (
                     <button
                       key={periodo}
                       type="button"
                       aria-pressed={periodoEnvios === periodo}
                       onClick={() => setPeriodoEnvios(periodo)}
                       className={`min-h-11 flex-1 rounded-full px-3 text-xs font-semibold capitalize transition-colors sm:flex-none ${
                         periodoEnvios === periodo
                           ? "bg-primary-500 text-white"
                            : "text-ink-soft hover:bg-primary-50"
                       }`}
                     >
                       {periodo}
                     </button>
                   ))}
                 </div>
                </div>
                {envios.error && (
                  <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                    {mensajeDe(envios.error, "No se pudo cargar los envíos.")}
                  </p>
                )}
                {envios.isPending ? (
                  <p className="py-6 text-center text-sm text-ink-soft">Cargando envíos…</p>
                ) : envios.data?.length ? (
                  <ul className="divide-y divide-line/70">
                    {envios.data.map((envio) => (
                      <FilaEnvio
                        key={envio.id}
                        envio={envio}
                        pagando={pagar.isPending}
                        onPagar={() => abrirPago(envio)}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-ink-soft">
                    Aún no hay envíos para este departamento.
                  </p>
                )}
              </div>
            )}

             {hoja.tipo === "deudas" && (
               <div className="space-y-4">
                  <div>
                     <div role="group" aria-label="Periodo de envíos" className="flex w-full gap-2 rounded-full bg-app p-1 sm:w-full">
                     {(["dia", "semana", "mes"] as const).map((periodo) => (
                       <button
                         key={periodo}
                         type="button"
                         aria-pressed={periodoEnvios === periodo}
                         onClick={() => setPeriodoEnvios(periodo)}
                         className={`min-h-11 flex-1 rounded-full px-3 text-xs font-semibold capitalize transition-colors ${
                            periodoEnvios === periodo ? "bg-primary-500 text-white" : "text-ink-soft hover:bg-primary-50"
                         }`}
                       >
                         {periodo}
                       </button>
                     ))}
                   </div>
                 </div>
                 {deudas.error && (
                  <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                    {mensajeDe(deudas.error, "No se pudo cargar los envíos.")}
                  </p>
                )}
                {deudas.isPending ? (
                  <p className="py-6 text-center text-sm text-ink-soft">Cargando envíos…</p>
                ) : deudas.data?.length ? (
                  <div className="space-y-4">
                    {deudas.data.map((grupo) => (
                      <section key={grupo.etiqueta} className="rounded-field border border-line p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-ink">{grupo.etiqueta}</h4>
                          <span className="text-sm font-bold text-[#c75f53]">{dinero(grupo.total)}</span>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">
                           {grupo.cantidad} {grupo.cantidad === 1 ? "envío" : "envíos"}
                        </p>
                        <div className="mt-3 space-y-3">
                          {grupo.departamentos.map((departamento) => (
                            <div key={departamento.departamentoId} className="border-t border-line pt-3">
                              <p className="text-xs font-semibold text-ink">
                                {departamento.etiqueta} · {dinero(departamento.total)}
                              </p>
                              <ul className="divide-y divide-line/70">
                                {departamento.fiados.map((envio) => (
                                  <FilaEnvio
                                    key={envio.id}
                                    envio={envio}
                                    pagando={pagar.isPending}
                                    onPagar={() => abrirPago(envio)}
                                  />
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-ink-soft">No hay envíos activos.</p>
                )}
              </div>
            )}
          </SheetContent>
        )}
      </Sheet>

      <Sheet open={envioPagando !== null} onOpenChange={cerrarPago}>
        {envioPagando && (
          <SheetContent side="bottom" title="Pagar envío" className="overflow-y-auto">
            <div className="mb-5 pr-10">
              <h3 className="text-lg font-bold tracking-tight text-ink">Pagar envío</h3>
              <p className="mt-1 text-sm text-ink-soft">
                {envioPagando.nombreProducto} · {cantidad(envioPagando.cantidad)}{" "}
                {envioPagando.tipoVenta === "KILO" ? "kg" : "uni"} ·{" "}
                {dinero(envioPagando.subtotal)}
              </p>
            </div>
            <FormaPago
              idBase="pago-envio"
              total={totalPago}
              metodoPago={metodoPago}
              onMetodo={setMetodoPago}
              recibido={recibido}
              onRecibido={setRecibido}
              efectivo={efectivo}
              onEfectivo={alCambiarEfectivo}
              transferencia={transferencia}
              onTransferencia={alCambiarTransferencia}
              cajaAbierta={cajaAbierta}
              pendiente={pagar.isPending}
              puedeFinalizar={puedePagar}
              mensaje={errorAccion}
              onFinalizar={confirmarPago}
              etiquetaFinalizar="Confirmar pago"
            />
          </SheetContent>
        )}
      </Sheet>

      <ElegirMedioSheet
        abierto={elegirMedio && envioPagando !== null}
        total={totalPago}
        onElegir={confirmarMedio}
        onCerrar={() => setElegirMedio(false)}
      />

      <ConfirmarVentaSheet
        abierto={confirmarVenta}
        total={totalPago}
        onConfirmar={procesarPago}
        onCerrar={() => setConfirmarVenta(false)}
      />

      <Sheet open={ventaFinalizada} onOpenChange={(estado) => !estado && setVentaFinalizada(false)}>
        <SheetContent side="center" title="Venta finalizada" className="w-[min(92vw,380px)] rounded-3xl">
          <div className="text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/20 text-[#3d8f83]">
              <CheckCircle2 size={22} />
            </span>
            <h3 className="mt-3 text-lg font-bold text-ink">Venta finalizada</h3>
            <p className="mt-1 text-sm text-ink-soft">Total cobrado</p>
            <p className="mt-1 text-3xl font-bold text-ink">{dinero(totalVentaFinalizada)}</p>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={editando}
        onOpenChange={(abierto) => {
          setEditando(abierto);
           if (!abierto) {
             setErrorEdicion(null);
             setBloqueo(null);
             setConfirmarEdicion(false);
           }
        }}
      >
        {editando && (
          <SheetContent side="center" title="Editar sistema de torres">
            <div className="mb-5 pr-10">
              <h3 className="text-lg font-bold tracking-tight text-ink">
                Editar sistema de torres
              </h3>
              <p className="mt-1 text-sm text-ink-soft">
                Ajusta la cantidad de torres, pisos por torre y departamentos por piso.
              </p>
            </div>
            <form onSubmit={enviarEdicion} className="space-y-4">
              <div>
                <label htmlFor="editar-torres" className="text-xs font-semibold text-ink">
                  Torres
                </label>
                <input
                  id="editar-torres"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  required
                  value={editarTorres}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setEditarTorres(evento.target.value);
                  }}
                  className={cn(ESTILO_CAMPO, "mt-2")}
                />
              </div>
              <div>
                <label htmlFor="editar-pisos" className="text-xs font-semibold text-ink">
                  Pisos por torre
                </label>
                <input
                  id="editar-pisos"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  required
                  value={editarPisos}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setEditarPisos(evento.target.value);
                  }}
                  className={cn(ESTILO_CAMPO, "mt-2")}
                />
              </div>
              <div>
                <label htmlFor="editar-deptos" className="text-xs font-semibold text-ink">
                  Departamentos por piso
                </label>
                <input
                  id="editar-deptos"
                  type="number"
                  min="1"
                  max="99"
                  step="1"
                  inputMode="numeric"
                  required
                  value={editarDeptos}
                  onChange={(evento) => {
                    if (/^\d*$/.test(evento.target.value)) setEditarDeptos(evento.target.value);
                  }}
                  className={cn(ESTILO_CAMPO, "mt-2")}
                />
              </div>

               {errorEdicion && (
                <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
                  {errorEdicion}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={reconfigurar.isPending}>
                {reconfigurar.isPending ? "Guardando…" : "Guardar cambios"}
              </Button>
            </form>
          </SheetContent>
        )}
      </Sheet>

      {bloqueo &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 p-4">
            <div
              role="alertdialog"
              aria-label="No se puede eliminar"
              className="w-full max-w-md rounded-3xl bg-surface p-6 text-center shadow-card"
            >
              <AlertTriangle size={32} strokeWidth={1.6} aria-hidden="true" className="mx-auto text-[#c75f53]" />
              <h3 className="mt-3 text-lg font-bold text-ink">No se puede eliminar</h3>
              <p className="mt-2 text-sm text-ink-soft">
                Estos departamentos tienen envíos activos y no se pueden quitar:
              </p>
              <p className="mt-3 rounded-field bg-danger/10 px-4 py-3 text-sm font-semibold text-[#c75f53]">
                {bloqueo}
              </p>
              <Button type="button" className="mt-5 w-full" onClick={() => setBloqueo(null)}>
                Entendido
              </Button>
            </div>
          </div>,
          document.body,
        )}

      {confirmarEdicion &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 p-4">
            <div
              role="alertdialog"
              aria-label="Confirmar cambios del sistema de torres"
              className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-card"
            >
              <AlertTriangle size={32} strokeWidth={1.6} aria-hidden="true" className="mx-auto text-[#c75f53]" />
              <h3 className="mt-3 text-center text-lg font-bold text-ink">Confirmar cambios</h3>
              <p className="mt-2 text-center text-sm leading-relaxed text-ink-soft">
                Advertencia: toda venta o envío registrado en una torre, piso o departamento que sea
                eliminado se eliminará de la caja, del registro de ventas y de las métricas del
                dashboard. Esta acción no se puede deshacer.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => setConfirmarEdicion(false)}>
                  Cancelar
                </Button>
                <Button type="button" onClick={confirmarCambiosEdicion} disabled={reconfigurar.isPending}>
                  {reconfigurar.isPending ? "Guardando…" : "Confirmar cambios"}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
