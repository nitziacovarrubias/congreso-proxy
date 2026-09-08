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
    QR_NOT_FOUND:
        "El QR o folio no pertenece a un carnet válido.",

    BADGE_REVOKED:
        "El carnet fue revocado.",

    REGISTRATION_NOT_CONFIRMED:
        "El participante no cuenta con un pago confirmado.",

    ATTENDANCE_CLOSED:
        "La asistencia ya fue finalizada.",

    ATTENDANCE_SESSION_NOT_FOUND:
        "La sesión no existe.",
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

    const openSessions = useMemo(() => sessions.data?.filter((item) => item.status === "OPEN") ?? [], [sessions.data]);
    const [selectedSessionId, setSelectedSessionId] = useState(() => window.sessionStorage.getItem("proxy_scanner_session") ?? "");
    const openSession = useMemo(() => openSessions.find((item) => item.id === selectedSessionId) ?? null, [openSessions, selectedSessionId]);

    const readerRef = useRef<Html5Qrcode | null>(null);
    const processingRef = useRef(false);

    const lastCodeRef = useRef({
        code: "",
        at: 0,
    });

    const [cameraRunning, setCameraRunning] =
        useState(false);

    const [starting, setStarting] =
        useState(false);

    const [manualCells, setManualCells] = useState<string[]>(
        () => Array.from({ length: FOLIO_SUFFIX_LENGTH }, () => "")
    );

    const manualInputRefs = useRef<Array<HTMLInputElement | null>>([]);

    const [feedback, setFeedback] =
        useState<Feedback | null>(null);

    const [sound, setSound] =
        useState(true);

    const selectSession = (id: string) => {
        void stopCamera();
        setSelectedSessionId(id);
        setFeedback(null);
        if (id) window.sessionStorage.setItem("proxy_scanner_session", id);
        else window.sessionStorage.removeItem("proxy_scanner_session");
    };

    const folioPrefix = useMemo(() => {
        const edition = event.data?.edition.replace(/\D/g, "").slice(-2);
        return `PX${edition || "26"}`;
    }, [event.data?.edition]);

    const manualCode = `${folioPrefix}-${manualCells.join("")}`;

    const manualComplete = manualCells.every((cell) => cell !== "");

    const resetManualCode = () => {
        setManualCells(Array.from({ length: FOLIO_SUFFIX_LENGTH }, () => ""));

        window.setTimeout(() => {
            manualInputRefs.current[0]?.focus();
        }, 0);
    };

    const handleManualCellChange = (
        index: number,
        value: string
    ) => {
        const nextValue = value
            .toUpperCase()
            .replace(/[^A-F0-9]/g, "")
            .slice(-1);

        if (!nextValue) {
            return;
        }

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
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === "Backspace") {
            event.preventDefault();

            /*
            * Si la celda tiene contenido:
            * lo borra y brinca a la anterior.
            */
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

            /*
            * Si ya estaba vacía:
            * brinca atrás y borra la anterior.
            */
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
        event: React.ClipboardEvent<HTMLInputElement>
    ) => {
        event.preventDefault();

        const pasted = event.clipboardData
            .getData("text")
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");

        if (!pasted) {
            return;
        }

        const suffix = pasted.startsWith(folioPrefix)
            ? pasted.slice(folioPrefix.length)
            : pasted;
        const values = suffix
            .replace(/[^A-F0-9]/g, "")
            .slice(0, FOLIO_SUFFIX_LENGTH)
            .split("");

        setManualCells((current) => {
            const next = [...current];

            values.forEach((value, index) => { next[index] = value; });

            return next;
        });

        const nextEmptyIndex = Math.min(values.length, FOLIO_SUFFIX_LENGTH - 1);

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

            oscillator.frequency.value =
                success ? 720 : 210;

            gain.gain.setValueAtTime(
                0.08,
                context.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                context.currentTime + 0.16
            );

            oscillator
                .connect(gain)
                .connect(context.destination);

            oscillator.start();

            oscillator.stop(
                context.currentTime + 0.17
            );
        } catch {
            /* El sonido es opcional */
        }
    };

    const processCode = async (
        value: string,
        source: "QR_CAMERA" | "MANUAL"
    ) => {
        if (
            !openSession ||
            processingRef.current
        ) {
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
                !value
                    .toUpperCase()
                    .startsWith("PX")
                    ? {
                        qrToken: value,
                        source,
                    }
                    : {
                        folio: value,
                        source,
                    };

            const result =
                await api.attendance.scan(
                    openSession.id,
                    payload
                );

            const already =
                result.status ===
                "ALREADY_REGISTERED";

            setFeedback({
                kind: already
                    ? "warning"
                    : "success",

                title: already
                    ? "Ya estaba registrado"
                    : "Asistencia registrada",

                message:
                    `${result.participant.fullName} · ` +
                    `${result.participant.package} · ` +
                    `${new Date(
                        result.scannedAt
                    ).toLocaleTimeString(
                        "es-MX",
                        {
                            timeZone:
                                "America/Hermosillo",
                            hour: "2-digit",
                            minute: "2-digit",
                        }
                    )}`,

                result,
            });

            beep(!already);

            resetManualCode();

            await queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] });
        } catch (reason) {
            const apiError =
                reason instanceof ApiError
                    ? reason
                    : null;

            setFeedback({
                kind: "error",
                title: "No se registró",

                message:
                    (apiError?.code &&
                        messages[
                            apiError.code
                        ]) ||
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

    const stopCamera = async () => {
        const reader =
            readerRef.current;

        readerRef.current = null;

        if (reader?.isScanning) {
            await reader
                .stop()
                .catch(() => undefined);
        }

        reader?.clear();

        setCameraRunning(false);
    };

    const startCamera = async () => {
        if (
            !openSession ||
            cameraRunning
        ) {
            return;
        }

        setStarting(true);
        setFeedback(null);

        try {
            const cameras =
                await Html5Qrcode.getCameras();

            if (!cameras.length) {
                throw new Error(
                    "No se encontró una cámara."
                );
            }

            const preferred =
                cameras.find(
                    (camera) =>
                        /back|rear|environment|trasera/i.test(
                            camera.label
                        )
                ) ??
                cameras[
                    cameras.length - 1
                ]!;

            const reader =
                new Html5Qrcode(
                    "qr-reader",
                    {
                        verbose: false,
                    }
                );

            readerRef.current =
                reader;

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
                        "QR_CAMERA"
                    ),

                () => undefined
            );

            setCameraRunning(true);
        } catch (reason) {
            setFeedback({
                kind: "error",

                title:
                    "Cámara no disponible",

                message:
                    reason instanceof Error
                        ? reason.message
                        : "Revisa el permiso de cámara. En producción se requiere HTTPS.",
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
        []
    );

    useEffect(() => {
        if (!openSession) {
            void stopCamera();
        }
    }, [openSession]);

    return (
        <div className="adminPage scannerPage">

            <div className="scannerConsole">

                {/* LEFT */}
                <section className="scannerVisual">

                    <div className="scannerVisual__top">
                        <span className="scannerVisual__eyebrow">
                            CONTROL DE ACCESO
                        </span>

                        <label
                            className="scannerSoundToggle"
                            title="Activar o desactivar sonido"
                        >
                            <input
                                type="checkbox"
                                checked={sound}
                                onChange={(event) =>
                                    setSound(
                                        event.target
                                            .checked
                                    )
                                }
                            />

                            <span className="scannerSoundToggle__control">
                                <HiOutlineVolumeUp />
                            </span>
                        </label>
                    </div>

                    <div className="scannerViewport">

                        <div
                            id="qr-reader"
                            className="scannerReader"
                        />

                        {!cameraRunning && (
                            <div className="scannerViewport__idle">

                                <div className="scannerIdleIcon">
                                    <HiOutlineCamera />
                                </div>

                                <h3>
                                    {starting
                                        ? "Preparando cámara…"
                                        : "Escanear carnet"}
                                </h3>

                                <p>
                                    Coloca el código QR
                                    dentro del marco.
                                </p>

                                {openSession && (
                                    <button
                                        type="button"
                                        className="scannerCameraButton"
                                        disabled={
                                            starting
                                        }
                                        onClick={() =>
                                            void startCamera()
                                        }
                                    >
                                        <HiOutlineCamera />

                                        {starting
                                            ? "Activando…"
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

                    <div className="scannerProtocol">

                        <div className="scannerProtocol__line" />

                        <h3>
                            Escaneo QR
                        </h3>

                        <p>
                            Mantén el QR dentro del
                            marco hasta que sea
                            reconocido.
                        </p>
                    </div>

                </section>

                {/* RIGHT */}
                <section className="scannerControl">

                    <header className="scannerControl__header">
                        <div>
                            <span className="scannerControl__eyebrow">
                                CONGRESO PROXY
                            </span>

                            <h2>
                                Registrar asistencia
                            </h2>

                            <p>
                                Escanea el carnet o
                                ingresa manualmente
                                el folio del
                                participante.
                            </p>
                        </div>
                    </header>

                    {/* Session */}
                    <div className="scannerBlock">

                        <div className="scannerBlock__label">Asistencia de destino</div>

                        <label className="scannerSessionPicker">
                            <span>Selecciona antes de escanear</span>
                            <select value={selectedSessionId} onChange={(event) => selectSession(event.target.value)}>
                                <option value="">Seleccionar asistencia abierta</option>
                                {openSessions.map((session) => <option key={session.id} value={session.id}>{session.name} · {session.activity?.name || "Evento general"} · {session.responsibleName}</option>)}
                            </select>
                        </label>

                        {openSession ? (
                            <div className="scannerSession">

                                <div className="scannerSession__icon">
                                    <HiOutlineClock />
                                </div>

                                <div className="scannerSession__info">
                                    <strong>
                                        {
                                            openSession.name
                                        }
                                    </strong>

                                    <span>
                                        {openSession
                                            ._count
                                            ?.records ??
                                            0}{" "}
                                        registros
                                    </span>
                                </div>

                                <span className="scannerSession__live">
                                    <span />
                                    EN VIVO
                                </span>
                            </div>
                        ) : (
                            <div className="scannerNoSession">

                                <HiOutlineClock />

                                <div>
                                    <strong>
                                        Sin asistencia seleccionada
                                    </strong>

                                    <span>
                                        Selecciona una asistencia abierta para comenzar.
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Manual */}
                    <div className="scannerBlock">
                        <div className="scannerBlock__label">
                            Folio manual
                        </div>

                        <form
                            className="scannerManualForm"
                            onSubmit={(event) => {
                                event.preventDefault();

                                if (manualComplete) {
                                    void processCode(
                                        manualCode,
                                        "MANUAL"
                                    );
                                }
                            }}
                        >
                            <div className="scannerCodeEntry">
                                <div className="scannerCodePrefix" aria-label={`Prefijo ${folioPrefix}`}>{folioPrefix}</div>

                                <span
                                    className="scannerCodeSeparator"
                                    aria-hidden="true"
                                >
                                    −
                                </span>

                                <div className="scannerCodeGroup scannerCodeGroup--folio">
                                    {manualCells.map((value, index) => (
                                        <input
                                            key={index}
                                            ref={(element) => { manualInputRefs.current[index] = element; }}
                                            type="text"
                                            maxLength={1}
                                            className="scannerCodeCell"
                                            value={value}
                                            placeholder="·"
                                            aria-label={`Carácter del folio ${index + 1}`}
                                            autoComplete="off"
                                            spellCheck={false}
                                            onChange={(event) => handleManualCellChange(index, event.target.value)}
                                            onKeyDown={(event) => handleManualKeyDown(index, event)}
                                            onPaste={handleManualPaste}
                                            onFocus={(event) => event.currentTarget.select()}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="scannerCodePreview">
                                <span>Folio</span>

                                <strong>
                                    {folioPrefix}-{manualCells.map((value) => value || "•").join("")}
                                </strong>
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
                                Registrar asistencia
                            </button>
                        </form>
                    </div>

                    {/* Feedback */}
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
                                    {
                                        feedback.message
                                    }
                                </p>

                            </div>

                            <button
                                type="button"
                                className="scanResult__nextButton"
                                onClick={() => {
                                    setFeedback(null);
                                    resetManualCode();
                                }}
                            >
                                <HiRefresh />
                                Siguiente
                            </button>

                        </section>
                    ) : (
                        <div className="scannerWaiting">

                            <span className="scannerWaiting__dot" />

                            Esperando lectura
                        </div>
                    )}

                </section>

            </div>

        </div>
    );
}
