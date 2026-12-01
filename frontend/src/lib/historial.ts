import { api } from "@/lib/api";
import type { CajaResumen } from "@/lib/caja";
import type { VentaResponse } from "@/lib/venta";

export interface HistorialCaja {
  cajaId: number;
  abiertaEn: string;
  cerradaEn: string | null;
  abierta: boolean;
  totalVentas: number;
  totalDinero: string;
  totalEfectivo: string;
  totalTransferencia: string;
  totalUnidades: string;
  totalKilos: string;
  totalLineas: number;
  ganancia: string;
  itemsSinCosto: number;
}

export interface HistorialCajaPage {
  items: HistorialCaja[];
  total: number;
  page: number;
  size: number;
}

export interface HistorialCajaDetalle {
  resumen: CajaResumen;
  ventas: VentaResponse[];
}

export interface FiltrosHistorial {
  page?: number;
  size?: number;
  periodo?: "semana" | "mes";
  mes?: string;
}

export const historialApi = {
  cajas: ({ page = 0, size = 30, periodo = "mes", mes }: FiltrosHistorial = {}) =>
    api.get<HistorialCajaPage>(`/historial/cajas?page=${page}&size=${size}&periodo=${periodo}${mes ? `&mes=${encodeURIComponent(mes)}` : ""}`),
  detalle: (id: number) =>
    api.get<HistorialCajaDetalle>(`/historial/cajas/${id}`),
  reporteVentasMes: (mes: string) =>
    api.download(`/historial/reportes/ventas?mes=${encodeURIComponent(mes)}`),
  reporteVentasCaja: (id: number) =>
    api.download(`/historial/cajas/${id}/ventas.pdf`),
};
