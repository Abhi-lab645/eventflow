export interface StudentDashboardData {
  role: "STUDENT";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    upcomingEventsCount: number;
    myRegistrationsCount: number;
  };
  upcomingEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: string;
    endTime: string;
    location: string | null;
    maxCapacity: number | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
  myRegistrations: Array<{
    id: string;
    status: string;
    registrationNumber: string;
    qrCode: string | null;
    createdAt: string;
    event: {
      id: string;
      title: string;
      slug: string;
      startTime: string;
      location: string | null;
      bannerUrl: string | null;
      category: { id: string; name: string; code: string } | null;
    };
  }>;
}

export interface OrganizerDashboardData {
  role: "ORGANIZER";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    totalManagedEvents: number;
    upcomingEventsCount: number;
    draftEventsCount: number;
    publishedEventsCount: number;
  };
  managedEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: string;
    endTime: string;
    location: string | null;
    maxCapacity: number | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
  draftsNeedingAttention: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    updatedAt: string;
    category: { id: string; name: string; code: string } | null;
  }>;
}

export interface AdminDashboardData {
  role: "ADMIN";
  availableRoles: string[];
  university: { id: string; name: string; slug: string };
  metrics: {
    totalMembers: number;
    totalDepartments: number;
    totalClubs: number;
    totalEvents: number;
    publishedEvents: number;
    draftEvents: number;
    completedEvents: number;
  };
  eventStats: {
    total: number;
    published: number;
    draft: number;
    completed: number;
    cancelled: number;
  };
  recentEvents: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    eventType: string;
    startTime: string;
    location: string | null;
    bannerUrl: string | null;
    category: { id: string; name: string; code: string } | null;
  }>;
}

export type DashboardData =
  | StudentDashboardData
  | OrganizerDashboardData
  | AdminDashboardData;

export async function fetchDashboardData(role?: string): Promise<DashboardData> {
  const url = role ? `/api/dashboard?role=${encodeURIComponent(role)}` : "/api/dashboard";
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch dashboard data (${res.status})`);
  }

  const json = await res.json();
  return json.data;
}

export async function updateProfile(payload: {
  fullName?: string;
  phone?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}) {
  const res = await fetch("/api/auth/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || json.message || "Failed to update profile");
  }
  return json;
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  const res = await fetch("/api/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || json.message || "Failed to change password");
  }
  return json;
}

export async function switchUniversity(universityId: string) {
  const res = await fetch("/api/auth/switch-university", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ universityId }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || json.message || "Failed to switch university");
  }
  return json;
}
