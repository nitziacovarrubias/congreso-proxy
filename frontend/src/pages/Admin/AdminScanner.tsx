import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheckCircle, HiExclamation, HiOutlineCamera, HiOutlineClock, HiRefresh, HiStop, HiXCircle } from "react-icons/hi";
import { Html5Qrcode } from "html5-qrcode";
import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceScanResult } from "../../lib/types";

type Feedback = {
    kind: "success" | "warning" | "error";
    title: string;
    message: string;
    result?: AttendanceScanResult;
};

const messages: Record<string, string> = {
    QR_NOT_FOUND: "El QR o folio no pertenece a un carnet válido.",
    BADGE_REVOKED: "El carnet fue revocado.",
    REGISTRATION_NOT_CONFIRMED: "El participante aún no está confirmado.",
    ATTENDANCE_CLOSED: "La asistencia ya fue finalizada.",
    ATTENDANCE_SESSION_NOT_FOUND: "La sesión no existe.",
};

export default function AdminScanner() {
    const queryClient = useQueryClient();
    const sessions = useQuery({ queryKey: ["attendance-sessions"], queryFn: api.attendance.list, refetchInterval: 10_000 });
    const openSession = useMemo(() => sessions.data?.find((item) => item.status === "OPEN") ?? null, [sessions.data]);
    const readerRef = useRef<Html5Qrcode | null>(null);
    const processingRef = useRef(false);
    const lastCodeRef = useRef({ code: "", at: 0 });
    const [cameraRunning, setCameraRunning] = useState(false);
    const [starting, setStarting] = useState(false);
    const [manual, setManual] = useState("");
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [sound, setSound] = useState(true);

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
            oscillator.start(); oscillator.stop(context.currentTime + 0.17);
        } catch { /* El sonido es opcional. */ }
    };

    const processCode = async (value: string, source: "QR_CAMERA" | "MANUAL") => {
        if (!openSession || processingRef.current) return;
        const now = Date.now();
        if (lastCodeRef.current.code === value && now - lastCodeRef.current.at < 2500) return;
        processingRef.current = true;
        lastCodeRef.current = { code: value, at: now };
        try {
            const result = await api.attendance.scan(openSession.id, source === "QR_CAMERA" || !value.toUpperCase().startsWith("PX") ? { qrToken: value, source } : { folio: value, source });
            const already = result.status === "ALREADY_REGISTERED";
            setFeedback({ kind: already ? "warning" : "success", title: already ? "Ya estaba registrado" : "Asistencia registrada", message: `${result.participant.fullName} · ${result.participant.package} · ${new Date(result.scannedAt).toLocaleTimeString("es-MX", { timeZone: "America/Hermosillo", hour: "2-digit", minute: "2-digit" })}`, result });
            beep(!already);
            setManual("");
            await Promise.all([queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] }), queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] })]);
        } catch (reason) {
            const apiError = reason instanceof ApiError ? reason : null;
            setFeedback({ kind: "error", title: "No se registró", message: (apiError?.code && messages[apiError.code]) || apiError?.message || "Error de conexión." });
            beep(false);
        } finally {
            window.setTimeout(() => { processingRef.current = false; }, 1300);
        }
    };

    const stopCamera = async () => {
        const reader = readerRef.current;
        readerRef.current = null;
        if (reader?.isScanning) await reader.stop().catch(() => undefined);
        reader?.clear();
        setCameraRunning(false);
    };

    const startCamera = async () => {
        if (!openSession || cameraRunning) return;
        setStarting(true); setFeedback(null);
        try {
            const cameras = await Html5Qrcode.getCameras();
            if (!cameras.length) throw new Error("No se encontró una cámara.");
            const preferred = cameras.find((camera) => /back|rear|environment|trasera/i.test(camera.label)) ?? cameras[cameras.length - 1]!;
            const reader = new Html5Qrcode("qr-reader", { verbose: false });
            readerRef.current = reader;
            await reader.start(
                preferred.id,
                { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1 },
                (decodedText) => void processCode(decodedText, "QR_CAMERA"),
                () => undefined,
            );
            setCameraRunning(true);
        } catch (reason) {
            setFeedback({ kind: "error", title: "Cámara no disponible", message: reason instanceof Error ? reason.message : "Revisa el permiso de cámara. En producción se requiere HTTPS." });
            await stopCamera();
        } finally { setStarting(false); }
    };

    useEffect(() => () => { void stopCamera(); }, []);
    useEffect(() => { if (!openSession) void stopCamera(); }, [openSession]);

    return (
        <div className="adminPage scannerLayout">
            <section className="adminPanel">
                <header className="adminPanel__header"><div><h2>Escáner de carnet</h2><p>Prioriza la cámara trasera cuando esté disponible.</p></div><label style={{ fontSize: ".7rem", display: "flex", gap: 7, alignItems: "center" }}><input type="checkbox" checked={sound} onChange={(event) => setSound(event.target.checked)} /> Sonido</label></header>
                <div className="scannerViewport">
                    <div id="qr-reader" />
                    {!cameraRunning && <div className="scannerViewport__idle"><HiOutlineCamera /><h3>{starting ? "Solicitando permiso…" : "Cámara detenida"}</h3><p>La cámara funciona en localhost y requiere HTTPS al publicar.</p>{openSession && <button className="adminButton" disabled={starting} onClick={() => void startCamera()}><HiOutlineCamera /> Activar cámara</button>}</div>}
                    {cameraRunning && <><div className="scannerFrame" /><button className="adminButton adminButton--danger" style={{ position: "absolute", right: 14, bottom: 14, zIndex: 4 }} onClick={() => void stopCamera()}><HiStop /> Detener</button></>}
                </div>
            </section>

            <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
                <section className="adminPanel">
                    <header className="adminPanel__header"><div><h2>Sesión activa</h2><p>Solo una puede permanecer abierta.</p></div></header>
                    {openSession ? <div className="activeSession" style={{ padding: 13 }}><div className="activeSession__left"><div className="activeSession__pulse"><HiOutlineClock /></div><div><h3>{openSession.name}</h3><p>{openSession._count?.records ?? 0} registros</p></div></div></div> : <div className="emptyState" style={{ padding: 22 }}><HiOutlineClock /><h3>Sin asistencia abierta</h3><p>Inicia una desde la sección Asistencias.</p></div>}
                </section>

                <section className="adminPanel">
                    <header className="adminPanel__header"><div><h2>Entrada manual</h2><p>Escribe el folio o pega el token del QR.</p></div></header>
                    <form onSubmit={(event) => { event.preventDefault(); if (manual.trim()) void processCode(manual.trim(), "MANUAL"); }}><input className="adminInput" value={manual} onChange={(event) => setManual(event.target.value)} placeholder="PX26-… o token" /><button className="adminButton" style={{ width: "100%", marginTop: 9 }} disabled={!openSession || !manual.trim() || processingRef.current}><HiCheckCircle /> Registrar</button></form>
                </section>

                {feedback && <section className={`scanResult scanResult--${feedback.kind}`} aria-live="assertive">{feedback.kind === "success" ? <HiCheckCircle /> : feedback.kind === "warning" ? <HiExclamation /> : <HiXCircle />}<h3>{feedback.title}</h3><p>{feedback.message}</p><button className="adminButton adminButton--ghost adminButton--small" style={{ marginTop: 11 }} onClick={() => setFeedback(null)}><HiRefresh /> Siguiente</button></section>}
            </aside>
        </div>
    );
}