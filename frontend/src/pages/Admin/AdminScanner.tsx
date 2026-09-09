import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    HiCheckCircle,
    HiExclamation,
    HiOutlineCamera,
    HiOutlineClock,
    HiOutlineVolumeUp,
    HiRefresh,
    HiStop,
    HiXCircle,
} from "react-icons/hi";
import { Html5Qrcode } from "html5-qrcode";

import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceScanResult } from "../../lib/types";

import "./AdminScanner.css";

type Feedback = {
    kind: "success" | "warning" | "error";
    title: string;
    message: string;
    result?: AttendanceScanResult;
};

const FOLIO_SUFFIX_LENGTH = 10;

const messages: Record<string, string> = {
    QR_NOT_FOUND: "QR no válido.",
    BADGE_REVOKED: "Carnet revocado.",
    REGISTRATION_NOT_CONFIRMED: "Pago no confirmado.",
    ATTENDANCE_CLOSED: "Asistencia finalizada.",
    ATTENDANCE_SESSION_NOT_FOUND: "Asistencia no disponible.",
};

export default function AdminScanner() {
    const queryClient = useQueryClient();

    const sessions = useQuery({
        queryKey: ["attendance-sessions"],
        queryFn: api.attendance.list,
        refetchInterval: 10_000,
    });

    const event = useQuery({
        queryKey: ["public-event"],
        queryFn: api.public.event,
    });

    const openSessions = useMemo(
        () =>
            sessions.data?.filter(
                (item) => item.status === "OPEN",
            ) ?? [],
        [sessions.data],
    );

    const [selectedSessionId, setSelectedSessionId] = useState(
        () =>
            window.sessionStorage.getItem(
                "proxy_scanner_session",
            ) ?? "",
    );

    const openSession = useMemo(
        () =>
            openSessions.find(
                (item) => item.id === selectedSessionId,
            ) ?? null,
        [openSessions, selectedSessionId],
    );

    const readerRef = useRef<Html5Qrcode | null>(null);
    const processingRef = useRef(false);

    const lastCodeRef = useRef({
        code: "",
        at: 0,
    });

    const [cameraRunning, setCameraRunning] = useState(false);
    const [starting, setStarting] = useState(false);

    const [manualCells, setManualCells] = useState<string[]>(
        () =>
            Array.from(
                { length: FOLIO_SUFFIX_LENGTH },
                () => "",
            ),
    );

    const manualInputRefs = useRef<
        Array<HTMLInputElement | null>
    >([]);

    const [feedback, setFeedback] =
        useState<Feedback | null>(null);

    const [sound, setSound] = useState(true);

    const folioPrefix = useMemo(() => {
        const edition = event.data?.edition
            .replace(/\D/g, "")
            .slice(-2);

        return `PX${edition || "26"}`;
    }, [event.data?.edition]);

    const manualCode = `${folioPrefix}-${manualCells.join("")}`;

    const manualComplete = manualCells.every(
        (cell) => cell !== "",
    );

    const stopCamera = async () => {
        const reader = readerRef.current;

        readerRef.current = null;

        if (reader?.isScanning) {
            await reader.stop().catch(() => undefined);
        }

        reader?.clear();
        setCameraRunning(false);
    };

    const selectSession = (id: string) => {
        void stopCamera();

        setSelectedSessionId(id);
        setFeedback(null);

        if (id) {
            window.sessionStorage.setItem(
                "proxy_scanner_session",
                id,
            );
        } else {
            window.sessionStorage.removeItem(
                "proxy_scanner_session",
            );
        }
    };

    const resetManualCode = () => {
        setManualCells(
            Array.from(
                { length: FOLIO_SUFFIX_LENGTH },
                () => "",
            ),
        );

        window.setTimeout(() => {
            manualInputRefs.current[0]?.focus();
        }, 0);
    };

    const handleManualCellChange = (
        index: number,
        value: string,
    ) => {
        const nextValue = value
            .toUpperCase()
            .replace(/[^A-F0-9]/g, "")
            .slice(-1);

        if (!nextValue) return;

        setManualCells((current) => {
            const next = [...current];

            next[index] = nextValue;

            return next;
        });

        if (index < FOLIO_SUFFIX_LENGTH - 1) {
            window.setTimeout(() => {
                manualInputRefs.current[index + 1]?.focus();
                manualInputRefs.current[index + 1]?.select();
            }, 0);
        }
    };

    const handleManualKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
        if (event.key === "Backspace") {
            event.preventDefault();

            if (manualCells[index]) {
                setManualCells((current) => {
                    const next = [...current];

                    next[index] = "";

                    return next;
                });

                if (index > 0) {
                    window.setTimeout(() => {
                        manualInputRefs.current[index - 1]?.focus();
                        manualInputRefs.current[index - 1]?.select();
                    }, 0);
                }

                return;
            }

            if (index > 0) {
                setManualCells((current) => {
                    const next = [...current];

                    next[index - 1] = "";

                    return next;
                });

                window.setTimeout(() => {
                    manualInputRefs.current[index - 1]?.focus();
                }, 0);
            }

            return;
        }

        if (event.key === "ArrowLeft" && index > 0) {
            event.preventDefault();

            manualInputRefs.current[index - 1]?.focus();
            manualInputRefs.current[index - 1]?.select();
        }

        if (
            event.key === "ArrowRight" &&
            index < manualCells.length - 1
        ) {
            event.preventDefault();

            manualInputRefs.current[index + 1]?.focus();
            manualInputRefs.current[index + 1]?.select();
        }
    };

    const handleManualPaste = (
        event: React.ClipboardEvent<HTMLInputElement>,
    ) => {
        event.preventDefault();

        const pasted = event.clipboardData
            .getData("text")
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");

        if (!pasted) return;

        const suffix = pasted.startsWith(folioPrefix)
            ? pasted.slice(folioPrefix.length)
            : pasted;

        const values = suffix
            .replace(/[^A-F0-9]/g, "")
            .slice(0, FOLIO_SUFFIX_LENGTH)
            .split("");

        setManualCells((current) => {
            const next = [...current];

            values.forEach((value, index) => {
                next[index] = value;
            });

            return next;
        });

        const nextEmptyIndex = Math.min(
            values.length,
            FOLIO_SUFFIX_LENGTH - 1,
        );

        window.setTimeout(() => {
            manualInputRefs.current[nextEmptyIndex]?.focus();
            manualInputRefs.current[nextEmptyIndex]?.select();
        }, 0);
    };

    const beep = (success: boolean) => {
        if (!sound) return;

        try {
            const context = new AudioContext();
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.frequency.value = success ? 720 : 210;

            gain.gain.setValueAtTime(
                0.08,
                context.currentTime,
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                context.currentTime + 0.16,
            );

            oscillator
                .connect(gain)
                .connect(context.destination);

            oscillator.start();
            oscillator.stop(context.currentTime + 0.17);
        } catch {
            // Sonido opcional
        }
    };

    const processCode = async (
        value: string,
        source: "QR_CAMERA" | "MANUAL",
    ) => {
        if (!openSession || processingRef.current) {
            return;
        }

        const now = Date.now();

        if (
            lastCodeRef.current.code === value &&
            now - lastCodeRef.current.at < 2500
        ) {
            return;
        }

        processingRef.current = true;

        lastCodeRef.current = {
            code: value,
            at: now,
        };

        try {
            const payload =
                source === "QR_CAMERA" ||
                !value.toUpperCase().startsWith("PX")
                    ? {
                          qrToken: value,
                          source,
                      }
                    : {
                          folio: value,
                          source,
                      };

            const result = await api.attendance.scan(
                openSession.id,
                payload,
            );

            const already =
                result.status === "ALREADY_REGISTERED";

            const time = new Date(
                result.scannedAt,
            ).toLocaleTimeString("es-MX", {
                timeZone: "America/Hermosillo",
                hour: "2-digit",
                minute: "2-digit",
            });

            setFeedback({
                kind: already ? "warning" : "success",

                title: already
                    ? "Ya registrada"
                    : "Asistencia registrada",

                message: `${result.participant.fullName} · ${result.participant.package} · ${time}`,

                result,
            });

            beep(!already);
            resetManualCode();

            await queryClient.invalidateQueries({
                queryKey: ["attendance-sessions"],
            });
        } catch (reason) {
            const apiError =
                reason instanceof ApiError ? reason : null;

            setFeedback({
                kind: "error",
                title: "No registrada",
                message:
                    (apiError?.code &&
                        messages[apiError.code]) ||
                    apiError?.message ||
                    "Error de conexión.",
            });

            beep(false);
        } finally {
            window.setTimeout(() => {
                processingRef.current = false;
            }, 1300);
        }
    };

    const startCamera = async () => {
        if (!openSession || cameraRunning) {
            return;
        }

        setStarting(true);
        setFeedback(null);

        try {
            const cameras = await Html5Qrcode.getCameras();

            if (!cameras.length) {
                throw new Error("Cámara no disponible.");
            }

            const preferred =
                cameras.find((camera) =>
                    /back|rear|environment|trasera/i.test(
                        camera.label,
                    ),
                ) ?? cameras[cameras.length - 1]!;

            const reader = new Html5Qrcode(
                "qr-reader",
                {
                    verbose: false,
                },
            );

            readerRef.current = reader;

            await reader.start(
                preferred.id,
                {
                    fps: 10,

                    qrbox: {
                        width: 250,
                        height: 250,
                    },

                    aspectRatio: 1,
                },

                (decodedText) =>
                    void processCode(
                        decodedText,
                        "QR_CAMERA",
                    ),

                () => undefined,
            );

            setCameraRunning(true);
        } catch (reason) {
            setFeedback({
                kind: "error",

                title: "Cámara no disponible",

                message:
                    reason instanceof Error
                        ? reason.message
                        : "Revisa el permiso de cámara.",
            });

            await stopCamera();
        } finally {
            setStarting(false);
        }
    };

    useEffect(
        () => () => {
            void stopCamera();
        },
        [],
    );

    useEffect(() => {
        if (!openSession) {
            void stopCamera();
        }
    }, [openSession]);

    return (
        <div className="adminPage scannerPage">
            <div className="scannerConsole">
                <section className="scannerVisual">
                    <div className="scannerVisual__glow" />

                    <header className="scannerVisual__top">
                        <div className="scannerVisual__brand">
                            <span className="scannerVisual__statusDot" />

                            <span>
                                {cameraRunning
                                    ? "SCANNER ACTIVO"
                                    : "PROXY SCANNER"}
                            </span>
                        </div>

                        <label
                            className="scannerSoundToggle"
                            title="Sonido"
                        >
                            <input
                                type="checkbox"
                                checked={sound}
                                onChange={(event) =>
                                    setSound(
                                        event.target.checked,
                                    )
                                }
                            />

                            <span className="scannerSoundToggle__control">
                                <HiOutlineVolumeUp />
                            </span>
                        </label>
                    </header>

                    <div className="scannerViewport">
                        <div
                            id="qr-reader"
                            className="scannerReader"
                        />

                        {!cameraRunning && (
                            <div className="scannerViewport__idle">
                                <div className="scannerIdleSymbol">
                                    <HiOutlineCamera />
                                </div>

                                <span className="scannerIdleLabel">
                                    CÁMARA
                                </span>

                                <h3>
                                    {starting
                                        ? "Activando..."
                                        : openSession
                                          ? "Lista para escanear"
                                          : "Selecciona una asistencia"}
                                </h3>

                                {openSession && (
                                    <button
                                        type="button"
                                        className="scannerCameraButton"
                                        disabled={starting}
                                        onClick={() =>
                                            void startCamera()
                                        }
                                    >
                                        <HiOutlineCamera />

                                        {starting
                                            ? "Activando..."
                                            : "Activar cámara"}
                                    </button>
                                )}
                            </div>
                        )}

                        {cameraRunning && (
                            <>
                                <div className="scannerFrame">
                                    <span className="scannerCorner scannerCorner--tl" />
                                    <span className="scannerCorner scannerCorner--tr" />
                                    <span className="scannerCorner scannerCorner--bl" />
                                    <span className="scannerCorner scannerCorner--br" />

                                    <span className="scannerLine" />
                                </div>

                                <div className="scannerLiveLabel">
                                    <span />
                                    EN VIVO
                                </div>

                                <button
                                    type="button"
                                    className="scannerStopButton"
                                    onClick={() =>
                                        void stopCamera()
                                    }
                                    aria-label="Detener cámara"
                                >
                                    <HiStop />
                                </button>
                            </>
                        )}
                    </div>

                    <div className="scannerVisual__footer">
                        <span className="scannerVisual__line" />

                        <span>
                            QR · CARNET · PROXY 2026
                        </span>

                        <span className="scannerVisual__line" />
                    </div>
                </section>

                <section className="scannerControl">
                    <header className="scannerControl__header">
                        <span>CONTROL DE ACCESO</span>

                        <h2>Registrar asistencia</h2>

                        <p>
                            Escanea un carnet o ingresa el folio.
                        </p>
                    </header>

                    <div className="scannerBlock">
                        <label className="scannerField">
                            <span>Asistencia</span>

                            <select
                                value={selectedSessionId}
                                onChange={(event) =>
                                    selectSession(
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">
                                    Seleccionar asistencia
                                </option>

                                {openSessions.map(
                                    (session) => (
                                        <option
                                            key={session.id}
                                            value={session.id}
                                        >
                                            {session.name} ·{" "}
                                            {session.activity
                                                ?.name ||
                                                "Evento general"}{" "}
                                            ·{" "}
                                            {session.responsibleName}
                                        </option>
                                    ),
                                )}
                            </select>
                        </label>

                        {openSession ? (
                            <div className="scannerSession">
                                <div className="scannerSession__icon">
                                    <HiOutlineClock />
                                </div>

                                <div className="scannerSession__info">
                                    <strong>
                                        {openSession.name}
                                    </strong>

                                    <span>
                                        {openSession.activity
                                            ?.name ||
                                            "Evento general"}
                                    </span>
                                </div>

                                <div className="scannerSession__count">
                                    <strong>
                                        {openSession._count
                                            ?.records ?? 0}
                                    </strong>

                                    <span>registros</span>
                                </div>

                                <span className="scannerSession__live">
                                    <i />
                                    ACTIVA
                                </span>
                            </div>
                        ) : (
                            <div className="scannerSessionEmpty">
                                Selecciona una asistencia para comenzar.
                            </div>
                        )}
                    </div>

                    <div className="scannerDivider">
                        <span>O</span>
                    </div>

                    <div className="scannerBlock scannerBlock--manual">
                        <div className="scannerBlock__heading">
                            <span>Folio manual</span>

                            <small>
                                {folioPrefix}
                            </small>
                        </div>

                        <form
                            className="scannerManualForm"
                            onSubmit={(event) => {
                                event.preventDefault();

                                if (manualComplete) {
                                    void processCode(
                                        manualCode,
                                        "MANUAL",
                                    );
                                }
                            }}
                        >
                            <div className="scannerCodeEntry">
                                <div className="scannerCodePrefix">
                                    {folioPrefix}
                                </div>

                                <span className="scannerCodeSeparator">
                                    −
                                </span>

                                <div className="scannerCodeGroup">
                                    {manualCells.map(
                                        (value, index) => (
                                            <input
                                                key={index}
                                                ref={(
                                                    element,
                                                ) => {
                                                    manualInputRefs.current[
                                                        index
                                                    ] =
                                                        element;
                                                }}
                                                type="text"
                                                maxLength={1}
                                                className="scannerCodeCell"
                                                value={value}
                                                placeholder="·"
                                                aria-label={`Carácter ${
                                                    index + 1
                                                }`}
                                                autoComplete="off"
                                                spellCheck={false}
                                                onChange={(
                                                    event,
                                                ) =>
                                                    handleManualCellChange(
                                                        index,
                                                        event
                                                            .target
                                                            .value,
                                                    )
                                                }
                                                onKeyDown={(
                                                    event,
                                                ) =>
                                                    handleManualKeyDown(
                                                        index,
                                                        event,
                                                    )
                                                }
                                                onPaste={
                                                    handleManualPaste
                                                }
                                                onFocus={(
                                                    event,
                                                ) =>
                                                    event.currentTarget.select()
                                                }
                                            />
                                        ),
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="scannerSubmitButton"
                                disabled={
                                    !openSession ||
                                    !manualComplete ||
                                    processingRef.current
                                }
                            >
                                <HiCheckCircle />
                                Registrar
                            </button>
                        </form>
                    </div>

                    <div className="scannerFeedbackArea">
                        {feedback ? (
                            <section
                                className={`scanResult scanResult--${feedback.kind}`}
                                aria-live="assertive"
                            >
                                <div className="scanResult__icon">
                                    {feedback.kind ===
                                    "success" ? (
                                        <HiCheckCircle />
                                    ) : feedback.kind ===
                                      "warning" ? (
                                        <HiExclamation />
                                    ) : (
                                        <HiXCircle />
                                    )}
                                </div>

                                <div className="scanResult__content">
                                    <h3>
                                        {feedback.title}
                                    </h3>

                                    <p>
                                        {feedback.message}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="scanResult__nextButton"
                                    onClick={() => {
                                        setFeedback(null);
                                        resetManualCode();
                                    }}
                                    aria-label="Siguiente"
                                    title="Siguiente"
                                >
                                    <HiRefresh />
                                </button>
                            </section>
                        ) : (
                            <div className="scannerWaiting">
                                <span />

                                <div>
                                    <strong>
                                        Esperando lectura
                                    </strong>

                                    <small>
                                        QR o folio
                                    </small>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}