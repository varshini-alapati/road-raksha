import React, { useState, useEffect } from 'react';
import { Eye, BarChart2, PenTool, LayoutDashboard, ChevronRight, Menu, Bell } from 'lucide-react';
import VisionModule from './components/VisionModule';
import { AnalyticsModule } from './components/AnalyticsModule';
import { ReportingModule } from './components/ReportingModule';
import { VisionAnalysisResult, AnalyticsSummary } from './types';

type Tab = 'vision' | 'analytics' | 'reporting';

// Hardcoded API key
const API_KEY = 'AIzaSyCmAlFc8k1979OHX_FvIVvKDiUcPveDXFU';

// APP LOGO CONFIGURATION
// Using a colorful AI/Safety Shield icon that represents visual intelligence and protection
const LOGO_URL = "https://cdn-icons-png.flaticon.com/512/9623/9623631.png";
const FALLBACK_LOGO_URL = "https://cdn-icons-png.flaticon.com/512/2452/2452226.png";

// Custom Logo Component
const Logo: React.FC<{ className?: string }> = ({ className = "w-8 h-8" }) => (
  <img 
    src={LOGO_URL}
    onError={(e) => {
      // Fallback to default if URL fails
      const target = e.target as HTMLImageElement;
      target.onerror = null; 
      target.src = FALLBACK_LOGO_URL;
    }}
    alt="Road Raksha Logo" 
    className={`${className} object-contain drop-shadow-lg rounded-full bg-white/10`} 
  />
);

// Splash Screen Component
const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(onComplete, 500); // Wait a bit after 100% before closing
          return 100;
        }
        return prev + 2;
      });
    }, 30);
    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center text-white">
      <div className="mb-8 animate-scale-in relative">
        <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 rounded-full"></div>
        <Logo className="w-40 h-40 relative z-10" />
      </div>
      <h1 className="text-4xl font-black tracking-tight mb-2 font-sans bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
        ROAD RAKSHAK
      </h1>
      <p className="text-indigo-400 text-sm font-bold tracking-[0.3em] uppercase mb-12">
        Command Center v2.0
      </p>
      
      <div className="w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden relative border border-slate-700">
        <div 
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 shadow-[0_0_15px_rgba(99,102,241,0.8)] transition-all duration-75 ease-out"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      <div className="mt-4 font-mono text-xs text-slate-500 flex items-center gap-2">
        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
        INITIALIZING NEURAL ENGINE... {progress}%
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('vision');
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  
  // Shared State
  const [visionResult, setVisionResult] = useState<VisionAnalysisResult | null>(null);
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);

  const MenuButton = ({ id, label, icon: Icon, description }: any) => (
    <button
      onClick={() => setActiveTab(id as Tab)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative
        ${activeTab === id 
          ? 'bg-slate-800 text-white shadow-lg shadow-slate-900/20' 
          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}
      `}
    >
      <div className={`p-2 rounded-lg ${activeTab === id ? 'bg-indigo-500' : 'bg-slate-700 group-hover:bg-slate-600'}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-left">
        <p className="font-semibold text-sm">{label}</p>
        <p className="text-[10px] opacity-70 font-medium">{description}</p>
      </div>
      {activeTab === id && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-500 rounded-l-full"></div>
      )}
    </button>
  );

  if (loading) {
    return <SplashScreen onComplete={() => setLoading(false)} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden animate-fade-in">
      {/* Sidebar Navigation */}
      <aside 
        className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-slate-900 flex-shrink-0 transition-all duration-300 flex flex-col border-r border-slate-800 z-20`}
      >
        <div className="h-20 flex items-center gap-3 px-6 border-b border-slate-800/50">
          <div className="shrink-0 transition-transform hover:scale-105">
            <Logo className="w-10 h-10" />
          </div>
          {isSidebarOpen && (
            <div>
              <h1 className="text-white font-bold tracking-tight text-lg leading-tight">Road Rakshak</h1>
              <p className="text-slate-500 text-[10px] font-bold tracking-widest uppercase">Command Center</p>
            </div>
          )}
        </div>

        <div className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
          {isSidebarOpen && <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Modules</p>}
          
          <MenuButton 
            id="vision" 
            label="Hazard Scanner" 
            icon={Eye} 
            description="Visual Defect Detection" 
          />
          <MenuButton 
            id="analytics" 
            label="Data Insights" 
            icon={BarChart2} 
            description="Accident Trends & Stats" 
          />
          <MenuButton 
            id="reporting" 
            label="Civic Action" 
            icon={PenTool} 
            description="Generate Official Reports" 
          />
        </div>

        {/* System Status Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50">
          <div className={`flex items-center gap-3 ${!isSidebarOpen && 'justify-center'}`}>
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            </div>
            {isSidebarOpen && (
              <div className="flex-1">
                <p className="text-xs text-slate-300 font-medium">System Online</p>
                <p className="text-[10px] text-slate-600">v2.0.4-stable</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <LayoutDashboard className="w-4 h-4" />
              <span className="opacity-50">/</span>
              <span className="font-medium text-slate-800 capitalize">
                {activeTab === 'vision' ? 'Hazard Detection Scanner' : 
                 activeTab === 'analytics' ? 'Analytics Dashboard' : 'Official Reporting'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-8 w-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200 cursor-pointer relative transition-colors">
              <Bell className="w-4 h-4" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </div>
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">Admin User</p>
                <p className="text-xs text-slate-500">Municipal Corp</p>
              </div>
              <img 
                src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                alt="Admin User" 
                className="h-9 w-9 rounded-full border border-indigo-200 object-cover shadow-sm"
              />
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-8 relative scroll-smooth">
          {/* Status Bar */}
          {(visionResult || analyticsSummary) && (
            <div className="mb-8 flex flex-wrap gap-4 animate-slide-right">
               {visionResult && (
                 <div onClick={() => setActiveTab('vision')} className="cursor-pointer bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3 hover:border-indigo-300 hover:shadow-md transition-all">
                   <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                     <Eye className="w-4 h-4" />
                   </div>
                   <div>
                     <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Recent Scan</p>
                     <p className="text-sm font-semibold text-slate-800">{visionResult.hazardType}</p>
                   </div>
                   <ChevronRight className="w-4 h-4 text-slate-400 ml-2" />
                 </div>
               )}
               {selectedLocation && (
                 <div onClick={() => setActiveTab('analytics')} className="cursor-pointer bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3 hover:border-indigo-300 hover:shadow-md transition-all">
                   <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                     <BarChart2 className="w-4 h-4" />
                   </div>
                   <div>
                     <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Active Region</p>
                     <p className="text-sm font-semibold text-slate-800">{selectedLocation}</p>
                   </div>
                   <ChevronRight className="w-4 h-4 text-slate-400 ml-2" />
                 </div>
               )}
            </div>
          )}

          <div className="max-w-6xl mx-auto">
            {activeTab === 'vision' && (
              <VisionModule 
                apiKey={API_KEY}
                onAnalysisComplete={(result) => setVisionResult(result)} 
                onNext={() => setActiveTab('analytics')}
              />
            )}
            
            {activeTab === 'analytics' && (
              <AnalyticsModule 
                apiKey={API_KEY}
                onSummaryGenerated={setAnalyticsSummary}
                onLocationSelect={setSelectedLocation}
                onAvailableLocationsUpdate={setAvailableLocations}
                onNext={() => setActiveTab('reporting')}
              />
            )}
            
            {activeTab === 'reporting' && (
              <ReportingModule 
                apiKey={API_KEY}
                visionResult={visionResult}
                analyticsSummary={analyticsSummary}
                defaultLocation={selectedLocation}
                availableLocations={availableLocations}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;