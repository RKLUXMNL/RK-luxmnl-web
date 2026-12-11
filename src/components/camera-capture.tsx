"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCcw, Square, Video, X } from "lucide-react";

type Mode = "photo" | "video";
type Captured = { file: File; preview: string; kind: "image" | "video" };

export function CameraCapture({
  onCapture,
  onClose,
  video = true,
}: {
  onCapture: (file: File) => void;
  onClose: () => void;
  video?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const previewUrl = useRef("");
  const [mode, setMode] = useState<Mode>("photo");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [captured, setCaptured] = useState<Captured | null>(null);
  const [devices, setDevices] = useState(0);
  const [restart, setRestart] = useState(0);

  function stopStream() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  useEffect(() => {
    let cancelled = false;
    async function start() {
      stopStream();
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not supported in this browser. Use gallery upload instead.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: mode === "video",
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        const cams = (await navigator.mediaDevices.enumerateDevices?.())?.filter((d) => d.kind === "videoinput").length || 0;
        if (cancelled) return;
        setDevices(cams);
        setError("");
        setReady(true);
      } catch (e) {
        if (cancelled) return;
        const name = (e as DOMException).name;
        setError(
          name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access or use gallery upload."
            : name === "NotFoundError"
              ? "No camera was found on this device. Use gallery upload instead."
              : "Camera could not be started. Use gallery upload instead.",
        );
      }
    }
    void start();
    return () => {
      cancelled = true;
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try { recorderRef.current.stop(); } catch {}
      }
      stopStream();
      setReady(false);
    };
  }, [facingMode, mode, restart]);

  function clearCaptured() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = "";
    setCaptured(null);
  }

  function takePhoto() {
    const el = videoRef.current;
    if (!el) return;
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth || 1280;
    canvas.height = el.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      clearCaptured();
      const file = new File([blob], `camera-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
      const url = URL.createObjectURL(file);
      previewUrl.current = url;
      setCaptured({ file, preview: url, kind: "image" });
    }, "image/jpeg", 0.92);
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      setError("Video recording is not supported in this browser. Use gallery upload instead.");
      return;
    }
    chunksRef.current = [];
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    try {
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        const ext = (recorder.mimeType || "").includes("mp4") ? "mp4" : "webm";
        const file = new File([blob], `camera-video-${Date.now()}.${ext}`, { type: blob.type || "video/webm" });
        clearCaptured();
        const url = URL.createObjectURL(file);
        previewUrl.current = url;
        setCaptured({ file, preview: url, kind: "video" });
        setRecording(false);
      };
      recorder.start();
      setRecording(true);
      setError("");
    } catch {
      setError("Video recording could not start. Use gallery upload instead.");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
  }

  function useCaptured() {
    if (!captured) return;
    onCapture(captured.file);
    stopStream();
    onClose();
  }

  return (
    <div className="camera-capture">
      <div className="camera-capture-head">
        <strong>Camera</strong>
        <button type="button" className="text-link" aria-label="Close camera" onClick={() => { stopStream(); onClose(); }}>
          <X size={16} /> Close
        </button>
      </div>
      <div className="camera-mode-row">
        <button type="button" className={"btn outline" + (mode === "photo" ? " selected" : "")} onClick={() => { if (!recording) { clearCaptured(); setMode("photo"); } }}>
          <Camera size={15} /> Photo
        </button>
        {video && (
          <button type="button" className={"btn outline" + (mode === "video" ? " selected" : "")} onClick={() => { if (!recording) { clearCaptured(); setMode("video"); } }}>
            <Video size={15} /> Video
          </button>
        )}
        {devices > 1 && (
          <button type="button" className="btn outline" disabled={recording} onClick={() => setFacingMode((m) => (m === "user" ? "environment" : "user"))}>
            <RefreshCcw size={15} /> Switch camera
          </button>
        )}
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {!captured && (
        <div className="camera-preview">
          <video ref={videoRef} autoPlay playsInline muted className="camera-live" />
          {!ready && !error && <p className="small">Requesting camera access…</p>}
        </div>
      )}
      {captured && (
        <div className="camera-preview">
          {captured.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={captured.preview} alt="Captured preview" className="camera-live" />
          ) : (
            <video src={captured.preview} controls playsInline className="camera-live" />
          )}
        </div>
      )}
      <div className="button-row">
        {!captured && mode === "photo" && (
          <button type="button" className="btn" disabled={!ready} onClick={takePhoto}>
            <Camera size={16} /> Take photo
          </button>
        )}
        {!captured && mode === "video" && !recording && (
          <button type="button" className="btn" disabled={!ready} onClick={startRecording}>
            <Video size={16} /> Start recording
          </button>
        )}
        {!captured && mode === "video" && recording && (
          <button type="button" className="btn" onClick={stopRecording}>
            <Square size={16} /> Stop recording
          </button>
        )}
        {captured && (
          <>
            <button type="button" className="btn" onClick={useCaptured}>Use {captured.kind === "image" ? "photo" : "video"}</button>
            <button type="button" className="btn outline" onClick={() => { clearCaptured(); setReady(false); setRestart((n) => n + 1); }}>
              <RefreshCcw size={16} /> Retake
            </button>
          </>
        )}
      </div>
      <p className="small">Camera access is requested only when you open this tool. Use gallery upload if your device or browser does not support camera capture.</p>
    </div>
  );
}
