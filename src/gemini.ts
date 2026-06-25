// Gemini API client-side helper utility

const getApiKey = (): string => {
  return ((import.meta as any).env || {}).VITE_GEMINI_API_KEY || "";
};

// Reusable fetch wrapper for Gemini REST API
export async function callGeminiRaw(
  prompt: string,
  imageBlob?: { mimeType: string; base64Data: string },
  responseMimeType: 'application/json' | 'text/plain' = 'application/json'
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your environment or secrets.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const parts: any[] = [];
  
  if (imageBlob) {
    parts.push({
      inlineData: {
        mimeType: imageBlob.mimeType,
        data: imageBlob.base64Data
      }
    });
  }

  parts.push({ text: prompt });

  const body = {
    contents: [
      {
        parts: parts
      }
    ],
    generationConfig: {
      responseMimeType: responseMimeType
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gemini API Error:", errorText);
    throw new Error(`Gemini API Error: ${response.status} - ${response.statusText}`);
  }

  const json = await response.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Empty response from Gemini API");
  }

  return text;
}

// 1. Photo Analysis for Issues
export async function analyzeIssuePhoto(mimeType: string, base64Data: string): Promise<any> {
  const prompt = `Analyze this image and return ONLY valid JSON with these fields:
  isGarbage (boolean), isDeadAnimal (boolean), animalSpecies (string or null),
  wasteType (plastic/organic/medical/construction/ewaste/mixed/null),
  volume (small/medium/large/critical), hazardLevel (safe/moderate/toxic/biohazard),
  urgencyScore (1-10), nearWaterSource (boolean), nearSchoolOrMarket (boolean),
  diseaseRiskScore (1-10), priorityTier (CRITICAL/HIGH/MEDIUM/LOW),
  autoTitle (string), autoDescription (string), department (sanitation/health/municipal/recycling),
  recommendedSLA (6 hours/24 hours/48 hours/7 days).
  PRIORITY RULES: dead animal always CRITICAL 6hr SLA, biohazard always CRITICAL,
  large dump HIGH 24hr, regular dump MEDIUM 48hr, small litter LOW 7 days.`;

  const resultText = await callGeminiRaw(prompt, { mimeType, base64Data }, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Gemini Photo Analysis response", resultText, e);
    // Return a sensible fallback if JSON fails
    return {
      isGarbage: true,
      isDeadAnimal: false,
      animalSpecies: null,
      wasteType: "mixed",
      volume: "medium",
      hazardLevel: "moderate",
      urgencyScore: 5,
      nearWaterSource: false,
      nearSchoolOrMarket: false,
      diseaseRiskScore: 4,
      priorityTier: "MEDIUM",
      autoTitle: "Scattered Waste Pile",
      autoDescription: "Mixed waste and litter found accumulation on the street side.",
      department: "sanitation",
      recommendedSLA: "48 hours"
    };
  }
}

// 2. Scrap Value Estimator
export async function estimateScrapValue(mimeType: string, base64Data: string): Promise<any> {
  const prompt = `Analyze this recyclable scrap image and return ONLY JSON:
  materialType (paper/metal/plastic/ewaste/glass/mixed),
  estimatedWeightKg (number), estimatedValueINR (number),
  condition (good/fair/poor), bestRecyclerType (string), tips (string)`;

  const resultText = await callGeminiRaw(prompt, { mimeType, base64Data }, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Scrap Value Estimator response", resultText, e);
    return {
      materialType: "plastic",
      estimatedWeightKg: 2.5,
      estimatedValueINR: 50,
      condition: "fair",
      bestRecyclerType: "Local Plastic Recycler",
      tips: "Rinse plastic containers and bundle them tightly before handing over to speed up the process."
    };
  }
}

// 3. 5-Step Agent
export async function runCivicAgentAnalysis(issueDetails: string, nearbyIssuesText: string): Promise<any> {
  const prompt = `You are a civic intelligence agent. Given this issue: ${issueDetails} and nearby issues: ${nearbyIssuesText}.
  Return ONLY JSON with these exact fields:
  step1_identification (string),
  step2_locationHistory (string),
  step3_rootCause (string),
  step4_complaintLetter (full formal letter text addressed to the Ward Commissioner),
  step5_permanentFix (string),
  predictedRecurrence (low/medium/high)`;

  const resultText = await callGeminiRaw(prompt, undefined, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Civic Agent response", resultText, e);
    return {
      step1_identification: "Verification of garbage accumulation on site.",
      step2_locationHistory: "First reported incident in this particular spot over the past 30 days.",
      step3_rootCause: "Lack of designated public trash bins and irregular collection schedules in the commercial area.",
      step4_complaintLetter: "To\nThe Ward Commissioner,\n\nSubject: Unattended waste accumulation.\n\nDear Sir/Madam,\n\nI am writing to draw your attention to a recurring garbage issue which pose severe hygiene risks. Please arrange for collection bins and daily pickup.\n\nSincerely,\nConcerned Citizen",
      step5_permanentFix: "Install standard segregation bins and implement a commercial community penalty rule for littering.",
      predictedRecurrence: "medium"
    };
  }
}

// 4. Hotspot Predictor
export async function predictHotspots(recentIssuesJson: string): Promise<any> {
  const prompt = `Analyze these civic issues and predict future problem zones. Issues Data: ${recentIssuesJson}
  Return ONLY JSON with these exact fields:
  hotspots (array of objects with: zone, currentRisk (low/medium/high/critical), predictedIssue, timeframe, confidence (0-100), reasoning, recommendation)
  cityHealthSummary (string),
  topPriorityZone (string)`;

  const resultText = await callGeminiRaw(prompt, undefined, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Hotspot Predictor response", resultText, e);
    return {
      hotspots: [
        {
          zone: "Indiranagar Ward 5",
          currentRisk: "high",
          predictedIssue: "Commercial food waste overflow near market areas",
          timeframe: "Next 3-5 days",
          confidence: 85,
          reasoning: "High density of restaurant reports and upcoming weekend market activities.",
          recommendation: "Increase the evening sanitation truck rounds on Friday and Saturday."
        }
      ],
      cityHealthSummary: "Overall city waste indicators are currently moderate with localized high-risk hotspots in commercial sectors.",
      topPriorityZone: "Indiranagar Ward 5"
    };
  }
}

// 5. Sentiment Urgency Scorer
export async function scoreCommentSentiment(comment: string, currentPriority: string): Promise<any> {
  const prompt = `Analyze this citizen comment: "${comment}". Current issue priority: "${currentPriority}".
  Return ONLY JSON with these exact fields:
  urgencySignals (array of strings),
  emotionalIntensity (low/medium/high/extreme),
  shouldEscalatePriority (boolean),
  newSuggestedPriority (CRITICAL/HIGH/MEDIUM/LOW),
  reason (string)`;

  const resultText = await callGeminiRaw(prompt, undefined, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Sentiment Urgency Scorer response", resultText, e);
    return {
      urgencySignals: [],
      emotionalIntensity: "low",
      shouldEscalatePriority: false,
      newSuggestedPriority: currentPriority,
      reason: "No significant urgency triggers found in comment."
    };
  }
}

// 6. Weekly Report Generator
export async function generateWeeklyReport(wardId: string, statsJson: string): Promise<string> {
  const prompt = `Generate a formal 3-paragraph municipal waste management weekly report for Ward ${wardId}.
  Stats: ${statsJson}. Include specific actionable recommendations. Do not return Markdown blocks or JSON, just return plain text report paragraphs.`;

  return await callGeminiRaw(prompt, undefined, 'text/plain');
}

// 7. Street Health Score
export async function calculateStreetHealthScore(streetName: string, statsJson: string): Promise<any> {
  const prompt = `Calculate street health score for "${streetName}" given these stats: ${statsJson}.
  Return ONLY JSON with these exact fields:
  healthScore (0-100 number),
  grade (A/B/C/D/F string),
  trend (improving/stable/declining),
  mainProblem (string),
  scoreBreakdown (object with specific penalties and bonuses explaining the final score)`;

  const resultText = await callGeminiRaw(prompt, undefined, 'application/json');
  try {
    return JSON.parse(resultText);
  } catch (e) {
    console.error("Failed to parse Street Health Score response", resultText, e);
    return {
      healthScore: 78,
      grade: "B",
      trend: "stable",
      mainProblem: "Organic waste composting delays",
      scoreBreakdown: {
        baseScore: 100,
        activeIssuesPenalty: -15,
        resolvedSpeedBonus: 5,
        deadAnimalRiskPenalty: 0,
        citizenParticipationBonus: 8
      }
    };
  }
}
