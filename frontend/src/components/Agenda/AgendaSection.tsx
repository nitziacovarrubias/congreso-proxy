import React, { useMemo, useState } from "react";
import "./Agenda.css";
import { agenda, type AgendaDay } from "../../data/agenda.data";
import AgendaTabs from "./AgendaTabs";
import AgendaDayView from "./AgendaDay";

export default function AgendaSection() {
    const days = useMemo<AgendaDay[]>(() => agenda, []);
    const [activeDayId, setActiveDayId] = useState<AgendaDay["id"]>(days[0]?.id ?? "lunes");

    const activeDay = useMemo(
        () => days.find((d) => d.id === activeDayId) ?? days[0],
        [days, activeDayId]
    );

    return (
        <section id="agenda" className="agenda">
            <div className="agenda__inner">
                <header className="agenda__header">
                    <div className="agenda__kicker">Programa</div>

                    <div className="agenda__titleWrap">
                        <h2 className="agenda__title">Programa del Congreso</h2>
                        <p className="agenda__subtitle">
                            Cinco días de conferencias, talleres, networking y visitas empresariales.
                        </p>
                    </div>
                </header>

                <AgendaTabs
                    days={days}
                    activeId={activeDayId}
                    onChange={(id) => setActiveDayId(id)}
                />

                <div className="agenda__content">
                    {activeDay && <AgendaDayView day={activeDay} />}
                </div>
            </div>
        </section>
    );
}
