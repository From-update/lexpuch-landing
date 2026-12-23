import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, ShieldCheck, Sparkles, VideoOff } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope } from '../types';

export interface FaceQualitySnapshot {
  faceCount: number;
  detectionConfidence: number;
  faceWidthPx: number;
  faceHeightPx: number;
  blurVariance: number;
  brightness: number;
  frontalSymmetryScore: number;
  passed: boolean;
  issues: string[];
  provider: string;
  bboxX?: number | null;
  bboxY?: number | null;
  bboxW?: number | null;
  bboxH?: number | null;
}

interface Props {
  targetDetectionPct: number;
  capturedFrames: string[];
  previewUrl: string;
  onFramesCaptured: (framesB64: string[], previewUrl: string) => void;
  verifyEmployeeId?: string;
}

const ISSUE_HINTS: Record<string, string> = {
  NO_FACE_DETECTED: 'Center one face inside the purple oval.',
  MULTIPLE_FACES_DETECTED: 'Multiple faces detected. Keep only one person in frame.',
  LOW_DETECTION_CONFIDENCE: 'Adjust lighting and face the camera directly.',
  FACE_TOO_SMALL: 'Move closer to the camera.',
  IMAGE_TOO_BLURRY: 'Hold steady — camera image is blurry.',
  IMAGE_TOO_DARK: 'Lighting is too dark. Face a light source.',
  IMAGE_OVEREXPOSED: 'Too bright / glare detected. Reduce backlight.',
  LOW_CONTRAST: 'Low contrast. Improve even front lighting.',
  EXTREME_HEAD_POSE: 'Look straight ahead at the camera.',
};

function describeQuality(q: FaceQualitySnapshot | null): { text: string; tone: 'good' | 'warn' | 'bad' } {
  if (!q) return { text: 'Scanning camera for face...', tone: 'warn' };
  if (q.passed) {
    return {
      text: `Accurate Face Detected · ${Math.round(q.detectionConfidence * 100)}% · Sharp & Ready`,
      tone: 'good',
    };
  }
  const firstIssue = q.issues[0];
  const hint = (firstIssue && ISSUE_HINTS[firstIssue]) || 'Position face clearly inside the oval.';
  return {
    text: `${hint}${q.detectionConfidence > 0 ? ` (${Math.round(q.detectionConfidence * 100)}%)` : ''}`,
    tone: q.faceCount > 1 ? 'bad' : 'warn',
  };
}

export function LiveFaceScanner({
  targetDetectionPct,
  capturedFrames,
  previewUrl,
  onFramesCaptured,
  verifyEmployeeId,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [quality, setQuality] = useState<FaceQualitySnapshot | null>(null);
  const [busyStep, setBusyStep] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{ matched: boolean; text: string } | null>(null);
  const checkingRef = useRef(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live webcam API is unavailable in this browser context. Use HTTPS or localhost, or switch to Upload Photo.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      // Request continuous camera focus & auto-exposure on supported webcams so foreground face stays sharp
      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack && typeof videoTrack.applyConstraints === 'function') {
        void videoTrack
          .applyConstraints({
            advanced: [{ focusMode: 'continuous', exposureMode: 'continuous', whiteBalanceMode: 'continuous' } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera permission/device error: ${err.message}`
          : 'Unable to open webcam. Allow browser camera permission or use Upload Photo.'
      );
    }
  };

  useEffect(() => {
    void startCamera();
    return () => stopCamera();
  }, []);

  const grabFrame = (): { dataUrl: string; base64: string } | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return null;
    }
    const maxEdge = 640;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const commaIdx = dataUrl.indexOf(',');
    return { dataUrl, base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl };
  };

  // Real-time YuNet face detection & sharpness check while positioning
  useEffect(() => {
    if (!cameraReady || capturedFrames.length > 0 || busyStep) return;
    let active = true;
    const poll = async () => {
      if (!active || checkingRef.current) return;
      const snap = grabFrame();
      if (!snap) return;
      checkingRef.current = true;
      try {
        const res = await api.post<ApiEnvelope<FaceQualitySnapshot>>('/face/quality', {
          framesB64: [snap.base64],
        });
        if (active) setQuality(res.data.data);
      } catch {
        // Non-blocking quality polling
      } finally {
        checkingRef.current = false;
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1300);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [cameraReady, capturedFrames.length, busyStep]);

  const captureThreeFrames = async (): Promise<{ frames: string[]; preview: string }> => {
    const frames: string[] = [];
    let firstPreview = '';
    const prompts = [
      'Step 1/3: Hold steady looking straight...',
      'Step 2/3: Blink naturally...',
      'Step 3/3: Slight head movement...',
    ];
    for (let i = 0; i < 3; i++) {
      setBusyStep(prompts[i]);
      const snap = grabFrame();
      if (snap) {
        frames.push(snap.base64);
        if (!firstPreview) firstPreview = snap.dataUrl;
      }
      await new Promise((r) => setTimeout(r, 380));
    }
    setBusyStep('');
    return { frames, preview: firstPreview };
  };

  const handleScanEnroll = async () => {
    setVerifyFeedback(null);
    const { frames, preview } = await captureThreeFrames();
    if (frames.length < 3) {
      setCameraError('Could not capture 3 frames cleanly from webcam. Retry or check camera permissions.');
      return;
    }
    onFramesCaptured(frames, preview);
  };

  const handleTestVerify = async () => {
    if (!verifyEmployeeId) return;
    setVerifyFeedback(null);
    setVerifying(true);
    try {
      const { frames } = await captureThreeFrames();
      if (frames.length < 3) {
        setVerifyFeedback({ matched: false, text: 'Unable to capture 3 live probe frames.' });
        return;
      }
      setBusyStep('Verifying against enrolled template...');
      const res = await api.post<
        ApiEnvelope<{ decision: string; matched: boolean; confidence: number; livenessPassed: boolean; message: string }>
      >(`/employees/${verifyEmployeeId}/face-verify`, {
        probeFramesB64: frames,
        challengeType: 'HEAD_MOTION_OR_BLINK',
      });
      const v = res.data.data;
      setVerifyFeedback({
        matched: v.matched,
        text: `${v.decision}: ${v.message} (Match: ${Math.round((v.confidence || 0) * 100)}%, Liveness: ${v.livenessPassed ? 'Passed' : 'Not Verified'})`,
      });
    } catch (err) {
      setVerifyFeedback({ matched: false, text: extractErrorMessage(err) });
    } finally {
      setBusyStep('');
      setVerifying(false);
    }
  };

  const qStatus = describeQuality(quality);

  if (capturedFrames.length > 0 && previewUrl) {
    return (
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src={previewUrl}
              alt="Live captured face"
              className="h-16 w-16 rounded-2xl border-2 border-emerald-500 object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{capturedFrames.length} Live Camera Frames Captured</span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Multi-frame liveness & SFace biometric template will be enrolled when you click Save Employee.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onFramesCaptured([], '')}
            className="lex-btn-secondary shrink-0 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Re-Scan Live Face
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <canvas ref={canvasRef} className="hidden" />

      {cameraError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-500/30 dark:bg-rose-950/20">
          <VideoOff className="h-7 w-7 text-rose-500" />
          <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">{cameraError}</p>
          <button type="button" onClick={() => void startCamera()} className="lex-btn-secondary mt-3 py-1.5 text-xs">
            Retry Webcam
          </button>
        </div>
      ) : (
        <div className="relative mx-auto aspect-[4/3] w-full max-w-sm overflow-hidden rounded-2xl bg-[#17151D]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
          {/* Live Foreground Person Focus Bounding Reticle (mirrored to match front webcam view) */}
          {quality?.bboxW && quality?.bboxH && quality.bboxX != null && quality.bboxY != null && (
            <div
              style={{
                left: `${Math.max(0, Math.min(100, (1 - (quality.bboxX + quality.bboxW)) * 100))}%`,
                top: `${Math.max(0, Math.min(100, quality.bboxY * 100))}%`,
                width: `${Math.max(5, Math.min(100, quality.bboxW * 100))}%`,
                height: `${Math.max(5, Math.min(100, quality.bboxH * 100))}%`,
              }}
              className={`pointer-events-none absolute rounded-2xl border-2 transition-all duration-200 ${
                quality.passed ? 'border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.55)]' : 'border-amber-400'
              }`}
            >
              <span
                className={`absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                  quality.passed ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                Focused {Math.round(quality.detectionConfidence * 100)}%
              </span>
            </div>
          )}
          {/* Mobile-parity dashed oval guide */}
          <div
            className={`pointer-events-none absolute inset-x-[24%] inset-y-[12%] rounded-[999px] border-[3px] border-dashed transition-colors ${
              quality?.passed
                ? 'border-emerald-400 shadow-[0_0_0_9999px_rgba(23,21,29,0.28)]'
                : qStatus.tone === 'bad'
                  ? 'border-rose-400 shadow-[0_0_0_9999px_rgba(23,21,29,0.35)]'
                  : 'border-[#D946EF] shadow-[0_0_0_9999px_rgba(23,21,29,0.32)]'
            }`}
          />
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-xl bg-[#17151D]/85 px-3 py-2 text-[11px] font-medium text-white backdrop-blur">
            <span className="flex items-center gap-1.5">
              <Sparkles
                className={`h-3.5 w-3.5 shrink-0 ${
                  quality?.passed ? 'text-emerald-400' : qStatus.tone === 'bad' ? 'text-rose-400' : 'text-[#D946EF]'
                }`}
              />
              <span>{busyStep || qStatus.text}</span>
            </span>
            <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">Target {targetDetectionPct}%</span>
          </div>
        </div>
      )}

      {verifyFeedback && (
        <div
          className={`rounded-xl px-3 py-2 text-xs font-medium ${
            verifyFeedback.matched
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {verifyFeedback.text}
        </div>
      )}

      {!cameraError && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={!cameraReady || Boolean(busyStep) || verifying}
            onClick={() => void handleScanEnroll()}
            className="lex-btn-primary py-2 text-xs"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{busyStep ? busyStep : 'Capture 3 Frames & Enroll'}</span>
          </button>
          {verifyEmployeeId && (
            <button
              type="button"
              disabled={!cameraReady || Boolean(busyStep) || verifying}
              onClick={() => void handleTestVerify()}
              className="lex-btn-secondary py-2 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#AB2CB3]" />
              <span>{verifying ? 'Verifying...' : 'Verify Live Face'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
