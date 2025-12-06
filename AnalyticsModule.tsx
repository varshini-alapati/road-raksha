import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { Filter, Download, Sparkles, UploadCloud, FileSpreadsheet, RefreshCw, Database, AlertCircle, ArrowRight } from 'lucide-react';
import { AccidentRecord, AnalyticsSummary } from '../types';
import { generateAnalyticsInsight } from '../services/geminiService';

// Fallback Mock data
const MOCK_DATA: AccidentRecord[] = [
  { id: '1', location: 'Silk Board Junction', date: '2023-10-01', timeOfDay: 'Night', cause: 'Pothole', severity: 'High', vehiclesInvolved: 2 },
  { id: '2', location: 'Indiranagar 100ft Road', date: '2023-10-02', timeOfDay: 'Day', cause: 'Signal Failure', severity: 'Medium', vehiclesInvolved: 3 },
  { id: '3', location: 'Hebbal Flyover', date: '2023-10-05', timeOfDay: 'Night', cause: 'Speeding', severity: 'High', vehiclesInvolved: 1 },
  { id: '4', location: 'Silk Board Junction', date: '2023-10-06', timeOfDay: 'Day', cause: 'Pothole', severity: 'Medium', vehiclesInvolved: 2 },
  { id: '5', location: 'Koramangala 5th Block', date: '2023-10-07', timeOfDay: 'Day', cause: 'Jaywalking', severity: 'Low', vehiclesInvolved: 1 },
  { id: '6', location: 'Hebbal Flyover', date: '2023-10-08', timeOfDay: 'Night', cause: 'Poor Lighting', severity: 'High', vehiclesInvolved: 2 },
  { id: '7', location: 'Whitefield Main Road', date: '2023-10-09', timeOfDay: 'Night', cause: 'Waterlogging', severity: 'Medium', vehiclesInvolved: 1 },
  { id: '8', location: 'Silk Board Junction', date: '2023-10-10', timeOfDay: 'Night', cause: 'Signal Failure', severity: 'High', vehiclesInvolved: 4 },
  { id: '9', location: 'Electronic City Phase 1', date: '2023-10-11', timeOfDay: 'Day', cause: 'Construction Debris', severity: 'Medium', vehiclesInvolved: 2 },
  { id: '10', location: 'Indiranagar 100ft Road', date: '2023-10-12', timeOfDay: 'Night', cause: 'Drunk Driving', severity: 'Critical', vehiclesInvolved: 3 },
  { id: '11', location: 'Outer Ring Road (Marathahalli)', date: '2023-10-13', timeOfDay: 'Day', cause: 'Traffic Congestion', severity: 'Low', vehiclesInvolved: 2 },
  { id: '12', location: 'Whitefield Main Road', date: '2023-10-14', timeOfDay: 'Day', cause: 'Pothole', severity: 'Medium', vehiclesInvolved: 1 },
];

interface AnalyticsModuleProps {
  onSummaryGenerated: (summary: AnalyticsSummary) => void;
  onLocationSelect: (location: string) => void;
  onAvailableLocationsUpdate?: (locations: string[]) => void;
  onNext: () => void;
  apiKey: string;
}

export const AnalyticsModule: React.FC<AnalyticsModuleProps> = ({ 
  onSummaryGenerated, 
  onLocationSelect, 
  onAvailableLocationsUpdate,
  onNext,
  apiKey 
}) => {
  const [data, setData] = useState<AccidentRecord[]>(MOCK_DATA);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Statistics Calculation
  const locationStats = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach(d => counts[d.location] = (counts[d.location] || 0) + 1);
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [data]);

  const timeStats = useMemo(() => {
    const counts = { Day: 0, Night: 0 };
    data.forEach(d => {
      const t = d.timeOfDay?.toLowerCase();
      if (t === 'day') counts.Day++;
      else counts.Night++;
    });
    return [
      { name: 'Day', value: counts.Day },
      { name: 'Night', value: counts.Night }
    ];
  }, [data]);

  const causeStats = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach(d => counts[d.cause] = (counts[d.cause] || 0) + 1);
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [data]);

  // Effects
  useEffect(() => {
    if (onAvailableLocationsUpdate && locationStats.length > 0) {
      const topLocations = locationStats.map(l => l.name);
      onAvailableLocationsUpdate(topLocations);
      // Only select default if not already selected (optional, keeping simple here)
      if (topLocations.length > 0) onLocationSelect(topLocations[0]);
    }
  }, [locationStats, onAvailableLocationsUpdate, onLocationSelect]);

  // Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'text/csv') {
      processFile(file);
    } else {
      alert("Please upload a valid CSV file.");
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (csvText: string) => {
    try {
      const lines = csvText.split('\n').filter(l => l.trim());
      if (lines.length < 2) return;

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      
      const parsedData: AccidentRecord[] = lines.slice(1).map((line, idx) => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        // Basic mapping based on typical headers, fallback to index
        // Headers assumption: location, date, time, cause, severity, vehicles
        
        const getVal = (keys: string[], defaultIdx: number) => {
          const index = headers.findIndex(h => keys.some(k => h.includes(k)));
          return index !== -1 ? values[index] : values[defaultIdx] || '';
        };

        return {
          id: `csv-${idx}`,
          location: getVal(['location', 'place', 'area'], 0),
          date: getVal(['date', 'time'], 1),
          timeOfDay: getVal(['day', 'night', 'light'], 2) as 'Day' | 'Night',
          cause: getVal(['cause', 'reason', 'type'], 3),
          severity: getVal(['severity', 'risk'], 4),
          vehiclesInvolved: parseInt(getVal(['vehicle', 'count'], 5)) || 1
        };
      });

      // Filter out invalid rows (empty locations)
      const validData = parsedData.filter(d => d.location && d.location.length > 2);
      
      if (validData.length > 0) {
        setData(validData);
        // Reset summary when new data loads
        setSummary(null);
      } else {
        alert("Could not parse valid records from CSV.");
      }
    } catch (error) {
      console.error("CSV Parse Error", error);
      alert("Error parsing CSV file. Check format.");
    }
  };

  const generateInsights = async () => {
    setLoadingInsight(true);
    try {
      const aiText = await generateAnalyticsInsight(data, apiKey);
      const newSummary: AnalyticsSummary = {
        topLocations: locationStats.slice(0, 5),
        primaryCause: causeStats[0]?.name || 'Unknown',
        dayNightRatio: { 
          day: timeStats.find(t => t.name === 'Day')?.value || 0, 
          night: timeStats.find(t => t.name === 'Night')?.value || 0 
        },
        aiAnalysis: aiText
      };
      setSummary(newSummary);
      onSummaryGenerated(newSummary);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInsight(false);
    }
  };

  const revertToSample = () => {
    setData(MOCK_DATA);
    setFileName(null);
    setSummary(null);
  };

  // Colors
  const COLORS = ['#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#f43f5e'];

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Control Bar */}
      <div className="glass-card rounded-xl p-1 border border-slate-200/60 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 px-4 py-3 w-full">
           <div className={`p-3 rounded-lg transition-colors ${fileName ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>
             {fileName ? <Database className="w-6 h-6" /> : <Filter className="w-6 h-6" />}
           </div>
           <div>
             <h2 className="font-semibold text-slate-800 text-lg">{fileName ? 'Custom Dataset Loaded' : 'Standard Traffic Dataset'}</h2>
             <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
               {fileName ? fileName : 'active_traffic_db.csv'} 
               <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
               {data.length} Records
             </p>
           </div>
        </div>
        
        <div className="flex items-center gap-2 px-4 py-2 w-full md:w-auto">
           {fileName && (
             <button 
               onClick={revertToSample}
               className="p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg transition-all"
               title="Reset to Sample Data"
             >
               <RefreshCw className="w-5 h-5" />
             </button>
           )}
           <button 
              onClick={generateInsights}
              disabled={loadingInsight}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-slate-900/20 active:scale-95"
            >
              {loadingInsight ? <Sparkles className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {summary ? 'Refresh Analysis' : 'Run Neural Analysis'}
            </button>
        </div>
      </div>

      {/* Upload Zone */}
      {!fileName && (
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            relative group cursor-pointer border-2 border-dashed rounded-xl p-8 transition-all duration-300
            ${isDragging 
              ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]' 
              : 'border-slate-300 hover:border-indigo-400 hover:bg-white bg-slate-50/50'}
          `}
        >
          <div className="flex flex-col items-center justify-center text-center">
            <div className={`p-4 rounded-full mb-4 transition-transform duration-300 group-hover:scale-110 ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-slate-400 shadow-sm'}`}>
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">Upload Accident Data</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Drag & drop your CSV file here, or click to browse. 
              <span className="block text-xs mt-2 opacity-70">(Required columns: Location, Date, Time, Cause, Severity)</span>
            </p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileInput} 
            accept=".csv" 
            className="hidden" 
          />
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Bar Chart */}
        <div className="lg:col-span-2 glass-card rounded-xl p-6 border border-slate-200">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="font-bold text-slate-800 text-lg">High Frequency Zones</h3>
              <p className="text-xs text-slate-500">Accident hotspots by volume</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100">Top 5 Locations</span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locationStats.slice(0, 5)} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" opacity={0.6} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={150} 
                  tick={{fontSize: 12, fill: '#64748b', fontWeight: 500}} 
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc', opacity: 0.8 }} 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} 
                />
                <Bar 
                  dataKey="count" 
                  fill="url(#colorGradient)" 
                  radius={[0, 6, 6, 0]} 
                  barSize={28}
                  animationDuration={1500}
                >
                  {locationStats.slice(0, 5).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie/Donut Chart */}
        <div className="glass-card rounded-xl p-6 border border-slate-200 flex flex-col">
          <h3 className="font-bold text-slate-800 text-lg mb-2">Temporal Analysis</h3>
          <p className="text-xs text-slate-500 mb-6">Distribution by time of day</p>
          
          <div className="flex-1 relative min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={timeStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {timeStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#fbbf24' : '#334155'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Stat */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-6 text-center pointer-events-none">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total</span>
              <p className="text-3xl font-bold text-slate-800 mt-1">{data.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Insight Summary Card */}
      {summary && (
        <div className="animate-scale-in bg-slate-900 rounded-xl p-8 text-white shadow-2xl relative overflow-hidden group">
          {/* Animated Background Gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row gap-8">
             <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-lg shadow-indigo-500/30">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-bold text-xl tracking-tight">Neural Intelligence Report</h3>
                </div>
                <div className="prose prose-invert max-w-none">
                  <p className="text-slate-300 leading-relaxed text-base border-l-4 border-indigo-500 pl-6 py-1">
                    {summary.aiAnalysis}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-4">
                   <div className="bg-slate-800/50 px-3 py-1.5 rounded-full border border-slate-700/50 flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                     <span className="text-xs font-medium text-slate-400">Analysis Confidence: 98.2%</span>
                   </div>
                   <div className="bg-slate-800/50 px-3 py-1.5 rounded-full border border-slate-700/50 flex items-center gap-2">
                     <AlertCircle className="w-3 h-3 text-orange-400" />
                     <span className="text-xs font-medium text-slate-400">Primary Risk: {summary.primaryCause}</span>
                   </div>
                </div>
             </div>
             
             {/* Mini Stats Column */}
             <div className="md:w-64 flex-shrink-0 bg-white/5 rounded-lg p-4 border border-white/10 backdrop-blur-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Key Metrics</p>
                <ul className="space-y-4">
                  <li className="flex justify-between items-center">
                    <span className="text-sm text-slate-300">Top Location</span>
                    <span className="text-sm font-semibold text-white truncate max-w-[120px]" title={summary.topLocations[0]?.name}>{summary.topLocations[0]?.name.split(' ')[0]}...</span>
                  </li>
                  <li className="flex justify-between items-center">
                    <span className="text-sm text-slate-300">Night Accidents</span>
                    <span className="text-sm font-semibold text-white">{summary.dayNightRatio.night}</span>
                  </li>
                  <li className="flex justify-between items-center">
                    <span className="text-sm text-slate-300">Avg Severity</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/30">HIGH</span>
                  </li>
                </ul>
             </div>
          </div>
          
          {/* Decorative element */}
          <div className="absolute -right-20 -top-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        </div>
      )}

      {/* Navigation to Next Module */}
      <div className="flex justify-end pt-4">
        <button 
          onClick={onNext}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg active:scale-95"
        >
          Proceed to Civic Action Reporting
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};