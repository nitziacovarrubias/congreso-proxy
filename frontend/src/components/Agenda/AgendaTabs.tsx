import React from "react";
import type { AgendaDay } from "../../data/agenda.ts";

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

                    return (
                        <button
                            key={day.id}
                            type="button"
                            className={`agendaTabs__tab ${isActive ? "is-active" : ""}`}
                            onClick={() => onChange(day.id)}
                            aria-current={isActive ? "true" : undefined}
                        >
                            {day.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
