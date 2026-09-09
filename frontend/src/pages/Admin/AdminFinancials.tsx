import { useQuery } from "@tanstack/react-query";
import { HiDownload, HiOutlineRefresh } from "react-icons/hi";

import Table from "../../components/Admin/Table";
import { api } from "../../lib/apiClient";
import "./AdminFinancials.css";

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const dateTime = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Hermosillo",
});

export default function AdminFinancials() {
  const query = useQuery({
    queryKey: ["financial-summary"],
    queryFn: api.financials.summary,
    refetchInterval: 30_000,
  });

  const data = query.data;

  return (
    <div className="adminPage adminFinancials">
      <div className="financialTopActions">
        <button
          type="button"
          className="financialActionButton"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          <HiOutlineRefresh />
          <span>{query.isFetching ? "Actualizando..." : "Actualizar"}</span>
        </button>

        <a
          className="financialActionButton financialActionButton--primary"
          href={api.financials.exportUrl}
        >
          <HiDownload />
          <span>Excel</span>
        </a>
      </div>

      <section className="financialSummary">
        <div className="financialMetric">
          <span>Recibido</span>
          <strong>{money.format(data?.totals.received ?? 0)}</strong>
        </div>

        <div className="financialMetric">
          <span>Neto</span>
          <strong>{money.format(data?.totals.net ?? 0)}</strong>
        </div>

        <div className="financialMetric">
          <span>Abonos</span>
          <strong>{data?.totals.partialCount ?? 0}</strong>
        </div>

        <div className="financialMetric">
          <span>Pagados</span>
          <strong>{data?.totals.paidCount ?? 0}</strong>
        </div>
      </section>

      <section className="financialSection">
        <header className="financialSection__header">
          <h2>Por día</h2>
        </header>

        <Table>
          <table className="table financialTable">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Abonos</th>
                <th>Pagos</th>
                <th>Ajustes</th>
                <th>Recibido</th>
                <th>Neto</th>
              </tr>
            </thead>

            <tbody>
              {data?.daily.map((row) => (
                <tr key={row.day}>
                  <td>
                    <b>{row.day}</b>
                  </td>
                  <td>{row.partialCount}</td>
                  <td>{row.paidCount}</td>
                  <td>{row.adjustmentCount}</td>
                  <td>{money.format(row.received)}</td>
                  <td className="financialTable__total">
                    {money.format(row.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      </section>

      <section className="financialSection">
        <header className="financialSection__header">
          <h2>Por operador</h2>
        </header>

        <Table>
          <table className="table financialTable">
            <thead>
              <tr>
                <th>Operador</th>
                <th>Abonos</th>
                <th>Pagos</th>
                <th>Ajustes</th>
                <th>Recibido</th>
                <th>Neto</th>
              </tr>
            </thead>

            <tbody>
              {data?.operators.map((row) => (
                <tr key={row.operatorId}>
                  <td>
                    <b>{row.operator}</b>
                  </td>
                  <td>{row.partialCount}</td>
                  <td>{row.paidCount}</td>
                  <td>{row.adjustmentCount}</td>
                  <td>{money.format(row.received)}</td>
                  <td className="financialTable__total">
                    {money.format(row.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      </section>

      <section className="financialSection">
        <header className="financialSection__header">
          <h2>Movimientos</h2>
        </header>

        <Table>
          <table className="table financialTable">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Monto</th>
                <th>Folio</th>
                <th>Participante</th>
                <th>Operador</th>
              </tr>
            </thead>

            <tbody>
              {data?.movements.map((row) => (
                <tr key={row.id}>
                  <td>{dateTime.format(new Date(row.occurredAt))}</td>

                  <td>
                    <span className="financialMovementType">
                      {row.movementType}
                    </span>
                  </td>

                  <td
                    className={
                      row.amount < 0
                        ? "financialAmount financialAmount--negative"
                        : "financialAmount"
                    }
                  >
                    {money.format(row.amount)}
                  </td>

                  <td>{row.folio}</td>
                  <td>{row.participant}</td>
                  <td>{row.operator}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      </section>
    </div>
  );
}