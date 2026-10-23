import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    HiCheck, HiExclamation, HiOutlineCalendar, HiOutlineCamera,
    HiOutlinePencilAlt, HiOutlineTrash, HiOutlineVolumeOff,
    HiOutlineVolumeUp, HiStop, HiX, HiXCircle,
} from "react-icons/hi";
import { Html5Qrcode } from "html5-qrcode";
import { FiPlay, FiPause, FiX } from "react-icons/fi";
import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceScanInput, AttendanceScanResult, AttendanceSession, AttendanceType } from "../../lib/types";
import "./AdminScanner.css";

type ScanOrigin = "QR_CAMERA" | "MANUAL" | "USB";
type CaptureMode = "capturing" | "paused";
type PendingScan = { value: string; origin: ScanOrigin; sessionId: string; registrationId?: string };
type Flash = { kind: "success" | "warning"; name: string; title: string };
type Notice = { title: string; message: string };

const SESSION_KEY = "proxy_scanner_session";
const SCANNER_KEY_GAP_MS = 750;
const sessionGroups: Array<{ type: AttendanceType; label: string }> = [
    { type: "EVENT", label: "Evento general" },
    { type: "WORKSHOP", label: "Talleres" },
    { type: "VISIT", label: "Visitas" },
];
function sessionOptionLabel(session: AttendanceSession) {
    const date = new Intl.DateTimeFormat("es-MX", {
        timeZone: "America/Hermosillo", day: "numeric", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    }).format(new Date(session.startedAt));
    return [session.name, session.activity?.name !== session.name ? session.activity?.name : null,
        date, session.responsibleName, session.status === "CLOSED" ? "Cerrada" : null].filter(Boolean).join(" · ");
}
const messages: Record<string, string> = {
    QR_NOT_FOUND: "QR no válido.",
    BADGE_REVOKED: "Carnet revocado.",
    REGISTRATION_NOT_CONFIRMED: "Pago no confirmado.",
    ATTENDANCE_CLOSED: "Asistencia finalizada.",
    ATTENDANCE_SESSION_NOT_FOUND: "Asistencia no disponible.",
};

function ScannerDialog({ open, title, onClose, children }: {
    open: boolean; title: string; onClose: () => void; children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const titleId = useId();
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
            dialog.querySelector<HTMLInputElement>("input")?.focus();
        }
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return createPortal(
        <dialog
            ref={dialogRef}
            className="scannerDialog"
            aria-labelledby={titleId}
            onCancel={(event) => { event.preventDefault(); onClose(); }}
            onClick={(event) => {
                if (event.target !== event.currentTarget) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (event.clientX < rect.left || event.clientX > rect.right ||
                    event.clientY < rect.top || event.clientY > rect.bottom) onClose();
            }}
        >
            <header className="scannerDialog__header">
                <h2 id={titleId}>{title}</h2>
                <button type="button" className="scannerIconButton" onClick={onClose} aria-label="Cerrar ventana">
                    <HiX aria-hidden="true" />
                </button>
            </header>
            {children}
        </dialog>,
        document.body,
    );
}

export default function AdminScanner() {
    const queryClient = useQueryClient();
    const sessions = useQuery({
        queryKey: ["attendance-sessions"],
        queryFn: api.attendance.list,
        refetchInterval: 10_000,
    });
    const event = useQuery({ queryKey: ["public-event"], queryFn: api.public.event });
    const [selectedSessionId, setSelectedSessionId] = useState(
        () => window.sessionStorage.getItem(SESSION_KEY) ?? "",
    );
    const selectedSession = useMemo(
        () => sessions.data?.find((item) => item.id === selectedSessionId) ?? null,
        [sessions.data, selectedSessionId],
    );
    const selectableSessions = useMemo(
        () => sessions.data?.filter((item) => item.status === "OPEN") ?? [],
        [sessions.data],
    );
    const folioPrefix = "PX" + (event.data?.edition.replace(/\D/g, "").slice(-2) || "26");

    const [captureMode, setCaptureMode] = useState<CaptureMode>("paused");
    const [cameraRunning, setCameraRunning] = useState(false);
    const [starting, setStarting] = useState(false);
    const [pendingCount, setPendingCount] = useState(0);
    const [retryPaused, setRetryPaused] = useState(false);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [flash, setFlash] = useState<Flash | null>(null);
    const [sound, setSound] = useState(true);
    const [manualOpen, setManualOpen] = useState(false);
    const [manualFolio, setManualFolio] = useState("");
    const [manualMode, setManualMode] = useState<"folio" | "name">("folio");
    const [manualName, setManualName] = useState("");
    const [participantQuery, setParticipantQuery] = useState("");
    const [manualRegistrationId, setManualRegistrationId] = useState("");
    const [manualSessionId, setManualSessionId] = useState("");
    const [manualError, setManualError] = useState("");
    const [closeTarget, setCloseTarget] = useState<AttendanceSession | null>(null);
    const [closeError, setCloseError] = useState("");
    const [closing, setClosing] = useState(false);

    const mountedRef = useRef(true);
    const readerRef = useRef<Html5Qrcode | null>(null);
    const captureModeRef = useRef<CaptureMode>("paused");
    const selectedSessionRef = useRef<AttendanceSession | null>(null);
    const dialogRef = useRef<"manual" | "close" | null>(null);
    const resumeAfterDialogRef = useRef(false);
    const closingRef = useRef(false);
    const cameraStartingRef = useRef(false);
    const cameraGenerationRef = useRef(0);
    const pendingRef = useRef<PendingScan[]>([]);
    const processingRef = useRef(false);
    const retryPausedRef = useRef(false);
    const keyboardRef = useRef({ value: "", at: 0 });
    const lastCameraRef = useRef({ code: "", at: 0 });
    const flashQueueRef = useRef<Flash[]>([]);
    const flashActiveRef = useRef(false);
    const flashTimerRef = useRef<number | undefined>(undefined);
    const nextFlashRef = useRef<() => void>(() => undefined);
    const enqueueRef = useRef<(value: string, origin: ScanOrigin) => void>(() => undefined);

    const sessionOpen = selectedSession?.status === "OPEN";
    const phase = selectedSession?.status === "CLOSED" ? "closed" : captureMode;
    const phaseLabel = phase === "capturing" ? "Capturando" : phase === "closed" ? "Cerrada" : "En pausa";
    const sessionDate = selectedSession
        ? new Date(selectedSession.startedAt).toLocaleDateString("es-MX", {
            timeZone: "America/Hermosillo", day: "numeric", month: "short",
        }) : "";
    const controlsLocked = pendingCount > 0 || closing || starting || manualOpen || Boolean(closeTarget);
    const participantSearchReady = manualOpen && manualMode === "name" && sessionOpen &&
        selectedSessionId === manualSessionId && participantQuery.length >= 2 && participantQuery === manualName.trim();
    const participants = useQuery({
        queryKey: ["attendance-participants", manualSessionId, participantQuery],
        queryFn: () => api.attendance.participants(manualSessionId, participantQuery),
        enabled: participantSearchReady,
        meta: { backgroundSearch: true },
        staleTime: 0,
    });
    const selectedParticipant = participantSearchReady && !participants.isFetching && !participants.isError
        ? participants.data?.items.find((item) => item.id === manualRegistrationId && !item.alreadyRegistered)
        : undefined;
    useEffect(() => {
        const timer = window.setTimeout(() => setParticipantQuery(manualName.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [manualName]);

    const changeMode = (mode: CaptureMode) => {
        captureModeRef.current = mode;
        keyboardRef.current = { value: "", at: 0 };
        setCaptureMode(mode);
    };

    const beep = (success: boolean) => {
        if (!sound) return;
        try {
            const context = new AudioContext();
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.frequency.value = success ? 720 : 210;
            gain.gain.setValueAtTime(0.08, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
            oscillator.connect(gain).connect(context.destination);
            oscillator.onended = () => void context.close().catch(() => undefined);
            oscillator.start();
            oscillator.stop(context.currentTime + 0.17);
        } catch { /* El sonido es opcional. */ }
    };

    const nextFlash = () => {
        const next = flashQueueRef.current.shift() ?? null;
        if (!mountedRef.current) return;
        flashActiveRef.current = Boolean(next);
        setFlash(next);
        if (next) {
            flashTimerRef.current = window.setTimeout(() => nextFlashRef.current(), 1000);
        }
    };
    const showResult = (result: AttendanceScanResult) => {
        const already = result.status === "ALREADY_REGISTERED";
        flashQueueRef.current.push({
            kind: already ? "warning" : "success",
            title: already ? "YA REGISTRADO" : "REGISTRADO",
            name: result.participant.fullName,
        });
        if (!flashActiveRef.current) nextFlash();
        beep(!already);
    };

    const stopCamera = async () => {
        cameraGenerationRef.current += 1;
        const reader = readerRef.current;
        readerRef.current = null;
        if (reader?.isScanning) await reader.stop().catch(() => undefined);
        try { reader?.clear(); } catch { /* Puede estar terminando el inicio. */ }
        if (mountedRef.current) setCameraRunning(false);
    };

    const drainScans = async () => {
        if (processingRef.current) return;
        processingRef.current = true;
        retryPausedRef.current = false;
        setRetryPaused(false);
        try {
            while (mountedRef.current && pendingRef.current.length) {
                const scan = pendingRef.current[0]!;
                try {
                    const payload: AttendanceScanInput = scan.origin === "MANUAL"
                        ? scan.registrationId
                            ? { registrationId: scan.registrationId, source: "MANUAL" }
                            : { folio: scan.value, source: "MANUAL" }
                        : { qrToken: scan.value, source: "QR_CAMERA" as const };
                    const result = await api.attendance.scan(scan.sessionId, payload);
                    if (!mountedRef.current) return;
                    showResult(result);
                    // Update only newly recorded attendees; repeated scans never increment the total.
                    if (result.status === "REGISTERED") {
                        queryClient.setQueryData<AttendanceSession[]>(["attendance-sessions"], (current) =>
                            current?.map((session) => session.id === scan.sessionId
                                ? { ...session, _count: { records: (session._count?.records ?? 0) + 1 } }
                                : session),
                        );
                    }
                } catch (reason) {
                    if (!mountedRef.current) return;
                    const error = reason instanceof ApiError ? reason : null;
                    const retry = !error || error.status >= 500 || [401, 429].includes(error.status);
                    setNotice({
                        title: retry ? "Lectura sin confirmar" : "No registrada",
                        message: retry ? "Pulsa Comenzar asistencia para reintentar."
                            : (error?.code && messages[error.code]) || error?.message || "Error de conexión.",
                    });
                    beep(false);
                    if (retry) {
                        retryPausedRef.current = true;
                        setRetryPaused(true);
                        changeMode("paused");
                        break;
                    }
                }
                pendingRef.current.shift();
                setPendingCount(pendingRef.current.length);
            }
        } finally {
            processingRef.current = false;
            if (mountedRef.current) {
                void queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] }).catch(() => undefined);
                void queryClient.invalidateQueries({ queryKey: ["attendance-records"] }).catch(() => undefined);
                void queryClient.invalidateQueries({ queryKey: ["attendance-participants"] }).catch(() => undefined);
            }
        }
    };

    const enqueueCode = (rawValue: string, origin: ScanOrigin, registrationId?: string) => {
        const value = rawValue.trim();
        const session = selectedSessionRef.current;
        if (!value || session?.status !== "OPEN") return;
        if (origin !== "MANUAL" && (captureModeRef.current !== "capturing" || dialogRef.current)) return;
        if (origin === "QR_CAMERA") {
            const now = Date.now();
            if (processingRef.current || retryPausedRef.current ||
                (lastCameraRef.current.code === value && now - lastCameraRef.current.at < 2500)) return;
            lastCameraRef.current = { code: value, at: now };
        }
        pendingRef.current.push({ value, origin, sessionId: session.id, registrationId });
        setPendingCount(pendingRef.current.length);
        if (!retryPausedRef.current) void drainScans();
    };

    const beginCapture = () => {
        if (!sessionOpen || closingRef.current || dialogRef.current) return;
        changeMode("capturing");
        lastCameraRef.current = { code: "", at: 0 };
        setNotice(null);
        if (retryPausedRef.current) void drainScans();
    };

    const selectSession = (id: string) => {
        if (pendingRef.current.length || closingRef.current || dialogRef.current) return;
        changeMode("paused");
        void stopCamera();
        selectedSessionRef.current = sessions.data?.find((session) => session.id === id) ?? null;
        setSelectedSessionId(id);
        setNotice(null);
        lastCameraRef.current = { code: "", at: 0 };
        if (id) window.sessionStorage.setItem(SESSION_KEY, id);
        else window.sessionStorage.removeItem(SESSION_KEY);
    };

    const suspendForDialog = (kind: "manual" | "close") => {
        resumeAfterDialogRef.current = captureModeRef.current === "capturing";
        dialogRef.current = kind;
        changeMode("paused");
    };
    const restoreAfterDialog = () => {
        dialogRef.current = null;
        if (resumeAfterDialogRef.current && selectedSessionRef.current?.status === "OPEN" && !retryPausedRef.current) {
            changeMode("capturing");
        }
        resumeAfterDialogRef.current = false;
    };
    const closeManual = () => { setManualOpen(false); restoreAfterDialog(); };
    const openManual = () => {
        if (!sessionOpen || controlsLocked || flashActiveRef.current) return;
        suspendForDialog("manual");
        setManualSessionId(selectedSession!.id);
        setManualMode("folio");
        setManualFolio("");
        setManualName("");
        setParticipantQuery("");
        setManualRegistrationId("");
        setManualError("");
        setManualOpen(true);
    };
    const openClose = () => {
        if (!selectedSession || !sessionOpen || controlsLocked || flashActiveRef.current) return;
        suspendForDialog("close");
        setCloseError("");
        setCloseTarget(selectedSession);
    };
    const cancelClose = () => {
        if (closingRef.current) return;
        setCloseTarget(null);
        restoreAfterDialog();
    };
    const confirmClose = async () => {
        if (!closeTarget || closingRef.current || pendingRef.current.length) return;
        closingRef.current = true;
        setClosing(true);
        setCloseError("");
        try {
            const closed = await api.attendance.close(closeTarget.id);
            if (!mountedRef.current) return;
            queryClient.setQueryData<AttendanceSession[]>(["attendance-sessions"], (current) =>
                current?.map((session) => session.id === closed.id
                    ? { ...session, ...closed, _count: session._count, activity: session.activity }
                    : session),
            );
            selectedSessionRef.current = { ...closeTarget, ...closed };
            dialogRef.current = null;
            resumeAfterDialogRef.current = false;
            setCloseTarget(null);
            changeMode("paused");
            await stopCamera();
            void queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] }).catch(() => undefined);
        } catch (reason) {
            if (mountedRef.current) setCloseError(reason instanceof Error ? reason.message : "No se pudo cerrar la asistencia.");
        } finally {
            closingRef.current = false;
            if (mountedRef.current) setClosing(false);
        }
    };

    const startCamera = async () => {
        if (!sessionOpen || readerRef.current || cameraStartingRef.current || closingRef.current) return;
        cameraStartingRef.current = true;
        const generation = ++cameraGenerationRef.current;
        setStarting(true);
        setNotice(null);
        let reader: Html5Qrcode | null = null;
        try {
            const cameras = await Html5Qrcode.getCameras();
            if (!mountedRef.current || generation !== cameraGenerationRef.current) return;
            if (!cameras.length) throw new Error("Cámara no disponible.");
            const preferred = cameras.find((camera) =>
                !/obs|virtual/i.test(camera.label) && /back|rear|environment|trasera/i.test(camera.label))
                ?? cameras.find((camera) => !/obs|virtual/i.test(camera.label)) ?? cameras[0]!;
            reader = new Html5Qrcode("qr-reader", { verbose: false });
            readerRef.current = reader;
            await reader.start(preferred.id, {
                fps: 10,
                qrbox: (width, height) => {
                    const size = Math.floor(Math.min(width, height) * 0.7);
                    return { width: size, height: size };
                },
                aspectRatio: 1,
            }, (decodedText) => enqueueRef.current(decodedText, "QR_CAMERA"), () => undefined);
            if (!mountedRef.current || generation !== cameraGenerationRef.current) {
                if (reader.isScanning) await reader.stop().catch(() => undefined);
                reader.clear();
                return;
            }
            setCameraRunning(true);
        } catch (reason) {
            if (mountedRef.current && generation === cameraGenerationRef.current) {
                setNotice({ title: "Cámara no disponible", message: reason instanceof Error ? reason.message : String(reason || "Revisa el permiso de cámara.") });
                await stopCamera();
            }
        } finally {
            cameraStartingRef.current = false;
            if (mountedRef.current) setStarting(false);
        }
    };

    useEffect(() => {
        selectedSessionRef.current = selectedSession;
        enqueueRef.current = enqueueCode;
        nextFlashRef.current = nextFlash;
    });

    useEffect(() => {
        if (selectedSession?.status === "OPEN") return;
        selectedSessionRef.current = selectedSession;
        captureModeRef.current = "paused";
        keyboardRef.current = { value: "", at: 0 };
        lastCameraRef.current = { code: "", at: 0 };
        resumeAfterDialogRef.current = false;
        setCaptureMode("paused");
        void stopCamera();
        if (dialogRef.current && !closingRef.current) {
            dialogRef.current = null;
            setManualOpen(false);
            setManualRegistrationId("");
            setCloseTarget(null);
        }
        if (sessions.isSuccess && selectedSessionId && !selectedSession) {
            setSelectedSessionId("");
            window.sessionStorage.removeItem(SESSION_KEY);
            setNotice({ title: "Asistencia no disponible", message: "Selecciona otra asistencia abierta." });
        }
    }, [selectedSession, selectedSessionId, sessions.isSuccess]);

    useEffect(() => {
        // Receive keyboard-wedge scanners across this page, including while a result is visible.
        // Never intercept typing in a form or a different browser tab.
        const handleKey = (event: KeyboardEvent) => {
            if (dialogRef.current === "manual" || event.isComposing ||
                event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
            const target = event.target;
            if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) {
                keyboardRef.current = { value: "", at: 0 };
                return;
            }
            const now = Date.now();
            if (now - keyboardRef.current.at > SCANNER_KEY_GAP_MS) keyboardRef.current.value = "";
            // Preserve normal button activation by Space and by Enter without a scanner buffer.
            if (event.key === " " && !keyboardRef.current.value) return;
            if (event.key === "Enter") {
                const value = keyboardRef.current.value;
                keyboardRef.current = { value: "", at: 0 };
                if (!value) return;
                event.preventDefault();
                event.stopPropagation();
                // Discard scans while paused or confirming closure. Their Enter must not
                // activate a focused Comenzar/Confirmar button by accident.
                if (captureModeRef.current === "capturing" && !dialogRef.current &&
                    selectedSessionRef.current?.status === "OPEN") {
                    enqueueRef.current(value, "USB");
                }
            } else if (event.key.length === 1) {
                event.preventDefault();
                event.stopPropagation();
                keyboardRef.current.value = (keyboardRef.current.value + event.key).slice(0, 500);
                keyboardRef.current.at = now;
            } else if (["Escape", "Backspace", "Delete", "Tab"].includes(event.key)) {
                keyboardRef.current = { value: "", at: 0 };
            }
        };
        const clearBuffer = () => { keyboardRef.current = { value: "", at: 0 }; };
        const warnLeaving = (event: BeforeUnloadEvent) => {
            if (!pendingRef.current.length) return;
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("keydown", handleKey, true);
        window.addEventListener("blur", clearBuffer);
        window.addEventListener("beforeunload", warnLeaving);
        return () => {
            window.removeEventListener("keydown", handleKey, true);
            window.removeEventListener("blur", clearBuffer);
            window.removeEventListener("beforeunload", warnLeaving);
        };
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            window.clearTimeout(flashTimerRef.current);
            void stopCamera();
        };
    }, []);

    return (
        <div className="adminPage scannerPage">
            <div className="scannerConsole">
                <section className="scannerVisual" aria-label="Cámara del escáner">
                    <div className={"scannerViewport" + (cameraRunning ? " scannerViewport--running" : "")}>
                        <div id="qr-reader" className="scannerReader" />
                        <div className="scannerFrame" aria-hidden="true">
                            <span /><span /><span /><span />
                            {cameraRunning && captureMode === "capturing" && <i className="scannerBeam" />}
                        </div>
                        {!cameraRunning && (
                            <button type="button" className="scannerCameraButton"
                                disabled={!sessionOpen || starting || closing}
                                onClick={() => void startCamera()}>
                                <HiOutlineCamera aria-hidden="true" />
                                {starting ? "Activando…" : "Activar cámara"}
                            </button>
                        )}
                        {cameraRunning && (
                            <button type="button" className="scannerCameraStop" onClick={() => void stopCamera()}
                                aria-label="Detener cámara" title="Detener cámara">
                                <HiStop aria-hidden="true" />
                            </button>
                        )}
                    </div>
                </section>

                <section className="scannerControl">
                    <header className="scannerControl__header">
                        <h2>Registro de asistencia</h2>
                        <button type="button" className="scannerIconButton"
                            onClick={() => setSound((current) => !current)}
                            aria-label={sound ? "Desactivar sonido" : "Activar sonido"} title={sound ? "Desactivar sonido" : "Activar sonido"}
                            aria-pressed={sound}>
                            {sound ? <HiOutlineVolumeUp aria-hidden="true" /> : <HiOutlineVolumeOff aria-hidden="true" />}
                        </button>
                    </header>

                    <label className="scannerSessionSelect">
                        <span>Asistencia</span>
                        <select value={selectedSessionId} disabled={controlsLocked || captureMode === "capturing"}
                            onChange={(event) => selectSession(event.target.value)}>
                            <option value="">Seleccionar asistencia</option>
                            {selectedSession?.status === "CLOSED" && <option value={selectedSession.id} disabled>{sessionOptionLabel(selectedSession)}</option>}
                            {selectedSessionId && sessions.data && !selectedSession && <option value={selectedSessionId} disabled>Asistencia no disponible</option>}
                            {sessionGroups.map((group) => {
                                const items = selectableSessions.filter((session) => session.type === group.type);
                                return items.length > 0 && <optgroup key={group.type} label={group.label}>
                                    {items.map((session) => <option key={session.id} value={session.id}>
                                        {sessionOptionLabel(session)}
                                    </option>)}
                                </optgroup>;
                            })}
                        </select>
                    </label>

                    <div className={"scannerTotal scannerTotal--" + phase} data-state={phase} aria-label={"Total de asistencias. " + phaseLabel}>
                        <div className="scannerTotal__session">
                            <HiOutlineCalendar aria-hidden="true" />
                            <div>
                                <strong>{selectedSession?.name || "—"}</strong>
                                {sessionDate && <span>{sessionDate}</span>}
                            </div>
                        </div>
                        <div className="scannerTotal__number">
                            <span>TOTAL</span>
                            <strong style={{textAlign:"center"}}>{selectedSession?._count?.records ?? 0}</strong>
                        </div>
                    </div>

                    <div className="scannerActions">
                        <button
                            type="button"
                            className="scannerAction scannerAction--start"
                            disabled={!sessionOpen || captureMode === "capturing" || closing || starting}
                            onClick={beginCapture}
                        >
                            <FiPlay aria-hidden="true" />
                            <span>Comenzar asistencia</span>
                        </button>

                        <button
                            type="button"
                            className="scannerAction scannerAction--pause"
                            disabled={!sessionOpen || captureMode !== "capturing" || closing}
                            onClick={() => changeMode("paused")}
                        >
                            <FiPause aria-hidden="true" />
                            <span>Pausar</span>
                        </button>

                        <button
                            type="button"
                            className="scannerAction scannerAction--close"
                            disabled={!sessionOpen || controlsLocked || Boolean(flash)}
                            onClick={openClose}
                        >
                            <FiX aria-hidden="true" />
                            <span>Cerrar asistencia</span>
                        </button>
                    </div>

                    <button type="button" className="scannerManualButton"
                        disabled={!sessionOpen || controlsLocked || Boolean(flash)} onClick={openManual}>
                        <HiOutlinePencilAlt aria-hidden="true" />Registrar manualmente
                    </button>

                    {pendingCount > 0 && (
                        <div className="scannerPending" role="status">
                            <HiExclamation aria-hidden="true" />
                            <span>{pendingCount + (pendingCount === 1 ? " lectura pendiente" : " lecturas pendientes")}</span>
                            {retryPaused && <button type="button" className="scannerIconButton"
                                title="Descartar lecturas pendientes" aria-label="Descartar lecturas pendientes"
                                onClick={() => {
                                    if (processingRef.current || !window.confirm("¿Descartar las lecturas pendientes? Tendrás que escanear esos carnets otra vez. Una lectura sin confirmar podría haberse guardado.")) return;
                                    pendingRef.current = [];
                                    retryPausedRef.current = false;
                                    setPendingCount(0);
                                    setRetryPaused(false);
                                }}>
                                <HiOutlineTrash aria-hidden="true" />
                            </button>}
                        </div>
                    )}

                    {notice && (
                        <div className="scannerNotice" role="alert">
                            <HiXCircle aria-hidden="true" />
                            <div><strong>{notice.title}</strong><p>{notice.message}</p></div>
                            <button type="button" className="scannerIconButton" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
                                <HiX aria-hidden="true" />
                            </button>
                        </div>
                    )}
                </section>
            </div>

            <ScannerDialog open={manualOpen} title="Registrar manualmente" onClose={closeManual}>
                <form className="scannerDialog__form" onSubmit={(event) => {
                    event.preventDefault();
                    if (selectedSessionRef.current?.status !== "OPEN" || selectedSessionRef.current.id !== manualSessionId ||
                        selectedSession?.id !== manualSessionId || !sessionOpen) {
                        setManualError("La asistencia cambió o ya está cerrada. Vuelve a abrir el registro manual.");
                        return;
                    }
                    if (pendingRef.current.length) return;
                    if (manualMode === "name") {
                        if (!selectedParticipant) {
                            setManualError("Busca y selecciona un participante elegible de la lista.");
                            return;
                        }
                        closeManual();
                        enqueueCode(selectedParticipant.id, "MANUAL", selectedParticipant.id);
                        return;
                    }
                    const text = manualFolio.trim().toUpperCase();
                    const folio = /^[A-F0-9]{10}$/.test(text) ? folioPrefix + "-" + text : text;
                    if (!/^PX\d{2}-[A-F0-9]{10}$/.test(folio)) {
                        setManualError("Escribe el folio completo del participante.");
                        return;
                    }
                    closeManual();
                    enqueueCode(folio, "MANUAL");
                }}>
                    <div className="scannerManualModes" role="group" aria-label="Método de registro manual">
                        <button type="button" aria-pressed={manualMode === "folio"} onClick={() => {
                            setManualMode("folio"); setManualRegistrationId(""); setManualError("");
                        }}>Por folio</button>
                        <button type="button" aria-pressed={manualMode === "name"} onClick={() => {
                            setManualMode("name"); setManualRegistrationId(""); setManualError("");
                        }}>Por nombre</button>
                    </div>
                    {manualMode === "folio" ? <label className="scannerDialog__field">
                        <span>Folio</span>
                        <input type="text" value={manualFolio} onChange={(event) => { setManualFolio(event.target.value); setManualError(""); }}
                            placeholder={folioPrefix + "-XXXXXXXXXX"} maxLength={20} autoFocus
                            autoComplete="off" spellCheck={false} required />
                    </label> : <>
                        <label className="scannerDialog__field scannerDialog__field--name">
                            <span>Buscar por nombre</span>
                            <input type="search" value={manualName} onChange={(event) => {
                                setManualName(event.target.value); setManualRegistrationId(""); setManualError("");
                            }} placeholder="Escribe al menos 2 caracteres" maxLength={120} autoComplete="off" autoFocus />
                        </label>
                        <p className="scannerDialog__hint">Solo participantes con pago completo y carnet activo{selectedSession?.type === "WORKSHOP"
                            ? " asignados a este taller" : selectedSession?.type === "VISIT" ? " asignados a esta visita" : ""}.</p>
                        <div className="scannerParticipantResults" role="group" aria-label="Resultados de participantes"
                            aria-busy={manualName.trim().length >= 2 && (!participantSearchReady || participants.isFetching)}>
                            {manualName.trim().length < 2 && <p className="scannerDialog__hint">Escribe al menos 2 caracteres para ver participantes.</p>}
                            {participantSearchReady && !participants.isFetching && !participants.isError && (
                                participants.data?.items.length ? <ul className="scannerParticipantList" aria-label="Participantes elegibles">
                                    {participants.data.items.map((item) => <li key={item.id}>
                                        <button type="button" className="scannerParticipantOption" aria-pressed={selectedParticipant?.id === item.id}
                                            disabled={item.alreadyRegistered} onClick={() => { setManualRegistrationId(item.id); setManualError(""); }}>
                                            <strong>{item.fullName}</strong>
                                            <span>{item.folio} · {item.package}</span>
                                            {item.alreadyRegistered ? <small>Ya registrado</small> : selectedParticipant?.id === item.id ? <small>Seleccionado</small> : null}
                                        </button>
                                    </li>)}
                                </ul> : <p className="scannerDialog__hint" role="status">Sin participantes elegibles para esta búsqueda.</p>
                            )}
                        </div>
                        {manualName.trim().length >= 2 && (participantQuery !== manualName.trim() || (participantSearchReady && participants.isFetching)) &&
                            <p className="scannerDialog__hint" role="status">Buscando participantes…</p>}
                        {participantSearchReady && !participants.isFetching && participants.data?.hasMore &&
                            <p className="scannerDialog__hint" role="status">Hay más coincidencias. Escribe un nombre más completo para afinar la búsqueda.</p>}
                        {participantSearchReady && participants.isError && <div className="scannerDialog__error" role="alert">
                            <p>{participants.error instanceof Error ? participants.error.message : "No se pudieron cargar los participantes."}</p>
                            <button type="button" className="scannerDialog__cancel scannerManualRetry" onClick={() => void participants.refetch()}>Reintentar</button>
                        </div>}
                    </>}
                    {manualError && <p className="scannerDialog__error" role="alert">{manualError}</p>}
                    <div className="scannerDialog__actions">
                        <button type="button" className="scannerDialog__cancel" onClick={closeManual}>Cancelar</button>
                        <button type="submit" className="scannerDialog__submit" disabled={!sessionOpen || selectedSessionId !== manualSessionId || pendingCount > 0 ||
                            (manualMode === "folio" ? !manualFolio.trim() : !selectedParticipant)}>
                            <HiCheck aria-hidden="true" />Registrar
                        </button>
                    </div>
                </form>
            </ScannerDialog>

            <ScannerDialog
                open={Boolean(closeTarget)}
                title="Cerrar asistencia"
                onClose={cancelClose}
            >
                <div className="scannerClosePrompt">
                    <div className="scannerClosePrompt__icon">
                        <FiX aria-hidden="true" />
                    </div>

                    <p>
                        ¿Cerrar la asistencia <strong>{closeTarget?.name}</strong>?
                    </p>

                    <small>Se conservarán las asistencias registradas.</small>
                </div>

                {closeError && (
                    <p className="scannerDialog__error" role="alert">
                        {closeError}
                    </p>
                )}

                <div className="scannerDialog__actions">
                    <button
                        type="button"
                        className="scannerDialog__cancel"
                        disabled={closing}
                        onClick={cancelClose}
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        className="scannerDialog__submit scannerDialog__submit--close"
                        disabled={closing}
                        onClick={() => void confirmClose()}
                    >
                        <FiX aria-hidden="true" />
                        {closing ? "Cerrando…" : "Confirmar cierre"}
                    </button>
                </div>
            </ScannerDialog>

            {flash && createPortal(
                <div className={"scannerFlash scannerFlash--" + flash.kind} role="status" aria-live="polite">
                    <div className="scannerFlash__panel">
                        <div className="scannerFlash__icon"><HiCheck aria-hidden="true" /></div>
                        <strong>{flash.title}</strong>
                        <p>{flash.name}</p>
                    </div>
                </div>, document.body,
            )}
        </div>
    );
}
