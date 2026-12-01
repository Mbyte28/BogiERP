package com.tuempresa.sistema.historial;

import com.tuempresa.sistema.common.error.Errores;
import com.tuempresa.sistema.common.security.Modulo;
import com.tuempresa.sistema.common.security.RequiereModulo;
import com.tuempresa.sistema.historial.dto.HistorialCajaDetalleResponse;
import com.tuempresa.sistema.historial.dto.HistorialCajaPageResponse;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/historial")
@Authenticated
@RequiereModulo({Modulo.HISTORIAL})
@Produces(MediaType.APPLICATION_JSON)
public class HistorialResource {

    private static final int TAMANO_MAXIMO_PAGINA = 100;

    @Inject
    HistorialService servicio;

    @GET
    @Path("/cajas")
    public HistorialCajaPageResponse listar(
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("30") int size,
            @QueryParam("periodo") @DefaultValue("mes") String periodo,
            @QueryParam("mes") String mes) {
        if (page < 0 || size < 1) {
            throw Errores.badRequest("La paginación no es válida");
        }
        return servicio.listar(page, Math.min(size, TAMANO_MAXIMO_PAGINA), periodo, mes);
    }

    @GET
    @Path("/cajas/{id}")
    public HistorialCajaDetalleResponse detalle(@PathParam("id") Long id) {
        return servicio.detalle(id);
    }

    @GET
    @Path("/cajas/{id}/ventas.pdf")
    @Produces("application/pdf")
    public Response reporteVentasCaja(@PathParam("id") Long id) {
        byte[] pdf = servicio.reporteVentasCaja(id);
        return Response.ok(pdf)
                .type("application/pdf")
                .header("Content-Disposition", "attachment; filename=ventas-caja-" + id + ".pdf")
                .build();
    }

    @GET
    @Path("/reportes/ventas")
    @Produces("application/pdf")
    public Response reporteVentas(@QueryParam("mes") String mes) {
        byte[] pdf = servicio.reporteVentasMes(mes);
        return Response.ok(pdf)
                .type("application/pdf")
                .header("Content-Disposition", "attachment; filename=ventas-cajas-" + mes + ".pdf")
                .build();
    }
}
