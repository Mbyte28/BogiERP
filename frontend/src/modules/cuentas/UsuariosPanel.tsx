import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Settings2, Trash2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { sesionApi, type CrearUsuario, type Usuario } from "@/lib/auth";

export function UsuariosPanel({ onAbrirRoles }: { onAbrirRoles: () => void }) {
  const cliente = useQueryClient();
  const usuarios = useQuery({ queryKey: ["usuarios"], queryFn: sesionApi.usuarios });
  const roles = useQuery({ queryKey: ["roles"], queryFn: sesionApi.roles });
  const sesion = useQuery({ queryKey: ["sesion"], queryFn: sesionApi.actual });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [verClave, setVerClave] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rolId, setRolId] = useState("");
  const [restablecerUsuario, setRestablecerUsuario] = useState<Usuario | null>(null);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [verNuevaClave, setVerNuevaClave] = useState(false);
  const [passwordCambiada, setPasswordCambiada] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    tipo: "estado" | "eliminar";
    usuario: Usuario;
  } | null>(null);

  const crear = useMutation({
    mutationFn: (datos: CrearUsuario) => sesionApi.crearUsuario(datos),
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ["usuarios"] });
      cerrarModal(false);
      setMensaje("Usuario creado correctamente.");
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });
  const restablecer = useMutation({
    mutationFn: ({ id, password: clave }: { id: number; password: string }) =>
      sesionApi.restablecerPassword(id, clave),
    onSuccess: () => {
      setPasswordCambiada(restablecerUsuario?.username ?? "");
      setRestablecerUsuario(null);
      setNuevaPassword("");
      setVerNuevaClave(false);
      setMensaje("Contraseña restablecida correctamente.");
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });
  const cambiarEstado = useMutation({
    mutationFn: (id: number) => sesionApi.cambiarEstado(id),
    onSuccess: (usuario) => {
      void cliente.invalidateQueries({ queryKey: ["usuarios"] });
      setConfirmacion(null);
      setMensaje(`Cuenta ${usuario.activo ? "activada" : "desactivada"} correctamente.`);
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });
  const eliminar = useMutation({
    mutationFn: (id: number) => sesionApi.eliminarUsuario(id),
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ["usuarios"] });
      setConfirmacion(null);
      setMensaje("Cuenta eliminada correctamente.");
    },
    onError: (fallo: Error) => setMensaje(fallo.message),
  });

  function cerrarModal(abierto: boolean) {
    setModalAbierto(abierto);
    if (abierto) return;
    setVerClave(false);
    setUsername("");
    setPassword("");
    setRolId("");
  }

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensaje(null);
    crear.mutate({
      username: username.trim(),
      password,
      rolId: Number(rolId),
    });
  }

  const errorConsulta = usuarios.error ?? roles.error ?? sesion.error;
  const puedeGestionarCuentas = sesion.data?.principal === true;

  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle>Usuarios</CardTitle>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button type="button" variant="secondary" size="sm" onClick={onAbrirRoles}>
            <Settings2 />
            <span className="hidden sm:inline">Roles y permisos</span>
          </Button>
          <Button
            type="button"
            size="sm"
            aria-label="Nuevo usuario"
            onClick={() => {
              setMensaje(null);
              setModalAbierto(true);
            }}
          >
            <UserPlus />
            <span className="hidden sm:inline">Nuevo usuario</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {mensaje && (
          <p role="status" className="text-sm font-medium text-primary-600">
            {mensaje}
          </p>
        )}
        {errorConsulta && (
          <p role="alert" className="rounded-field bg-danger/15 px-4 py-3 text-sm text-[#c75f53]">
            {errorConsulta instanceof Error
              ? errorConsulta.message
              : "No se pudieron cargar los usuarios."}
          </p>
        )}

        {usuarios.isPending ? (
          <p className="text-sm text-ink-soft">Cargando usuarios…</p>
        ) : usuarios.data?.length ? (
          <ul className="divide-y divide-line/70">
            {usuarios.data.map((usuario) => (
              <li
                key={usuario.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {usuario.username}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {usuario.rol} · Desde{" "}
                    {new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(
                      new Date(usuario.creadoEn),
                    )}
                  </p>
                </div>
                  <div className="flex flex-wrap gap-1">
                   {usuario.principal && <Badge variant="default">Principal</Badge>}
                   {puedeGestionarCuentas && !usuario.principal ? (
                     <button
                       type="button"
                       aria-label={`Cambiar estado de ${usuario.username}`}
                       onClick={() => setConfirmacion({ tipo: "estado", usuario })}
                     >
                       <Badge variant={usuario.activo ? "success" : "danger"}>
                         {usuario.activo ? "Activo" : "Inactivo"}
                       </Badge>
                     </button>
                   ) : (
                     <Badge variant={usuario.activo ? "success" : "danger"}>
                       {usuario.activo ? "Activo" : "Inactivo"}
                     </Badge>
                   )}
                 </div>
                 {puedeGestionarCuentas && !usuario.principal && (
                   <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      className="size-9"
                      disabled={restablecer.isPending}
                      aria-label={`Restablecer contraseña para ${usuario.username}`}
                      onClick={() => {
                        setMensaje(null);
                        setNuevaPassword("");
                        setVerNuevaClave(false);
                        setRestablecerUsuario(usuario);
                      }}
                     >
                       <KeyRound />
                     </Button>
                     <Button
                       type="button"
                       variant="danger"
                       size="icon"
                       className="size-9"
                       aria-label={`Eliminar cuenta de ${usuario.username}`}
                       onClick={() => setConfirmacion({ tipo: "eliminar", usuario })}
                       disabled={eliminar.isPending}
                     >
                       <Trash2 />
                     </Button>
                   </div>
                 )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Todavía no hay usuarios.</p>
        )}
      </CardContent>

      <Sheet open={modalAbierto} onOpenChange={cerrarModal}>
        {modalAbierto && (
          <SheetContent side="center" title="Nuevo usuario">
            <div className="mb-5 pr-10">
              <h3 className="text-lg font-bold tracking-tight text-ink">Nuevo usuario</h3>
              <p className="mt-1 text-sm text-ink-soft">
                Completa los datos para dar acceso al sistema.
              </p>
            </div>
            <form onSubmit={alEnviar} className="space-y-4">
              <Campo id="nuevo-usuario" label="Usuario">
                <input
                  id="nuevo-usuario"
                  required
                  minLength={3}
                  maxLength={60}
                  autoComplete="off"
                  value={username}
                  onChange={(evento) => setUsername(evento.target.value)}
                  className={ESTILO_CAMPO}
                  placeholder="Nombre de usuario"
                />
              </Campo>
              <Campo id="nueva-clave" label="Contraseña">
                <div className="relative">
                  <input
                    id="nueva-clave"
                    type={verClave ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={72}
                    autoComplete="new-password"
                    value={password}
                    onChange={(evento) => setPassword(evento.target.value)}
                    className={cn(ESTILO_CAMPO, "pr-12")}
                    placeholder="Mínimo 6 caracteres"
                  />
                  <button
                    type="button"
                    aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                    onClick={() => setVerClave((actual) => !actual)}
                    className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-ink-soft outline-none transition-colors hover:bg-app hover:text-ink focus-visible:ring-2 focus-visible:ring-primary-500/40"
                  >
                    {verClave ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </Campo>
              <Campo id="nuevo-rol" label="Rol">
                <Select
                  id="nuevo-rol"
                  required
                   value={rolId}
                   onChange={setRolId}
                   direccion="arriba"
                   placeholder="Selecciona un rol"
                  opciones={[
                    { valor: "", etiqueta: "Selecciona un rol" },
                    ...(roles.data ?? []).map((rol) => ({
                      valor: String(rol.id),
                      etiqueta: rol.nombre,
                    })),
                  ]}
                />
              </Campo>
              <Button type="submit" className="w-full" disabled={crear.isPending}>
                {crear.isPending ? "Creando…" : "Crear usuario"}
              </Button>
            </form>
          </SheetContent>
        )}
      </Sheet>

      <Sheet
        open={restablecerUsuario !== null}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setRestablecerUsuario(null);
            setNuevaPassword("");
            setVerNuevaClave(false);
          }
        }}
      >
        {restablecerUsuario && (
          <SheetContent side="center" title="Restablecer contraseña">
            <div className="mb-5 pr-10">
              <h3 className="text-lg font-bold tracking-tight text-ink">
                Restablecer contraseña
              </h3>
              <p className="mt-1 text-sm text-ink-soft">
                Define una nueva contraseña para {restablecerUsuario.username}.
              </p>
            </div>
            <form
              onSubmit={(evento) => {
                evento.preventDefault();
                setMensaje(null);
                restablecer.mutate({ id: restablecerUsuario.id, password: nuevaPassword });
              }}
              className="space-y-4"
            >
              <Campo id="restablecer-clave" label="Nueva contraseña">
                <div className="relative">
                  <input
                    id="restablecer-clave"
                    type={verNuevaClave ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={72}
                    autoComplete="new-password"
                    value={nuevaPassword}
                    onChange={(evento) => setNuevaPassword(evento.target.value)}
                    className={cn(ESTILO_CAMPO, "pr-12")}
                    placeholder="Mínimo 6 caracteres"
                  />
                  <button
                    type="button"
                    aria-label={verNuevaClave ? "Ocultar nueva contraseña" : "Mostrar nueva contraseña"}
                    onClick={() => setVerNuevaClave((actual) => !actual)}
                    className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-ink-soft outline-none transition-colors hover:bg-app hover:text-ink focus-visible:ring-2 focus-visible:ring-primary-500/40"
                  >
                    {verNuevaClave ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </Campo>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRestablecerUsuario(null)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={restablecer.isPending}>
                  {restablecer.isPending ? "Guardando…" : "Guardar contraseña"}
                </Button>
              </div>
            </form>
          </SheetContent>
        )}
      </Sheet>

      <Sheet
        open={passwordCambiada !== null}
        onOpenChange={(abierto) => !abierto && setPasswordCambiada(null)}
      >
        <SheetContent
          side="center"
          title="Contraseña actualizada"
          className="w-[min(92vw,400px)] rounded-3xl"
        >
          <div className="text-center">
            <h3 className="text-lg font-bold text-ink">Contraseña actualizada</h3>
            <p className="mt-2 text-sm text-ink-soft">
              La contraseña de {passwordCambiada} se cambió correctamente.
            </p>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={confirmacion !== null}
        onOpenChange={(abierto) => !abierto && setConfirmacion(null)}
      >
        {confirmacion && (
          <SheetContent side="center" title="Confirmar acción" className="w-[min(92vw,400px)]">
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-ink">¿Confirmar acción?</h3>
                <p className="mt-2 text-sm text-ink-soft">
                  {confirmacion.tipo === "estado"
                    ? `La cuenta ${confirmacion.usuario.username} pasará a ${confirmacion.usuario.activo ? "inactiva" : "activa"}.`
                    : `Se eliminará la cuenta ${confirmacion.usuario.username}. Esta acción no se puede deshacer.`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setConfirmacion(null)}>
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant={confirmacion.tipo === "eliminar" ? "danger" : "default"}
                  onClick={() => confirmacion.tipo === "estado"
                    ? cambiarEstado.mutate(confirmacion.usuario.id)
                    : eliminar.mutate(confirmacion.usuario.id)}
                  disabled={cambiarEstado.isPending || eliminar.isPending}
                >
                  {cambiarEstado.isPending || eliminar.isPending ? "Guardando…" : "Confirmar"}
                </Button>
              </div>
            </div>
          </SheetContent>
        )}
      </Sheet>
    </Card>
  );
}

const ESTILO_CAMPO =
  "h-12 w-full rounded-field border border-line bg-surface px-4 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40";

function Campo({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="mt-2">{children}</div>
    </div>
  );
}
