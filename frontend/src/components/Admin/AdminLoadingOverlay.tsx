import { useEffect, useState } from "react";
import { useIsFetching } from "@tanstack/react-query";
import "./AdminLoadingOverlay.css";

export default function AdminLoadingOverlay() {
    const pendingRequests = useIsFetching({
        predicate: (query) => query.state.status === "pending" && query.meta?.backgroundSearch !== true,
    });
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (pendingRequests === 0) {
            setVisible(false);
            return;
        }
        const timer = window.setTimeout(() => setVisible(true), 180);
        return () => window.clearTimeout(timer);
    }, [pendingRequests]);

    if (!visible) return null;

    return (
        <div className="adminLoadingOverlay" role="dialog" aria-modal="true" aria-labelledby="admin-loading-title">
            <div className="adminLoadingOverlay__card">
                <span className="adminLoadingOverlay__spinner" aria-hidden="true" />
                <div><strong id="admin-loading-title">Cargando información</strong><span>Espera un momento…</span></div>
            </div>
        </div>
    );
}
