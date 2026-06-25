export type UserRole = 'citizen' | 'ragpicker' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  greenPoints: number;
  badges: string[];
  createdAt: any; // Firestore Timestamp
  specialization?: string; // e.g., "paper", "metal", "plastic", "e-waste", "all"
  serviceRadiusKm?: number;
  reputationScore?: number;
  jobsCompleted?: number;
}

export interface GeoLocation {
  lat: number;
  lng: number;
  address?: string;
}

export interface AgentAnalysis {
  step1_identification: string;
  step2_locationHistory: string;
  step3_rootCause: string;
  step4_complaintLetter: string;
  step5_permanentFix: string;
  predictedRecurrence: 'low' | 'medium' | 'high';
}

export interface Comment {
  text: string;
  userId: string;
  userName: string;
  sentimentScore?: number;
  createdAt: any;
}

export interface Issue {
  id?: string;
  title: string;
  description: string;
  wasteType: 'plastic' | 'organic' | 'medical' | 'construction' | 'ewaste' | 'mixed' | null;
  isDeadAnimal: boolean;
  animalSpecies: string | null;
  priorityTier: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  hazardLevel: 'safe' | 'moderate' | 'toxic' | 'biohazard';
  urgencyScore: number; // 1-10
  volume: 'small' | 'medium' | 'large' | 'critical';
  department: 'sanitation' | 'health' | 'municipal' | 'recycling';
  recommendedSLA: string; // "6 hours", "24 hours", etc.
  status: 'reported' | 'verified' | 'in_progress' | 'resolved';
  photoURL: string;
  location: GeoLocation;
  createdBy: string;
  creatorName?: string;
  assignedTo: string | null;
  assignedName?: string;
  upvotes: number;
  upvotedBy: string[];
  createdAt: any;
  resolvedAt?: any;
  proofPhotoURL?: string;
  agentAnalysis?: AgentAnalysis;
  comments: Comment[];
  streetHealthScore?: number;
  diseaseRiskScore?: number;
}

export interface ScrapRequest {
  id?: string;
  citizenId: string;
  citizenName?: string;
  photoURL: string;
  materialType: 'paper' | 'metal' | 'plastic' | 'ewaste' | 'glass' | 'mixed';
  estimatedWeightKg: number;
  estimatedValueINR: number;
  condition: 'good' | 'fair' | 'poor';
  bestRecyclerType: string;
  status: 'pending' | 'assigned' | 'completed';
  assignedRagpickerId: string | null;
  assignedRagpickerName?: string;
  createdAt: any;
  completedAt?: any;
  pickupAddress?: string;
  contactNumber?: string;
}
