'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { getApiUrl, normalizeImageUrl } from '@/lib/api';
import { getPlatformConfig } from '@/lib/platformConfig';
import { WORKSPACE_LOST_EVENT, WORKSPACE_NOT_AVAILABLE, setActiveWorkspaceId, workspaceHeaders } from '../lib/workspace';

/**
 * Availability time structure from API
 */
export interface AvailabilityTime {
  hour: number;
  minute: number;
  second: number;
  nano: number;
}

/**
 * Availability day structure from API
 */
export interface UserAvailability {
  id?: string;
  dayOfWeek: string;
  startTime: AvailabilityTime;
  endTime: AvailabilityTime;
}

/**
 * Skill structure from API
 * Supports both skillPercentage (old format) and proficiencyLevel (new format)
 */
export interface UserSkill {
  id?: string;
  name: string;
  skillPercentage?: number;    // Old API format
  proficiencyLevel?: number;   // New API format (profile-summary)
}

/**
 * Equipment structure from API
 */
export interface UserEquipment {
  id?: string;
  name: string;
}

/**
 * Education level structure from API
 */
export interface UserEducation {
  id?: string;
  degree: string;
  institution: string;
  startDate: string;
  endDate: string;
  description: string;
}

/**
 * Certification/Training structure from API
 */
export interface UserCertification {
  id?: string;
  title: string;
  institution: string;
  yearObtained: string;
  description: string;
  type: 'TRAINING' | 'CERTIFICATION';
}

/**
 * Project structure from API
 */
export interface UserProject {
  id?: string;
  title: string;
  description: string;
  year: number;
  projectImage?: string;
}

/**
 * Work Experience structure from API
 */
export interface UserWorkExperience {
  id?: string;
  position: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
}

/**
 * User data stored in dashboard auth context
 */
export interface DashboardUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  customerId: string;
  customerType: string;
  profilePicture?: string;
  coverPicture?: string;
  address?: string;
  about?: string;
  professionalPhilosophy?: string;
  /** The username other people see. Photographers choose it; empty until they do. */
  preferredUsername?: string;
  displayName?: string;
  /** True for a photographer who has not chosen a username yet: the dashboard prompts for it. */
  needsUsername?: boolean;
  specialties?: string[];
  // Language codes the photographer speaks (EN, FR, RW, SWA, SPA, CHI).
  // Required by /update-important-details going forward; legacy rows
  // may still come back undefined/empty until the photographer next
  // saves their profile.
  spokenLanguages?: string[];
  rating?: number;
  availabilities?: UserAvailability[];
  projects?: UserProject[];
  professionalSkills?: UserSkill[];
  equipments?: UserEquipment[];
  educationLevels?: UserEducation[];
  certifications?: UserCertification[];
  trainings?: UserCertification[];
  workExperiences?: UserWorkExperience[];
  // New fields from profile-summary endpoint
  joinedFrom?: string;
  reviews?: {
    id: string;
    reviewer: { id: string; firstName: string; lastName: string; profilePicture?: string; customerType?: string };
    rating: number;
    review: string;
    images?: string[];
    createdAt?: string;
  }[];
  completedEvents?: number;
  // Booking acceptance rate (0-100 whole percent), null when the photographer
  // hasn't responded to any booking yet. Dashboard profile stat only.
  acceptanceRate?: number | null;
  acceptedBookings?: number;
  respondedBookings?: number;
  pendingChangesCount?: number;
  packages?: unknown[];
  profileReviewStatus?: string;
  reviewComment?: string;
  kycStatus?: string;
  preferredWithdrawalVerification?: string;
  twoFactorEnabled?: boolean;
  /**
   * Server-computed profile completion percentage (0-100). Authoritative:
   * the photographer dashboard layout gates navigation on this, so don't
   * shadow it with a client-side recomputation.
   */
  completionPercentage?: number;
  /**
   * RBAC team-member flags from the backend (PhotographerResponseDTO).
   * isTeamMember=true means this signed-in customer is an invited member
   * under another customer (the owner of `organizationOwnerId`). The
   * dashboard reads isTeamMember to bypass owner-only gates such as the
   * profile-completion redirect - team members don't own that profile.
   * Synced on every profile refresh, so no async permission round-trip
   * is needed for first-render decisions.
   */
  organizationOwnerId?: string;
  isTeamMember?: boolean;
}

/**
 * Dashboard Auth context type definition
 */
interface AuthContextType {
  user: DashboardUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => void;
  refreshToken: () => Promise<boolean>;
  updateUser: (userData: Partial<DashboardUser>) => void;
  refreshUserProfile: () => Promise<boolean>;
}

const AUTH_TOKEN_KEY = 'authToken';
const AUTH_USER_KEY = 'authUser';
const REFRESH_TOKEN_KEY = 'refreshToken';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Auth tokens are never held in JS-accessible storage on this origin.
 *
 * Historically the JWT was written to localStorage and a non-HttpOnly cookie
 * so dashboardAuthFetch could attach it as a Bearer header. That made it
 * stealable via any XSS that executed on any dashboard page.
 *
 * Two HttpOnly cookies scoped to .connekyt.com, both set by the backend on
 * login, carry the session instead. `amoria_auth` is the access token and
 * rides on every API call made with `credentials: 'include'`. `amoria_refresh`
 * is the refresh token, path-scoped to the backend's auth surface, so it
 * reaches /api/remote/auth/refresh-token and nothing else (CONN-AUTH-2). A
 * refresh is therefore a POST with an empty body: the browser supplies the
 * proof and the backend answers with fresh cookies. JS never reads or writes
 * either token, and there is deliberately no function here that could.
 */

/**
 * Atomically clear auth from all storage locations
 */
function clearAuthFromStorage(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    document.cookie = 'authToken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'userRole=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'ckws=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    localStorage.removeItem('connekyt:workspace');
    document.cookie = 'refreshToken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  } catch (error) {
    console.error('[Dashboard Auth] Failed to clear auth storage:', error);
  }
}

/**
 * Get token from cookie
 */
function getCookieToken(): string | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';');
  const tokenCookie = cookies.find(c => c.trim().startsWith('authToken='));
  if (tokenCookie) {
    return tokenCookie.split('=')[1];
  }
  return null;
}

/**
 * One-shot migration: clear any legacy JWTs lingering in localStorage or the
 * old authToken cookie from before cookie-only auth shipped. Runs once per
 * page load on the client; is cheap and idempotent after that.
 */
function clearLegacyJwtStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('authToken');
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    document.cookie = 'authToken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'refreshToken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  } catch {
    // Storage can be blocked in some privacy modes. ignore.
  }
}

/**
 * Map professional skills to support both API formats (skillPercentage and proficiencyLevel)
 */
function mapProfessionalSkills(skills: Array<{
  id?: string;
  name: string;
  proficiencyLevel?: number;
  skillPercentage?: number;
}>): UserSkill[] {
  return skills.map(skill => ({
    id: skill.id,
    name: skill.name,
    skillPercentage: skill.skillPercentage ?? skill.proficiencyLevel ?? 0,
    proficiencyLevel: skill.proficiencyLevel ?? skill.skillPercentage ?? 0,
  }));
}

/**
 * Token refresh mutex. prevents multiple simultaneous refresh attempts
 */
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

/**
 * Renew the session through the refresh endpoint. The request carries no
 * token: the amoria_refresh HttpOnly cookie is the proof, and the response's
 * Set-Cookie headers are the result, so there is nothing for JS to store.
 * A mutex collapses concurrent 401s in this tab into one refresh, which also
 * keeps two in-flight rotations of the same token from being mistaken for a
 * replay. Resolves true when the backend renewed the session.
 */
async function attemptDashboardTokenRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) return refreshPromise;
  isRefreshing = true;

  refreshPromise = (async () => {
    try {
      const response = await fetch(
        `${getApiUrl()}/api/remote/auth/refresh-token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
          credentials: 'include',
        }
      );
      if (!response.ok) {
        console.warn(`[Dashboard Auth] Session could not be renewed (${response.status})`);
        return false;
      }
      // HTTP 200 with action 0 is a failure on this API; always check action.
      const data = await response.json();
      const renewed = data?.action === 1;
      if (renewed) console.log('[Dashboard Auth] Session renewed');
      else console.warn('[Dashboard Auth] Session could not be renewed:', data?.message);
      return renewed;
    } catch (error) {
      console.error('[Dashboard Auth] Token refresh failed:', error);
      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Map API profile data to DashboardUser format
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfileData(data: any): DashboardUser {
  return {
    id: data.id || '',
    firstName: data.firstName || '',
    lastName: data.lastName || '',
    email: data.email || '',
    phone: data.phone || '',
    customerId: data.id || '',
    customerType: data.customerType || '',
    profilePicture: normalizeImageUrl(data.profilePicture),
    coverPicture: normalizeImageUrl(data.coverPicture),
    address: data.address || undefined,
    about: data.about || undefined,
    professionalPhilosophy: data.professionalPhilosophy || undefined,
    preferredUsername: data.preferredUsername || undefined,
    displayName: data.displayName || undefined,
    needsUsername: data.needsUsername === true,
    specialties: data.specialties || [],
    // Map the photographer's spoken-language codes through to the
    // React user object. Without this entry mapProfileData silently
    // dropped the field and the Overview tab + missing-fields banner
    // always thought the photographer had no languages saved.
    spokenLanguages: Array.isArray(data.spokenLanguages) ? data.spokenLanguages : [],
    rating: data.rating || 0,
    availabilities: data.availabilities || [],
    projects: data.projects || [],
    professionalSkills: mapProfessionalSkills(data.professionalSkills || []),
    equipments: data.equipments || [],
    educationLevels: data.educationLevels || [],
    certifications: data.certifications || [],
    trainings: data.trainings || [],
    workExperiences: data.workExperiences || [],
    joinedFrom: data.joinedFrom || undefined,
    reviews: data.reviews || [],
    completedEvents: data.completedEvents || 0,
    acceptanceRate: typeof data.acceptanceRate === 'number' ? data.acceptanceRate : null,
    acceptedBookings: data.acceptedBookings || 0,
    respondedBookings: data.respondedBookings || 0,
    pendingChangesCount: data.pendingChangesCount || 0,
    packages: data.packages || [],
    profileReviewStatus: data.profileReviewStatus || undefined,
    reviewComment: data.reviewComment || undefined,
    kycStatus: data.kycStatus || undefined,
    preferredWithdrawalVerification: data.preferredWithdrawalVerification || 'EMAIL_OTP',
    twoFactorEnabled: data.twoFactorEnabled === true,
    completionPercentage: typeof data.completionPercentage === 'number' ? data.completionPercentage : undefined,
    organizationOwnerId: data.organizationOwnerId || undefined,
    isTeamMember: data.isTeamMember === true,
  };
}

/**
 * Try fetching a single profile endpoint. Returns the parsed user on success, or null.
 * Does NOT handle 401. caller is responsible for token refresh logic.
 */
async function tryFetchProfile(
  endpoint: string,
  token: string | null,
  roleName: string
): Promise<{ user: DashboardUser | null; status: number }> {
  try {
    const url = `${getApiUrl()}${endpoint}`;
    const headers: Record<string, string> = {};
    // Bearer is only attached if the caller happens to have a token (legacy
    // in-memory value). The amoria_auth HttpOnly cookie. sent because of
    // credentials: 'include'. is the primary auth signal.
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      console.warn(`[Dashboard Auth] ${roleName} profile returned ${response.status}`);
      return { user: null, status: response.status };
    }

    const result = await response.json();
    if (result.action === 1 && result.data) {
      const userData = mapProfileData(result.data);
      // Ensure customerType is set. infer from endpoint if API didn't return it
      if (!userData.customerType) {
        if (roleName === 'photographer') userData.customerType = 'PHOTOGRAPHER';
        else if (roleName === 'coordinator') userData.customerType = 'EVENT_COORDINATOR';
        else if (roleName === 'customer') userData.customerType = 'CLIENT';
      }
      return { user: userData, status: response.status };
    }
    return { user: null, status: response.status };
  } catch (err) {
    console.warn(`[Dashboard Auth] ${roleName} profile network error:`, err);
    return { user: null, status: 0 };
  }
}

/**
 * Profile endpoints to try, in order.
 * Each role has a different profile endpoint on the backend.
 */
const PROFILE_ENDPOINTS = [
  { endpoint: '/api/remote/photographer/profile-summary', role: 'photographer' },
  { endpoint: '/api/remote/coordinator/profile', role: 'coordinator' },
  { endpoint: '/api/remote/customer/profile', role: 'customer' },
];

// A collaborator login has no profile of its own and the photographer/customer profile routes refuse it, so it is asked
// first, and only when it could be one: a workspace was chosen (cookie set when the sign-in site hands one over) or the
// last known role says so. Every other account answers action 0 and the usual endpoints follow.
const COLLABORATOR_ENDPOINT = { endpoint: '/api/remote/collaborator/me', role: 'collaborator' };
function profileEndpoints() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return PROFILE_ENDPOINTS;
  }
  const mayBeCollaborator = /(?:^|; )(ckws|userRole=collaborator)/.test(document.cookie);
  const path = window.location.pathname;
  const cookie = document.cookie.toLowerCase();

  let ordered = PROFILE_ENDPOINTS;
  if (path.includes('/client') || /(?:^|; )userrole=(client|customer|user)\b/.test(cookie)) {
    ordered = [
      PROFILE_ENDPOINTS[2], // customer first
      PROFILE_ENDPOINTS[0],
      PROFILE_ENDPOINTS[1],
    ];
  } else if (path.includes('/event-coordinator') || /(?:^|; )userrole=(event-coordinator|event_coordinator|coordinator|ec)\b/.test(cookie)) {
    ordered = [
      PROFILE_ENDPOINTS[1], // coordinator first
      PROFILE_ENDPOINTS[2],
      PROFILE_ENDPOINTS[0],
    ];
  }

  return mayBeCollaborator ? [COLLABORATOR_ENDPOINT, ...ordered] : ordered;
}

/**
 * Fetch user profile using Bearer token.
 * Tries photographer, coordinator, and customer endpoints in order.
 * On 401, attempts token refresh and retries all endpoints.
 */
async function fetchUserProfile(token: string | null): Promise<{ user: DashboardUser | null; reason: 'success' | 'unauthorized' | 'server_error' | 'network_error' }> {
  try {
    // Try each role endpoint until one succeeds
    let got401 = false;
    let gotServerError = false;
    for (const { endpoint, role } of profileEndpoints()) {
      const { user, status } = await tryFetchProfile(endpoint, token, role);
      if (user) return { user, reason: 'success' };
      if (status === 401) { got401 = true; break; }
      if (status >= 500) { gotServerError = true; }
      // 403/404 means wrong role. try next endpoint
    }

    // If any endpoint returned 401, renew the session and retry all. The
    // retry passes no Bearer so the freshly set amoria_auth cookie is what
    // authenticates it, rather than a stale token the caller may still hold.
    if (got401) {
      const renewed = await attemptDashboardTokenRefresh();
      if (renewed) {
        for (const { endpoint, role } of profileEndpoints()) {
          const { user } = await tryFetchProfile(endpoint, null, role);
          if (user) return { user, reason: 'success' };
        }
      }
      // Token refresh failed. redirect photographer to login to prevent stale data
      if (typeof window !== 'undefined') {
        const isPhotographer = window.location.pathname.includes('/photographer') ||
          document.cookie.includes('userRole=photographer');
        if (isPhotographer) {
          clearAuthFromStorage();
          const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL as string;
          window.location.href = `${landingUrl}/user/auth/login?session_expired=true`;
        }
      }
      return { user: null, reason: 'unauthorized' };
    }

    // All endpoints failed with non-401 errors
    console.error(`[Dashboard Auth] All profile endpoints failed (server errors: ${gotServerError}). API URL: ${getApiUrl()}. Is the backend running?`);
    return { user: null, reason: gotServerError ? 'server_error' : 'network_error' };
  } catch (error) {
    console.error('[Dashboard Auth] Error fetching user profile:', error);
    return { user: null, reason: 'network_error' };
  }
}

/**
 * Inner component that uses searchParams
 */
function AuthProviderInner({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Initialize auth using the amoria_auth HttpOnly cookie the backend set on
  // the landing app's login. JS can't read that cookie, but the browser sends
  // it automatically on every fetch to backend.connekyt.com (credentials:
  // 'include' is set inside fetchUserProfile). So the only state we need
  // here is "call the backend; if profile comes back, the user is
  // authenticated".
  useEffect(() => {
    const initAuth = async () => {
      // One-shot migration: wipe any legacy JWT from localStorage/authToken
      // cookie. The HttpOnly amoria_auth cookie is the only JWT on the
      // client going forward. Runs before any other auth work so an XSS that
      // fires during initAuth can't grab a stale token.
      clearLegacyJwtStorage();

      // Legacy handoff: landing used to redirect with ?token=… in the URL.
      // The landing app no longer emits that, but strip it on the way in so
      // the JWT doesn't linger in browser history on any open tab from
      // before the migration.
      const urlToken = searchParams.get('token');
      if (urlToken && typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('token');
        url.searchParams.delete('refreshToken');
        url.searchParams.delete('email');
        window.history.replaceState({}, '', url.pathname + url.search);
      }

      // Read any cached user profile so the UI has something to render
      // instantly while the authoritative fetch is in flight. The cache is
      // profile data only (name, role, etc.). it does NOT contain a JWT.
      const storedUserStr = typeof window !== 'undefined'
          ? localStorage.getItem(AUTH_USER_KEY) : null;
      if (storedUserStr) {
        try {
          const cachedUser = JSON.parse(storedUserStr);
          if (cachedUser && cachedUser.id) {
            setUser(cachedUser);
          }
        } catch {
          // ignore malformed cache
        }
      }

      // Always attempt the profile fetch. no Bearer token needed; the cookie
      // carries auth. If it succeeds, we're authenticated. If it 401s, we're
      // not, and we'll show the logged-out UI (middleware will redirect to
      // the landing login on any /user/* navigation).
      //
      // Hard 15s ceiling. fetchUserProfile already catches errors and times
      // out the upstream fetch in the proxy at 30s, but in local dev the
      // proxy itself can stall (e.g. DNS hiccup to backend.connekyt.com from
      // the Next.js Node process, or a fresh Turbopack worker still warming
      // up) and that bubbles up as a Promise that never settles. Without a
      // ceiling the Suspense fallback sits at "Loading..." forever; with
      // one, we fall back to the cached user (if any) and let the page
      // render so the user can at least retry.
      const PROFILE_INIT_TIMEOUT_MS = 15_000;
      let timedOut = false;
      const timeoutPromise = new Promise<{ user: null; reason: 'network_error' }>((resolve) => {
        setTimeout(() => {
          timedOut = true;
          resolve({ user: null, reason: 'network_error' });
        }, PROFILE_INIT_TIMEOUT_MS);
      });
      const { user: userProfile, reason } = await Promise.race([
        fetchUserProfile(null),
        timeoutPromise,
      ]);
      if (timedOut) {
        console.warn(`[Dashboard Auth] Profile fetch did not settle within ${PROFILE_INIT_TIMEOUT_MS}ms. falling back to cached state. Check the network tab for the in-flight request to ${getApiUrl()}/api/remote/<role>/profile-summary.`);
      }

      if (userProfile) {
        setUser(userProfile);
        if (typeof window !== 'undefined') {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userProfile));
          if (userProfile.customerType) {
            document.cookie = `userRole=${userProfile.customerType.toLowerCase()}; path=/; max-age=${60*60*24}; samesite=lax`;
          }
        }
      } else if (reason === 'server_error' || reason === 'network_error') {
        // Backend is down (or the fetch hit the local-dev timeout above),
        // so fall back to cached profile so the UI renders. The user is still
        // "authenticated" per the cookie; we just can't talk to the backend
        // right now. Real 401s clear state below.
        if (storedUserStr) {
          try { setUser(JSON.parse(storedUserStr)); } catch { /* ignore */ }
        }
      } else {
        // reason === 'unauthorized': cookie is missing/expired.
        // Clear any stale cached user; fetchUserProfile already redirected photographers.
        setUser(null);
        clearAuthFromStorage();
      }

      setIsLoading(false);
    };

    initAuth();
  }, [searchParams]);

  // Proactively re-fetch the profile every 4 hours. The backend does no
  // sliding renewal of the access cookie; renewal is client-driven, in
  // fetchUserProfile and dashboardAuthFetch, where a 401 triggers one
  // refresh via the amoria_refresh cookie and a retry. This interval keeps
  // an idle tab's cookies fresh (4h is inside the 5h access-token life, and
  // once past it the 401 path renews), and it surfaces the user as logged
  // out when the session is truly gone, such as the refresh token having
  // been revoked, without waiting for them to click something.
  useEffect(() => {
    if (!user) return;

    const INTERVAL = 4 * 60 * 60 * 1000; // 4 hours

    const intervalId = setInterval(async () => {
      const { user: userProfile, reason } = await fetchUserProfile(null);
      if (userProfile) {
        setUser(userProfile);
        if (typeof window !== 'undefined') {
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userProfile));
          if (userProfile.customerType) {
            document.cookie = `userRole=${userProfile.customerType.toLowerCase()}; path=/; max-age=${60*60*24}; samesite=lax`;
          }
        }
      } else if (reason === 'unauthorized') {
        console.warn('[Dashboard Auth] Session invalidated. redirecting to login');
        clearAuthFromStorage();
        setUser(null);
        const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL as string;
        window.location.href = `${landingUrl}/user/auth/login?session_expired=true`;
      }
      // server_error / network_error: keep current user state, try again next tick.
    }, INTERVAL);

    return () => clearInterval(intervalId);
  }, [user]);

  // Cross-tab sync: when another tab clears the cached user profile (logout
  // in a different tab), reflect that here. We no longer listen for
  // AUTH_TOKEN_KEY changes because the JWT no longer lives in localStorage.
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== AUTH_USER_KEY) return;
      if (event.newValue) {
        try { setUser(JSON.parse(event.newValue)); } catch { setUser(null); }
      } else {
        setUser(null);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
      return () => window.removeEventListener('storage', handleStorageChange);
    }
  }, []);

  // 2FA is no longer forced on funded accounts. Customers may turn it off, and the
  // backend then refuses withdrawals until it is back on (WithdrawModal explains why).

  // Inactivity timeout for client & coordinator roles (1 hour). Gate on `user`,
  // never on `token`: the JWT lives in an HttpOnly cookie and the context token is
  // always null, so a token guard means the timer never runs (CONN-AUTH-10).
  // Stamped when the timer below first runs, not on every render.
  const lastActivityRef = useRef(0);

  useEffect(() => {
    if (!user) return;

    const role = user.customerType?.toUpperCase();
    // Only apply to client and coordinator. photographers keep sessions indefinitely
    if (role === 'PHOTOGRAPHER') return;

    const cfg = getPlatformConfig().security;
    const INACTIVITY_LIMIT = cfg.sessionTimeoutMs;
    const CHECK_INTERVAL = cfg.sessionCheckIntervalMs;

    // First run only, so a later `user` refresh does not restart the clock.
    if (lastActivityRef.current === 0) lastActivityRef.current = Date.now();
    const resetTimer = () => { lastActivityRef.current = Date.now(); };

    const events: (keyof WindowEventMap)[] = ['mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }));

    const intervalId = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= INACTIVITY_LIMIT) {
        clearInterval(intervalId);
        events.forEach(e => window.removeEventListener(e, resetTimer));
        // Redirect to login with session_expired flag
        clearAuthFromStorage();
        setUser(null);
        setToken(null);
        const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL as string;
        window.location.href = `${landingUrl}/user/auth/login?session_expired=true`;
      }
    }, CHECK_INTERVAL);

    return () => {
      clearInterval(intervalId);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [user]);

  /**
   * Refresh the auth token
   */
  const refreshTokenFn = useCallback(async (): Promise<boolean> => {
    // Same cookie-driven renewal the fetch helpers use; nothing to store.
    return attemptDashboardTokenRefresh();
  }, []);

  /**
   * Logout - clear all auth data
   */
  const logout = useCallback(async () => {
    setIsLoggingOut(true);

    // Tell the backend to revoke the refresh token AND clear the amoria_auth
    // HttpOnly cookie (via Set-Cookie Max-Age=0 with Domain=.connekyt.com).
    // That cookie is HttpOnly so JS can't delete it. only the backend can.
    // Without this round-trip, the landing app would still see the user as
    // authenticated because the .connekyt.com cookie would survive the
    // redirect, breaking cross-app logout sync.
    try {
      const currentToken = (typeof window !== 'undefined'
          ? localStorage.getItem('authToken') : null) || getCookieToken();
      // The refresh token is not sent: it lives only in the amoria_refresh
      // cookie, which the backend reads and clears itself. This ends only
      // this device's session (CONN-AUTH-7); /logout is "sign out everywhere".
      await fetch(`${getApiUrl()}/api/remote/auth/logout-device`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: currentToken }),
        credentials: 'include',
      });
    } catch (err) {
      // Fall through. if the backend is unreachable we still complete local
      // logout and redirect. The cookie will expire on its own eventually.
      console.warn('[Dashboard Auth] Backend logout failed; clearing locally only', err);
    }

    clearAuthFromStorage();
    setUser(null);
    setToken(null);

    if (typeof window !== 'undefined') {
      const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL as string;
      window.location.href = `${landingUrl}/?logged_out=true`;
    }
  }, []);

  /**
   * Update user data
   */
  const updateUser = useCallback((userData: Partial<DashboardUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...userData };
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  /**
   * Refresh user profile from API
   * Call this after any profile update operation to get fresh data
   */
  const refreshUserProfile = useCallback(async (): Promise<boolean> => {
    // No token needed. the amoria_auth HttpOnly cookie carries auth.
    const { user: userProfile } = await fetchUserProfile(null);
    if (userProfile) {
      setUser(userProfile);
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(userProfile));
      }
      return true;
    }
    return false;
  }, []);

  const value: AuthContextType = {
    user,
    // `token` is kept in the context for source-compat but is intentionally
    // always null. the JWT is never surfaced to JS. Components should
    // derive auth state from `isAuthenticated` or `user` instead.
    token,
    isAuthenticated: !!user && !isLoading,
    isLoading,
    logout,
    refreshToken: refreshTokenFn,
    updateUser,
    refreshUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {isLoggingOut && (
        <div style={{
          position: 'fixed',
          top: '1.5rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          backgroundColor: '#DC2626',
          color: 'white',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.95rem',
          fontWeight: '500',
          animation: 'fadeInDown 0.3s ease-out',
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 6L9 17L4 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          You have been logged out successfully
          <style>{`
            @keyframes fadeInDown {
              from { opacity: 0; transform: translateX(-50%) translateY(-1rem); }
              to { opacity: 1; transform: translateX(-50%) translateY(0); }
            }
          `}</style>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}

/**
 * DashboardAuthProvider component
 * Manages authentication state for the dashboard app
 * - Reads token from URL query param (passed from home app)
 * - Validates token with backend
 * - Stores token in localStorage
 * - Redirects to home login if no valid token
 */
export function DashboardAuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: 'var(--g-bg, #f9fafb)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid var(--g-stroke, #e5e7eb)',
            borderTopColor: 'var(--g-primary-light, #083A85)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: 'var(--g-text-muted, #6b7280)', fontSize: '14px' }}>Loading...</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    }>
      <AuthProviderInner>{children}</AuthProviderInner>
    </Suspense>
  );
}

/**
 * Hook to access dashboard auth context
 */
export function useDashboardAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useDashboardAuth must be used within a DashboardAuthProvider');
  }
  return context;
}

/**
 * Authenticated fetch utility for dashboard pages.
 * Automatically adds the Bearer token header.
 * On 401, attempts token refresh and retries the request once.
 * Pages can use this instead of raw fetch() for automatic token refresh.
 *
 * Usage: const response = await dashboardAuthFetch(`${apiUrl}/api/remote/...`);
 */
export async function dashboardAuthFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // Auth source priority:
  //   1. Bearer from localStorage/authToken cookie. legacy, still dominant for
  //      existing sessions that predate the .connekyt.com HttpOnly cookie.
  //   2. The amoria_auth HttpOnly cookie. travels automatically on cross-
  //      origin requests as long as credentials: 'include' is set below, since
  //      dashboard.connekyt.com and backend.connekyt.com share a registrable
  //      site (connekyt.com → SameSite=Lax permits the subresource cookie).
  //
  // When (1) isn't available, we fall through to a cookie-only request
  // instead of synthesising a 401. that unblocks users whose session moved
  // to cookie-only (no localStorage token) after the JWT-in-URL handoff was
  // removed from the landing app.
  const currentToken = (typeof window !== 'undefined' ? localStorage.getItem('authToken') : null) || getCookieToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };
  if (currentToken) {
    headers['Authorization'] = `Bearer ${currentToken}`;
  }
  // Working inside another photographer's workspace: the call names it, and the server checks the membership on every
  // request. Calls about the signed-in person themself never carry it.
  const sentWorkspace = Object.keys(Object.assign(headers, workspaceHeaders(url))).some((k) => k.toLowerCase() === 'x-workspace-id');

  // credentials: 'include' makes the browser send the amoria_auth HttpOnly
  // cookie on this cross-origin request. Backend CORS allow-list is strict
  // and Access-Control-Allow-Credentials is set, so the cookie only travels
  // to our own domains.
  const fetchOpts: RequestInit = { ...options, headers, credentials: 'include' };

  // Retry network-level failures (e.g. dev backend reloading) up to 2 extra times
  // with short backoff. Only retries on fetch throws. HTTP error statuses pass through.
  const fetchWithRetry = async (u: string, init: RequestInit): Promise<Response> => {
    const bodyIsStream = init.body instanceof ReadableStream;
    const maxAttempts = bodyIsStream ? 1 : 3;
    let lastErr: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fetch(u, init);
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise(r => setTimeout(r, 300 * attempt));
        }
      }
    }
    throw new Error(`Network request failed for ${u}: ${lastErr instanceof Error ? lastErr.message : 'Failed to fetch'}`);
  };

  let response = await fetchWithRetry(url, fetchOpts);

  if (response.status === 401) {
    // One renewal cycle through the amoria_refresh cookie, then one retry
    // authenticated by the freshly set amoria_auth cookie.
    const renewed = await attemptDashboardTokenRefresh();
    if (!renewed) {
      if (typeof window !== 'undefined') {
        const isPhotographer = window.location.pathname.includes('/photographer') ||
          document.cookie.includes('userRole=photographer');
        if (isPhotographer) {
          clearAuthFromStorage();
          const landingUrl = process.env.NEXT_PUBLIC_LANDING_URL as string;
          window.location.href = `${landingUrl}/user/auth/login?session_expired=true`;
        }
      }
      return response;
    }
    // A legacy Bearer from before cookie-only auth would outrank the new
    // cookie in the JWT filter and 401 again, so the retry sends none.
    delete headers['Authorization'];
    // ReadableStream bodies are consumed after the first fetch and cannot be retried.
    // FormData, string, ArrayBuffer etc. are safe to reuse.
    const bodyIsStream = options.body instanceof ReadableStream;
    if (bodyIsStream) {
      console.warn('[Dashboard Auth] Cannot retry 401: request body is a ReadableStream (already consumed)');
      return response;
    }
    response = await fetchWithRetry(url, { ...options, headers, credentials: 'include' });
  }

  // A revoked or unknown workspace is refused with one fixed message. Drop it and fall back to the user's own
  // workspace, so a stale selection can never leave the app stuck on errors.
  if (sentWorkspace && response.status === 403 && typeof window !== 'undefined') {
    try {
      const body = await response.clone().json();
      if (body?.message === WORKSPACE_NOT_AVAILABLE) {
        setActiveWorkspaceId(null);
        window.dispatchEvent(new Event(WORKSPACE_LOST_EVENT));
      }
    } catch {
      /* not JSON: leave the response as it is */
    }
  }

  return response;
}

export default DashboardAuthProvider;
