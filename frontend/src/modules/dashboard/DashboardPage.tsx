import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Settings2 } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  dashboardApi,
  finDeMes,
  inicioDeMes,
  type PeriodoDashboard,
  type ProductoDestacado,
  type VentaMensual,
} from "@/lib/dashboard";
import { cantidad, dinero, urlImagen } from "@/lib/inventario";
import { IconoCategoria } from "@/modules/inventario/IconoCategoria";

const COLORES = ["#ac59db", "#6ecaba", "#e9b974", "#f08b7f", "#3182c4"];
const MESES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];
const MESES_COMPLETOS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const ANIO_ACTUAL = new Date().getFullYear();

const OPCIONES_PERIODO = [
  { valor: "meses:1", etiqueta: "Mes" },
  { valor: "meses:2", etiqueta: "2 meses" },
  { valor: "meses:3", etiqueta: "3 meses" },
  { valor: "meses:4", etiqueta: "4 meses" },
  { valor: "meses:6", etiqueta: "6 meses" },
  { valor: "meses:12", etiqueta: "12 meses" },
  { valor: "anio", etiqueta: "Año" },
] as const;
const OPCIONES_INICIALES = ["meses:1", "meses:3", "meses:6", "anio"];

function opcionesGuardadas(): string[] {
  try {
    const guardadas = JSON.parse(localStorage.getItem("dashboard-periodos") ?? "null");
    if (Array.isArray(guardadas) && guardadas.length > 0 && guardadas.every((valor) =>
      OPCIONES_PERIODO.some((opcion) => opcion.valor === valor),
    )) return guardadas;
  } catch {
    // Usa la configuración inicial si el almacenamiento no está disponible.
  }
  return OPCIONES_INICIALES;
}

function parsearPeriodo(valor: string): { periodo: PeriodoDashboard; cantidad: number } {
  const [periodo, numero] = valor.split(":");
  return { periodo: periodo as PeriodoDashboard, cantidad: Number(numero) };
}

function etiquetaMes(mes: string): string {
  const [anio, numero] = mes.split("-");
  return `${MESES[Number(numero) - 1] ?? numero} ${anio.slice(2)}`;
}

function etiquetaMesCompleta(mes: string): string {
  const [anio, numero] = mes.split("-");
  return `${MESES[Number(numero) - 1] ?? numero} de ${anio}`;
}

function mensajeDe(error: unknown, respaldo: string): string {
  return error instanceof Error ? error.message : respaldo;
}

function numero(valor: unknown): number {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function formatoEje(valor: number): string {
  return new Intl.NumberFormat("es-PE", { notation: "compact", maximumFractionDigits: 1 }).format(
    valor,
  );
}

function formatoTooltip(valor: unknown): string {
  return dinero(Array.isArray(valor) ? valor[0] : valor);
}

function Kpi({
  etiqueta,
  valor,
  nota,
  valorClassName = "text-ink",
}: {
  etiqueta: string;
  valor: string;
  nota: string;
  valorClassName?: string;
}) {
  return (
    <Card className="min-w-0">
      <CardContent className="pt-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{etiqueta}</p>
          <p className={`mt-2 truncate text-xl font-bold tracking-tight sm:text-2xl ${valorClassName}`}>
            {valor}
          </p>
          <p className="mt-1 truncate text-xs text-ink-soft">{nota}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Miniatura({ producto }: { producto: Pick<ProductoDestacado, "imagen" | "categoriaIcono"> }) {
  const url = urlImagen(producto.imagen);
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className="size-11 shrink-0 rounded-xl object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
      <IconoCategoria nombre={producto.categoriaIcono} size={20} />
    </div>
  );
}

function FilaProducto({ producto }: { producto: ProductoDestacado }) {
  const unidad = producto.tipoVenta === "KILO" ? "kg" : "uni";
  return (
    <li className="flex min-h-14 items-center gap-3 py-2">
      <Miniatura producto={producto} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{producto.nombre}</p>
        <p className="text-xs text-ink-soft">
          {cantidad(producto.cantidad)} {unidad} · {dinero(producto.ventas)}
        </p>
      </div>
      <span className="shrink-0 text-sm font-bold text-[#3d8f83]">
        {dinero(producto.ganancia)}
      </span>
    </li>
  );
}

export default function DashboardPage() {
  const [opcion, setOpcion] = useState("meses:1");
  const [periodosActivos, setPeriodosActivos] = useState(opcionesGuardadas);
  const [periodosEditados, setPeriodosEditados] = useState(OPCIONES_INICIALES);
  const [configuracionAbierta, setConfiguracionAbierta] = useState(false);
  const [anioSeleccionado, setAnioSeleccionado] = useState(ANIO_ACTUAL);
  const [anioEditado, setAnioEditado] = useState(String(ANIO_ACTUAL));
  const [mesSeleccionado, setMesSeleccionado] = useState<string | null>(null);
  const [mesEnfocado, setMesEnfocado] = useState<string | null>(null);
  const { periodo, cantidad: valorPeriodo } = parsearPeriodo(opcion);
  const mostrarVentasPorMes = periodo === "anio" || valorPeriodo > 1;

  const referencia = useQuery({
    queryKey: ["dashboard", "periodo"],
    queryFn: dashboardApi.periodo,
  });
  const ultimoMesCerrado = referencia.data?.ultimoMesCerrado ?? null;

  useEffect(() => {
    if (ultimoMesCerrado) setAnioSeleccionado(Number(ultimoMesCerrado.slice(0, 4)));
  }, [ultimoMesCerrado]);

  const finPeriodo = periodo === "anio"
    ? undefined
    : ultimoMesCerrado && anioSeleccionado === Number(ultimoMesCerrado.slice(0, 4))
      ? ultimoMesCerrado
      : `${anioSeleccionado}-12`;

  const mensuales = useQuery({
    queryKey: ["dashboard", "mensuales", periodo, valorPeriodo, anioSeleccionado, finPeriodo],
    queryFn: () => dashboardApi.ventasMensuales(
      periodo,
      periodo === "anio" ? anioSeleccionado : valorPeriodo,
      finPeriodo,
    ),
    enabled: referencia.isSuccess,
  });
  const serie = mensuales.data ?? [];
  const ultimoMes = serie.at(-1)?.mes ?? null;
  const mesActivo = mesSeleccionado || (
    periodo === "meses" && valorPeriodo === 1
      ? ultimoMesCerrado && anioSeleccionado === Number(ultimoMesCerrado.slice(0, 4))
        ? ultimoMesCerrado
        : `${anioSeleccionado}-12`
      : ultimoMes
  );
  const desde = serie[0] ? inicioDeMes(serie[0].mes) : undefined;
  const hasta = ultimoMes ? finDeMes(ultimoMes) : undefined;

  const resumen = useQuery({
    queryKey: ["dashboard", "resumen", desde, hasta],
    queryFn: () => dashboardApi.resumen(desde, hasta),
    enabled: desde !== undefined && hasta !== undefined,
  });
  const detalle = useQuery({
    queryKey: ["dashboard", "mes", mesActivo],
    queryFn: () => dashboardApi.mes(mesActivo as string),
    enabled: Boolean(mesActivo),
  });

  // El ranking sigue al periodo elegido. Si se toca un mes específico, se
  // calcula solo para ese mes; si no, abarca todo el rango (6/12 meses o año).
  const desdeRanking = mesSeleccionado ? inicioDeMes(mesSeleccionado) : desde;
  const hastaRanking = mesSeleccionado ? finDeMes(mesSeleccionado) : hasta;
  const rankingHabilitado = desdeRanking !== undefined && hastaRanking !== undefined;
  const masVendidosRanking = useQuery({
    queryKey: ["dashboard", "top", desdeRanking, hastaRanking, "desc"],
    queryFn: () => dashboardApi.topProductos(desdeRanking as string, hastaRanking as string, "desc"),
    enabled: rankingHabilitado,
    placeholderData: keepPreviousData,
  });
  const menosVendidos = useQuery({
    queryKey: ["dashboard", "top", desdeRanking, hastaRanking, "asc"],
    queryFn: () => dashboardApi.topProductos(desdeRanking as string, hastaRanking as string, "asc"),
    enabled: rankingHabilitado,
    placeholderData: keepPreviousData,
  });
  const mermasRanking = useQuery({
    queryKey: ["dashboard", "mermas", desdeRanking, hastaRanking],
    queryFn: () => dashboardApi.topMermas(desdeRanking as string, hastaRanking as string),
    enabled: rankingHabilitado,
    placeholderData: keepPreviousData,
  });

  const resumenMes = detalle.data?.resumen;
  const masVendidos = masVendidosRanking.data ?? [];
  const menos = menosVendidos.data ?? [];
  const mermas = mermasRanking.data ?? [];
  const dona = mermas.slice(0, 5).map((producto, indice) => ({
    ...producto,
    valor: numero(producto.merma),
    color: COLORES[indice % COLORES.length],
  }));
  const etiquetaRanking = mesSeleccionado
    ? etiquetaMesCompleta(mesSeleccionado)
      : periodo === "anio"
        ? `año ${anioSeleccionado}`
        : valorPeriodo === 1 ? "último mes" : `últimos ${valorPeriodo} meses`;

  const error =
    referencia.error ?? mensuales.error ?? resumen.error ?? detalle.error ?? masVendidosRanking.error ?? menosVendidos.error ?? mermasRanking.error ?? null;

  function abrirConfiguracion() {
    setPeriodosEditados(periodosActivos);
    setAnioEditado(String(anioSeleccionado));
    setConfiguracionAbierta(true);
  }

  function guardarConfiguracion() {
    const seleccionados = periodosEditados.length ? periodosEditados : ["meses:1"];
    setPeriodosActivos(seleccionados);
    localStorage.setItem("dashboard-periodos", JSON.stringify(seleccionados));
    const anio = Number(anioEditado);
    if (Number.isInteger(anio) && anio >= 2000 && anio <= 2100) {
      setAnioSeleccionado(anio);
      setMesSeleccionado(null);
    }
    if (!seleccionados.includes(opcion)) {
      setOpcion(seleccionados[0]);
      setMesSeleccionado(null);
    }
    setConfiguracionAbierta(false);
  }

  function alternarPeriodo(valor: string) {
    setPeriodosEditados((actuales) => actuales.includes(valor)
      ? actuales.filter((actual) => actual !== valor)
      : [...actuales, valor]);
  }

  function seleccionarMes(mes: string | undefined) {
    if (mes) setMesSeleccionado(mes);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
         <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
           <Button
             type="button"
             variant="outline"
             size="icon"
              className="bg-surface text-ink hover:bg-primary-50 hover:text-ink"
            onClick={abrirConfiguracion}
            aria-label="Configurar periodos"
            title="Configurar periodos"
          >
            <Settings2 />
          </Button>
          <Select
            ariaLabel="Periodo"
            className="w-full sm:w-44"
            value={opcion}
            onChange={(valor) => {
              setOpcion(valor);
              setMesSeleccionado(null);
            }}
            opciones={periodosActivos.map((valor) => {
              const opcionPeriodo = OPCIONES_PERIODO.find((item) => item.valor === valor);
              return {
                valor,
                etiqueta: valor === "anio" ? `Año ${anioSeleccionado}` : opcionPeriodo?.etiqueta ?? valor,
              };
            })}
          />
          {periodo === "meses" && valorPeriodo === 1 && (
            <>
              {mesActivo && (
                <span className="order-3 text-sm font-bold text-ink">{mesActivo.slice(0, 4)}</span>
              )}
              <Select
                ariaLabel="Mes"
                className="w-full sm:w-44"
                value={mesActivo ?? ""}
                disabled={!serie.length}
                onChange={setMesSeleccionado}
                placeholder="Selecciona un mes"
                 opciones={MESES_COMPLETOS.map((nombre, indice) => ({
                   valor: `${anioSeleccionado}-${String(indice + 1).padStart(2, "0")}`,
                   etiqueta: nombre,
                 }))}
              />
            </>
          )}
        </div>
      </div>

      <Sheet open={configuracionAbierta} onOpenChange={setConfiguracionAbierta}>
        <SheetContent
          side="bottom"
          title="Configurar periodos"
          className="sm:inset-y-0 sm:bottom-auto sm:left-auto sm:right-0 sm:h-dvh sm:max-h-none sm:w-[min(100%,28rem)] sm:rounded-l-3xl sm:rounded-t-none"
        >
          <div className="flex min-h-0 flex-1 flex-col gap-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-ink">Periodos del dashboard</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Elige los lapsos que aparecerán en el selector principal.
              </p>
            </div>
            <label htmlFor="dashboard-anio" className="grid gap-2 text-xs font-semibold text-ink">
              Año para consultar
              <input
                id="dashboard-anio"
                type="number"
                min="2000"
                max="2100"
                value={anioEditado}
                onChange={(evento) => setAnioEditado(evento.target.value)}
                className="h-11 rounded-field border border-line bg-surface px-3 text-sm font-normal text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
              />
            </label>
            <div className="grid gap-2">
              {OPCIONES_PERIODO.map((item) => (
                <label key={item.valor} className="flex min-h-11 items-center gap-3 rounded-field border border-line px-3 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={periodosEditados.includes(item.valor)}
                    onChange={() => alternarPeriodo(item.valor)}
                    className="size-4 accent-primary-600"
                  />
                  {item.valor === "anio" ? `Año ${anioEditado || anioSeleccionado}` : item.etiqueta}
                </label>
              ))}
            </div>
            <Button type="button" className="mt-auto w-full" onClick={guardarConfiguracion}>
              Guardar periodos
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {error && (
        <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
          {mensajeDe(error, "No se pudo cargar el dashboard.")}
        </p>
      )}

      {mensuales.isPending ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-ink-soft">
            Cargando dashboard…
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              etiqueta="Ventas del mes"
              valor={dinero(resumenMes?.ventas)}
              nota="Total facturado"
              valorClassName="text-[#3d8f83]"
            />
            <Kpi
              etiqueta="Ganancia neta"
              valor={dinero(resumenMes?.gananciaNeta)}
              nota={`Bruta ${dinero(resumenMes?.ganancia)}`}
              valorClassName="text-[#3d8f83]"
            />
            <Kpi
              etiqueta="Cantidad de ventas"
              valor={String(resumenMes?.ventasCantidad ?? 0)}
              nota="Ventas registradas"
            />
            <Kpi
              etiqueta="Merma"
              valor={dinero(resumenMes?.merma)}
              nota={`${resumenMes?.itemsSinCosto ?? 0} ítems sin costo`}
              valorClassName="text-[#c75f53]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Ventas mensuales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full sm:h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={serie} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#e2e6eb" strokeDasharray="4 4" vertical={false} />
                      <XAxis
                        dataKey="mes"
                        tickFormatter={etiquetaMes}
                        tick={{ fontSize: 11, fill: "#7a8190" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        width={48}
                        tickFormatter={formatoEje}
                        tick={{ fontSize: 11, fill: "#7a8190" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={formatoTooltip}
                        labelFormatter={(valor) => etiquetaMes(String(valor))}
                      />
                      <Area
                        type="monotone"
                        dataKey="ventas"
                        name="Ventas"
                        stroke="#ac59db"
                        fill="#ac59db"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="gananciaNeta"
                        name="Ganancia neta"
                        stroke="#34d396"
                        fill="#34d396"
                        fillOpacity={0.12}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Productos con más merma</CardTitle>
              </CardHeader>
              <CardContent>
                {dona.length ? (
                  <>
                    <div className="relative h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dona}
                            dataKey="valor"
                            nameKey="nombre"
                            innerRadius={52}
                            outerRadius={78}
                            paddingAngle={3}
                            isAnimationActive={false}
                          >
                            {dona.map((producto) => (
                              <Cell key={producto.productoId} fill={producto.color} />
                            ))}
                          </Pie>
                           <Tooltip
                             formatter={(valor) => dinero(numero(valor))}
                             contentStyle={{
                               backgroundColor: "#ffffff",
                               border: "1px solid #e2e6eb",
                               borderRadius: "12px",
                               boxShadow: "0 8px 24px rgba(31, 35, 43, 0.14)",
                               opacity: 1,
                             }}
                             itemStyle={{ color: "#c75f53", fontWeight: 700 }}
                           />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xs font-semibold uppercase text-ink-soft">
                          Top {dona.length}
                        </span>
                        <span className="text-lg font-bold text-[#c75f53]">
                           {dinero(dona.reduce((total, producto) => total + producto.valor, 0))}
                        </span>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {dona.map((producto) => (
                        <li key={producto.productoId} className="flex items-center gap-2 text-xs">
                          <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: producto.color }}
                          />
                          <span className="min-w-0 flex-1 truncate text-ink-soft">
                            {producto.nombre}
                          </span>
                            <span className="font-bold text-[#c75f53]">{dinero(producto.valor)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    Sin productos vendidos en este mes.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {mostrarVentasPorMes && (
            <Card>
              <CardHeader>
                <CardTitle>Ventas por mes</CardTitle>
                <p className="text-sm text-ink-soft">
                  Toca una barra para ver el detalle de ese mes.
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#e2e6eb" strokeDasharray="4 4" vertical={false} />
                      <XAxis
                        dataKey="mes"
                        tickFormatter={etiquetaMes}
                        tick={{ fontSize: 11, fill: "#7a8190" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        width={48}
                        tickFormatter={formatoEje}
                        tick={{ fontSize: 11, fill: "#7a8190" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={false}
                        formatter={formatoTooltip}
                        labelFormatter={(valor) => etiquetaMes(String(valor))}
                      />
                      <Bar
                        dataKey="ventas"
                        name="Ventas"
                        radius={[10, 10, 0, 0]}
                        cursor="transparent"
                        isAnimationActive={false}
                        onMouseEnter={(dato: unknown) => {
                          const fila = dato as { payload?: VentaMensual } | null;
                          setMesEnfocado(fila?.payload?.mes ?? null);
                        }}
                        onMouseLeave={() => setMesEnfocado(null)}
                        onClick={(dato: unknown) => {
                          const fila = dato as { payload?: VentaMensual } | null;
                          seleccionarMes(fila?.payload?.mes);
                        }}
                      >
                        {serie.map((punto) => (
                          <Cell
                            key={punto.mes}
                            fill={punto.mes === mesEnfocado ? "#8e3fbf" : "#d9bce9"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card className="min-w-0">
                <CardHeader className="pb-2">
                  <CardTitle>Más vendidos</CardTitle>
                  <p className="text-sm text-ink-soft">Top 5: {etiquetaRanking}.</p>
                </CardHeader>
                <CardContent>
                  {masVendidos.length ? (
                    <ul className="divide-y divide-line/70">
                      {masVendidos.map((producto) => (
                        <FilaProducto key={producto.productoId} producto={producto} />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-ink-soft">
                      Sin ventas en el periodo.
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card className="min-w-0">
                <CardHeader className="pb-2">
                  <CardTitle>Menos vendidos</CardTitle>
                  <p className="text-sm text-ink-soft">
                    Top 5: {etiquetaRanking}, incluye los que no vendieron.
                  </p>
                </CardHeader>
                <CardContent>
                  {menos.length ? (
                    <ul className="divide-y divide-line/70">
                      {menos.map((producto) => (
                        <FilaProducto key={producto.productoId} producto={producto} />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-ink-soft">
                      No hay productos activos.
                    </p>
                  )}
                </CardContent>
              </Card>
          </div>

        </>
      )}
    </div>
  );
}
