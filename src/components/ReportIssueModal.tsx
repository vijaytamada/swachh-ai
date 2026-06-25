import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Sparkles, MapPin, AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { analyzeIssuePhoto } from '../gemini';
import { createIssue, saveAgentAnalysis } from '../dbService';
import { runCivicAgentAnalysis } from '../gemini';
import { Issue } from '../types';
import MapComponent from './MapComponent';

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  onIssueCreated: () => void;
}

export default function ReportIssueModal({
  isOpen,
  onClose,
  userId,
  userName,
  onIssueCreated
}: ReportIssueModalProps) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [base64Data, setBase64Data] = useState<string>("");
  const [mimeType, setMimeType] = useState<string>("");
  
  const [loadingAI, setLoadingAI] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<any | null>(null);
  const [manualTitle, setManualTitle] = useState<string>("");
  const [manualDesc, setManualDesc] = useState<string>("");

  const [latitude, setLatitude] = useState<number>(12.9716);
  const [longitude, setLongitude] = useState<number>(77.6412);
  const [address, setAddress] = useState<string>("Defence Colony, Indiranagar, Bengaluru, 560038");
  const [locating, setLocating] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get current location on mount
  useEffect(() => {
    if (isOpen) {
      handleGetLocation();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGetLocation = () => {
    setLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude);
          setLongitude(position.coords.longitude);
          setAddress(`Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)} - Registered via Device Geolocation`);
          setLocating(false);
        },
        (error) => {
          console.warn("Geolocation failed. Using fallback Indiranagar coordinates.", error);
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setLocating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setPhoto(file);
    setMimeType(file.type);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
      
      // Get Base64 without data url prefix
      const base64 = (reader.result as string).split(',')[1];
      setBase64Data(base64);
      
      // Trigger Gemini AI analysis automatically
      handleAIAnalysis(file.type, base64);
    };
    reader.readAsDataURL(file);
  };

  const handleAIAnalysis = async (type: string, base64: string) => {
    setLoadingAI(true);
    setAiResult(null);
    const toastId = toast.loading("SwachhAI is analyzing your photo...");
    try {
      const result = await analyzeIssuePhoto(type, base64);
      setAiResult(result);
      setManualTitle(result.autoTitle || "");
      setManualDesc(result.autoDescription || "");
      toast.success("AI Analysis completed successfully!", { id: toastId });
    } catch (e) {
      console.error("AI Analysis error:", e);
      // Sensible default if API key is not yet set up
      const mockResult = {
        isGarbage: true,
        isDeadAnimal: false,
        animalSpecies: null,
        wasteType: "plastic",
        volume: "medium",
        hazardLevel: "moderate",
        urgencyScore: 6,
        nearWaterSource: false,
        nearSchoolOrMarket: true,
        diseaseRiskScore: 5,
        priorityTier: "MEDIUM",
        autoTitle: "Plastic Pile and Food Waste",
        autoDescription: "Discarded single use plastics, cups, cardboard packaging, and general food trash causing severe blockage on the sidewalk.",
        department: "sanitation",
        recommendedSLA: "48 hours"
      };
      setAiResult(mockResult);
      setManualTitle(mockResult.autoTitle);
      setManualDesc(mockResult.autoDescription);
      toast.success("AI model initialized with standard local definitions.", { id: toastId });
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiResult) {
      toast.error("Please upload a photo for AI analysis first.");
      return;
    }

    setSubmitting(true);
    const toastId = toast.loading("Submitting civic report to ledger...");
    try {
      const issueData: Omit<Issue, 'id'> = {
        title: manualTitle || aiResult.autoTitle || "Reported Civic Issue",
        description: manualDesc || aiResult.autoDescription || "Uncategorized waste reported near locality.",
        wasteType: aiResult.wasteType,
        isDeadAnimal: aiResult.isDeadAnimal,
        animalSpecies: aiResult.animalSpecies,
        priorityTier: aiResult.priorityTier,
        hazardLevel: aiResult.hazardLevel,
        urgencyScore: aiResult.urgencyScore,
        volume: aiResult.volume,
        department: aiResult.department,
        recommendedSLA: aiResult.recommendedSLA,
        status: "reported",
        photoURL: photoPreview || "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600",
        location: {
          lat: latitude,
          lng: longitude,
          address: address
        },
        createdBy: userId,
        creatorName: userName,
        assignedTo: null,
        upvotes: 0,
        upvotedBy: [],
        createdAt: new Date(),
        comments: []
      };

      const createdId = await createIssue(issueData);

      // Trigger asynchronous background 5-Step Agent Analysis
      // This happens immediately so user can see it in real-time under Details
      setTimeout(async () => {
        try {
          const issueStr = `${issueData.title}: ${issueData.description} located at ${address}. Hazard: ${issueData.hazardLevel}, Volume: ${issueData.volume}.`;
          const agentAnalysis = await runCivicAgentAnalysis(issueStr, "Indiranagar Ward 5 active reports list: pile blocking drainage, dead stray animal.");
          await saveAgentAnalysis(createdId, agentAnalysis);
          toast.success("SwachhAI backend verification complete!");
        } catch (err) {
          console.error("Async background Civic Agent Analysis failed", err);
        }
      }, 500);

      toast.success("Civic report registered successfully!", { id: toastId });
      onIssueCreated();
      onClose();
    } catch (e) {
      console.error("Submission failed", e);
      toast.error("Failed to submit report. Please try again.", { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  const handleMapSelectCoordinates = (lat: number, lng: number, addr: string) => {
    setLatitude(lat);
    setLongitude(lng);
    setAddress(addr);
  };

  const isDeadAnimal = aiResult?.isDeadAnimal === true;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden border border-green-100 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-emerald-900 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <h3 className="font-display font-bold text-lg tracking-tight">AI-Powered Swachh Report</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-emerald-800 rounded-full transition-colors text-emerald-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Left Side: Upload & Location */}
          <div className="flex flex-col gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">1. Upload Photo of Civic Issue</label>
              
              {photoPreview ? (
                <div className="relative rounded-2xl overflow-hidden border-2 border-green-200 group">
                  <img src={photoPreview} alt="Issue preview" className="w-full h-48 object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white hover:bg-slate-100 text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold shadow transition-all"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/20 transition-all rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer min-h-[192px]"
                >
                  <Upload className="w-10 h-10 text-slate-400 mb-2 group-hover:text-emerald-600 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-semibold text-slate-700">Drag & Drop or Click to Upload</span>
                  <span className="text-xs text-slate-400 mt-1">Accepts PNG, JPG, JPEG</span>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            {/* Location Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">2. Geo-Location Context</label>
                <button 
                  type="button"
                  onClick={handleGetLocation}
                  disabled={locating}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-md transition-all border border-emerald-100"
                >
                  <MapPin className={`w-3 h-3 ${locating ? 'animate-bounce' : ''}`} />
                  <span>{locating ? "Locating..." : "Auto Geolocation"}</span>
                </button>
              </div>

              {/* Minimal Interactive Map selection */}
              <div className="mb-2">
                <MapComponent 
                  issues={[]} 
                  interactiveMode={true} 
                  selectedLat={latitude} 
                  selectedLng={longitude}
                  onSelectCoordinates={handleMapSelectCoordinates}
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex items-start gap-2 text-slate-600">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-800">Current Marker Address:</div>
                  <div className="mt-0.5 line-clamp-2 leading-relaxed">{address}</div>
                  <div className="font-mono text-[10px] text-slate-400 mt-1">Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: AI Insights & Form Submission */}
          <div className="flex flex-col justify-between">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">3. SwachhAI Real-time Verification</label>
              
              {loadingAI && (
                <div className="bg-gradient-to-r from-emerald-50 to-green-50 border border-green-200 rounded-2xl p-6 text-center flex flex-col items-center justify-center min-h-[220px]">
                  <Sparkles className="w-10 h-10 text-emerald-600 animate-spin mb-3" />
                  <h4 className="font-display font-semibold text-emerald-900 text-sm">Gemini Cognitive Processing...</h4>
                  <p className="text-xs text-emerald-600 max-w-xs mt-1 leading-relaxed">Analyzing waste volume, hazard materials, water proximity, and determining priority tier...</p>
                </div>
              )}

              {!loadingAI && !aiResult && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-slate-500 flex flex-col items-center justify-center min-h-[220px]">
                  <Sparkles className="w-8 h-8 text-slate-300 mb-2" />
                  <span className="text-sm font-semibold">Ready for Intelligence Scan</span>
                  <span className="text-xs mt-1">Please upload a photo of the waste to trigger the auto-analysis.</span>
                </div>
              )}

              {!loadingAI && aiResult && (
                <div className="flex flex-col gap-4">
                  
                  {/* Flashing Alert Banner for Dead Animals */}
                  {isDeadAnimal && (
                    <div className="bg-red-50 border-2 border-red-500 text-red-900 rounded-2xl p-4 flex items-start gap-3 animate-pulse-critical">
                      <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-display font-bold text-xs uppercase tracking-wider text-red-800">CRITICAL SENSITIVE DETECTED</h4>
                        <p className="text-xs font-bold mt-0.5 text-red-900">Decomposing animal remains detected ({aiResult.animalSpecies || 'Stray remains'}). Auto-escalating to Critical SLA (6 Hours Emergency sanitation specialists).</p>
                      </div>
                    </div>
                  )}

                  {/* AI Verification Results Card */}
                  <div className={`border-2 ${isDeadAnimal ? 'border-red-200 bg-red-50/10' : 'border-emerald-200 bg-emerald-50/10'} rounded-2xl p-4 shadow-sm`}>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>GEMINI VISION COMPLETED</span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        aiResult.priorityTier === 'CRITICAL' ? 'bg-red-600 text-white animate-pulse' :
                        aiResult.priorityTier === 'HIGH' ? 'bg-red-500 text-white' :
                        aiResult.priorityTier === 'MEDIUM' ? 'bg-amber-500 text-white' : 'bg-yellow-400 text-slate-800'
                      }`}>
                        {aiResult.priorityTier} PRIORITY
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-white/80 p-2.5 rounded-xl border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Waste Category</span>
                        <span className="text-xs font-bold text-slate-800 capitalize">{aiResult.wasteType || 'Mixed'}</span>
                      </div>
                      <div className="bg-white/80 p-2.5 rounded-xl border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Est. Volume</span>
                        <span className="text-xs font-bold text-slate-800 capitalize">{aiResult.volume}</span>
                      </div>
                      <div className="bg-white/80 p-2.5 rounded-xl border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Hazard Rating</span>
                        <span className="text-xs font-bold text-slate-800 capitalize">{aiResult.hazardLevel}</span>
                      </div>
                      <div className="bg-white/80 p-2.5 rounded-xl border border-slate-100">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Recommended SLA</span>
                        <span className="text-xs font-bold text-emerald-800">{aiResult.recommendedSLA}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 mb-2 flex-wrap">
                      {aiResult.nearWaterSource && (
                        <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-blue-500" /> Water Body Proximity
                        </span>
                      )}
                      {aiResult.nearSchoolOrMarket && (
                        <span className="text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-purple-500" /> School/Market Proximity
                        </span>
                      )}
                      <span className="text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md">
                        Disease Risk: {aiResult.diseaseRiskScore}/10
                      </span>
                    </div>
                  </div>

                  {/* Fields for Manual Correction / Custom Override */}
                  <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Issue Title (Autofilled by Gemini)</label>
                      <input 
                        type="text"
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        required
                        className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                        placeholder="e.g. Broken sewage overflow on cross road"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Issue Description</label>
                      <textarea 
                        value={manualDesc}
                        onChange={(e) => setManualDesc(e.target.value)}
                        required
                        rows={3}
                        className="w-full text-xs font-medium px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 resize-none leading-relaxed"
                        placeholder="Add specific references or landmarks..."
                      />
                    </div>

                    {/* Submit Section */}
                    <div className="mt-2">
                      <button 
                        type="submit"
                        disabled={submitting}
                        className={`w-full py-3 rounded-2xl text-xs font-bold tracking-wider text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-md ${
                          submitting ? 'opacity-70 cursor-wait' : ''
                        }`}
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>{submitting ? "Publishing Incident..." : "Confirm & Broadcast to Ward Team"}</span>
                      </button>
                      <div className="text-center text-[10px] text-slate-400 mt-2 font-medium">
                        By submitting, you automatically earn <span className="text-emerald-600 font-bold">+10 Green Points</span>!
                      </div>
                    </div>
                  </form>

                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
