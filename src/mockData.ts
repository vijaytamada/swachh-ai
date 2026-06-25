import { Issue, ScrapRequest, UserProfile } from './types';

export const DEMO_USERS: UserProfile[] = [
  {
    uid: "citizen-demo",
    name: "Aarav Sharma",
    email: "aarav.sharma@gmail.com",
    role: "citizen",
    greenPoints: 240,
    badges: ["First Reporter", "Streak Master"],
    createdAt: new Date("2026-06-01")
  },
  {
    uid: "ragpicker-demo-1",
    name: "Rajesh Kumar (Kalyan Recyclers)",
    email: "rajesh.recycler@gmail.com",
    role: "ragpicker",
    greenPoints: 480,
    badges: ["Recycler Champion"],
    specialization: "all",
    serviceRadiusKm: 5,
    reputationScore: 4.8,
    jobsCompleted: 34,
    createdAt: new Date("2026-06-02")
  },
  {
    uid: "ragpicker-demo-2",
    name: "Sunita Devi (Green Eco)",
    email: "sunita.green@gmail.com",
    role: "ragpicker",
    greenPoints: 310,
    badges: ["Area Guardian"],
    specialization: "plastic",
    serviceRadiusKm: 3,
    reputationScore: 4.6,
    jobsCompleted: 19,
    createdAt: new Date("2026-06-03")
  },
  {
    uid: "admin-demo",
    name: "Municipal Officer Ramesh",
    email: "ramesh.ward5@bbmp.gov.in",
    role: "admin",
    greenPoints: 0,
    badges: ["Area Guardian"],
    createdAt: new Date("2026-06-01")
  }
];

export const DEMO_ISSUES: Issue[] = [
  {
    id: "issue-1",
    title: "Overflowing Garbage Dump near Metro Pillar 120",
    description: "Huge pile of household waste and plastic bottles dumped next to the Indiranagar Metro Station pillar. Smells terrible and is blocking the pedestrian pathway.",
    wasteType: "plastic",
    isDeadAnimal: false,
    animalSpecies: null,
    priorityTier: "HIGH",
    hazardLevel: "moderate",
    urgencyScore: 8,
    volume: "large",
    department: "sanitation",
    recommendedSLA: "24 hours",
    status: "reported",
    photoURL: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600",
    location: {
      lat: 12.9783,
      lng: 77.6408,
      address: "100 Feet Rd, near Metro Pillar 120, Indiranagar, Bengaluru, Karnataka 560038"
    },
    createdBy: "citizen-demo",
    creatorName: "Aarav Sharma",
    assignedTo: null,
    upvotes: 4,
    upvotedBy: ["uid-dummy-1", "uid-dummy-2"],
    createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000), // 36 hours ago (past SLA of 24h)
    comments: [
      {
        text: "Please clear this quickly, stray dogs are ripping the bags apart.",
        userId: "uid-dummy-1",
        userName: "Neha Gupta",
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000)
      }
    ],
    streetHealthScore: 45,
    diseaseRiskScore: 7
  },
  {
    id: "issue-2",
    title: "Dead Stray Dog in Public Park Side",
    description: "A deceased stray dog lies decomposing near the children's playground corner. Urgently requires medical/sanitation dispatch.",
    wasteType: "organic",
    isDeadAnimal: true,
    animalSpecies: "Dog",
    priorityTier: "CRITICAL",
    hazardLevel: "biohazard",
    urgencyScore: 10,
    volume: "medium",
    department: "health",
    recommendedSLA: "6 hours",
    status: "in_progress",
    photoURL: "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&q=80&w=600", // Safe dog photo for UI representation
    location: {
      lat: 12.9719,
      lng: 77.6412,
      address: "Defence Colony Playground, 4th Cross Rd, Indiranagar, Bengaluru 560038"
    },
    createdBy: "uid-dummy-3",
    creatorName: "Priya Nair",
    assignedTo: "ragpicker-demo-1",
    assignedName: "Rajesh Kumar (Kalyan Recyclers)",
    upvotes: 8,
    upvotedBy: ["uid-dummy-1", "uid-dummy-2", "citizen-demo"],
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago (past SLA of 6h)
    comments: [],
    streetHealthScore: 20,
    diseaseRiskScore: 9,
    agentAnalysis: {
      step1_identification: "Decomposing animal remains near public play area.",
      step2_locationHistory: "No recurring dead animal reports, but high stray dog activity logged.",
      step3_rootCause: "Accidental poisoning or extreme heat wave dehydration.",
      step4_complaintLetter: "To\nThe Ward Commissioner,\nBengaluru Ward 5,\n\nSubject: Emergency Removal of Decomposing Remains at Defence Colony Playground.\n\nDear Sir/Madam,\n\nWe urgently request the dispatch of the health/sanitation specialist team to safely remove and disinfect the play area. This poses a major health hazard to children.\n\nSincerely,\nDefence Colony Residents",
      step5_permanentFix: "Partner with local veterinary NGOs for regular stray immunization and hydration bowls.",
      predictedRecurrence: "low"
    }
  },
  {
    id: "issue-3",
    title: "Construction Debris Blocking Drainage",
    description: "Piles of concrete slabs, sand, and bricks dumped by a local renovator, completely clogging the storm-water drain.",
    wasteType: "construction",
    isDeadAnimal: false,
    animalSpecies: null,
    priorityTier: "MEDIUM",
    hazardLevel: "safe",
    urgencyScore: 5,
    volume: "large",
    department: "municipal",
    recommendedSLA: "48 hours",
    status: "verified",
    photoURL: "https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=600",
    location: {
      lat: 12.9698,
      lng: 77.6321,
      address: "12th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560008"
    },
    createdBy: "citizen-demo",
    creatorName: "Aarav Sharma",
    assignedTo: null,
    upvotes: 3,
    upvotedBy: ["uid-dummy-1", "uid-dummy-5", "uid-dummy-6"],
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
    comments: [],
    streetHealthScore: 65,
    diseaseRiskScore: 3
  },
  {
    id: "issue-4",
    title: "Single-use Plastic Bottles Cleaned up",
    description: "Scattered water bottles and plastic cups cleared from roadside food court lane.",
    wasteType: "plastic",
    isDeadAnimal: false,
    animalSpecies: null,
    priorityTier: "LOW",
    hazardLevel: "safe",
    urgencyScore: 3,
    volume: "small",
    department: "recycling",
    recommendedSLA: "7 days",
    status: "resolved",
    photoURL: "https://images.unsplash.com/photo-1526951521990-620dc14c214b?auto=format&fit=crop&q=80&w=600",
    proofPhotoURL: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80&w=600",
    location: {
      lat: 12.9756,
      lng: 77.6489,
      address: "Double Road, behind Indiranagar Club, Bengaluru 560008"
    },
    createdBy: "citizen-demo",
    creatorName: "Aarav Sharma",
    assignedTo: "ragpicker-demo-2",
    assignedName: "Sunita Devi (Green Eco)",
    upvotes: 5,
    upvotedBy: ["uid-dummy-1"],
    createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
    resolvedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    comments: [],
    streetHealthScore: 95,
    diseaseRiskScore: 1
  }
];

export const DEMO_SCRAP_REQUESTS: ScrapRequest[] = [
  {
    id: "scrap-1",
    citizenId: "citizen-demo",
    citizenName: "Aarav Sharma",
    photoURL: "https://images.unsplash.com/photo-1595275313396-640480b55ba6?auto=format&fit=crop&q=80&w=600", // Cardboard pile
    materialType: "paper",
    estimatedWeightKg: 12,
    estimatedValueINR: 120,
    condition: "good",
    bestRecyclerType: "Paper Shredder & Board Mill",
    status: "pending",
    assignedRagpickerId: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
  },
  {
    id: "scrap-2",
    citizenId: "citizen-demo",
    citizenName: "Aarav Sharma",
    photoURL: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&q=80&w=600", // E-waste cables & chargers
    materialType: "ewaste",
    estimatedWeightKg: 3.5,
    estimatedValueINR: 350,
    condition: "fair",
    bestRecyclerType: "Authorized E-Waste Disposer",
    status: "assigned",
    assignedRagpickerId: "ragpicker-demo-1",
    assignedRagpickerName: "Rajesh Kumar (Kalyan Recyclers)",
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000) // 5 hours ago
  }
];
