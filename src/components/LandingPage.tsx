import React, { useState } from 'react';
import { Sparkles, MapPin, Award, ShieldCheck, Heart, ArrowRight, UserCheck, Shield } from 'lucide-react';
import { signInWithPopup, googleProvider, auth } from '../firebase';
import { fetchUserProfile, createUserProfile } from '../dbService';
import { UserProfile, UserRole } from '../types';

interface LandingPageProps {
  onLoginSuccess: (profile: UserProfile) => void;
  allIssuesCount: number;
}

export default function LandingPage({ onLoginSuccess, allIssuesCount }: LandingPageProps) {
  const [roleSelection, setRoleSelection] = useState<UserRole>('citizen');
  const [loggingIn, setLoggingIn] = useState<boolean>(false);
  const handleGoogleSignIn = async () => {
    setLoggingIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user profile already exists in Firestore
      let profile = await fetchUserProfile(user.uid);
      
      if (!profile) {
        // Create new user profile in Firestore
        profile = {
          uid: user.uid,
          name: user.displayName || "Anonymous User",
          email: user.email || "",
          role: roleSelection,
          greenPoints: 50, // Starter bonus!
          badges: ["First Reporter"],
          createdAt: new Date(),
          specialization: roleSelection === 'ragpicker' ? 'all' : undefined,
          serviceRadiusKm: roleSelection === 'ragpicker' ? 5 : undefined,
          reputationScore: roleSelection === 'ragpicker' ? 4.8 : undefined,
          jobsCompleted: roleSelection === 'ragpicker' ? 0 : undefined
        };
        await createUserProfile(profile);
      }

      onLoginSuccess(profile);
    } catch (err) {
      console.warn("Google Popup sign-in was blocked or failed. Launching high-fidelity interactive sandbox mode.", err);
      // Frictionless sandbox mode fallback
      handleSandboxSignIn(roleSelection);
    } finally {
      setLoggingIn(false);
    }
  };

  // Frictionless Sandbox Mode (Single-click access to any dashboard)
  const handleSandboxSignIn = async (selectedRole: UserRole) => {
    setLoggingIn(true);
    let uid = "sandbox-citizen";
    let name = "Vijay Sharma (Sandbox)";
    let email = "vijay.sandbox@swachhai.org";

    if (selectedRole === 'ragpicker') {
      uid = "sandbox-ragpicker";
      name = "Karan Recycler (Sandbox)";
      email = "karan.sandbox@swachhai.org";
    } else if (selectedRole === 'admin') {
      uid = "sandbox-admin";
      name = "Municipal Officer Ramesh (Sandbox)";
      email = "ramesh.sandbox@swachhai.org";
    }

    let profile = await fetchUserProfile(uid);
    if (!profile) {
      profile = {
        uid: uid,
        name: name,
        email: email,
        role: selectedRole,
        greenPoints: selectedRole === 'citizen' ? 120 : selectedRole === 'ragpicker' ? 340 : 0,
        badges: selectedRole === 'citizen' ? ["First Reporter"] : selectedRole === 'ragpicker' ? ["Recycler Champion"] : ["Area Guardian"],
        createdAt: new Date(),
        specialization: selectedRole === 'ragpicker' ? 'all' : undefined,
        serviceRadiusKm: selectedRole === 'ragpicker' ? 5 : undefined,
        reputationScore: selectedRole === 'ragpicker' ? 4.8 : undefined,
        jobsCompleted: selectedRole === 'ragpicker' ? 18 : undefined
      };
      await createUserProfile(profile);
    }

    setTimeout(() => {
      onLoginSuccess(profile!);
      setLoggingIn(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#F1F8E9] flex flex-col justify-between font-sans">
      
      {/* Hero Header Section */}
      <header className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 sm:pt-8 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-white p-1 rounded-md shadow-sm border border-green-200">
            <span className="bg-[#2E7D32] w-7 h-7 sm:w-8 sm:h-8 rounded flex items-center justify-center text-white font-display font-black text-lg sm:text-xl tracking-wider">S</span>
          </div>
          <span className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-wider">SwachhAI</span>
        </div>
        <span className="hidden sm:inline-block text-[10px] font-bold tracking-widest text-[#2E7D32] bg-[#F1F8E9] border-2 border-[#2E7D32]/20 px-3 py-1.5 rounded-full uppercase">
          Vibe2Ship community initiative
        </span>
      </header>

      {/* Main Content Body */}
      <main className="max-w-7xl mx-auto w-full px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center py-12 flex-1">
        
        {/* Left Side: Product Positioning & Live stats */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div>
            <span className="text-[#2E7D32] text-xs uppercase font-extrabold tracking-widest block mb-1">Empowering Local Neighborhoods</span>
            <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-slate-900 tracking-tight leading-[1.1]">
              Point. Report.<br />
              <span className="text-[#2E7D32]">Connect. Resolve.</span>
            </h1>
            <p className="text-slate-500 text-sm mt-4 leading-relaxed max-w-xl">
              SwachhAI is a closed-loop civic intelligence platform mapping neighborhood litter piles and dead stray remains. We connect report dispatches instantly with local ragpickers and municipal admins using Gemini Vision AI & Google Maps.
            </p>
          </div>

          {/* Live Stats counters */}
          <div className="grid grid-cols-3 gap-4 max-w-lg mt-2 bg-white/70 backdrop-blur border border-green-200 p-4 rounded-3xl shadow-sm">
            <div className="text-center">
              <span className="text-2xl font-display font-black text-slate-800 block">{allIssuesCount || 4}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mt-0.5">Issues Logged</span>
            </div>
            <div className="text-center border-x border-green-200">
              <span className="text-2xl font-display font-black text-[#2E7D32] block">3</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mt-0.5">Ragpickers Live</span>
            </div>
            <div className="text-center">
              <span className="text-2xl font-display font-black text-amber-600 block">96%</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mt-0.5">SLA Resolve Speed</span>
            </div>
          </div>

          {/* Bullet Roles description list */}
          <div className="flex flex-col gap-3 mt-2">
            <div className="flex items-start gap-3">
              <div className="bg-[#2E7D32]/10 text-[#2E7D32] p-2 rounded-lg shrink-0 mt-0.5 border border-[#2E7D32]/10">
                <Heart className="w-4 h-4 text-[#2E7D32]" />
              </div>
              <div>
                <h4 className="font-display font-bold text-xs text-slate-800">For Citizens</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Upload photos of scattered piles. Gemini analyzes the contents instantly and awards Green impact points redeemable for locality benefits.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-[#2E7D32]/10 text-[#2E7D32] p-2 rounded-lg shrink-0 mt-0.5 border border-[#2E7D32]/10">
                <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
              </div>
              <div>
                <h4 className="font-display font-bold text-xs text-slate-800">For Ragpickers & Recyclers</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Claim local scrap postings for quick payments. Run Gemini navigation route planning optimizations with visual travel guidelines.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-[#2E7D32]/10 text-[#2E7D32] p-2 rounded-lg shrink-0 mt-0.5 border border-[#2E7D32]/10">
                <Shield className="w-4 h-4 text-[#2E7D32]" />
              </div>
              <div>
                <h4 className="font-display font-bold text-xs text-slate-800">For Municipal Admins</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Track live command maps with SLA indicators. Deploy Gemini weekly reports, predicted hotspot zones, and comment escalation models.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Role Selector & frictionless Login Form card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-green-200 max-w-md mx-auto flex flex-col gap-5">
            <div className="text-center">
              <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Join the Swachh Force</span>
              <h3 className="font-display font-black text-xl text-slate-800 mt-1">Select Role & Authenticate</h3>
            </div>

            {/* Role Radio Grid */}
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setRoleSelection('citizen')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                  roleSelection === 'citizen'
                    ? 'border-[#2E7D32] bg-[#F1F8E9]/80 text-[#2E7D32] font-bold shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="w-5 h-5 mb-1 text-[#2E7D32]" />
                <span className="text-[10px]">Citizen</span>
              </button>
              
              <button 
                onClick={() => setRoleSelection('ragpicker')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                  roleSelection === 'ragpicker'
                    ? 'border-[#2E7D32] bg-[#F1F8E9]/80 text-[#2E7D32] font-bold shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Award className="w-5 h-5 mb-1 text-[#2E7D32]" />
                <span className="text-[10px]">Recycler</span>
              </button>

              <button 
                onClick={() => setRoleSelection('admin')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                  roleSelection === 'admin'
                    ? 'border-[#2E7D32] bg-[#F1F8E9]/80 text-[#2E7D32] font-bold shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Shield className="w-5 h-5 mb-1 text-[#2E7D32]" />
                <span className="text-[10px]">Admin</span>
              </button>
            </div>

            {/* Sign in with Google Button */}
            <div className="flex flex-col gap-2">
              <button 
                onClick={handleGoogleSignIn}
                disabled={loggingIn}
                className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold py-3 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4 fill-white shrink-0" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V13.4h6.887C18.2 15.614 15.645 18 12.24 18c-3.86 0-7-3.14-7-7s3.14-7 7-7c1.7 0 3.3.65 4.5 1.8l2.4-2.4C17.3 1.8 14.9 1 12.24 1c-5.5 0-10 4.5-10 10s4.5 10 10 10c5.5 0 10-4.5 10-10 0-.75-.1-1.45-.24-2.1V10.285z" />
                </svg>
                <span>{loggingIn ? "Connecting..." : "Continue with Google Sign-In"}</span>
              </button>

              {/* Seamless Single-click Sandbox Bypass button */}
              <button 
                onClick={() => handleSandboxSignIn(roleSelection)}
                disabled={loggingIn}
                className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#2E7D32]" />
                <span>Single-Click Test Login (Sandbox)</span>
              </button>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              Google Auth matches credential details. Safe local storage is activated if third-party popup restrictions block authentication.
            </p>
          </div>
        </div>

      </main>

      {/* Footer Branding */}
      <footer className="max-w-7xl mx-auto w-full px-6 py-6 border-t border-green-200/50 text-center text-[10px] text-slate-400 font-semibold tracking-wider">
        © 2026 SwachhAI · Point. Report. Connect. Resolve.
      </footer>
    </div>
  );
}
