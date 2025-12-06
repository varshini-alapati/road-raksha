export enum HazardSeverity {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

export interface VisionAnalysisResult {
  hazardType: string;
  description: string;
  severity: HazardSeverity;
  confidence: number;
  recommendation: string;
}

export interface AccidentRecord {
  id: string;
  location: string;
  date: string;
  timeOfDay: 'Day' | 'Night';
  cause: string;
  severity: string;
  vehiclesInvolved: number;
}

export interface AnalyticsSummary {
  topLocations: { name: string; count: number }[];
  primaryCause: string;
  dayNightRatio: { day: number; night: number };
  aiAnalysis: string;
}

export interface AppState {
  currentTab: 'vision' | 'analytics' | 'reporting';
  visionResult: VisionAnalysisResult | null;
  selectedLocation: string;
  analyticsSummary: AnalyticsSummary | null;
  generatedLetter: string;
}