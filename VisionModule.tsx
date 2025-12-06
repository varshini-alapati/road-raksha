import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, AlertTriangle, CheckCircle, Loader2, Scan, Activity, Info, ArrowRight, X, Aperture } from 'lucide-react';
import { VisionAnalysisResult, HazardSeverity } from '../types';
import { analyzeRoadImage, fileToGenerativePart } from '../services/geminiService';

interface VisionModuleProps {
  onAnalysisComplete: (result: VisionAnalysisResult) => void;
  onNext: () => void;
  apiKey: string;
}

const VisionModule: React.FC<VisionModuleProps> = ({ onAnalysisComplete, onNext, apiKey }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<VisionAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Camera State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Prefer back camera on mobile
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraOpen(true);
      setResult(null); // Clear previous results
      setImagePreview(null);
    } catch (err) {
      console.error("Camera Error:", err);
      setError("Unable to access camera. Please ensure permissions are granted.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        // Draw video frame to canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to blob/file
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "captured_image.jpg", { type: "image/jpeg" });
            
            // Set preview
            const previewUrl = URL.createObjectURL(blob);
            setImagePreview(previewUrl);
            
            // Stop camera and analyze
            stopCamera();
            handleAnalyze(file);
          }
        }, 'image/jpeg');
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
    setResult(null);
    setError(null);
    handleAnalyze(file);
  };

  const handleAnalyze = async (file: File) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const base64Data = await fileToGenerativePart(file);
      const analysis = await analyzeRoadImage(base64Data, apiKey);
      setResult(analysis);
      onAnalysisComplete(analysis);
    } catch (err) {
      setError("Analysis engine failed. Please retry.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSeverityStyle = (severity: HazardSeverity) => {
    switch (severity) {
      case HazardSeverity.LOW: return { color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' };
      case HazardSeverity.MEDIUM: return { color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' };
      case HazardSeverity.HIGH: return { color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' };
      case HazardSeverity.CRITICAL: return { color: 'text-red-800', bg: 'bg-red-100', border: 'border-red-300' };
      default: return { color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200' };
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in pb-12">
      {/* Upload/Camera Column */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 px-4 py-3 flex items-center justify-between">
            <h3 className="text-white font-medium text-sm flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-400" />
              Source Feed
            </h3>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">LIVE</span>
          </div>
          
          <div className="p-4">
            <div className={`relative h-80 rounded-lg overflow-hidden group bg-slate-50
              ${!isCameraOpen && !imagePreview ? 'border-2 border-dashed border-slate-300 hover:border-indigo-400' : 'border border-slate-200'}`}
            >
              {/* Camera View */}
              {isCameraOpen ? (
                <div className="relative h-full w-full bg-black">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="h-full w-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Camera Overlay UI */}
                  <div className="absolute inset-0 pointer-events-none border-[3px] border-emerald-500/30 m-4 rounded-lg">
                     <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500"></div>
                     <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500"></div>
                     <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500"></div>
                     <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500"></div>
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/50 text-xs font-mono tracking-widest">
                       REC
                     </div>
                  </div>

                  {/* Camera Controls */}
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 z-10">
                    <button 
                      onClick={stopCamera}
                      className="p-3 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all"
                    >
                      <X className="w-6 h-6" />
                    </button>
                    <button 
                      onClick={capturePhoto}
                      className="p-4 bg-white rounded-full text-indigo-600 shadow-lg hover:scale-105 active:scale-95 transition-all border-4 border-indigo-500/30"
                    >
                      <div className="w-6 h-6 bg-indigo-600 rounded-full"></div>
                    </button>
                  </div>
                </div>
              ) : imagePreview ? (
                // Image Preview
                <>
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center">
                      <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                      <p className="text-white font-mono text-sm tracking-widest animate-pulse">SCANNING...</p>
                    </div>
                  )}
                  {!isAnalyzing && (
                     <button 
                       onClick={() => { setImagePreview(null); setResult(null); }}
                       className="absolute top-2 right-2 p-2 bg-white/80 rounded-full hover:bg-white text-slate-700 shadow-sm"
                     >
                       <X className="w-4 h-4" />
                     </button>
                  )}
                </>
              ) : (
                // Upload / Start Camera UI
                <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6">
                   <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
                      {/* Upload Button */}
                      <button 
                         onClick={() => fileInputRef.current?.click()}
                         className="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-xl hover:border-indigo-400 hover:shadow-md transition-all group/btn"
                      >
                         <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover/btn:bg-indigo-50 group-hover/btn:text-indigo-600 transition-colors">
                           <Upload className="w-5 h-5" />
                         </div>
                         <span className="text-xs font-semibold text-slate-600">Upload File</span>
                      </button>

                      {/* Camera Button */}
                      <button 
                         onClick={startCamera}
                         className="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-xl hover:border-indigo-400 hover:shadow-md transition-all group/btn"
                      >
                         <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover/btn:bg-indigo-50 group-hover/btn:text-indigo-600 transition-colors">
                           <Camera className="w-5 h-5" />
                         </div>
                         <span className="text-xs font-semibold text-slate-600">Use Camera</span>
                      </button>
                   </div>
                   <p className="text-[10px] text-slate-400 mt-4 text-center">
                     Supports: JPG, PNG, Surveillance Feeds
                   </p>
                </div>
              )}
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </div>
            {error && (
              <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-xs text-red-600">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results Column */}
      <div className="lg:col-span-7">
        {!result ? (
          <div className="h-full bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center p-12 text-center opacity-60">
             <Scan className="w-16 h-16 text-slate-300 mb-4" />
             <h3 className="text-lg font-semibold text-slate-800">Awaiting Input</h3>
             <p className="text-slate-500 text-sm max-w-xs mx-auto mt-2">Capture or upload an image to initiate the neural detection engine.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-lg font-bold text-slate-800">Detection Report</h2>
                </div>
                <p className="text-slate-500 text-sm">Analysis ID: #{Math.floor(Math.random()*100000)}</p>
              </div>
              <div className={`px-4 py-2 rounded-lg border flex flex-col items-center ${getSeverityStyle(result.severity).bg} ${getSeverityStyle(result.severity).border}`}>
                <span className={`text-[10px] uppercase font-bold tracking-widest ${getSeverityStyle(result.severity).color}`}>Risk Level</span>
                <span className={`text-xl font-bold ${getSeverityStyle(result.severity).color}`}>{result.severity}</span>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Primary Defect</p>
                <p className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  {result.hazardType}
                </p>
                <div className="mt-4 pt-4 border-t border-slate-100">
                   <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Confidence</p>
                   <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                     <div className="h-full bg-indigo-500" style={{ width: `${result.confidence * 100}%` }}></div>
                   </div>
                   <p className="text-right text-xs text-indigo-600 font-medium mt-1">{(result.confidence * 100).toFixed(1)}% Match</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Action Item</p>
                <p className="text-sm text-slate-700 leading-relaxed mb-3">
                  {result.description}
                </p>
              </div>
            </div>

            {/* Recommendation Box */}
            <div className="bg-slate-800 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-indigo-500/20 rounded-lg shrink-0">
                  <CheckCircle className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-indigo-100 text-sm mb-1">System Recommendation</h4>
                  <p className="text-slate-300 text-sm leading-relaxed border-l-2 border-indigo-500/30 pl-3">
                    {result.recommendation}
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation to Next Module */}
            <div className="flex justify-end pt-4">
              <button 
                onClick={onNext}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                Proceed to Data Insights
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisionModule;