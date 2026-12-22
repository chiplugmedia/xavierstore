import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, CheckCircle2, X, AlertCircle, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { compressImage } from '../../utils/image';

interface BiometricFaceCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (base64Image: string) => void;
}

export const BiometricFaceCaptureModal: React.FC<BiometricFaceCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);

  // Stop camera stream safely
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (_) {}
      });
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Start camera stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCapturedImage(null);
    setCountdown(null);

    // Stop existing stream if any
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported by your current browser. Please upload a photo from your files.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 1280 },
        },
        audio: false,
      };

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err: any) {
        // Fallback for devices that don't support resolution constraints
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err: any) {
      console.error('Camera stream error:', err);
      let errorText = 'Unable to access your camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorText = 'Camera permission was denied. Please allow camera permissions in your browser or device settings, then try again.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorText = 'No front-facing camera found on this device. Please upload a selfie photo instead.';
      }
      setCameraError(errorText);
    }
  }, [stopCamera]);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setCapturedImage(null);
      setCameraError(null);
      setCountdown(null);
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  // Capture image frame from video feed
  const takeSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const width = video.videoWidth || 720;
    const height = video.videoHeight || 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Flip horizontally so the captured selfie is true to the user's mirror view
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);

    // Flash trigger
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImage(dataUrl);

    // Pause video playback
    try {
      video.pause();
    } catch (_) {}
  };

  // 3-second countdown capture
  const handleInitiateCapture = () => {
    if (countdown !== null) return;
    setCountdown(3);

    let count = 3;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        clearInterval(interval);
        setCountdown(null);
        takeSnapshot();
      }
    }, 900);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    if (videoRef.current && streamRef.current) {
      videoRef.current.play().catch(() => {});
      setCameraActive(true);
    } else {
      startCamera();
    }
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
      stopCamera();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-zinc-950/30 dark:bg-white/10 border border-zinc-950/50 dark:border-white/30 text-zinc-500 dark:text-zinc-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-zinc-500 dark:text-zinc-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                Biometric Face Capture
                <Sparkles className="w-4 h-4 text-amber-400" />
              </h3>
              <p className="text-xs text-zinc-400">Position your face within the biometric oval frame</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-zinc-800/80 text-zinc-400 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera / Capture Body */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[380px] sm:min-h-[440px]">
          {/* Flash Effect */}
          {isFlashing && (
            <div className="absolute inset-0 bg-white z-40 transition-opacity duration-150 pointer-events-none" />
          )}

          {/* Camera Error Message */}
          {cameraError ? (
            <div className="p-6 text-center max-w-sm space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-white">Camera Access Error</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">{cameraError}</p>
              <div className="flex flex-wrap gap-2.5 justify-center pt-2">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-3.5 py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Camera
                </button>
                <label className="px-3.5 py-2 rounded-xl dx-accent text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all">
                  <Camera className="w-3.5 h-3.5" />
                  Take Photo / Pick File
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const compressed = await compressImage(file, 1200, 0.85);
                        onCapture(compressed);
                        stopCamera();
                        onClose();
                      } catch (err) {
                        console.error('File capture error:', err);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ) : (
            <>
              {/* Live Video Feed */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${
                  capturedImage ? 'hidden' : 'block'
                }`}
              />

              {/* Captured Image Preview */}
              {capturedImage && (
                <img
                  src={capturedImage}
                  alt="Captured Selfie"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* BIOMETRIC OVAL FACE FRAME OVERLAY */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                {/* Dark Vignette Mask with Center Oval Cutout */}
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    width: '260px',
                    height: '340px',
                    borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
                    boxShadow: '0 0 0 9999px rgba(10, 15, 30, 0.72)',
                  }}
                >
                  {/* Glowing Border Guide around Oval */}
                  <div
                    className={`absolute inset-0 rounded-[inherit] border-2 transition-colors duration-300 ${
                      capturedImage
                        ? 'border-emerald-400 shadow-[0_0_25px_rgba(52,211,153,0.6)]'
                        : countdown !== null
                        ? 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.6)] animate-pulse'
                        : 'border-zinc-500/80 dark:border-white/48 shadow-[0_0_20px_rgba(59,130,246,0.4)]'
                    }`}
                  />

                  {/* Corner Target Brackets for Biometric Precision */}
                  <div className="absolute -top-3 -left-3 w-6 h-6 border-t-2 border-l-2 border-zinc-500 dark:border-white/40" />
                  <div className="absolute -top-3 -right-3 w-6 h-6 border-t-2 border-r-2 border-zinc-500 dark:border-white/40" />
                  <div className="absolute -bottom-3 -left-3 w-6 h-6 border-b-2 border-l-2 border-zinc-500 dark:border-white/40" />
                  <div className="absolute -bottom-3 -right-3 w-6 h-6 border-b-2 border-r-2 border-zinc-500 dark:border-white/40" />

                  {/* Face Contour Silhouette Outline (Faint Guide) */}
                  {!capturedImage && (
                    <svg
                      viewBox="0 0 200 260"
                      className="w-44 h-56 text-zinc-500/30 dark:text-white/30 opacity-60 pointer-events-none"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    >
                      {/* Head contour */}
                      <path d="M 40,90 C 40,40 160,40 160,90 C 160,150 145,210 100,230 C 55,210 40,150 40,90 Z" />
                      {/* Eye level markers */}
                      <line x1="60" y1="95" x2="85" y2="95" strokeWidth="2" strokeDasharray="0" />
                      <line x1="115" y1="95" x2="140" y2="95" strokeWidth="2" strokeDasharray="0" />
                      {/* Nose marker */}
                      <path d="M 100,115 L 95,135 L 105,135" strokeWidth="1.5" strokeDasharray="0" />
                      {/* Mouth guide */}
                      <line x1="85" y1="165" x2="115" y2="165" strokeWidth="2" strokeDasharray="0" />
                    </svg>
                  )}

                  {/* Animated Laser Scanning Beam (when active and not captured) */}
                  {!capturedImage && (
                    <div
                      className="absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-zinc-500 dark:via-zinc-300 to-transparent shadow-[0_0_12px_rgba(212,212,216,0.9)] animate-scan"
                      style={{
                        animation: 'scanLine 2.5s ease-in-out infinite alternate',
                      }}
                    />
                  )}

                  {/* Countdown Numbers */}
                  {countdown !== null && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-[inherit]">
                      <span className="text-6xl font-black text-amber-400 animate-ping">
                        {countdown}
                      </span>
                    </div>
                  )}

                  {/* Captured Success Overlay Icon */}
                  {capturedImage && (
                    <div className="absolute bottom-4 px-3 py-1 rounded-full bg-emerald-500/90 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-lg">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Face Captured
                    </div>
                  )}
                </div>
              </div>

              {/* Instruction Banner at Top of Viewport */}
              <div className="absolute top-4 inset-x-4 flex justify-center pointer-events-none">
                <div className="px-4 py-1.5 rounded-full bg-zinc-900/85 border border-zinc-700/60 shadow-lg text-center">
                  <p className="text-xs font-medium text-zinc-200">
                    {capturedImage
                      ? 'Ensure your face is clear, well-lit, and in focus'
                      : countdown !== null
                      ? 'Hold still and look directly at camera...'
                      : 'Fit your face inside the oval frame'}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Action Controls Footer */}
        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950/80 shrink-0">
          {!cameraError && (
            <div className="flex items-center justify-center gap-4">
              {capturedImage ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="flex-1 py-3 px-4 rounded-xl bg-zinc-800 text-zinc-200 font-semibold text-xs transition-all flex items-center justify-center gap-2 border border-zinc-700"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retake Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Use This Selfie
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleInitiateCapture}
                    disabled={!cameraActive || countdown !== null}
                    className="w-full py-3.5 rounded-2xl dx-btn-glow font-bold text-sm transition-all shadow-lg shadow-zinc-950/40 dark:shadow-white/14 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Camera className="w-5 h-5" />
                    {countdown !== null ? `Capturing in ${countdown}...` : 'Capture Biometric Selfie'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Tips under controls */}
          <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-zinc-400">
            <span>• No sunglasses or hats</span>
            <span>• Good natural lighting</span>
            <span>• Face camera straight</span>
          </div>
        </div>
      </div>

      {/* Embedded Scanline Animation CSS */}
      <style>{`
        @keyframes scanLine {
          0% {
            top: 15%;
            opacity: 0.2;
          }
          50% {
            opacity: 0.9;
          }
          100% {
            top: 85%;
            opacity: 0.2;
          }
        }
      `}</style>
    </div>
  );
};
