const AUTH_BASE = process.env.NEXT_PUBLIC_AUTH_API_URL || "/api/auth";
const CRM_BASE = process.env.NEXT_PUBLIC_CRM_API_URL || "/api/crm";
const SOCIAL_BASE = process.env.NEXT_PUBLIC_SOCIAL_API_URL || "/api/social";
const EMAIL_BASE = process.env.NEXT_PUBLIC_EMAIL_API_URL || "/api/email";
const MESSAGING_BASE = process.env.NEXT_PUBLIC_MESSAGING_API_URL || "/api/messaging";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("sw_access_token");
}

async function request<T>(base: string, path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, { ...opts, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.detail || message;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const authApi = {
  login: (email: string, password: string) =>
    request<{ access_token: string; refresh_token: string }>(AUTH_BASE, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () =>
    request<{
      id: string; name: string; email: string; role_slug: string; role_name: string;
      permissions: string[]; status: string;
    }>(AUTH_BASE, "/auth/me"),
  acceptInvite: (token: string, password: string) =>
    request<{ access_token: string; refresh_token: string }>(AUTH_BASE, "/auth/accept-invite", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  listUsers: () => request<any[]>(AUTH_BASE, "/admin/users"),
  listRoles: () => request<any[]>(AUTH_BASE, "/admin/roles"),
  updateRole: (roleId: string, body: any) =>
    request<any>(AUTH_BASE, `/admin/roles/${roleId}`, { method: "PATCH", body: JSON.stringify(body) }),
  listInvites: () => request<any[]>(AUTH_BASE, "/admin/invites"),
  createInvite: (body: { name: string; email: string; role_id: string }) =>
    request<any>(AUTH_BASE, "/admin/invites", { method: "POST", body: JSON.stringify(body) }),
  changeUserRole: (userId: string, roleId: string) =>
    request<any>(AUTH_BASE, `/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role_id: roleId }) }),
  setUserStatus: (userId: string, status: string) =>
    request<any>(AUTH_BASE, `/admin/users/${userId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  listActivity: () => request<any[]>(AUTH_BASE, "/admin/activity"),
};

export type CustomerFilters = { stage?: string; q?: string; limit?: number; offset?: number };

export const crmApi = {
  stats: () => request<any>(CRM_BASE, "/crm/stats"),
  recentActivity: (limit = 15) => request<any[]>(CRM_BASE, `/crm/activity/recent?limit=${limit}`),
  routes: () => request<{ destinations: string[] }>(CRM_BASE, "/crm/routes"),
  listPassengers: (filters: CustomerFilters) => {
    const params = new URLSearchParams();
    if (filters.stage) params.set("stage", filters.stage);
    if (filters.q) params.set("q", filters.q);
    params.set("limit", String(filters.limit ?? 25));
    params.set("offset", String(filters.offset ?? 0));
    return request<any[]>(CRM_BASE, `/crm/passengers?${params.toString()}`);
  },
  getPassenger: (id: string) => request<any>(CRM_BASE, `/crm/passengers/${id}`),
  createPassenger: (body: any) =>
    request<any>(CRM_BASE, "/crm/passengers", { method: "POST", body: JSON.stringify(body) }),
  importPassengers: (file: File, onProgress?: (pct: number) => void) =>
    uploadFileWithProgress<{ total_rows: number; created: number; skipped_duplicates: number; errors: { row: number; reason: string }[] }>(
      CRM_BASE, "/crm/passengers/import", file, onProgress,
    ),
  updatePassenger: (id: string, body: any) =>
    request<any>(CRM_BASE, `/crm/passengers/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  addBooking: (passengerId: string, body: any) =>
    request<any>(CRM_BASE, `/crm/passengers/${passengerId}/bookings`, { method: "POST", body: JSON.stringify(body) }),
  listInteractions: (passengerId: string) => request<any[]>(CRM_BASE, `/crm/passengers/${passengerId}/interactions`),
  addInteraction: (passengerId: string, body: any) =>
    request<any>(CRM_BASE, `/crm/passengers/${passengerId}/interactions`, { method: "POST", body: JSON.stringify(body) }),
  socialLeadsSummary: () => request<{ new: number; total: number }>(CRM_BASE, "/crm/leads/summary"),
  listSocialLeads: (statusFilter?: string) =>
    request<any[]>(CRM_BASE, `/crm/leads${statusFilter ? `?status_filter=${statusFilter}` : ""}`),
  convertLead: (leadId: string, body: any) =>
    request<any>(CRM_BASE, `/crm/leads/${leadId}/convert`, { method: "POST", body: JSON.stringify(body) }),
  setLeadStatus: (leadId: string, newStatus: string) =>
    request<any>(CRM_BASE, `/crm/leads/${leadId}/status?new_status=${newStatus}`, { method: "PATCH" }),
  audienceSegment: (filters: { stage?: string; loyalty_tier?: string; preferred_route?: string; source?: string }) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    return request<any>(CRM_BASE, `/crm/audience/segment?${params.toString()}`);
  },
};

async function uploadFile<T>(base: string, path: string, file: File): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${base}${path}`, { method: "POST", headers, body: form });
  if (!res.ok) {
    let message = `Upload failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.detail || message;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }
  return res.json();
}

// XHR instead of fetch, so we can report real upload progress for larger files.
function uploadFileWithProgress<T>(base: string, path: string, file: File, onProgress?: (pct: number) => void): Promise<T> {
  const token = getToken();
  const form = new FormData();
  form.append("file", file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${base}${path}`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body: any = null;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as T);
      } else {
        reject(new ApiError(body?.detail || `Upload failed (${xhr.status})`, xhr.status));
      }
    };
    xhr.onerror = () => reject(new ApiError("Upload failed", 0));
    xhr.send(form);
  });
}

export const socialApi = {
  config: () => request<{ upload_post_configured: boolean }>(SOCIAL_BASE, "/social/config"),
  listConnections: () => request<any[]>(SOCIAL_BASE, "/social/connections"),
  startConnect: (body: { profile_username: string; platforms?: string[]; redirect_path?: string }) =>
    request<{ access_url: string }>(SOCIAL_BASE, "/social/connections/connect", { method: "POST", body: JSON.stringify(body) }),
  syncConnections: (profileUsername: string) =>
    request<any[]>(SOCIAL_BASE, `/social/connections/sync?profile_username=${encodeURIComponent(profileUsername)}`, { method: "POST" }),
  disconnect: (connectionId: string) => request<any>(SOCIAL_BASE, `/social/connections/${connectionId}`, { method: "DELETE" }),
  listPosts: () => request<any[]>(SOCIAL_BASE, "/social/posts"),
  uploadMedia: (file: File) => uploadFile<{ url: string; kind: "image" | "video" }>(SOCIAL_BASE, "/social/media/upload", file),
  createPost: (body: any) => request<any>(SOCIAL_BASE, "/social/posts", { method: "POST", body: JSON.stringify(body) }),
  refreshPost: (postId: string) => request<any>(SOCIAL_BASE, `/social/posts/${postId}/refresh`, { method: "POST" }),
  analytics: (profileUsername: string) =>
    request<any>(SOCIAL_BASE, `/social/analytics?profile_username=${encodeURIComponent(profileUsername)}`),
  triggerInboxSync: () => request<any>(SOCIAL_BASE, "/social/inbox/sync", { method: "POST" }),
  listInbox: (limit = 30) => request<any[]>(SOCIAL_BASE, `/social/inbox?limit=${limit}`),
  replyToInbox: (messageId: string, message: string) =>
    request<any>(SOCIAL_BASE, `/social/inbox/${messageId}/reply`, { method: "POST", body: JSON.stringify({ message }) }),
  listCampaigns: () => request<any[]>(SOCIAL_BASE, "/social/campaigns"),
  createCampaign: (body: any) => request<any>(SOCIAL_BASE, "/social/campaigns", { method: "POST", body: JSON.stringify(body) }),
  updateCampaign: (id: string, body: { status?: string }) =>
    request<any>(SOCIAL_BASE, `/social/campaigns/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
};

export const emailApi = {
  config: () => request<{ smtp_configured: boolean; from_email: string; from_name: string | null }>(EMAIL_BASE, "/email/config"),
  uploadBanner: (file: File) => uploadFile<{ url: string }>(EMAIL_BASE, "/email/uploads", file),
  previewRecipients: (segment: { stage?: string; loyalty_tier?: string; preferred_route?: string; source?: string }) =>
    request<any>(EMAIL_BASE, "/email/recipients/preview", { method: "POST", body: JSON.stringify(segment) }),
  parseRecipientsCsv: (file: File) =>
    uploadFile<{ total_rows: number; recipients: { name: string | null; email: string }[]; errors: { row: number; reason: string }[] }>(
      EMAIL_BASE, "/email/recipients/parse-csv", file,
    ),
  listCampaigns: () => request<any[]>(EMAIL_BASE, "/email/campaigns"),
  getCampaign: (id: string) => request<any>(EMAIL_BASE, `/email/campaigns/${id}`),
  listSends: (id: string) => request<any[]>(EMAIL_BASE, `/email/campaigns/${id}/sends`),
  createCampaign: (body: any) => request<any>(EMAIL_BASE, "/email/campaigns", { method: "POST", body: JSON.stringify(body) }),
  getSettings: () => request<any>(EMAIL_BASE, "/email/settings"),
  updateSettings: (body: any) => request<any>(EMAIL_BASE, "/email/settings", { method: "PUT", body: JSON.stringify(body) }),
  sendAnalyticsReport: (body: { recipient_email: string; period_label: string; sections: { title: string; rows: [string, string][] }[] }) =>
    request<any>(EMAIL_BASE, "/email/analytics/send", { method: "POST", body: JSON.stringify(body) }),
};

export const messagingApi = {
  config: () => request<{ sms_ready: boolean; sms_provider_name: string; whatsapp_cloud_ready: boolean }>(MESSAGING_BASE, "/messaging/config"),
  previewRecipients: (segment: { stage?: string; loyalty_tier?: string; preferred_route?: string; source?: string }) =>
    request<any>(MESSAGING_BASE, "/messaging/recipients/preview", { method: "POST", body: JSON.stringify(segment) }),
  listCampaigns: (channel?: "whatsapp" | "sms") =>
    request<any[]>(MESSAGING_BASE, `/messaging/campaigns${channel ? `?channel=${channel}` : ""}`),
  getCampaign: (id: string) => request<any>(MESSAGING_BASE, `/messaging/campaigns/${id}`),
  listSends: (id: string) => request<any[]>(MESSAGING_BASE, `/messaging/campaigns/${id}/sends`),
  createCampaign: (body: any) => request<any>(MESSAGING_BASE, "/messaging/campaigns", { method: "POST", body: JSON.stringify(body) }),
  getSettings: () => request<any>(MESSAGING_BASE, "/messaging/settings"),
  updateSettings: (body: any) => request<any>(MESSAGING_BASE, "/messaging/settings", { method: "PUT", body: JSON.stringify(body) }),
  waStatus: () => request<{ status: string; qr: string | null; phone: string | null }>(MESSAGING_BASE, "/messaging/whatsapp/status"),
  waConnect: () => request<any>(MESSAGING_BASE, "/messaging/whatsapp/connect", { method: "POST" }),
  waDisconnect: () => request<void>(MESSAGING_BASE, "/messaging/whatsapp/connect", { method: "DELETE" }),
  waInbox: (limit = 30) => request<any[]>(MESSAGING_BASE, `/messaging/whatsapp/inbox?limit=${limit}`),
  waReply: (contact_jid: string, body: string) =>
    request<any>(MESSAGING_BASE, "/messaging/whatsapp/reply", { method: "POST", body: JSON.stringify({ contact_jid, body }) }),
};

export const phoneBookApi = {
  list: () => request<any[]>(MESSAGING_BASE, "/messaging/phonebooks"),
  create: (body: { name: string; description?: string }) =>
    request<any>(MESSAGING_BASE, "/messaging/phonebooks", { method: "POST", body: JSON.stringify(body) }),
  get: (id: string) => request<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}`),
  update: (id: string, body: { name?: string; description?: string }) =>
    request<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  remove: (id: string) => request<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}`, { method: "DELETE" }),
  addContacts: (id: string, contacts: { phone: string; name?: string }[]) =>
    request<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}/contacts`, { method: "POST", body: JSON.stringify({ contacts }) }),
  removeContact: (id: string, contactId: string) =>
    request<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}/contacts/${contactId}`, { method: "DELETE" }),
  importCsv: (id: string, file: File) => uploadFile<any>(MESSAGING_BASE, `/messaging/phonebooks/${id}/import`, file),
};
