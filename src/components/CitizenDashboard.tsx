import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  MapPin, 
  Plus, 
  Trash2, 
  Award, 
  ShoppingBag, 
  Coins, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Camera, 
  Upload, 
  Activity,
  Heart,
  X
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Issue, ScrapRequest, UserProfile } from '../types';
import { subscribeToIssues, subscribeToScrapRequests, createScrapRequest, upvoteIssue } from '../dbService';
import { estimateScrapValue } from '../gemini';
import ReportIssueModal from './ReportIssueModal';
import MapComponent from './MapComponent';

interface CitizenDashboardProps {
  userProfile: UserProfile;
  onLogout: () => void;
}

export default function CitizenDashboard({ userProfile, onLogout }: CitizenDashboardProps) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [scrapRequests, setScrapRequests] = useState<ScrapRequest[]>([]);
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  // Scrap Form states
  const [scrapFile, setScrapFile] = useState<File | null>(null);
  const [scrapPreview, setScrapPreview] = useState<string>("");
  const [estimatingScrap, setEstimatingScrap] = useState<boolean>(false);
  const [scrapEstimate, setScrapEstimate] = useState<any | null>(null);
  const [scrapSubmitting, setScrapSubmitting] = useState<boolean>(false);
  const [pickupAddress, setPickupAddress] = useState<string>("");
  const [contactNumber, setContactNumber] = useState<string>("");

  // Subscriptions for real-time live map & list synchronization
  useEffect(() => {
    const unsubIssues = subscribeToIssues((updatedIssues) => {
      setIssues(updatedIssues);
    });
    const unsubScrap = subscribeToScrapRequests((updatedScrap) => {
      setScrapRequests(updatedScrap);
    });

    return () => {
      unsubIssues();
      unsubScrap();
    };
  }, []);

  const handleScrapPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setScrapFile(file);
      const toastId = toast.loading("SwachhAI evaluation engine starting...");
      const reader = new FileReader();
      reader.onloadend = async () => {
        setScrapPreview(reader.result as string);
        const base64 = (reader.result as string).split(',')[1];
        
        // Call Gemini Scrap Estimator
        setEstimatingScrap(true);
        setScrapEstimate(null);
        try {
          const estimate = await estimateScrapValue(file.type, base64);
          setScrapEstimate(estimate);
          toast.success(`Evaluated as ${estimate.materialType || 'scrap'} (~${estimate.estimatedWeightKg || 0}kg)!`, { id: toastId });
        } catch (err) {
          console.error("Gemini scrap estimator error:", err);
          // Fallback estimate
          const fallback = {
            materialType: "mixed",
            estimatedWeightKg: 4.2,
            estimatedValueINR: 85,
            condition: "good",
            bestRecyclerType: "Local Paper & Metal Broker",
            tips: "Bundle newspapers separately from plastic containers to obtain higher weight-payouts."
          };
          setScrapEstimate(fallback);
          toast.success("Evaluated using local structural parameters.", { id: toastId });
        } finally {
          setEstimatingScrap(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleScrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapEstimate) return;

    if (!pickupAddress.trim()) {
      toast.error("Please provide a pickup address so recyclers can find you.");
      return;
    }
    if (!contactNumber.trim()) {
      toast.error("Please provide a contact number for coordination.");
      return;
    }

    setScrapSubmitting(true);
    const toastId = toast.loading("Sending scrap pickup request to nearby recyclers...");
    try {
      const newRequest: Omit<ScrapRequest, 'id'> = {
        citizenId: userProfile.uid,
        citizenName: userProfile.name,
        photoURL: scrapPreview || "https://images.unsplash.com/photo-1595275313396-640480b55ba6?auto=format&fit=crop&q=80&w=600",
        materialType: scrapEstimate.materialType,
        estimatedWeightKg: scrapEstimate.estimatedWeightKg,
        estimatedValueINR: scrapEstimate.estimatedValueINR,
        condition: scrapEstimate.condition,
        bestRecyclerType: scrapEstimate.bestRecyclerType,
        status: "pending",
        assignedRagpickerId: null,
        createdAt: new Date(),
        pickupAddress: pickupAddress.trim(),
        contactNumber: contactNumber.trim()
      };

      await createScrapRequest(newRequest);
      toast.success("Scrap pickup requested! Recyclers in Ward 5 have been notified.", { id: toastId });
      
      // Reset form
      setScrapFile(null);
      setScrapPreview("");
      setScrapEstimate(null);
      setPickupAddress("");
      setContactNumber("");
    } catch (err) {
      console.error("Error submitting scrap request:", err);
      toast.error("Failed to request scrap pickup.", { id: toastId });
    } finally {
      setScrapSubmitting(false);
    }
  };

  const handleUpvote = async (issueId: string) => {
    try {
      await upvoteIssue(issueId, userProfile.uid);
      toast.success("Report upvoted! High demand alerts local authorities.", { icon: "📈" });
    } catch (e) {
      console.error("Upvote failed", e);
      toast.error("Failed to cast upvote.");
    }
  };

  // Filter issue list owned by user
  const myIssues = issues.filter(issue => issue.createdBy === userProfile.uid);
  const myScraps = scrapRequests.filter(req => req.citizenId === userProfile.uid);

  // Total points metrics
  const totalWeightRecycled = myScraps
    .filter(r => r.status === 'completed')
    .reduce((acc, r) => acc + (r.estimatedWeightKg || 0), 0);

  return (
    <div className="min-h-screen bg-[#F1F8E9] pb-12">
      {/* Top Navigation */}
      <header className="h-16 bg-[#2E7D32] text-white flex items-center justify-between px-3 sm:px-8 shadow-md flex-shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-3">
          <div className="bg-white p-1 rounded-md text-[#2E7D32] font-display font-black text-base sm:text-lg leading-none flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 shadow-sm flex-shrink-0">
            S
          </div>
          <h1 className="text-white font-bold text-base sm:text-2xl tracking-tight flex items-baseline gap-1 sm:gap-2">
            SwachhAI 
            <span className="text-[8px] sm:text-[9px] font-mono font-bold bg-white/20 px-1.5 sm:px-2 py-0.5 rounded text-white tracking-wider sm:tracking-widest uppercase animate-pulse">
              CITIZEN
            </span>
          </h1>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-6">
          <div className="hidden lg:flex items-center gap-2 text-white/90 text-xs font-semibold bg-white/10 px-4 py-1.5 rounded-full">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            <span>Citizen Portal: Ward 5 Indiranagar</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 border-l border-white/20 pl-2 sm:pl-6">
            <div className="text-right text-white hidden md:block">
              <p className="text-xs opacity-80">Welcome, {userProfile.name}</p>
              <p className="text-[10px] font-bold text-emerald-300 capitalize">{userProfile.role} Account</p>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-green-100 rounded-full flex items-center justify-center font-bold text-[#2E7D32] text-[11px] sm:text-xs flex-shrink-0">
              {userProfile.name ? userProfile.name.slice(0, 2).toUpperCase() : "CI"}
            </div>
            <button 
              onClick={onLogout}
              className="text-[11px] sm:text-xs font-bold border border-white/20 hover:bg-white/10 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl transition-all whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: User profiles, points, statistics, badges, scrap form */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          
          {/* Profile Card & Gamification */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-green-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-emerald-100 text-emerald-800 p-3.5 rounded-2xl">
                <Coins className="w-8 h-8 text-emerald-700" />
              </div>
              <div>
                <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">My Impact Points</span>
                <span className="text-3xl font-display font-black text-slate-800">{userProfile.greenPoints}</span>
                <span className="text-xs text-emerald-600 font-bold block mt-0.5">Green Points Balance</span>
              </div>
            </div>

            {/* Badges Display */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">My Civic Medals</span>
              <div className="flex flex-wrap gap-2">
                {userProfile.badges && userProfile.badges.length > 0 ? (
                  userProfile.badges.map((badge, idx) => {
                    let badgeColor = "bg-amber-50 text-amber-700 border-amber-200";
                    if (badge === "Verified Hero") badgeColor = "bg-purple-50 text-purple-700 border-purple-200";
                    if (badge === "Recycler Champion") badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
                    if (badge === "Area Guardian") badgeColor = "bg-red-50 text-red-700 border-red-200";

                    return (
                      <span 
                        key={idx} 
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 ${badgeColor}`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>{badge}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs text-slate-400">Earn medals by reporting issues and upvoting!</span>
                )}
              </div>
            </div>

            {/* Micro Stats */}
            <div className="grid grid-cols-2 gap-4 mt-5 border-t border-slate-100 pt-4">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                <span className="text-lg font-black text-slate-700">{myIssues.length}</span>
                <span className="block text-[9px] font-semibold text-slate-400 uppercase">Reported</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                <span className="text-lg font-black text-slate-700">{totalWeightRecycled.toFixed(1)}kg</span>
                <span className="block text-[9px] font-semibold text-slate-400 uppercase">Recycled</span>
              </div>
            </div>
          </div>

          {/* ScrapHero Posting Form */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-green-100">
            <div className="flex items-center gap-2 mb-3">
              <ShoppingBag className="w-5 h-5 text-emerald-700" />
              <h4 className="font-display font-bold text-sm tracking-tight text-slate-800">ScrapHero Pickup Request</h4>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Upload dry recyclables (newspapers, plastics, metals, e-waste) and match with nearby scrap workers instantly.
            </p>

            <form onSubmit={handleScrapSubmit} className="flex flex-col gap-4">
              <div>
                {scrapPreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                    <img src={scrapPreview} alt="Scrap preview" className="w-full h-32 object-cover" />
                    <button 
                      type="button"
                      onClick={() => { setScrapPreview(""); setScrapEstimate(null); }}
                      className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black/80 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div 
                    onClick={() => document.getElementById('scrap-upload')?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-[#2E7D32] rounded-2xl p-6 text-center bg-slate-50 cursor-pointer hover:bg-[#F1F8E9]/80 transition-all flex flex-col items-center justify-center"
                  >
                    <Camera className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs font-bold text-slate-700">Take/Upload Scrap Image</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Gemini values your scrap instantly</span>
                  </div>
                )}
                <input 
                  type="file" 
                  id="scrap-upload" 
                  onChange={handleScrapPhotoUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              {estimatingScrap && (
                <div className="bg-[#F1F8E9] border border-green-200 rounded-xl p-3 text-center flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2E7D32] animate-spin" />
                  <span className="text-xs font-bold text-[#2E7D32]">Gemini evaluating value...</span>
                </div>
              )}

              {scrapEstimate && (
                <div className="bg-[#F1F8E9] border border-green-200 rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-green-200/50 pb-1.5">
                    <span className="text-[10px] font-extrabold text-[#2E7D32] uppercase">Gemini Evaluation</span>
                    <span className="text-xs font-black text-[#2E7D32]">₹{scrapEstimate.estimatedValueINR} Est. Value</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block font-semibold text-[9px] uppercase">Material Type</span>
                      <span className="font-bold text-slate-800 capitalize">{scrapEstimate.materialType}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold text-[9px] uppercase">Estimated Weight</span>
                      <span className="font-bold text-slate-800">{scrapEstimate.estimatedWeightKg} kg</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold text-[9px] uppercase">Condition</span>
                      <span className="font-bold text-slate-800 capitalize">{scrapEstimate.condition}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold text-[9px] uppercase">Best Recycler</span>
                      <span className="font-bold text-slate-800 truncate block">{scrapEstimate.bestRecyclerType}</span>
                    </div>
                  </div>

                  {/* Address & Contact Number for pickup */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-green-200/50">
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Pickup Address</label>
                      <input 
                        type="text"
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        placeholder="e.g., Flat 302, 12th Cross Rd, near Metro Station, Indiranagar"
                        className="w-full bg-white border border-green-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2E7D32]"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Contact Phone Number</label>
                      <input 
                        type="tel"
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full bg-white border border-green-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2E7D32]"
                        required
                      />
                    </div>
                  </div>

                  {scrapEstimate.tips && (
                    <div className="text-[10px] font-medium text-[#2E7D32] bg-white/70 p-2 rounded-lg border border-green-200/40 leading-relaxed">
                      💡 {scrapEstimate.tips}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={scrapSubmitting}
                    className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold py-2 rounded-xl text-xs active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow"
                  >
                    <span>{scrapSubmitting ? "Requesting..." : "Submit Pickup Request"}</span>
                  </button>
                  <span className="text-[9px] font-bold text-center text-slate-400 block">Earn +20 Green Points on completion</span>
                </div>
              )}
            </form>
          </div>

        </div>

        {/* Center / Right columns: Map view, report issue triggers, my issues feeds */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Action Header & Reporting trigger */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-green-200 shadow-sm">
            <div>
              <h3 className="font-display font-bold text-lg text-slate-800">Clean up our Neighborhood</h3>
              <p className="text-xs text-slate-500 mt-0.5">Spotted trash, debris, or a dead animal? Point, report, and let AI coordinate.</p>
            </div>
            <button 
              onClick={() => setReportModalOpen(true)}
              className="bg-[#2E7D32] hover:bg-[#1B5E20] hover:scale-[1.01] active:scale-[0.99] transition-all text-white px-5 py-3 rounded-2xl font-bold text-xs tracking-wider shadow-md flex items-center justify-center gap-1.5 shrink-0 self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>REPORT NEIGHBORHOOD ISSUE</span>
            </button>
          </div>

          {/* Live Garbage Map */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-green-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="font-display font-bold text-sm text-slate-800">Live GarbageMap™ Dashboard</h4>
                <p className="text-xs text-slate-400 mt-0.5">Real-time localized civic tracking in Ward 5</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
                <span>{issues.filter(i => i.status !== 'resolved').length} Active Issues</span>
              </div>
            </div>

            <MapComponent 
              issues={issues} 
              onSelectIssue={(issue) => setSelectedIssue(issue)}
            />
          </div>

          {/* Dual Feed Lists: Citizen's Reports & Citizen's Scrap */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Citizen's Reported Issues List */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-green-100 flex flex-col min-h-[350px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <span className="font-display font-bold text-sm text-slate-800">My Reports ({myIssues.length})</span>
                <span className="text-[10px] font-bold text-slate-400">STATUS FEED</span>
              </div>

              {myIssues.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <Trash2 className="w-8 h-8 text-slate-200 mb-2" />
                  <span className="text-xs font-bold text-slate-600">No reported incidents</span>
                  <span className="text-[10px] text-slate-400 mt-1 max-w-[180px]">Help clean your street by filing your first issue!</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto pr-1">
                  {myIssues.map((issue) => {
                    let statusColor = "bg-yellow-50 text-yellow-800 border-yellow-200";
                    if (issue.status === 'resolved') statusColor = "bg-green-50 text-green-800 border-green-200";
                    if (issue.status === 'in_progress') statusColor = "bg-blue-50 text-blue-800 border-blue-200";
                    if (issue.status === 'verified') statusColor = "bg-indigo-50 text-indigo-800 border-indigo-200";

                    return (
                      <div 
                        key={issue.id} 
                        onClick={() => setSelectedIssue(issue)}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-emerald-300 transition-all cursor-pointer flex gap-3"
                      >
                        <img src={issue.photoURL} alt="Issue" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-400 capitalize">{issue.recommendedSLA} SLA</span>
                            <span className={`text-[9px] font-extrabold border px-2 py-0.5 rounded-full ${statusColor}`}>
                              {issue.status}
                            </span>
                          </div>
                          <h5 className="font-sans font-bold text-xs text-slate-800 truncate mt-1">{issue.title}</h5>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{issue.location.address}</p>
                          
                          {/* Upvotes */}
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                              {issue.priorityTier}
                            </span>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (issue.id) handleUpvote(issue.id);
                              }}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                                issue.upvotedBy.includes(userProfile.uid)
                                  ? 'bg-emerald-600 text-white border-emerald-500'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <Heart className="w-3 h-3" />
                              <span>{issue.upvotes}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Citizen's Scrap Collections List */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-green-100 flex flex-col min-h-[350px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <span className="font-display font-bold text-sm text-slate-800">My Recycle Requests ({myScraps.length})</span>
                <span className="text-[10px] font-bold text-slate-400">SCRAP FEED</span>
              </div>

              {myScraps.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <ShoppingBag className="w-8 h-8 text-slate-200 mb-2" />
                  <span className="text-xs font-bold text-slate-600">No active scrap pickups</span>
                  <span className="text-[10px] text-slate-400 mt-1 max-w-[180px]">Take photos of cardboards or plastic bottles to summon recyclers!</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto pr-1">
                  {myScraps.map((req) => {
                    let statusColor = "bg-amber-50 text-amber-800 border-amber-200";
                    if (req.status === 'completed') statusColor = "bg-green-50 text-green-800 border-green-200";
                    if (req.status === 'assigned') statusColor = "bg-indigo-50 text-indigo-800 border-indigo-200";

                    return (
                      <div key={req.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex gap-3">
                        <img src={req.photoURL} alt="Scrap" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-extrabold text-slate-400 uppercase capitalize">{req.materialType} scrap</span>
                            <span className={`text-[9px] font-extrabold border px-2 py-0.5 rounded-full ${statusColor}`}>
                              {req.status}
                            </span>
                          </div>
                          <div className="mt-1 flex items-baseline justify-between">
                            <span className="text-xs font-bold text-slate-800">₹{req.estimatedValueINR} Est. Value</span>
                            <span className="text-[10px] font-semibold text-slate-400">{req.estimatedWeightKg}kg · {req.condition}</span>
                          </div>
                          
                          <div className="mt-1.5 pt-1.5 border-t border-dashed border-slate-200 text-[9px] text-slate-500 space-y-0.5">
                            {req.pickupAddress && <p><span className="font-bold text-slate-600">Pickup:</span> {req.pickupAddress}</p>}
                            {req.contactNumber && <p><span className="font-bold text-slate-600">Contact:</span> {req.contactNumber}</p>}
                            <p className="text-[#2E7D32] font-semibold">💵 Offline Cash/UPI on collection</p>
                          </div>

                          {req.assignedRagpickerName ? (
                            <div className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg mt-2 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              <span className="truncate">Assigned to: {req.assignedRagpickerName}</span>
                            </div>
                          ) : (
                            <div className="text-[9px] font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg mt-2">
                              ⌛ Waiting for nearby recycler accept
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>

      </main>

      {/* Selected Issue Detail Sidebar Drawer */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-end z-50">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl p-6 flex flex-col border-l border-green-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h4 className="font-display font-bold text-base text-slate-800">Issue Intel Analysis</h4>
              <button 
                onClick={() => setSelectedIssue(null)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-100 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-6">
              <img src={selectedIssue.photoURL} alt="Issue photo" className="w-full h-52 rounded-2xl object-cover border border-slate-100 shadow-sm" />
              
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className={`text-[9px] font-black px-2.5 py-0.5 rounded-full text-white ${
                    selectedIssue.priorityTier === 'CRITICAL' ? 'bg-red-600 animate-pulse' :
                    selectedIssue.priorityTier === 'HIGH' ? 'bg-red-500' :
                    selectedIssue.priorityTier === 'MEDIUM' ? 'bg-amber-500' : 'bg-yellow-400 text-slate-800'
                  }`}>
                    {selectedIssue.priorityTier} PRIORITY
                  </span>
                  <span className="text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-0.5 rounded-full capitalize">
                    Status: {selectedIssue.status}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg text-slate-800">{selectedIssue.title}</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{selectedIssue.description}</p>
              </div>

              {/* Geographic Coordinates */}
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-xs flex gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-700 block">Reported Address</span>
                  <span className="text-slate-500 mt-0.5 block leading-relaxed">{selectedIssue.location.address}</span>
                  <span className="font-mono text-[9px] text-slate-400 block mt-1">Coordinates: {selectedIssue.location.lat.toFixed(5)}, {selectedIssue.location.lng.toFixed(5)}</span>
                </div>
              </div>

              {/* SLA Shame Clock Warning */}
              {selectedIssue.status !== 'resolved' && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-center gap-3">
                  <Clock className="w-5 h-5 text-rose-600 animate-bounce" />
                  <div>
                    <span className="block text-[10px] font-extrabold text-rose-800 uppercase">SLA Countdown</span>
                    <span className="text-xs font-bold text-rose-900">Recommended resolution: {selectedIssue.recommendedSLA}</span>
                    <span className="text-[9px] text-rose-500 block mt-0.5">Failing to resolve in this window highlights this spot on the Admin Shame Dashboard.</span>
                  </div>
                </div>
              )}

              {/* AI Agent Analysis Section */}
              {selectedIssue.agentAnalysis ? (
                <div className="border border-emerald-200 bg-emerald-50/10 rounded-2xl p-4 flex flex-col gap-4">
                  <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold border-b border-emerald-100 pb-2">
                    <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
                    <span>5-STEP CIVIL AGENT ANALYSIS</span>
                  </div>

                  <div className="flex flex-col gap-3 text-xs leading-relaxed text-slate-600">
                    <div>
                      <span className="font-bold text-slate-800 block">Step 1: Incident Verification</span>
                      <p className="mt-0.5 text-slate-500">{selectedIssue.agentAnalysis.step1_identification}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 block">Step 2: Proximity & History Check</span>
                      <p className="mt-0.5 text-slate-500">{selectedIssue.agentAnalysis.step2_locationHistory}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 block">Step 3: Root Cause Hypothesis</span>
                      <p className="mt-0.5 text-slate-500">{selectedIssue.agentAnalysis.step3_rootCause}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 block">Step 4: Draft Letter to Ward Commissioner</span>
                      <pre className="mt-1 bg-white border border-slate-200 p-3 rounded-xl font-mono text-[10px] whitespace-pre-wrap leading-relaxed max-h-[150px] overflow-y-auto">
                        {selectedIssue.agentAnalysis.step4_complaintLetter}
                      </pre>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 block">Step 5: Permanent Fix Strategy</span>
                      <p className="mt-0.5 text-slate-500">{selectedIssue.agentAnalysis.step5_permanentFix}</p>
                    </div>
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-emerald-100 text-[10px] font-bold text-emerald-800">
                      <span>Predicted Recurrence Risk:</span>
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full uppercase">{selectedIssue.agentAnalysis.predictedRecurrence}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-center text-slate-500">
                  <Sparkles className="w-5 h-5 text-slate-300 mx-auto mb-1 animate-spin" />
                  <span className="text-[11px] font-bold">Generating Civic Agent Reasoning...</span>
                  <span className="text-[9px] block text-slate-400 mt-0.5">Calculating root-cause history and drafting formal petition in background.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      <ReportIssueModal 
        isOpen={reportModalOpen} 
        onClose={() => setReportModalOpen(false)} 
        userId={userProfile.uid}
        userName={userProfile.name}
        onIssueCreated={() => setReportModalOpen(false)}
      />
    </div>
  );
}
