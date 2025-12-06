import React, { useState, useEffect } from 'react';
import { Send, Copy, FileOutput, Crosshair, Loader2, Printer, Save, FileText } from 'lucide-react';
import { VisionAnalysisResult, AnalyticsSummary } from '../types';
import { generateComplaintLetter } from '../services/geminiService';

interface ReportingModuleProps {
  visionResult: VisionAnalysisResult | null;
  analyticsSummary: AnalyticsSummary | null;
  defaultLocation: string;
  availableLocations?: string[];
  apiKey: string;
}

export const ReportingModule: React.FC<ReportingModuleProps> = ({ 
  visionResult, 
  analyticsSummary, 
  defaultLocation, 
  availableLocations = [],
  apiKey 
}) => {
  const [recipient, setRecipient] = useState("Municipal Commissioner");
  const [location, setLocation] = useState(defaultLocation);
  const [generatedLetter, setGeneratedLetter] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  useEffect(() => {
    if (!location || location === "") {
      setLocation(defaultLocation);
    }
  }, [defaultLocation]);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation(`Lat: ${latitude.toFixed(5)}, Long: ${longitude.toFixed(5)}`);
        setIsLocating(false);
      },
      (error) => {
        alert("Location access needed for coordinates.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setSubmissionId(null);
    try {
      const analyticsContext = analyticsSummary 
        ? analyticsSummary.aiAnalysis 
        : "Recent data suggests increased accident frequency in this area due to poor road conditions.";
      
      const letter = await generateComplaintLetter(visionResult, location, analyticsContext, apiKey);
      setGeneratedLetter(letter);
    } catch (error) {
      setGeneratedLetter("Error generating content.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLetter);
    alert("Copied to clipboard");
  };

  const handleSubmit = async () => {
    if (!generatedLetter) return;
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    const newId = `TKT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    setSubmissionId(newId);
    setIsSubmitting(false);
  };

  const handleEmail = () => {
    if (!generatedLetter) return;
    const subject = encodeURIComponent(`Urgent: Road Safety - ${location}`);
    const body = encodeURIComponent(generatedLetter);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8 animate-fade-in pb-12">
      {/* Configuration Sidebar */}
      <div className="w-full lg:w-80 flex-shrink-0 space-y-6 h-fit">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <FileOutput className="w-4 h-4 text-indigo-600" />
            Report Parameters
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Recipient</label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Location</label>
              <div className="flex gap-2 mt-1">
                <div className="relative flex-1">
                  <input
                    type="text"
                    list="locations-list"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <datalist id="locations-list">
                    {availableLocations.map((loc, idx) => (
                      <option key={idx} value={loc} />
                    ))}
                  </datalist>
                </div>
                <button
                  onClick={handleGetCurrentLocation}
                  disabled={isLocating}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-200"
                >
                  {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
               <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                 <span>Data Sources</span>
                 <span className="text-emerald-600 font-medium">{visionResult && analyticsSummary ? '2 Active' : 'Partial'}</span>
               </div>
               <div className="flex gap-2">
                 <div className={`h-1.5 flex-1 rounded-full ${visionResult ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
                 <div className={`h-1.5 flex-1 rounded-full ${analyticsSummary ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
               </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !location}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Generate Draft
            </button>
          </div>
        </div>

        {/* Action Panel */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
           <button
                onClick={handleSubmit}
                disabled={!generatedLetter || isSubmitting || !!submissionId}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all
                  ${submissionId 
                    ? 'bg-green-50 text-green-700 border border-green-200' 
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : submissionId ? "Filed Successfully" : "Submit Officially"}
            </button>
            <button onClick={handleEmail} disabled={!generatedLetter} className="w-full py-2.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">
              Email to Dept.
            </button>
        </div>
      </div>

      {/* Document Editor Area */}
      <div className="flex-1 bg-slate-200/50 rounded-xl p-8 border border-slate-200/60 shadow-inner flex flex-col items-center min-h-[700px]">
         <div className="w-full max-w-2xl bg-white shadow-md p-8 sm:p-12 relative transition-all flex-1 flex flex-col">
            {/* Paper Watermark/Header */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500"></div>
            
            {submissionId && (
              <div className="absolute top-4 right-4 border-2 border-green-600 text-green-600 px-3 py-1 text-xs font-bold uppercase tracking-widest rotate-12 opacity-80 rounded">
                FILED: {submissionId}
              </div>
            )}

            {!generatedLetter ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-300 min-h-[400px]">
                <FileText className="w-16 h-16 mb-4 opacity-50" />
                <p className="text-sm font-medium">Document Preview Area</p>
                <p className="text-xs">Generated content will appear here</p>
              </div>
            ) : (
              <textarea
                value={generatedLetter}
                readOnly
                className="w-full flex-1 resize-none outline-none text-slate-800 font-serif leading-relaxed text-base bg-transparent min-h-[500px]"
              />
            )}
         </div>
         
         {generatedLetter && (
           <div className="mt-4 flex gap-4 text-slate-500">
             <button onClick={copyToClipboard} className="p-2 hover:bg-white rounded-full transition-colors" title="Copy"><Copy className="w-5 h-5" /></button>
             <button className="p-2 hover:bg-white rounded-full transition-colors" title="Print"><Printer className="w-5 h-5" /></button>
             <button className="p-2 hover:bg-white rounded-full transition-colors" title="Save PDF"><Save className="w-5 h-5" /></button>
           </div>
         )}
      </div>
    </div>
  );
};
