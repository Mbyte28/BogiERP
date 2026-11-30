import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type DatePickerTipo = "date" | "month";

interface DatePickerProps {
  id: string;
  "aria-label": string;
  value: string;
  onChange: (value: string) => void;
  tipo?: DatePickerTipo;
  className?: string;
}

const nombresMeses = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const dias = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];

function partes(valor: string, tipo: DatePickerTipo): [number, number, number] {
  const [ano, mes, dia] = valor.split("-").map(Number);
  return [ano || new Date().getFullYear(), (mes || new Date().getMonth() + 1) - 1, tipo === "date" ? dia || 1 : 1];
}

function iso(ano: number, mes: number, dia: number, tipo: DatePickerTipo): string {
  const base = `${ano}-${String(mes + 1).padStart(2, "0")}`;
  return tipo === "month" ? base : `${base}-${String(dia).padStart(2, "0")}`;
}

export function DatePicker({ id, "aria-label": ariaLabel, value, onChange, tipo = "date", className }: DatePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [ano, mes, dia] = partes(value, tipo);
  const [vista, setVista] = useState({ ano, mes });
  const primerDia = (new Date(vista.ano, vista.mes, 1).getDay() + 6) % 7;
  const diasMes = new Date(vista.ano, vista.mes + 1, 0).getDate();
  const meses = useMemo(() => Array.from({ length: 12 }, (_, indice) => indice), []);

  useEffect(() => {
    function cerrar(evento: MouseEvent) {
      if (!ref.current?.contains(evento.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, []);

  useEffect(() => {
    if (abierto) setVista({ ano, mes });
  }, [abierto, ano, mes]);

  const texto = value
    ? tipo === "month"
      ? `${nombresMeses[mes]} ${ano}`
      : new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(new Date(ano, mes, dia))
    : "Seleccionar fecha";

  function cambiarMes(delta: number) {
    const fecha = new Date(vista.ano, vista.mes + delta, 1);
    setVista({ ano: fecha.getFullYear(), mes: fecha.getMonth() });
  }

  return (
    <div ref={ref} className="relative">
      <input id={id} type="hidden" value={value} readOnly />
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={abierto}
        onClick={() => setAbierto((actual) => !actual)}
        className={cn("flex h-12 w-full items-center justify-between rounded-field border border-line bg-surface px-4 text-left text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40", className)}
      >
        <span className={value ? "text-ink" : "text-ink-soft"}>{texto}</span>
        <CalendarDays size={18} className="text-primary-600" aria-hidden="true" />
      </button>
      {abierto && (
        <div className="absolute left-0 top-[calc(100%+0.5rem)] z-40 w-72 rounded-2xl border border-line bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" aria-label="Mes anterior" onClick={() => cambiarMes(-1)} className="flex size-9 items-center justify-center rounded-xl text-ink-soft hover:bg-app hover:text-ink"><ChevronLeft size={18} /></button>
            <span className="text-sm font-bold text-ink">{nombresMeses[vista.mes]} {vista.ano}</span>
            <button type="button" aria-label="Mes siguiente" onClick={() => cambiarMes(1)} className="flex size-9 items-center justify-center rounded-xl text-ink-soft hover:bg-app hover:text-ink"><ChevronRight size={18} /></button>
          </div>
          {tipo === "month" ? (
            <div className="grid grid-cols-3 gap-2">
              {meses.map((mesIndice) => (
                <button key={mesIndice} type="button" onClick={() => { onChange(iso(vista.ano, mesIndice, 1, tipo)); setAbierto(false); }} className={cn("rounded-xl px-2 py-2 text-xs font-semibold hover:bg-primary-50 hover:text-primary-600", value === iso(vista.ano, mesIndice, 1, tipo) ? "bg-primary-500 text-white" : "text-ink")}>{nombresMeses[mesIndice].slice(0, 3)}</button>
              ))}
            </div>
          ) : (
            <>
              <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-bold uppercase text-ink-soft">{dias.map((nombre) => <span key={nombre}>{nombre}</span>)}</div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: primerDia }, (_, indice) => <span key={`vacio-${indice}`} />)}
                {Array.from({ length: diasMes }, (_, indice) => {
                  const diaMes = indice + 1;
                  const seleccionado = value === iso(vista.ano, vista.mes, diaMes, tipo);
                  return <button key={diaMes} type="button" onClick={() => { onChange(iso(vista.ano, vista.mes, diaMes, tipo)); setAbierto(false); }} className={cn("flex size-8 items-center justify-center rounded-lg text-xs font-semibold hover:bg-primary-50 hover:text-primary-600", seleccionado ? "bg-primary-500 text-white" : "text-ink")}>{diaMes}</button>;
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
