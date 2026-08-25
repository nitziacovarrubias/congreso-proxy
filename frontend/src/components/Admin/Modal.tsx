import { useEffect } from "react";
import { HiX } from "react-icons/hi";
import "./Modal.css";

export default function Modal({
    open,
    title,
    description,
    onClose,
    children,
    wide = false,
}: {
    open: boolean;
    title: string;
    description?: string;
    onClose: () => void;
    children: React.ReactNode;
    wide?: boolean;
}) {
    useEffect(() => {
        if (!open) return;
        const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
        window.addEventListener("keydown", close);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", close);
            document.body.style.overflow = "";
        };
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div className="adminModal" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <section className={`adminModal__panel ${wide ? "adminModal__panel--wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
                <header className="adminModal__header">
                    <div><h2 id="admin-modal-title">{title}</h2>{description && <p>{description}</p>}</div>
                    <button type="button" className="iconButton" onClick={onClose} aria-label="Cerrar" title="Cerrar"><HiX /></button>
                </header>
                <div className="adminModal__body">{children}</div>
            </section>
        </div>
    );
}