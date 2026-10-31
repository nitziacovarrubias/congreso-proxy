import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import {
  HiBadgeCheck,
  HiDownload,
  HiEye,
  HiOutlineCash,
  HiOutlinePencil,
  HiOutlineSearch,
  HiOutlineTrash,
  HiRefresh,
  HiUserGroup,
  HiX,
} from "react-icons/hi";
import { BsWhatsapp } from "react-icons/bs";
import BadgeModal from "../../components/Admin/BadgeModal";
import Modal from "../../components/Admin/Modal";
import PasswordConfirmModal, {
  type PasswordRequest,
} from "../../components/Admin/PasswordConfirmModal";
import Table from "../../components/Admin/Table";
import { useAuth } from "../../context/AuthContext";
import { api, ApiError } from "../../lib/apiClient";
import type {
  BadgeStyle,
  FinancialStatus,
  RegistrationDetail,
  RegistrationRow,
} from "../../lib/types";
import "./AdminParticipants.css";

const badgeStyleOptions: Array<{ value: BadgeStyle; label: string }> = [
  { value: "PINK", label: "Rosa" },
  { value: "PURPLE", label: "Morado" },
  { value: "BLUE", label: "Azul" },
  { value: "GREEN", label: "Verde" },
];
const financialLabels: Record<FinancialStatus, string> = {
  UNPAID: "NO PAGADO",
  PARTIAL: "APARTADO",
  PAID: "PAGADO",
};
const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});
function fullName(
  item: Pick<RegistrationRow, "firstName" | "lastName" | "secondLastName">,
) {
  return [item.firstName, item.lastName, item.secondLastName]
    .filter(Boolean)
    .join(" ")
    .toLocaleUpperCase("es-MX");
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Hermosillo",
  }).format(new Date(value));
}
function whatsappLink(
  item: Pick<
    RegistrationRow,
    "phone" | "firstName" | "lastName" | "secondLastName" | "folio"
  >,
) {
  return `https://wa.me/${item.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola, ${fullName(item)}. Te contactamos del Congreso PROXY para dar seguimiento a tu registro con folio ${item.folio}.`)}`;
}

import InstitutionInput from "../../components/InstitutionInput";
import { NSS_URL, SHIRT_SIZES } from "../../lib/institutions";
import { isHighSchoolPackage, packageEntitlements } from "../../lib/packages";
import type { AcademicLevel } from "../../lib/types";

type ReasonAction = { kind: "VOID"; paymentId: string } | { kind: "CANCEL" };
export default function AdminParticipants() {
  const { user } = useAuth();
  const canWrite = Boolean(user?.permissions.includes("REGISTRATIONS_WRITE"));
  const canPay = Boolean(user?.permissions.includes("PAYMENTS_WRITE"));
  const canBadges = Boolean(user?.permissions.includes("BADGES_MANAGE"));
  const location = useLocation() as { state?: { toast?: string } };
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [packageId, setPackageId] = useState("");
  const [financialStatus, setFinancialStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [badgeRegistration, setBadgeRegistration] = useState<
    RegistrationRow | RegistrationDetail | null
  >(null);
  const [passwordRequest, setPasswordRequest] =
    useState<PasswordRequest | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(
    location.state?.toast ?? null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState({
    firstName: "",
    lastName: "",
    secondLastName: "",
    email: "",
    phone: "",
    packageId: "",
    notes: "",
    nss: "",
    shirtSize: "",
    institutionName: "",
    isStudent: false,
    academicLevel: "NOT_APPLICABLE" as AcademicLevel,
    isITHStudent: false,
    workshopId: "",
    visitId: "",
    badgeStyle: "BLUE" as BadgeStyle,
  });
  const [payment, setPayment] = useState({
    targetStatus: "PARTIAL" as "PARTIAL" | "PAID",
    amount: "",
    badgeStyle: "BLUE" as BadgeStyle,
    workshopId: "",
    visitId: "",
  });
  const [reasonAction, setReasonAction] = useState<ReasonAction | null>(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const packages = useQuery({
    queryKey: ["public-packages"],
    queryFn: api.public.packages,
  });
  const activities = useQuery({
    queryKey: ["activities", "assignment"],
    queryFn: () => api.activities.list(undefined, true),
  });
  const packageSummary = useQuery({
    queryKey: ["package-registration-summary"],
    queryFn: api.registrations.packageSummary,
  });
  const registrations = useQuery({
    queryKey: ["registrations", q, packageId, financialStatus, page],
    meta: { backgroundSearch: true },
    queryFn: () =>
      api.registrations.list({
        q,
        packageId,
        financialStatus,
        page,
        pageSize: 20,
      }),
  });
  const detail = useQuery({
    queryKey: ["registration-detail", selectedId],
    queryFn: () => api.registrations.detail(selectedId!),
    enabled: Boolean(selectedId),
  });

  useEffect(() => {
    if (!detail.data) return;
    const remaining = Math.max(
      Number(detail.data.packagePriceSnapshot) - Number(detail.data.amountPaid),
      0,
    );
    setEdit({
      firstName: detail.data.firstName,
      lastName: detail.data.lastName,
      secondLastName: detail.data.secondLastName ?? "",
      email: detail.data.email ?? "",
      phone: detail.data.phone,
      packageId: detail.data.package.id,
      notes: detail.data.notes ?? "",
      nss: detail.data.nss ?? "",
      shirtSize: detail.data.shirtSize ?? "",
      institutionName: detail.data.institutionName ?? "",
      isStudent: detail.data.isStudent,
      academicLevel: detail.data.academicLevel,
      isITHStudent: detail.data.isITHStudent,
      workshopId: detail.data.workshopId ?? "",
      visitId: detail.data.visitId ?? "",
      badgeStyle: detail.data.badgeStyle,
    });
    setPayment({
      targetStatus: "PARTIAL",
      amount: remaining > 0 ? String(Math.min(remaining, 100)) : "",
      badgeStyle: detail.data.badgeStyle,
      workshopId: detail.data.workshopId ?? "",
      visitId: detail.data.visitId ?? "",
    });
  }, [detail.data]);
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["registrations"] }),
      queryClient.invalidateQueries({
        queryKey: ["package-registration-summary"],
      }),
      queryClient.invalidateQueries({ queryKey: ["financial-summary"] }),
      selectedId
        ? queryClient.invalidateQueries({
            queryKey: ["registration-detail", selectedId],
          })
        : Promise.resolve(),
    ]);
  };
  const run = async (action: () => Promise<unknown>, success: string) => {
    setActionError(null);
    try {
      await action();
      setMessage(success);
      await refresh();
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "No se pudo completar."
      );
      throw error;
    }
  };
  const rows = useMemo(
    () => registrations.data?.items ?? [],
    [registrations.data?.items],
  );
  const selectedPaid = useMemo(
    () =>
      rows.filter(
        (item) =>
          selection.has(item.id) &&
          item.financialStatus === "PAID" &&
          item.badge?.status === "ACTIVE",
      ),
    [rows, selection],
  );
  const workshops =
    activities.data?.filter(
      (item) => item.type === "WORKSHOP" && item.isActive,
    ) ?? [];
  const visits =
    activities.data?.filter((item) => item.type === "VISIT" && item.isActive) ??
    [];
  const selectedPackage = packages.data?.find(
    (item) => item.id === (editOpen ? edit.packageId : detail.data?.packageId),
  );
  const entitlement = packageEntitlements(selectedPackage?.slug);
  const highSchoolPackage = isHighSchoolPackage(selectedPackage?.slug);
  const allowsActivities = entitlement.workshop && (!highSchoolPackage ||
    (editOpen ? detail.data?.financialStatus === "PAID" : payment.targetStatus === "PAID"));
  const allowsVisit = entitlement.visit;
  const exclusiveActivity = entitlement.exclusive;
  const askPassword = (request: PasswordRequest) => setPasswordRequest(request);
  const restrictedBadge = () =>
    setActionError(
      "No tienes permiso para ver carnets <3",
    );

  const saveEdit = () => {
    if (!detail.data || !canWrite) return;
    if (edit.nss && !/^\d{11}$/.test(edit.nss)) {
      setActionError("El NSS debe contener 11 dígitos.");
      return;
    }
    const values = {
      ...edit, secondLastName: edit.secondLastName || null, email: edit.email || null,
      notes: edit.notes || null, nss: edit.nss || null, shirtSize: edit.shirtSize || null,
      institutionName: edit.institutionName || null,
      workshopId: edit.workshopId || null, visitId: edit.visitId || null,
    };
    const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
      value !== (detail.data as unknown as Record<string, unknown>)[key]
    ));
    askPassword({
      action: "EDIT_REGISTRATION",
      resourceId: detail.data.id,
      title: "Guardar cambios",
      description: "Confirma la operación con la contraseña de tu cuenta.",
      onAuthorized: async (token) => {
        await run(
          () =>
            api.registrations.update(
              detail.data!.id,
              changes,
              token,
            ),
          "Datos actualizados."
        );
        setEditOpen(false);
      },
    });
  };
  const savePayment = () => {
    if (!detail.data || !canPay) return;
    const remaining = Math.max(
      Number(detail.data.packagePriceSnapshot) - Number(detail.data.amountPaid),
      0,
    );
    const amount =
      payment.targetStatus === "PAID" ? remaining : Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setActionError("Cantidad no válida.");
      return;
    }
    askPassword({
      action: "RECORD_PAYMENT",
      resourceId: detail.data.id,
      title:
        payment.targetStatus === "PAID"
          ? "Pago registrado."
          : "Abono registrado.",
      description: `Se registrarán ${money.format(amount)} en este expediente.`,
      onAuthorized: async (token) => {
        await run(
          () =>
            api.registrations.recordPayment(
              detail.data!.id,
              {
                amount,
                targetStatus: payment.targetStatus,
                badgeStyle: payment.badgeStyle,
                workshopId: payment.workshopId || null,
                visitId: payment.visitId || null,
              },
              token,
            ),
          payment.targetStatus === "PAID"
            ? "Pago completado y carnet generado."
            : "Abono registrado correctamente.",
        );
      },
    });
  };
  const submitReason = () => {
    if (!detail.data || reason.trim().length < 5 || !reasonAction) return;
    const resourceId =
      reasonAction.kind === "VOID" ? reasonAction.paymentId : detail.data.id;
    askPassword({
      action:
        reasonAction.kind === "VOID" ? "VOID_PAYMENT" : "CANCEL_RESERVATION",
      resourceId,
      title:
        reasonAction.kind === "VOID"
          ? "Cancelar movimiento"
          : "Cancelar apartado",
      description: "El historial financiero se conservará.",
      onAuthorized: async (token) => {
        await run(
          () =>
            reasonAction.kind === "VOID"
              ? api.registrations.voidPayment(
                  detail.data!.id,
                  reasonAction.paymentId,
                  reason,
                  token,
                )
              : api.registrations.cancelReservation(
                  detail.data!.id,
                  reason,
                  token,
                ),
          reasonAction.kind === "VOID"
            ? "Movimiento cancelado."
            : "Apartado cancelado.",
        );
        setReasonAction(null);
        setReason("");
      },
    });
  };
  const setPaymentActivity = (kind: "workshopId" | "visitId", value: string) =>
    setPayment((current) => ({
      ...current,
      [kind]: value,
      ...(exclusiveActivity && value
        ? { [kind === "workshopId" ? "visitId" : "workshopId"]: "" }
        : {}),
    }));
  const setEditActivity = (kind: "workshopId" | "visitId", value: string) =>
    setEdit((current) => ({
      ...current,
      [kind]: value,
      ...(exclusiveActivity && value
        ? { [kind === "workshopId" ? "visitId" : "workshopId"]: "" }
        : {}),
    }));
  const changeEditPackage = (nextPackageId: string) => {
    const nextPackage = packages.data?.find((item) => item.id === nextPackageId);
    const nextEntitlement = packageEntitlements(nextPackage?.slug);
    const nextIsHighSchool = isHighSchoolPackage(nextPackage?.slug);

    setEdit((current) => {
      const workshopId = nextEntitlement.workshop ? current.workshopId : "";
      let visitId = nextEntitlement.visit ? current.visitId : "";

      if (nextEntitlement.exclusive && workshopId && visitId) {
        visitId = "";
      }

      return {
        ...current,
        packageId: nextPackageId,
        ...(nextIsHighSchool
          ? {
              isStudent: true,
              academicLevel: "HIGH_SCHOOL" as AcademicLevel,
              isITHStudent: false,
              institutionName:
                current.academicLevel === "HIGH_SCHOOL"
                  ? current.institutionName
                  : "",
            }
          : current.academicLevel === "HIGH_SCHOOL"
            ? {
                academicLevel: "UNIVERSITY" as AcademicLevel,
                institutionName: "",
              }
            : {}),
        workshopId,
        visitId,
      };
    });
  };

  return (
    <div className="adminPage adminParticipantsPage">
      {message && (
        <div className="adminAlert adminAlert--success adminParticipants__successAlert">
          <span>{message}</span>
          <button
            className="iconButton"
            onClick={() => setMessage(null)}
            aria-label="Cerrar"
          >
            <HiX />
          </button>
        </div>
      )}
      <section className="packageCounters">
        {packageSummary.data?.map((item) => (
          <article
            className="packageCounter"
            key={item.packageId}
            style={{ "--package-color": item.color } as React.CSSProperties}
          >
            <div className="packageCounter__heading">
              <span>{item.name}</span>
              <strong>{item.registered}</strong>
            </div>
            <div className="packageCounter__metrics">
              <span>
                <b>{item.partial}</b> apartados
              </span>
              <span>
                <b>{item.paid}</b> pagados
              </span>
            </div>
          </article>
        ))}
      </section>
      <section className="adminPanel">
        <div className="adminParticipants__topActions">
            <a
                className="adminButton adminButton--ghost"
                href={api.registrations.exportUrl}
            >
                <HiDownload />
                <span>Excel</span>
            </a>
        </div>
        <form
          className="adminToolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setQ(search.trim());
          }}
        >
          <div className="adminSearch">
            <HiOutlineSearch />
            <input
              className="adminInput"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={120}
              aria-label="Buscar participante por nombre, folio, correo, teléfono o control"
              placeholder="Nombre, folio, correo, teléfono o control…"
            />
          </div>
          <select
            className="adminSelect"
            value={packageId}
            onChange={(e) => {
              setPackageId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los paquetes</option>
            {packages.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="adminSelect"
            value={financialStatus}
            onChange={(e) => {
              setFinancialStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los estados</option>
            <option value="UNPAID">NO PAGADO</option>
            <option value="PARTIAL">APARTADO</option>
            <option value="PAID">PAGADO</option>
          </select>
          <button className="adminButton adminButton--ghost" aria-label="Buscar participantes">
            <HiOutlineSearch />
          </button>
        </form>
        {(registrations.isFetching || search.trim() !== q) && <p role="status">Buscando participantes…</p>}
        {registrations.isError && <div className="adminAlert adminAlert--error" role="alert">
          {registrations.error instanceof ApiError ? registrations.error.message : "No se pudieron cargar los participantes."}
          <button type="button" className="adminButton adminButton--ghost" onClick={() => void registrations.refetch()}>Reintentar</button>
        </div>}
        {canBadges && selectedPaid.length > 0 && (
          <div className="adminAlert adminParticipants__selectionAlert">
            <span>{selectedPaid.length} seleccionados</span>
            <button
              className="adminButton adminButton--small"
              onClick={() =>
                void api.badges.downloadBatch({
                  registrationIds: selectedPaid.map((item) => item.id),
                })
              }
            >
              <HiDownload /> PDF
            </button>
          </div>
        )}
        <Table>
          <table className="table">
            <thead>
              <tr>
                <th></th>
                <th>Folio</th>
                <th>Participante</th>
                <th>Paquete</th>
                <th>Estado</th>
                <th>Contacto</th>
                <th>Asistencias</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selection.has(item.id)}
                      disabled={!canBadges || item.financialStatus !== "PAID"}
                      onChange={() =>
                        setSelection((current) => {
                          const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                          return next;
                        })
                      }
                    />
                  </td>
                  <td>
                    <b>{item.folio}</b>
                    <small className="adminParticipants__secondaryText">
                      {formatDate(item.createdAt)}
                    </small>
                  </td>
                  <td>
                    <b>{fullName(item)}</b>
                    <small className="adminParticipants__secondaryText">
                      {item.paymentOwner?.fullName || item.email || item.phone}
                    </small>
                  </td>
                  <td>
                    <span
                      className="adminParticipants__packageName"
                      style={
                        {
                          "--package-color": item.package.color,
                        } as React.CSSProperties
                      }
                    >
                      {item.packageNameSnapshot}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`financialPill financialPill--${item.financialStatus.toLowerCase()}`}
                    >
                      {financialLabels[item.financialStatus]}
                    </span>
                  </td>
                  <td>
                    {canPay ? (
                      <a
                        className="iconButton iconButton--whatsapp"
                        href={whatsappLink(item)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <BsWhatsapp />
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{item._count.attendanceRecords}</td>
                  <td>
                    <div className="rowActions">
                      <button
                        className="iconButton"
                        onClick={() => setSelectedId(item.id)}
                      >
                        <HiEye />
                      </button>
                      <button
                        className="iconButton"
                        onClick={() =>
                          canBadges && item.financialStatus === "PAID"
                            ? setBadgeRegistration(item)
                            : restrictedBadge()
                        }
                      >
                        <HiBadgeCheck />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!registrations.isLoading && !registrations.isError && search.trim() === q && !rows.length && (
                <tr>
                  <td colSpan={8}>
                    <div className="emptyState">
                      <HiUserGroup />
                      <h3>No hay coincidencias</h3>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Table>
        <div className="adminPagination">
          <span>{registrations.data?.pagination.total ?? 0} registros</span>
          <div className="adminPagination__buttons">
            <button
              className="adminButton adminButton--ghost adminButton--small"
              disabled={page <= 1 || registrations.isFetching || search.trim() !== q}
              onClick={() => setPage((value) => value - 1)}
            >
              Anterior
            </button>
            <span>
              Página {page} de {registrations.data?.pagination.totalPages || 1}
            </span>
            <button
              className="adminButton adminButton--ghost adminButton--small"
              disabled={
                page >= (registrations.data?.pagination.totalPages || 1) || registrations.isFetching || search.trim() !== q
              }
              onClick={() => setPage((value) => value + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>
      <Modal
        open={Boolean(selectedId)}
        title="Expediente del participante"
        description={detail.data?.folio}
        onClose={() => setSelectedId(null)}
        wide
      >
        {detail.isLoading && (
          <div className="emptyState">Cargando expediente…</div>
        )}
        {detail.data && (
          <>
            <div className="detailHero">
              <div className="detailHero__avatar">
                {detail.data.firstName[0]}
                {detail.data.lastName[0]}
              </div>
              <div>
                <h3>{fullName(detail.data)}</h3>
                <p>
                  {detail.data.packageNameSnapshot} · {detail.data.folio}
                </p>
              </div>
              <span
                className={`financialPill financialPill--${detail.data.financialStatus.toLowerCase()}`}
              >
                {financialLabels[detail.data.financialStatus]}
              </span>
            </div>
            {actionError && (
              <div className="adminAlert adminAlert--error">{actionError}</div>
            )}
            <div className="detailSections">
              <section className="detailSection">
                <h4>Datos y asignaciones</h4>
                <dl className="detailList">
                  <div>
                    <dt>Correo</dt>
                    <dd>{detail.data.email || "—"}</dd>
                  </div>
                  <div>
                    <dt>Teléfono</dt>
                    <dd>{detail.data.phone}</dd>
                  </div>
                  <div>
                      <dt>Número de control</dt>
                      <dd>{detail.data.controlNumber || "No registrado"}</dd>
                  </div>

                  <div>
                      <dt>Carrera</dt>
                      <dd>{detail.data.career || "No registrada"}</dd>
                  </div>
                  {detail.data.isITHStudent && <div><dt>NSS</dt><dd>{detail.data.nss || "—"}</dd></div>}
                  <div><dt>Talla de camiseta</dt><dd>{detail.data.shirtSize || "Sin especificar"}</dd></div>
                  <div>
                    <dt>Taller</dt>
                    <dd>{detail.data.workshop?.name || "Sin asignar"}</dd>
                  </div>
                  <div>
                    <dt>Visita</dt>
                    <dd>{detail.data.visit?.name || "Sin asignar"}</dd>
                  </div>
                </dl>
                {canWrite && (
                  <button
                    className="adminButton adminButton--ghost adminButton--small detailSection__actions"
                    onClick={() => setEditOpen(true)}
                  >
                    <HiOutlinePencil /> Editar
                  </button>
                )}
              </section>
              <section className="detailSection">
                <h4>Estado financiero</h4>
                <dl className="detailList">
                  <div>
                    <dt>Precio</dt>
                    <dd>
                      {money.format(Number(detail.data.packagePriceSnapshot))}
                    </dd>
                  </div>
                  <div>
                    <dt>Recibido</dt>
                    <dd>{money.format(Number(detail.data.amountPaid))}</dd>
                  </div>
                  <div>
                    <dt>Saldo</dt>
                    <dd>
                      {money.format(
                        Math.max(
                          Number(detail.data.packagePriceSnapshot) -
                            Number(detail.data.amountPaid),
                          0,
                        ),
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Responsable</dt>
                    <dd>
                      {detail.data.paymentOwner?.fullName || "Sin asignar"}
                    </dd>
                  </div>
                </dl>
                {canPay && detail.data.financialStatus !== "PAID" && (
                  <div className="paymentEditor">
                    <div className="participantSegmented">
                      <button
                        className={
                          payment.targetStatus === "PARTIAL" ? "is-active" : ""
                        }
                        onClick={() =>
                          setPayment({ ...payment, targetStatus: "PARTIAL" })
                        }
                      >
                        APARTADO
                      </button>
                      <button
                        className={
                          payment.targetStatus === "PAID" ? "is-active" : ""
                        }
                        onClick={() =>
                          setPayment({ ...payment, targetStatus: "PAID" })
                        }
                      >
                        PAGADO
                      </button>
                    </div>
                    {payment.targetStatus === "PARTIAL" && (
                      <label className="adminField">
                        <span>Cantidad del abono</span>
                        <input
                          className="adminInput"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={payment.amount}
                          onChange={(e) =>
                            setPayment({ ...payment, amount: e.target.value })
                          }
                        />
                      </label>
                    )}
                    <label className="adminField">
                      <span>Diseño de carnet</span>
                      <select
                        className="adminSelect"
                        value={payment.badgeStyle}
                        onChange={(e) =>
                          setPayment({
                            ...payment,
                            badgeStyle: e.target.value as BadgeStyle,
                          })
                        }
                      >
                        {badgeStyleOptions.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {allowsActivities && (
                      <>
                        <label className="adminField">
                          <span>Taller</span>
                          <select
                            className="adminSelect"
                            value={payment.workshopId}
                            onChange={(e) =>
                              setPaymentActivity("workshopId", e.target.value)
                            }
                          >
                            <option value="">Sin asignar</option>
                            {workshops.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.assignedCount}/
                                {item.capacity})
                              </option>
                            ))}
                          </select>
                        </label>
                        {allowsVisit && (
                        <label className="adminField">
                          <span>Visita</span>
                          <select
                            className="adminSelect"
                            value={payment.visitId}
                            onChange={(e) =>
                              setPaymentActivity("visitId", e.target.value)
                            }
                          >
                            <option value="">Sin asignar</option>
                            {visits.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.assignedCount}/
                                {item.capacity})
                              </option>
                            ))}
                          </select>
                        </label>
                        )}
                      </>
                    )}
                    <button className="adminButton" onClick={savePayment}>
                      <HiOutlineCash /> Confirmar
                    </button>
                  </div>
                )}
              </section>
              <section className="detailSection">
                <h4>Carnet</h4>
                <dl className="detailList">
                  <div>
                    <dt>Estado</dt>
                    <dd>
                      {detail.data.badge?.status === "ACTIVE"
                        ? "Activo"
                        : "No disponible"}
                    </dd>
                  </div>
                  <div>
                    <dt>Diseño</dt>
                    <dd>
                      {
                        badgeStyleOptions.find(
                          (item) => item.value === detail.data!.badgeStyle,
                        )?.label
                      }
                    </dd>
                  </div>
                </dl>
                <div className="adminInlineActions">
                  <button
                    className="adminButton adminButton--ghost adminButton--small"
                    onClick={() =>
                      canBadges && detail.data!.financialStatus === "PAID"
                        ? setBadgeRegistration(detail.data!)
                        : restrictedBadge()
                    }
                  >
                    <HiEye /> Ver
                  </button>
                  <button
                    className="adminButton adminButton--ghost adminButton--small"
                    onClick={() =>
                      canBadges
                        ? askPassword({
                            action: "REGENERATE_BADGE",
                            resourceId: detail.data!.id,
                            title: "Regenerar carnet",
                            description:
                              "El código QR anterior dejará de funcionar.",
                            onAuthorized: async (token) => {
                              await run(
                                () =>
                                  api.badges.regenerate(
                                    detail.data!.id,
                                    token,
                                    detail.data!.badgeStyle,
                                  ),
                                "Carnet regenerado.",
                              );
                            },
                          })
                        : restrictedBadge()
                    }
                  >
                    <HiRefresh /> Regenerar
                  </button>
                </div>
              </section>
              <section className="detailSection detailSection--wide">
                <h4>Movimientos de pago</h4>
                <div className="paymentHistory">
                  {detail.data.payments.map((item) => (
                    <div
                      key={item.id}
                      className={
                        item.amount && Number(item.amount) < 0
                          ? "paymentHistory__item is-negative"
                          : "paymentHistory__item"
                      }
                    >
                      <div>
                        <b>
                          {item.kind === "PAYMENT"
                            ? money.format(Number(item.amount))
                            : `${item.kind === "VOID" ? "Cancelación" : "Reembolso"} ${money.format(Number(item.amount))}`}
                        </b>
                        <span>
                          {formatDate(item.confirmedAt || item.createdAt)} ·{" "}
                          {item.confirmedByAdmin?.fullName || "Sistema"}
                        </span>
                        {item.reversalReason && (
                          <small>{item.reversalReason}</small>
                        )}
                      </div>
                      {canPay && item.kind === "PAYMENT" && !item.voidedAt && (
                        <button
                          className="adminButton adminButton--danger adminButton--small"
                          onClick={() => {
                            setReasonAction({
                              kind: "VOID",
                              paymentId: item.id,
                            });
                            setReason("");
                          }}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {canPay && detail.data.financialStatus === "PARTIAL" && (
                  <button
                    className="adminButton adminButton--danger adminButton--small"
                    onClick={() => {
                      setReasonAction({ kind: "CANCEL" });
                      setReason("");
                    }}
                  >
                    Cancelar apartado
                  </button>
                )}
              </section>
              <section className="detailSection detailSection--wide">
                <h4>Historial de asistencias</h4>
                <div className="timeline">
                  {detail.data.attendanceRecords.map((record) => (
                    <div className="timeline__item" key={record.id}>
                      <b>{record.attendanceSession.name}</b>
                      <span>
                        {formatDate(record.scannedAt)} ·{" "}
                        {record.attendanceSession.activity?.name ||
                          "Evento general"}
                      </span>
                    </div>
                  ))}
                  {!detail.data.attendanceRecords.length && (
                    <span className="timeline__empty">
                      Aún no tiene asistencias registradas.
                    </span>
                  )}
                </div>
              </section>
              {canPay && (
                <section className="detailSection detailSection--wide">
                  <div className="adminInlineActions">
                    <a
                      className="adminButton adminButton--success adminButton--small"
                      href={whatsappLink(detail.data)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <BsWhatsapp /> Contactar
                    </a>
                    {canWrite && (
                      <button
                        className="adminButton adminButton--danger adminButton--small"
                        onClick={() =>
                          askPassword({
                            action: "DELETE_REGISTRATION",
                            resourceId: detail.data!.id,
                            title: "Eliminar registro",
                            description: "El historial se conservará.",
                            onAuthorized: async (token) => {
                              await run(
                                () =>
                                  api.registrations.remove(
                                    detail.data!.id,
                                    token,
                                  ),
                                "Registro eliminado.",
                              );
                              setSelectedId(null);
                            },
                          })
                        }
                      >
                        <HiOutlineTrash /> Eliminar
                      </button>
                    )}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={editOpen}
        title="Editar participante"
        description="Los cambios requieren la contraseña de tu cuenta."
        onClose={() => setEditOpen(false)}
        wide
      >
        <div className="adminFormGrid">
          <label className="adminField">
            <span>Nombre</span>
            <input
              className="adminInput"
              value={edit.firstName}
              onChange={(e) => setEdit({ ...edit, firstName: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Primer apellido</span>
            <input
              className="adminInput"
              value={edit.lastName}
              onChange={(e) => setEdit({ ...edit, lastName: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Segundo apellido</span>
            <input
              className="adminInput"
              value={edit.secondLastName}
              onChange={(e) =>
                setEdit({ ...edit, secondLastName: e.target.value })
              }
            />
          </label>
          <label className="adminField">
            <span>Teléfono</span>
            <input
              className="adminInput"
              value={edit.phone}
              onChange={(e) => setEdit({ ...edit, phone: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Correo</span>
            <input
              className="adminInput"
              value={edit.email}
              onChange={(e) => setEdit({ ...edit, email: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Paquete</span>
            <select
              className="adminSelect"
              value={edit.packageId}
              onChange={(e) => changeEditPackage(e.target.value)}
            >
              {packages.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="adminField">
            <span>Diseño</span>
            <select
              className="adminSelect"
              value={edit.badgeStyle}
              onChange={(e) =>
                setEdit({ ...edit, badgeStyle: e.target.value as BadgeStyle })
              }
            >
              {badgeStyleOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          {allowsActivities && (
            <>
              <label className="adminField">
                <span>Taller</span>
                <select
                  className="adminSelect"
                  value={edit.workshopId}
                  onChange={(e) =>
                    setEditActivity("workshopId", e.target.value)
                  }
                >
                  <option value="">Sin asignar</option>
                  {workshops.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.assignedCount}/{item.capacity})
                    </option>
                  ))}
                </select>
              </label>
              {allowsVisit && (
              <label className="adminField">
                <span>Visita</span>
                <select
                  className="adminSelect"
                  value={edit.visitId}
                  onChange={(e) => setEditActivity("visitId", e.target.value)}
                >
                  <option value="">Sin asignar</option>
                  {visits.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.assignedCount}/{item.capacity})
                    </option>
                  ))}
                </select>
              </label>
              )}
            </>
          )}
          {edit.isITHStudent && <label className="adminField">
            <span>NSS (opcional)</span>
            <input className="adminInput" value={edit.nss} inputMode="numeric" maxLength={11}
              onChange={(event) => setEdit({ ...edit, nss: event.target.value.replace(/\D/g, "").slice(0, 11) })} />
            <small><a className="institutionHelpLink" href={NSS_URL} target="_blank" rel="noopener noreferrer"><HiOutlineSearch aria-hidden="true" /> Consulta tu NSS</a></small>
          </label>}
          {edit.isStudent && !edit.isITHStudent && <label className="adminField adminField--wide">
            <span>Institución</span>
            <InstitutionInput value={edit.institutionName} onChange={(value) => setEdit({ ...edit, institutionName: value })}
              university={edit.academicLevel === "UNIVERSITY"} selectClassName="adminSelect" inputClassName="adminInput" />
          </label>}
          <label className="adminField">
            <span>Talla de camiseta (opcional)</span>
            <select className="adminSelect" value={edit.shirtSize} onChange={(event) => setEdit({ ...edit, shirtSize: event.target.value })}>
              <option value="">Sin especificar</option>
              {SHIRT_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <label className="adminField adminField--wide">
            <span>Notas</span>
            <textarea
              className="adminTextarea"
              value={edit.notes}
              onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
            />
          </label>
        </div>
        <div className="adminFormActions">
          <button
            className="adminButton adminButton--ghost"
            onClick={() => setEditOpen(false)}
          >
            Cancelar
          </button>
          <button className="adminButton" onClick={saveEdit}>
            Guardar
          </button>
        </div>
      </Modal>
      <Modal
        open={Boolean(reasonAction)}
        title={
          reasonAction?.kind === "VOID"
            ? "Cancelar movimiento"
            : "Cancelar apartado"
        }
        description="Escribe un motivo para conservarlo en el historial."
        onClose={() => setReasonAction(null)}
      >
        <label className="adminField">
          <span>Motivo *</span>
          <textarea
            className="adminTextarea"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            minLength={5}
          />
        </label>
        <div className="adminFormActions">
          <button
            className="adminButton adminButton--ghost"
            onClick={() => setReasonAction(null)}
          >
            Volver
          </button>
          <button
            className="adminButton adminButton--danger"
            disabled={reason.trim().length < 5}
            onClick={submitReason}
          >
            Continuar
          </button>
        </div>
      </Modal>
      <BadgeModal
        registration={badgeRegistration}
        onClose={() => setBadgeRegistration(null)}
        onRegenerate={undefined}
      />
      <PasswordConfirmModal
        request={passwordRequest}
        onClose={() => setPasswordRequest(null)}
      />
    </div>
  );
}
