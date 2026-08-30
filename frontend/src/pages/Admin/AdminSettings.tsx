import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck, HiCog, HiOutlineCurrencyDollar, HiOutlineSparkles } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import "./AdminSettings.css";

const badgeStyles = [
    { name: "Rosa", color: "#f05fd0" },
    { name: "Morado", color: "#7b1ae7" },
    { name: "Azul", color: "#0947d3" },
    { name: "Verde", color: "#5cc18d" },
];

export default function AdminSettings() {
    const queryClient = useQueryClient();
    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const [prices, setPrices] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!packages.data) return;
        setPrices((current) => {
            const next = { ...current };
            packages.data.forEach((item) => {
                if (next[item.id] === undefined) next[item.id] = String(item.price);
            });
            return next;
        });
    }, [packages.data]);

    const savePrice = async (packageId: string) => {
        const price = Number(prices[packageId]);
        if (!Number.isFinite(price) || price < 0) {
            setError("Escribe un precio válido.");
            return;
        }
        setSaving(packageId);
        setError(null);
        setMessage(null);
        try {
            await api.settings.updatePackage(packageId, price);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["public-packages"] }),
                queryClient.invalidateQueries({ queryKey: ["package-registration-summary"] }),
            ]);
            setMessage("Precio actualizado correctamente.");
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No fue posible actualizar el precio.");
        } finally {
            setSaving(null);
        }
    };

    return (
        <div className="adminPage adminSettings">
            {message && <div className="adminAlert adminAlert--success">{message}</div>}
            {error && <div className="adminAlert adminAlert--error">{error}</div>}

            <section className="adminPanel">
                <header className="adminPanel__header">
                    <div><h2>Configuración de paquetes</h2><p>Administra los precios vigentes de cada paquete.</p></div>
                    <div className="adminSettings__headerIcon"><HiCog /></div>
                </header>

                <div className="settingsPackageGrid">
                    {packages.data?.map((item) => (
                        <article className="settingsPackageCard" key={item.id} style={{ "--package-color": item.color } as React.CSSProperties}>
                            <header className="settingsPackageCard__header">
                                <div className="settingsPackageCard__mark"><HiOutlineCurrencyDollar /></div>
                                <div><span>PAQUETE</span><h3>{item.name}</h3></div>
                            </header>

                            <label className="settingsField"><span><HiOutlineCurrencyDollar /> Precio vigente</span><div className="settingsPriceInput"><b>$</b><input type="number" min="0" step="0.01" value={prices[item.id] ?? ""} onChange={(event) => setPrices((current) => ({ ...current, [item.id]: event.target.value }))} /><small>MXN</small></div></label>
                            <button className="adminButton settingsPackageCard__save" disabled={saving === item.id} onClick={() => void savePrice(item.id)}><HiCheck /> {saving === item.id ? "Guardando..." : "Guardar precio"}</button>
                        </article>
                    ))}
                </div>
            </section>

            <section className="adminPanel settingsStylesPanel">
                <header className="adminPanel__header">
                    <div><h2>Diseños de carnet</h2><p>El diseño se elige al confirmar o regenerar el carnet de cada participante.</p></div>
                    <div className="adminSettings__headerIcon"><HiOutlineSparkles /></div>
                </header>
                <div className="settingsStyleGrid">
                    {badgeStyles.map((style) => (
                        <div className="settingsStyleCard" key={style.name} style={{ "--style-color": style.color } as React.CSSProperties}>
                            <span />
                            <b>{style.name}</b>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}