import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiOutlinePencil, HiOutlinePlus } from "react-icons/hi";
import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { Activity, ActivityType } from "../../lib/types";
import "./AdminActivities.css";

const empty = {
  name: "",
  location: "",
  capacity: "35",
  startsAt: "",
  endsAt: "",
  isActive: true,
  displayOrder: "0",
};
function localInput(value?: string | null) {
  return value ? new Date(value).toISOString().slice(0, 16) : "";
}

export default function AdminActivities({ type }: { type: ActivityType }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["activities", type],
    queryFn: () => api.activities.list(type),
  });
  const [editing, setEditing] = useState<Activity | null | undefined>(
    undefined,
  );
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (editing === undefined) return;
    setForm(
      editing
        ? {
            name: editing.name,
            location: editing.location || "",
            capacity: String(editing.capacity),
            startsAt: localInput(editing.startsAt),
            endsAt: localInput(editing.endsAt),
            isActive: editing.isActive,
            displayOrder: String(editing.displayOrder),
          }
        : empty,
    );
    setError(null);
  }, [editing]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const data = {
      name: form.name,
      location: form.location || null,
      capacity: Number(form.capacity),
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder),
    };
    try {
      if (editing) await api.activities.update(editing.id, data);
      else await api.activities.create(type, data);
      await queryClient.invalidateQueries({ queryKey: ["activities"] });
      setEditing(undefined);
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : "No fue posible guardar la actividad.",
      );
    } finally {
      setSaving(false);
    }
  };
  const label = type === "WORKSHOP" ? "taller" : "visita";
  return (
    <div className="adminPage adminActivities">
      <section className="adminPanel">
        <header className="adminPanel__header">
          <div>
            <h2>
              {type === "WORKSHOP"
                ? "Talleres disponibles"
                : "Visitas industriales"}
            </h2>
            <p>La capacidad es informativa; el sistema permite sobrepasarla.</p>
          </div>
          <button className="adminButton" onClick={() => setEditing(null)}>
            <HiOutlinePlus /> Nueva {label}
          </button>
        </header>
        <Table>
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Lugar</th>
                <th>Fecha</th>
                <th>Asignados / máximo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.map((item) => (
                <tr key={item.id}>
                  <td>
                    <b>{item.name}</b>
                  </td>
                  <td>{item.location || "Por definir"}</td>
                  <td>
                    {item.startsAt
                      ? new Intl.DateTimeFormat("es-MX", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "America/Hermosillo",
                        }).format(new Date(item.startsAt))
                      : "Por definir"}
                  </td>
                  <td>
                    <span
                      className={
                        (item.assignedCount ?? 0) > item.capacity
                          ? "activityCapacity activityCapacity--over"
                          : "activityCapacity"
                      }
                    >
                      {item.assignedCount ?? 0} / {item.capacity}
                    </span>
                  </td>
                  <td>{item.isActive ? "Disponible" : "No disponible"}</td>
                  <td>
                    <button
                      className="adminButton adminButton--ghost adminButton--small"
                      onClick={() => setEditing(item)}
                    >
                      <HiOutlinePencil /> Editar
                    </button>
                  </td>
                </tr>
              ))}
              {!query.isLoading && !query.data?.length && (
                <tr>
                  <td colSpan={6}>No hay actividades registradas.</td>
                </tr>
              )}
            </tbody>
          </table>
        </Table>
      </section>
      <Modal
        open={editing !== undefined}
        title={editing ? `Editar ${label}` : `Nueva ${label}`}
        onClose={() => setEditing(undefined)}
        wide
      >
        <form className="activityForm" onSubmit={save}>
          {error && <div className="adminAlert adminAlert--error">{error}</div>}
          <label className="adminField">
            <span>Nombre *</span>
            <input
              className="adminInput"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label className="adminField">
            <span>Lugar</span>
            <input
              className="adminInput"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Capacidad de referencia *</span>
            <input
              className="adminInput"
              type="number"
              min="1"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              required
            />
          </label>
          <label className="adminField">
            <span>Orden</span>
            <input
              className="adminInput"
              type="number"
              min="0"
              value={form.displayOrder}
              onChange={(e) =>
                setForm({ ...form, displayOrder: e.target.value })
              }
            />
          </label>
          <label className="adminField">
            <span>Inicio</span>
            <input
              className="adminInput"
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
          </label>
          <label className="adminField">
            <span>Fin</span>
            <input
              className="adminInput"
              type="datetime-local"
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
            />
          </label>
          <label className="activityToggle">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />{" "}
            Disponible para asignar
          </label>
          <div className="adminFormActions">
            <button
              type="button"
              className="adminButton adminButton--ghost"
              onClick={() => setEditing(undefined)}
            >
              Cancelar
            </button>
            <button className="adminButton" disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
