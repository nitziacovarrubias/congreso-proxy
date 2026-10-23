import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck, HiOutlineSearch, HiSave, HiShieldCheck } from "react-icons/hi";
import PasswordConfirmModal, { type PasswordRequest } from "../../components/Admin/PasswordConfirmModal";
import { api, ApiError } from "../../lib/apiClient";
import type { AdminRole, ManagedAdminUser, Permission } from "../../lib/types";
import "./AdminUsers.css";

const roleLabels: Record<AdminRole, string> = {
    SUPER_ADMIN: "Administrador general",
    PAYMENT_OPERATOR: "Operador de pagos",
    ATTENDANCE_OPERATOR: "Operador de asistencias",
};

const permissionInfo: Record<Permission, { label: string; description: string }> = {
    PROFILE_READ: { label: "Perfil", description: "Consultar la información de su cuenta." },
    REGISTRATIONS_READ: { label: "Ver registros", description: "Consultar participantes, pagos y asistencias." },
    REGISTRATIONS_WRITE: { label: "Modificar registros", description: "Crear, editar, cancelar o eliminar participantes." },
    PAYMENTS_WRITE: { label: "Registrar pagos", description: "Capturar abonos, liquidaciones y cancelaciones." },
    ATTENDANCE_MANAGE: { label: "Asistencias", description: "Crear, consultar y cerrar listas de asistencia." },
    SCANNER_USE: { label: "Escáner", description: "Registrar accesos mediante QR o folio." },
    ACTIVITIES_MANAGE: { label: "Talleres y visitas", description: "Administrar actividades, capacidades y disponibilidad." },
    FINANCIALS_VIEW: { label: "Financieros", description: "Consultar movimientos, totales y exportaciones." },
    SETTINGS_MANAGE: { label: "Configuración", description: "Modificar precios de los paquetes." },
    BADGES_MANAGE: { label: "Carnets", description: "Ver, descargar, regenerar y revocar carnets." },
    USERS_MANAGE: { label: "Usuarios y permisos", description: "Administrar los accesos de otras cuentas." },
};

function samePermissions(first: Permission[], second: Permission[]) {
    return first.length === second.length && first.every((permission) => second.includes(permission));
}

export default function AdminUsers() {
    const queryClient = useQueryClient();
    const usersQuery = useQuery({ queryKey: ["admin-users"], queryFn: api.users.list });
    const [drafts, setDrafts] = useState<Record<string, Permission[]>>({});
    const [search, setSearch] = useState("");
    const [saving, setSaving] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [passwordRequest, setPasswordRequest] = useState<PasswordRequest | null>(null);

    useEffect(() => {
        if (!usersQuery.data) return;
        setDrafts(Object.fromEntries(usersQuery.data.users.map((user) => [user.id, [...user.extraPermissions]])));
    }, [usersQuery.data]);

    const filteredUsers = useMemo(() => {
        const term = search.trim().toLocaleLowerCase("es-MX");
        if (!term) return usersQuery.data?.users ?? [];
        return (usersQuery.data?.users ?? []).filter((user) =>
            [user.fullName, user.username, user.email, roleLabels[user.role]]
                .filter(Boolean)
                .some((value) => value!.toLocaleLowerCase("es-MX").includes(term)),
        );
    }, [search, usersQuery.data]);

    const togglePermission = (user: ManagedAdminUser, permission: Permission) => {
        if (user.basePermissions.includes(permission)) return;
        setMessage(null);
        setError(null);
        setDrafts((current) => {
            const selected = new Set(current[user.id] ?? user.extraPermissions);
            if (selected.has(permission)) {
                selected.delete(permission);
                if (permission === "ATTENDANCE_MANAGE") selected.delete("SCANNER_USE");
            } else {
                selected.add(permission);
                if (permission === "SCANNER_USE") selected.add("ATTENDANCE_MANAGE");
            }
            const ordered = (usersQuery.data?.assignablePermissions ?? []).filter((item) => selected.has(item));
            return { ...current, [user.id]: ordered };
        });
    };

    const requestSave = (user: ManagedAdminUser) => {
        const extraPermissions = drafts[user.id] ?? user.extraPermissions;
        setPasswordRequest({
            action: "MANAGE_USER_PERMISSIONS",
            resourceId: user.id,
            title: "Confirmar cambio de permisos",
            description: `Ingresa tu contraseña para actualizar los accesos de ${user.fullName}.`,
            onAuthorized: async (token) => {
                setSaving(user.id);
                setMessage(null);
                setError(null);
                try {
                    await api.users.updatePermissions(user.id, extraPermissions, token);
                    await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
                    setMessage(`Permisos actualizados para ${user.fullName}.`);
                } catch (reason) {
                    setError(reason instanceof ApiError ? reason.message : "No se pudieron actualizar los permisos.");
                    throw reason;
                } finally {
                    setSaving(null);
                }
            },
        });
    };

    if (usersQuery.isError) {
        return <div className="adminPage"><div className="adminAlert adminAlert--error">No se pudieron cargar las cuentas.</div></div>;
    }

    return (
        <div className="adminPage adminUsers">
            <div className="usersToolbar">
                <label className="usersSearch">
                    <HiOutlineSearch aria-hidden="true" />
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre o usuario" aria-label="Buscar cuentas" />
                </label>
                <span>{filteredUsers.length} {filteredUsers.length === 1 ? "cuenta" : "cuentas"}</span>
            </div>

            {(message || error) && <div className={`usersNotice ${error ? "usersNotice--error" : ""}`} role="status">{error || message}</div>}

            <div className="usersList">
                {filteredUsers.map((user) => {
                    const selected = drafts[user.id] ?? user.extraPermissions;
                    const changed = !samePermissions(selected, user.extraPermissions);
                    return (
                        <article className="userAccessCard" key={user.id}>
                            <header className="userAccessCard__header">
                                <div>
                                    <div className="userAccessCard__nameRow">
                                        <strong>{user.fullName}</strong>
                                    </div>
                                    <p>{user.username}{user.email && user.email !== user.username ? ` · ${user.email}` : ""}</p>
                                </div>
                            </header>

                            <div className="permissionGrid">
                                {(usersQuery.data?.assignablePermissions ?? []).map((permission) => {
                                    const inherited = user.basePermissions.includes(permission);
                                    const checked = inherited || selected.includes(permission);
                                    return (
                                        <label className={`permissionOption ${inherited ? "is-inherited" : ""}`} key={permission}>
                                            <input type="checkbox" checked={checked} disabled={inherited || saving === user.id || !user.isActive} onChange={() => togglePermission(user, permission)} />
                                            <span className="permissionOption__check"><HiCheck /></span>
                                            <span className="permissionOption__text">
                                                <strong>{permissionInfo[permission].label}</strong>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>

                            <footer className="userAccessCard__footer">
                                <span>{selected.length} permisos adicionales</span>
                                <button type="button" className="adminButton userPermissionsSave" disabled={!changed || saving === user.id || !user.isActive} onClick={() => requestSave(user)}>
                                    <HiSave /> {saving === user.id ? "Guardando…" : "Guardar cambios"}
                                </button>
                            </footer>
                        </article>
                    );
                })}
            </div>

            {!usersQuery.isLoading && filteredUsers.length === 0 && <div className="usersEmpty">No se encontraron cuentas con ese criterio.</div>}

            <PasswordConfirmModal request={passwordRequest} onClose={() => setPasswordRequest(null)} />
        </div>
    );
}
