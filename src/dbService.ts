import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  arrayUnion,
  arrayRemove,
  Timestamp,
  increment
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { Issue, ScrapRequest, UserProfile, UserRole, Comment, AgentAnalysis } from './types';
import { DEMO_ISSUES, DEMO_SCRAP_REQUESTS, DEMO_USERS } from './mockData';

// Safe helper to determine if we are connected to Firebase or using mock/localStorage
const isFirebaseReady = (): boolean => {
  try {
    return !!db && !!auth;
  } catch (e) {
    return false;
  }
};

// LOCAL STORAGE FALLBACKS
const getLocalIssues = (): Issue[] => {
  const local = localStorage.getItem('swachhai_issues');
  if (!local) {
    localStorage.setItem('swachhai_issues', JSON.stringify(DEMO_ISSUES));
    return DEMO_ISSUES;
  }
  try {
    return JSON.parse(local);
  } catch (e) {
    return DEMO_ISSUES;
  }
};

const issueListeners = new Set<(issues: Issue[]) => void>();
const scrapListeners = new Set<(requests: ScrapRequest[]) => void>();

const notifyIssueListeners = () => {
  const current = getLocalIssues();
  issueListeners.forEach(cb => {
    try { cb(current); } catch (e) { console.error(e); }
  });
};

const notifyScrapListeners = () => {
  const current = getLocalScrapRequests();
  scrapListeners.forEach(cb => {
    try { cb(current); } catch (e) { console.error(e); }
  });
};

const saveLocalIssues = (issues: Issue[]) => {
  localStorage.setItem('swachhai_issues', JSON.stringify(issues));
  notifyIssueListeners();
};

const getLocalScrapRequests = (): ScrapRequest[] => {
  const local = localStorage.getItem('swachhai_scrap_requests');
  if (!local) {
    localStorage.setItem('swachhai_scrap_requests', JSON.stringify(DEMO_SCRAP_REQUESTS));
    return DEMO_SCRAP_REQUESTS;
  }
  try {
    return JSON.parse(local);
  } catch (e) {
    return DEMO_SCRAP_REQUESTS;
  }
};

const saveLocalScrapRequests = (requests: ScrapRequest[]) => {
  localStorage.setItem('swachhai_scrap_requests', JSON.stringify(requests));
  notifyScrapListeners();
};

const getLocalUser = (uid: string): UserProfile | null => {
  const users = localStorage.getItem('swachhai_users');
  if (!users) {
    const demoUser = DEMO_USERS.find(u => u.uid === uid) || null;
    return demoUser;
  }
  try {
    const parsed = JSON.parse(users);
    return parsed[uid] || DEMO_USERS.find(u => u.uid === uid) || null;
  } catch (e) {
    return null;
  }
};

const saveLocalUser = (user: UserProfile) => {
  let users: any = {};
  const local = localStorage.getItem('swachhai_users');
  if (local) {
    try { users = JSON.parse(local); } catch(e){}
  }
  users[user.uid] = user;
  localStorage.setItem('swachhai_users', JSON.stringify(users));
};

// USER PROFILE MANAGEMENT
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseReady()) {
    return getLocalUser(uid);
  }
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data() as UserProfile;
    }
    return null;
  } catch (e) {
    console.warn("Firestore fetch error, fallback to local user profile", e);
    return getLocalUser(uid);
  }
}

export async function createUserProfile(profile: UserProfile): Promise<void> {
  saveLocalUser(profile);
  if (!isFirebaseReady()) return;
  try {
    await setDoc(doc(db, 'users', profile.uid), profile);
  } catch (e) {
    console.error("Firestore save error:", e);
  }
}

export async function updateUserGreenPoints(uid: string, pointsDelta: number, badgeToAdd?: string): Promise<void> {
  const localUser = getLocalUser(uid);
  if (localUser) {
    localUser.greenPoints = Math.max(0, localUser.greenPoints + pointsDelta);
    if (badgeToAdd && !localUser.badges.includes(badgeToAdd)) {
      localUser.badges.push(badgeToAdd);
    }
    saveLocalUser(localUser);
  }

  if (!isFirebaseReady()) return;
  try {
    const userRef = doc(db, 'users', uid);
    const updates: any = {
      greenPoints: increment(pointsDelta)
    };
    if (badgeToAdd) {
      updates.badges = arrayUnion(badgeToAdd);
    }
    await updateDoc(userRef, updates);
  } catch (e) {
    console.error("Firestore update points error:", e);
  }
}

// REALTIME ISSUES SYNC
export function subscribeToIssues(callback: (issues: Issue[]) => void): () => void {
  // Always register in local Pub/Sub to receive instant memory updates
  issueListeners.add(callback);
  
  // Call immediately with current local issues for 0ms visual load
  callback(getLocalIssues());

  let unsubFirestore = () => {};

  if (isFirebaseReady()) {
    try {
      const q = query(collection(db, 'issues'), orderBy('createdAt', 'desc'));
      unsubFirestore = onSnapshot(q, (snapshot) => {
        const firestoreIssues: Issue[] = [];
        snapshot.forEach((doc) => {
          firestoreIssues.push({ id: doc.id, ...doc.data() } as Issue);
        });

        if (firestoreIssues.length > 0) {
          const local = getLocalIssues();
          const localOnly = local.filter(i => i.id?.startsWith('issue-local-'));
          const uniqueLocalOnly = localOnly.filter(l => 
            !firestoreIssues.some(f => f.title === l.title && f.createdBy === l.createdBy)
          );
          
          const merged = [...uniqueLocalOnly, ...firestoreIssues];
          // Save silently to local storage without notifying to prevent infinite loop
          localStorage.setItem('swachhai_issues', JSON.stringify(merged));
          callback(merged);
        } else {
          callback(getLocalIssues());
        }
      }, (error) => {
        console.warn("Firestore subscription failed, using local storage", error);
        callback(getLocalIssues());
      });
    } catch (e) {
      console.warn("Firestore query build failed, fallback to local", e);
    }
  }

  return () => {
    issueListeners.delete(callback);
    unsubFirestore();
  };
}

// CREATE ISSUE
export async function createIssue(issue: Omit<Issue, 'id'>): Promise<string> {
  const localIssues = getLocalIssues();
  const id = `issue-local-${Date.now()}`;
  const newLocalIssue: Issue = { id, ...issue };
  localIssues.unshift(newLocalIssue);
  saveLocalIssues(localIssues);

  // Award green points: +10 for reporting
  await updateUserGreenPoints(issue.createdBy, 10, "First Reporter");

  if (!isFirebaseReady()) {
    return id;
  }

  try {
    const docRef = await addDoc(collection(db, 'issues'), {
      ...issue,
      createdAt: Timestamp.now()
    });
    return docRef.id;
  } catch (e) {
    console.error("Error creating Firestore issue:", e);
    return id;
  }
}

// UPVOTE ISSUE
export async function upvoteIssue(issueId: string, userId: string): Promise<void> {
  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  if (index !== -1) {
    const issue = localIssues[index];
    if (issue.upvotedBy.includes(userId)) {
      issue.upvotedBy = issue.upvotedBy.filter(uid => uid !== userId);
      issue.upvotes = Math.max(0, issue.upvotes - 1);
    } else {
      issue.upvotedBy.push(userId);
      issue.upvotes += 1;
      
      // Auto upgrade status to 'verified' at 3+ upvotes
      if (issue.status === 'reported' && issue.upvotes >= 3) {
        issue.status = 'verified';
      }
      
      // Award green points to creator (+5 per upvote received)
      await updateUserGreenPoints(issue.createdBy, 5);
      if (issue.upvotes >= 10) {
        await updateUserGreenPoints(issue.createdBy, 0, "Verified Hero");
      }
    }
    saveLocalIssues(localIssues);
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    const issueRef = doc(db, 'issues', issueId);
    const issueSnap = await getDoc(issueRef);
    if (issueSnap.exists()) {
      const issueData = issueSnap.data();
      const upvotedBy = issueData.upvotedBy || [];
      const hasUpvoted = upvotedBy.includes(userId);
      
      if (hasUpvoted) {
        await updateDoc(issueRef, {
          upvotedBy: arrayRemove(userId),
          upvotes: increment(-1)
        });
      } else {
        const newUpvotes = (issueData.upvotes || 0) + 1;
        const updates: any = {
          upvotedBy: arrayUnion(userId),
          upvotes: increment(1)
        };
        
        if (issueData.status === 'reported' && newUpvotes >= 3) {
          updates.status = 'verified';
        }
        await updateDoc(issueRef, updates);
        
        // Award points to creator
        await updateUserGreenPoints(issueData.createdBy, 5);
      }
    }
  } catch (e) {
    console.error("Error upvoting Firestore issue:", e);
  }
}

// ASSIGN / ACCEPT ISSUE JOB
export async function acceptIssueJob(issueId: string, ragpickerId: string, ragpickerName: string): Promise<void> {
  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  if (index !== -1) {
    localIssues[index].status = 'in_progress';
    localIssues[index].assignedTo = ragpickerId;
    localIssues[index].assignedName = ragpickerName;
    saveLocalIssues(localIssues);
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    const issueRef = doc(db, 'issues', issueId);
    await updateDoc(issueRef, {
      status: 'in_progress',
      assignedTo: ragpickerId,
      assignedName: ragpickerName
    });
  } catch (e) {
    console.error("Error assigning job:", e);
  }
}

// RESOLVE ISSUE JOB
export async function resolveIssueJob(issueId: string, proofPhotoURL: string): Promise<void> {
  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  let reporterUid = "";
  if (index !== -1) {
    const issue = localIssues[index];
    issue.status = 'resolved';
    issue.proofPhotoURL = proofPhotoURL;
    issue.resolvedAt = new Date();
    reporterUid = issue.createdBy;
    saveLocalIssues(localIssues);

    if (issue.assignedTo) {
      // Award points to ragpicker (+15 points for resolving)
      await updateUserGreenPoints(issue.assignedTo, 15, "Area Guardian");
      
      // Update jobs completed
      const rag = getLocalUser(issue.assignedTo);
      if (rag) {
        rag.jobsCompleted = (rag.jobsCompleted || 0) + 1;
        saveLocalUser(rag);
      }
    }
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    const issueRef = doc(db, 'issues', issueId);
    const issueSnap = await getDoc(issueRef);
    if (issueSnap.exists()) {
      const issueData = issueSnap.data();
      await updateDoc(issueRef, {
        status: 'resolved',
        proofPhotoURL,
        resolvedAt: Timestamp.now()
      });

      if (issueData.assignedTo) {
        await updateUserGreenPoints(issueData.assignedTo, 15, "Area Guardian");
        const userRef = doc(db, 'users', issueData.assignedTo);
        await updateDoc(userRef, {
          jobsCompleted: increment(1)
        });
      }
    }
  } catch (e) {
    console.error("Error resolving job in Firestore:", e);
  }
}

// SAVE AI AGENT ANALYSIS
export async function saveAgentAnalysis(issueId: string, analysis: AgentAnalysis): Promise<void> {
  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  if (index !== -1) {
    localIssues[index].agentAnalysis = analysis;
    saveLocalIssues(localIssues);
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    await updateDoc(doc(db, 'issues', issueId), {
      agentAnalysis: analysis
    });
  } catch (e) {
    console.error("Error saving agent analysis:", e);
  }
}

// ADD COMMENT WITH OPTIONAL AI ESCALATION
export async function addCommentToIssue(
  issueId: string, 
  commentText: string, 
  userId: string, 
  userName: string,
  sentimentScore?: number
): Promise<void> {
  const newComment: Comment = {
    text: commentText,
    userId,
    userName,
    sentimentScore,
    createdAt: new Date()
  };

  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  if (index !== -1) {
    localIssues[index].comments.push(newComment);
    saveLocalIssues(localIssues);
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    const issueRef = doc(db, 'issues', issueId);
    await updateDoc(issueRef, {
      comments: arrayUnion({
        ...newComment,
        createdAt: Timestamp.now()
      })
    });
  } catch (e) {
    console.error("Error adding comment in Firestore:", e);
  }
}

// UPDATE ISSUE PRIORITY DIRECTLY (from Sentiment Scorer)
export async function updateIssuePriority(issueId: string, newPriority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'): Promise<void> {
  const localIssues = getLocalIssues();
  const index = localIssues.findIndex(i => i.id === issueId);
  if (index !== -1) {
    localIssues[index].priorityTier = newPriority;
    saveLocalIssues(localIssues);
  }

  if (!isFirebaseReady() || issueId.startsWith('issue-local-')) return;

  try {
    await updateDoc(doc(db, 'issues', issueId), {
      priorityTier: newPriority
    });
  } catch (e) {
    console.error("Error updating priority tier:", e);
  }
}

// REALTIME SCRAP REQUESTS SYNC
export function subscribeToScrapRequests(callback: (requests: ScrapRequest[]) => void): () => void {
  // Always register in local Pub/Sub to receive instant memory updates
  scrapListeners.add(callback);
  
  // Call immediately with current local requests for 0ms visual load
  callback(getLocalScrapRequests());

  let unsubFirestore = () => {};

  if (isFirebaseReady()) {
    try {
      const q = query(collection(db, 'scrapRequests'), orderBy('createdAt', 'desc'));
      unsubFirestore = onSnapshot(q, (snapshot) => {
        const firestoreRequests: ScrapRequest[] = [];
        snapshot.forEach((doc) => {
          firestoreRequests.push({ id: doc.id, ...doc.data() } as ScrapRequest);
        });

        if (firestoreRequests.length > 0) {
          const local = getLocalScrapRequests();
          const localOnly = local.filter(r => r.id?.startsWith('scrap-local-'));
          const uniqueLocalOnly = localOnly.filter(l => 
            !firestoreRequests.some(f => f.citizenId === l.citizenId && f.materialType === l.materialType && f.estimatedWeightKg === l.estimatedWeightKg)
          );

          const merged = [...uniqueLocalOnly, ...firestoreRequests];
          // Save silently to local storage without notifying to prevent infinite loop
          localStorage.setItem('swachhai_scrap_requests', JSON.stringify(merged));
          callback(merged);
        } else {
          callback(getLocalScrapRequests());
        }
      }, (error) => {
        console.warn("Firestore scrap subscription failed, using local storage", error);
        callback(getLocalScrapRequests());
      });
    } catch (e) {
      console.warn("Firestore query build failed for scrap, fallback", e);
    }
  }

  return () => {
    scrapListeners.delete(callback);
    unsubFirestore();
  };
}

// CREATE SCRAP REQUEST
export async function createScrapRequest(request: Omit<ScrapRequest, 'id'>): Promise<string> {
  const localRequests = getLocalScrapRequests();
  const id = `scrap-local-${Date.now()}`;
  const newLocalRequest: ScrapRequest = { id, ...request };
  localRequests.unshift(newLocalRequest);
  saveLocalScrapRequests(localRequests);

  // Award points to citizen for recycling (+20 points)
  await updateUserGreenPoints(request.citizenId, 20, "Recycler Champion");

  if (!isFirebaseReady()) {
    return id;
  }

  try {
    const docRef = await addDoc(collection(db, 'scrapRequests'), {
      ...request,
      createdAt: Timestamp.now()
    });
    return docRef.id;
  } catch (e) {
    console.error("Error creating scrap request:", e);
    return id;
  }
}

// RAGPICKER ACCEPTS SCRAP PICKUP
export async function acceptScrapPickup(requestId: string, ragpickerId: string, ragpickerName: string): Promise<void> {
  const localRequests = getLocalScrapRequests();
  const index = localRequests.findIndex(r => r.id === requestId);
  if (index !== -1) {
    localRequests[index].status = 'assigned';
    localRequests[index].assignedRagpickerId = ragpickerId;
    localRequests[index].assignedRagpickerName = ragpickerName;
    saveLocalScrapRequests(localRequests);
  }

  if (!isFirebaseReady() || requestId.startsWith('scrap-local-')) return;

  try {
    const requestRef = doc(db, 'scrapRequests', requestId);
    await updateDoc(requestRef, {
      status: 'assigned',
      assignedRagpickerId: ragpickerId,
      assignedRagpickerName: ragpickerName
    });
  } catch (e) {
    console.error("Error assigning scrap pickup:", e);
  }
}

// RAGPICKER COMPLETES SCRAP PICKUP
export async function completeScrapPickup(requestId: string): Promise<void> {
  const localRequests = getLocalScrapRequests();
  const index = localRequests.findIndex(r => r.id === requestId);
  if (index !== -1) {
    const req = localRequests[index];
    req.status = 'completed';
    req.completedAt = new Date();
    saveLocalScrapRequests(localRequests);

    if (req.assignedRagpickerId) {
      // Award points to ragpicker (+20 points)
      await updateUserGreenPoints(req.assignedRagpickerId, 20, "Recycler Champion");
      
      const rag = getLocalUser(req.assignedRagpickerId);
      if (rag) {
        rag.jobsCompleted = (rag.jobsCompleted || 0) + 1;
        saveLocalUser(rag);
      }
    }
  }

  if (!isFirebaseReady() || requestId.startsWith('scrap-local-')) return;

  try {
    const requestRef = doc(db, 'scrapRequests', requestId);
    const snap = await getDoc(requestRef);
    if (snap.exists()) {
      const data = snap.data();
      await updateDoc(requestRef, {
        status: 'completed',
        completedAt: Timestamp.now()
      });

      if (data.assignedRagpickerId) {
        await updateUserGreenPoints(data.assignedRagpickerId, 20, "Recycler Champion");
        const userRef = doc(db, 'users', data.assignedRagpickerId);
        await updateDoc(userRef, {
          jobsCompleted: increment(1)
        });
      }
    }
  } catch (e) {
    console.error("Error completing scrap pickup in Firestore:", e);
  }
}
