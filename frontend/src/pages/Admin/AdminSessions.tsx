import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
    HiCheck,
    HiDownload,
    HiEye,
    HiOutlineCamera,
    HiOutlineClock,
    HiOutlinePlus,
    HiOutlineSearch,
    HiStop,
} from "react-icons/hi";

import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type {
    AttendanceSession,
    AttendanceType,
} from "../../lib/types";

import "./AdminSessions.css";

const timeZone = "America/Hermosillo";

const typeInfo: Record<
    AttendanceType,
    { title: string; singular: string }
> = {
    EVENT: {
        title: "Evento general",
        singular: "evento",
    },
    WORKSHOP: {
        title: "Talleres",
        singular: "taller",
    },
    VISIT: {
        title: "Visitas",
        singular: "visita",
    },
};

function format(value: string) {
    return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone,
    }).format(new Date(value));
}

function time(value: string) {
    return new Intl.DateTimeFormat("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
    }).format(new Date(value));
}

function dayKey(value: string) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone,
    }).formatToParts(new Date(value));

    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? "";

    return `${get("year")}-${get("month")}-${get("day")}`;
}

function dayLabel(value: string) {
    const label = new Intl.DateTimeFormat("es-MX", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone,
    }).format(new Date(value));

    return label[0]?.toUpperCase() + label.slice(1);
}

type RecordRow = {
    id: string;
    scannedAt: string;
    source: string;
    registration: {
        folio: string;
        firstName: string;
        lastName: string;
        secondLastName?: string | null;
        packageNameSnapshot: string;
    };
    scannedByAdmin?: {
        fullName: string;
        email: string;
    } | null;
};

export default function AdminSessions() {
    const client = useQueryClient();

    const sessions = useQuery({
        queryKey: ["attendance-sessions"],
        queryFn: api.attendance.list,
        refetchInterval: 15_000,
    });

    const activities = useQuery({
        queryKey: ["activities", "attendance"],
        queryFn: () => api.activities.list(undefined, true),
    });

    const [mobileType, setMobileType] =
        useState<AttendanceType>("EVENT");

    const [newOpen, setNewOpen] = useState(false);

    const [form, setForm] = useState({
        name: "",
        description: "",
        type: "EVENT" as AttendanceType,
        activityId: "",
        responsibleName: "",
    });

    const [selected, setSelected] =
        useState<AttendanceSession | null>(null);

    const [closeTarget, setCloseTarget] =
        useState<AttendanceSession | null>(null);

    const [search, setSearch] = useState("");
    const [q, setQ] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const records = useQuery({
        queryKey: [
            "attendance-records",
            selected?.id,
            q,
        ],
        queryFn: () =>
            api.attendance.records(selected!.id, q),
        enabled: Boolean(selected),
    });

    const openSessions =
        sessions.data?.filter(
            (item) => item.status === "OPEN",
        ) ?? [];

    const byTypeAndDay = useMemo(() => {
        const result = {} as Record<
            AttendanceType,
            Array<{
                date: string;
                items: AttendanceSession[];
            }>
        >;

        for (const type of [
            "EVENT",
            "WORKSHOP",
            "VISIT",
        ] as AttendanceType[]) {
            const groups = new Map<
                string,
                {
                    date: string;
                    items: AttendanceSession[];
                }
            >();

            for (
                const session of
                    sessions.data?.filter(
                        (item) => item.type === type,
                    ) ?? []
            ) {
                const key = dayKey(session.startedAt);

                const group = groups.get(key) ?? {
                    date: session.startedAt,
                    items: [],
                };

                group.items.push(session);
                groups.set(key, group);
            }

            result[type] = [...groups.values()]
                .map((group) => ({
                    ...group,

                    items: group.items.sort(
                        (a, b) =>
                            +new Date(b.startedAt) -
                            +new Date(a.startedAt),
                    ),
                }))
                .sort(
                    (a, b) =>
                        +new Date(b.date) -
                        +new Date(a.date),
                );
        }

        return result;
    }, [sessions.data]);

    const create = async (
        event: React.FormEvent,
    ) => {
        event.preventDefault();

        setLoading(true);
        setError(null);

        try {
            await api.attendance.create({
                ...form,

                description:
                    form.description || undefined,

                activityId:
                    form.type === "EVENT"
                        ? null
                        : form.activityId || null,
            });

            setNewOpen(false);

            setForm({
                name: "",
                description: "",
                type: "EVENT",
                activityId: "",
                responsibleName: "",
            });

            await client.invalidateQueries({
                queryKey: ["attendance-sessions"],
            });
        } catch (reason) {
            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No se pudo iniciar.",
            );
        } finally {
            setLoading(false);
        }
    };

    const close = async () => {
        if (!closeTarget) return;

        setLoading(true);
        setError(null);

        try {
            await api.attendance.close(
                closeTarget.id,
            );

            setCloseTarget(null);

            await client.invalidateQueries({
                queryKey: ["attendance-sessions"],
            });
        } catch (reason) {
            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No se pudo finalizar.",
            );
        } finally {
            setLoading(false);
        }
    };

    const openCreate = (
        type: AttendanceType,
    ) => {
        setForm((current) => ({
            ...current,
            type,
            activityId: "",
        }));

        setError(null);
        setNewOpen(true);
    };

    return (
        <div className="adminPage adminSessions">
            {error && (
                <div className="adminSessions__error">
                    {error}
                </div>
            )}

            <section className="activeSessionsBar">
                <div className="activeSessionsBar__info">
                    <span className="activeSessionsBar__dot" />

                    <div>
                        <strong>
                            {openSessions.length}
                        </strong>

                        <span>
                            {openSessions.length === 1
                                ? "asistencia abierta"
                                : "asistencias abiertas"}
                        </span>
                    </div>
                </div>

                {openSessions.length > 0 && (
                    <Link
                        className="activeSessionsBar__scanner"
                        to="/admin/scanner"
                    >
                        <HiOutlineCamera />
                        <span>Escáner</span>
                    </Link>
                )}
            </section>

            <div
                className="attendanceTabs"
                role="tablist"
                aria-label="Tipos de asistencia"
            >
                {(
                    [
                        "EVENT",
                        "WORKSHOP",
                        "VISIT",
                    ] as AttendanceType[]
                ).map((type) => (
                    <button
                        key={type}
                        type="button"
                        className={
                            mobileType === type
                                ? "is-active"
                                : ""
                        }
                        onClick={() =>
                            setMobileType(type)
                        }
                    >
                        {typeInfo[type].title}
                    </button>
                ))}
            </div>

            <div className="attendanceColumns">
                {(
                    [
                        "EVENT",
                        "WORKSHOP",
                        "VISIT",
                    ] as AttendanceType[]
                ).map((type) => (
                    <section
                        key={type}
                        className={`attendanceColumn ${
                            mobileType === type
                                ? "is-mobile-active"
                                : ""
                        }`}
                    >
                        <header className="attendanceColumn__header">
                            <div>
                                <h2>
                                    {typeInfo[type].title}
                                </h2>

                                <span>
                                    {sessions.data?.filter(
                                        (item) =>
                                            item.type ===
                                            type,
                                    ).length ?? 0}
                                </span>
                            </div>

                            <button
                                type="button"
                                className="attendanceAddButton"
                                onClick={() =>
                                    openCreate(type)
                                }
                                aria-label={`Nueva asistencia de ${typeInfo[type].singular}`}
                            >
                                <HiOutlinePlus />
                            </button>
                        </header>

                        <div className="attendanceDays">
                            {byTypeAndDay[type]?.map(
                                (group) => (
                                    <section
                                        className="attendanceDay"
                                        key={dayKey(
                                            group.date,
                                        )}
                                    >
                                        <h3>
                                            <HiOutlineClock />
                                            {dayLabel(
                                                group.date,
                                            )}
                                        </h3>

                                        <div className="attendanceDay__sessions">
                                            {group.items.map(
                                                (
                                                    session,
                                                ) => (
                                                    <article
                                                        className={`attendanceSession ${
                                                            session.status ===
                                                            "OPEN"
                                                                ? "is-open"
                                                                : ""
                                                        }`}
                                                        key={
                                                            session.id
                                                        }
                                                    >
                                                        <div className="attendanceSession__main">
                                                            <div className="attendanceSession__status">
                                                                <span />
                                                            </div>

                                                            <div className="attendanceSession__info">
                                                                <b>
                                                                    {
                                                                        session.name
                                                                    }
                                                                </b>

                                                                <span>
                                                                    {session
                                                                        .activity
                                                                        ?.name ||
                                                                        "Acceso general"}
                                                                </span>

                                                                <small>
                                                                    {time(
                                                                        session.startedAt,
                                                                    )}{" "}
                                                                    ·{" "}
                                                                    {
                                                                        session.responsibleName
                                                                    }
                                                                </small>
                                                            </div>

                                                            <strong className="attendanceSession__count">
                                                                {session
                                                                    ._count
                                                                    ?.records ??
                                                                    0}
                                                            </strong>
                                                        </div>

                                                        <div className="attendanceSession__actions">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelected(
                                                                        session,
                                                                    );

                                                                    setSearch(
                                                                        "",
                                                                    );

                                                                    setQ(
                                                                        "",
                                                                    );
                                                                }}
                                                            >
                                                                <HiEye />
                                                                Ver
                                                            </button>

                                                            <a
                                                                href={api.attendance.exportUrl(
                                                                    session.id,
                                                                )}
                                                            >
                                                                <HiDownload />
                                                                Excel
                                                            </a>

                                                            {session.status ===
                                                                "OPEN" && (
                                                                <button
                                                                    type="button"
                                                                    className="is-danger"
                                                                    onClick={() =>
                                                                        setCloseTarget(
                                                                            session,
                                                                        )
                                                                    }
                                                                >
                                                                    <HiStop />
                                                                    Finalizar
                                                                </button>
                                                            )}
                                                        </div>
                                                    </article>
                                                ),
                                            )}
                                        </div>
                                    </section>
                                ),
                            )}

                            {!sessions.isLoading &&
                                !byTypeAndDay[type]
                                    ?.length && (
                                    <div className="attendanceEmpty">
                                        Sin asistencias.
                                    </div>
                                )}
                        </div>
                    </section>
                ))}
            </div>

            <Modal
                open={newOpen}
                title="Nueva asistencia"
                onClose={() => setNewOpen(false)}
                wide
            >
                <form
                    className="attendanceCreateForm"
                    onSubmit={create}
                >
                    {error && (
                        <div className="attendanceCreateForm__error">
                            {error}
                        </div>
                    )}

                    <label className="adminField">
                        <span>Tipo *</span>

                        <select
                            className="adminSelect"
                            value={form.type}
                            onChange={(event) =>
                                setForm({
                                    ...form,
                                    type: event.target
                                        .value as AttendanceType,
                                    activityId: "",
                                })
                            }
                        >
                            <option value="EVENT">
                                Evento general
                            </option>

                            <option value="WORKSHOP">
                                Taller
                            </option>

                            <option value="VISIT">
                                Visita
                            </option>
                        </select>
                    </label>

                    {form.type !== "EVENT" && (
                        <label className="adminField">
                            <span>
                                {typeInfo[form.type]
                                    .singular ===
                                "taller"
                                    ? "Taller"
                                    : "Visita"}{" "}
                                *
                            </span>

                            <select
                                className="adminSelect"
                                required
                                value={form.activityId}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        activityId:
                                            event.target
                                                .value,
                                    })
                                }
                            >
                                <option value="">
                                    Seleccionar
                                </option>

                                {activities.data
                                    ?.filter(
                                        (item) =>
                                            item.type ===
                                                form.type &&
                                            item.isActive,
                                    )
                                    .map((item) => (
                                        <option
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                            </select>
                        </label>
                    )}

                    <label className="adminField">
                        <span>Nombre *</span>

                        <input
                            className="adminInput"
                            value={form.name}
                            onChange={(event) =>
                                setForm({
                                    ...form,
                                    name: event.target
                                        .value,
                                })
                            }
                            placeholder="Ej. Entrada día 1"
                            required
                            minLength={3}
                        />
                    </label>

                    <label className="adminField">
                        <span>Responsable *</span>

                        <input
                            className="adminInput"
                            value={
                                form.responsibleName
                            }
                            onChange={(event) =>
                                setForm({
                                    ...form,
                                    responsibleName:
                                        event.target.value,
                                })
                            }
                            required
                            minLength={2}
                        />
                    </label>

                    <label className="adminField adminField--wide">
                        <span>Descripción</span>

                        <textarea
                            className="adminTextarea"
                            value={form.description}
                            onChange={(event) =>
                                setForm({
                                    ...form,
                                    description:
                                        event.target.value,
                                })
                            }
                        />
                    </label>

                    <div className="adminFormActions">
                        <button
                            type="button"
                            className="adminButton adminButton--ghost"
                            onClick={() =>
                                setNewOpen(false)
                            }
                        >
                            Cancelar
                        </button>

                        <button
                            className="adminButton"
                            disabled={loading}
                        >
                            <HiCheck />
                            Iniciar
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(closeTarget)}
                title="Finalizar asistencia"
                onClose={() =>
                    setCloseTarget(null)
                }
            >
                <p className="adminSessions__confirmCopy">
                    Finalizar{" "}
                    <b>{closeTarget?.name}</b>?
                </p>

                <div className="adminFormActions">
                    <button
                        className="adminButton adminButton--ghost"
                        onClick={() =>
                            setCloseTarget(null)
                        }
                    >
                        Volver
                    </button>

                    <button
                        className="adminButton adminButton--danger"
                        disabled={loading}
                        onClick={() => void close()}
                    >
                        Finalizar
                    </button>
                </div>
            </Modal>

            <Modal
                open={Boolean(selected)}
                title={
                    selected?.name ?? "Asistencia"
                }
                description={
                    selected
                        ? `${format(
                              selected.startedAt,
                          )} · ${
                              selected.responsibleName
                          }`
                        : undefined
                }
                onClose={() => setSelected(null)}
                wide
            >
                <div className="attendanceDetail">
                    <form
                        className="attendanceDetail__toolbar"
                        onSubmit={(event) => {
                            event.preventDefault();

                            setQ(search.trim());
                        }}
                    >
                        <div className="adminSearch">
                            <HiOutlineSearch />

                            <input
                                className="adminInput"
                                value={search}
                                onChange={(event) =>
                                    setSearch(
                                        event.target.value,
                                    )
                                }
                                placeholder="Participante o folio"
                            />
                        </div>

                        <button className="adminButton adminButton--ghost">
                            Buscar
                        </button>

                        {selected && (
                            <a
                                className="adminButton"
                                href={api.attendance.exportUrl(
                                    selected.id,
                                )}
                            >
                                <HiDownload />
                                Excel
                            </a>
                        )}
                    </form>

                    <Table>
                        <table className="table attendanceRecordsTable">
                            <thead>
                                <tr>
                                    <th>Folio</th>
                                    <th>
                                        Participante
                                    </th>
                                    <th>Paquete</th>
                                    <th>Fecha</th>
                                    <th>Registro</th>
                                    <th>Capturó</th>
                                </tr>
                            </thead>

                            <tbody>
                                {(
                                    records.data
                                        ?.items as unknown as
                                        | RecordRow[]
                                        | undefined
                                )?.map((record) => (
                                    <tr key={record.id}>
                                        <td>
                                            <b>
                                                {
                                                    record
                                                        .registration
                                                        .folio
                                                }
                                            </b>
                                        </td>

                                        <td>
                                            {[
                                                record
                                                    .registration
                                                    .firstName,

                                                record
                                                    .registration
                                                    .lastName,

                                                record
                                                    .registration
                                                    .secondLastName,
                                            ]
                                                .filter(
                                                    Boolean,
                                                )
                                                .join(
                                                    " ",
                                                )}
                                        </td>

                                        <td>
                                            {
                                                record
                                                    .registration
                                                    .packageNameSnapshot
                                            }
                                        </td>

                                        <td>
                                            {format(
                                                record.scannedAt,
                                            )}
                                        </td>

                                        <td>
                                            {record.source ===
                                            "MANUAL"
                                                ? "Manual"
                                                : "QR"}
                                        </td>

                                        <td>
                                            {record
                                                .scannedByAdmin
                                                ?.fullName ||
                                                "—"}
                                        </td>
                                    </tr>
                                ))}

                                {!records.isLoading &&
                                    !records.data?.items
                                        .length && (
                                        <tr>
                                            <td
                                                colSpan={
                                                    6
                                                }
                                                className="attendanceRecordsTable__empty"
                                            >
                                                Sin
                                                registros.
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </Table>
                </div>
            </Modal>
        </div>
    );
}