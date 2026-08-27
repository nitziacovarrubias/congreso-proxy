import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck, HiCog, HiOutlineCloudUpload, HiOutlineCurrencyDollar, HiOutlinePhotograph } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import "./AdminSettings.css";

export default function AdminSettings() {
    const queryClient = useQueryClient();
    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const [prices, setPrices] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState<string | null>(null);
    const [uploading, setUploading] = useState<string | null>(null);
    const [previews, setPreviews] = useState<Record<string, string>>({});
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const previewUrls = useRef(new Set<string>());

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

    useEffect(() => () => {
        previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    }, []);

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

    const uploadBackground = async (packageId: string, file?: File) => {
        if (!file) return;
        setUploading(packageId);
        setError(null);
        setMessage(null);
        try {
            await api.settings.updateBadgeBackground(packageId, file);
            const url = URL.createObjectURL(file);
            previewUrls.current.add(url);
            setPreviews((current) => ({ ...current, [packageId]: url }));
            setMessage("Fondo de carnet actualizado correctamente.");
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No fue posible actualizar el fondo.");
        } finally {
            setUploading(null);
        }
    };

    return (
        <div className="adminPage adminSettings">
            {message && <div className="adminAlert adminAlert--success">{message}</div>}
            {error && <div className="adminAlert adminAlert--error">{error}</div>}

            <section className="adminPanel">
                <header className="adminPanel__header">
                    <div><h2>Configuración de paquetes y carnets</h2><p>Administra los precios vigentes y la imagen de fondo de cada carnet.</p></div>
                    <div className="adminSettings__headerIcon"><HiCog /></div>
                </header>

                <div className="settingsPackageGrid">
                    {packages.data?.map((item) => (
                        <article className="settingsPackageCard" key={item.id} style={{ "--package-color": item.color } as React.CSSProperties}>
                            <header className="settingsPackageCard__header">
                                <div className="settingsPackageCard__mark"><HiOutlinePhotograph /></div>
                                <div><span>PAQUETE</span><h3>{item.name}</h3></div>
                            </header>

                            <div className="settingsBadgePreview">
                                <img src={previews[item.id] ?? api.settings.backgroundUrl(item.id)} alt={`Fondo del carnet ${item.name}`} />
                            </div>

                            <label className="settingsField"><span><HiOutlineCurrencyDollar /> Precio vigente</span><div className="settingsPriceInput"><b>$</b><input type="number" min="0" step="0.01" value={prices[item.id] ?? ""} onChange={(event) => setPrices((current) => ({ ...current, [item.id]: event.target.value }))} /><small>MXN</small></div></label>
                            <button className="adminButton settingsPackageCard__save" disabled={saving === item.id} onClick={() => void savePrice(item.id)}><HiCheck /> {saving === item.id ? "Guardando…" : "Guardar precio"}</button>

                            <div className="settingsPackageCard__divider" />
                            <p className="settingsPackageCard__help">Imagen vertical 2:3, mínimo 600 × 900 px y máximo 5 MB. Formatos PNG, JPG o WebP.</p>
                            <label className={`adminButton adminButton--ghost settingsUploadButton ${uploading === item.id ? "is-uploading" : ""}`}><HiOutlineCloudUpload /> {uploading === item.id ? "Subiendo…" : "Cambiar fondo"}<input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading === item.id} onChange={(event) => void uploadBackground(item.id, event.target.files?.[0])} /></label>
                        </article>
                    ))}
                </div>
            </section>
        </div>
    );
}
