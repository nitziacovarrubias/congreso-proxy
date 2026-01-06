import React from "react";
import type { AgendaDay } from "../../data/agenda.data";
import { getCongressDate } from "../../data/agenda.data";
import { EVENT_DATE } from "../../config/event";

type Props = {
    days: AgendaDay[];
    activeId: AgendaDay["id"];
    onChange: (id: AgendaDay["id"]) => void;
};

export default function AgendaTabs({ days, activeId, onChange }: Props) {
    return (
        <div className="agendaTabs">
            <div className="agendaTabs__track">
                {days.map((day) => {
                    const isActive = day.id === activeId;
                    const meta = getCongressDate(EVENT_DATE, day.offset);

                    return (
                        <button
                            key={day.id}
                            type="button"
                            className={`agendaTabs__tab ${isActive ? "is-active" : ""}`}
                            onClick={() => onChange(day.id)}
                            aria-current={isActive ? "page" : undefined}
                        >
                            {meta.weekday}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
