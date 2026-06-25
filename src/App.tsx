/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, auth, signOut } from './firebase';
import { fetchUserProfile } from './dbService';
import { UserProfile } from './types';
import LandingPage from './components/LandingPage';
import CitizenDashboard from './components/CitizenDashboard';
import RagpickerDashboard from './components/RagpickerDashboard';
import AdminDashboard from './components/AdminDashboard';
import { subscribeToIssues } from './dbService';
import { Sparkles } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

export default function App() {
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('swachhai_active_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [totalIssues, setTotalIssues] = useState<number>(4); // Default stats

  // Subscribe to real-time issues count for Landing Page stats
  useEffect(() => {
    const unsub = subscribeToIssues((issuesList) => {
      setTotalIssues(issuesList.length);
    });
    return () => unsub();
  }, []);

  // Sync Firebase authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const profile = await fetchUserProfile(user.uid);
          if (profile) {
            setCurrentUserProfile(profile);
            localStorage.setItem('swachhai_active_user', JSON.stringify(profile));
          }
        } catch (err) {
          console.error("Failed to load user profile", err);
        }
      } else {
        // In an iframe environment, Firebase Auth might return null on refresh due to third-party storage restrictions.
        // We do NOT automatically clear the session here to prevent auto-logout on refresh.
        // The session is only cleared when the user explicitly clicks "Sign Out".
      }
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  // Background refresh profile on mount if we already have a saved user
  useEffect(() => {
    const saved = localStorage.getItem('swachhai_active_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as UserProfile;
        fetchUserProfile(parsed.uid).then((freshProfile) => {
          if (freshProfile) {
            setCurrentUserProfile(freshProfile);
            localStorage.setItem('swachhai_active_user', JSON.stringify(freshProfile));
          }
        }).catch(err => console.warn("Failed to background refresh profile on mount", err));
      } catch (e) {}
    }
  }, []);

  // Handle logout
  const handleLogout = async () => {
    setAuthChecking(true);
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Auth sign-out failed, clearing local sessions");
    }
    localStorage.removeItem('swachhai_active_user');
    setCurrentUserProfile(null);
    setAuthChecking(false);
  };

  // Handle login success from landing page
  const handleLoginSuccess = (profile: UserProfile) => {
    localStorage.setItem('swachhai_active_user', JSON.stringify(profile));
    setCurrentUserProfile(profile);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F1F8E9] flex flex-col items-center justify-center">
        <Sparkles className="w-12 h-12 text-emerald-700 animate-spin" />
        <h3 className="font-display font-black text-slate-800 text-lg mt-4">SwachhAI Live Engine</h3>
        <p className="text-xs text-slate-400 mt-1 font-semibold tracking-wider">Syncing civic ledger...</p>
      </div>
    );
  }

  // Route views based on logged user profile role
  let viewElement: React.ReactNode;
  if (!currentUserProfile) {
    viewElement = (
      <LandingPage 
        onLoginSuccess={handleLoginSuccess} 
        allIssuesCount={totalIssues}
      />
    );
  } else {
    switch (currentUserProfile.role) {
      case 'citizen':
        viewElement = (
          <CitizenDashboard 
            userProfile={currentUserProfile} 
            onLogout={handleLogout} 
          />
        );
        break;
      case 'ragpicker':
        viewElement = (
          <RagpickerDashboard 
            userProfile={currentUserProfile} 
            onLogout={handleLogout} 
          />
        );
        break;
      case 'admin':
        viewElement = (
          <AdminDashboard 
            userProfile={currentUserProfile} 
            onLogout={handleLogout} 
          />
        );
        break;
      default:
        viewElement = (
          <LandingPage 
            onLoginSuccess={handleLoginSuccess} 
            allIssuesCount={totalIssues}
          />
        );
    }
  }

  return (
    <>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px',
            borderRadius: '12px',
            background: '#333',
            color: '#fff',
          },
        }}
      />
      {viewElement}
    </>
  );
}
