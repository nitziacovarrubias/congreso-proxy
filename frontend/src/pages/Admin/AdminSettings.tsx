import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck } from "react-icons/hi";

import { api, ApiError } from "../../lib/apiClient";
import "./AdminSettings.css";

export default function AdminSettings() {
    const queryClient = useQueryClient();

    const packages = useQuery({
        queryKey: ["public-packages"],
        queryFn: api.public.packages,
    });

    const [prices, setPrices] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!packages.data) return;

        setPrices((current) => {
            const next = { ...current };

            packages.data.forEach((item) => {
                if (next[item.id] === undefined) {
                    next[item.id] = String(item.price);
                }
            });

            return next;
        });
    }, [packages.data]);

    const savePrice = async (packageId: string) => {
        const price = Number(prices[packageId]);

        if (!Number.isFinite(price) || price < 0) {
            setError("Precio no válido.");
            return;
        }

        setSaving(packageId);
        setError(null);
        setMessage(null);

        try {
            await api.settings.updatePackage(packageId, price);

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["public-packages"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["package-registration-summary"],
                }),
            ]);

            setMessage("Precio actualizado.");
        } catch (reason) {
            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No se pudo actualizar.",
            );
        } finally {
            setSaving(null);
        }
    };

    return (
        <div className="adminPage adminSettings">
            {(message || error) && (
                <div
                    className={`settingsNotice ${
                        error ? "settingsNotice--error" : ""
                    }`}
                    role="status"
                >
                    {error || message}
                </div>
            )}

            <section className="settingsPackages">
                {packages.data?.map((item) => (
                    <div
                        className="settingsPackage"
                        key={item.id}
                        style={
                            {
                                "--package-color": item.color,
                            } as React.CSSProperties
                        }
                    >
                        <div className="settingsPackage__info">
                            <span className="settingsPackage__dot" />

                            <div>
                                <h3>{item.name}</h3>
                                <span>Precio actual</span>
                            </div>
                        </div>

                        <div className="settingsPackage__controls">
                            <label className="settingsPriceInput">
                                <span>$</span>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={prices[item.id] ?? ""}
                                    onChange={(event) =>
                                        setPrices((current) => ({
                                            ...current,
                                            [item.id]: event.target.value,
                                        }))
                                    }
                                    aria-label={`Precio de ${item.name}`}
                                />

                                <small>MXN</small>
                            </label>

                            <button
                                type="button"
                                className="settingsSaveButton"
                                disabled={saving === item.id}
                                onClick={() => void savePrice(item.id)}
                            >
                                <HiCheck />

                                <span>
                                    {saving === item.id
                                        ? "Guardando..."
                                        : "Guardar"}
                                </span>
                            </button>
                        </div>
                    </div>
                ))}
            </section>
        </div>
    );
}