import axios, { AxiosError } from 'axios';
import { secureStorage } from '../utils/secureStorage';

// Session expiration event bus for unified website and mobile app handling
type SessionExpiredHandler = (details: { reason?: string; message?: string }) => void;
const sessionExpiredListeners = new Set<SessionExpiredHandler>();

export function onSessionExpired(listener: SessionExpiredHandler): () => void {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

export function triggerSessionExpired(details: { reason?: string; message?: string }) {
  sessionExpiredListeners.forEach((fn) => {
    try {
      fn(details);
    } catch (_) {}
  });
}

// Default to local backend URL when environment variable is not explicitly provided
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
export const CLEAN_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
/** Photos uploaded to the backend come back as /api/... paths; make them load from the API host */
export const photoUrl = (u: string) => (u && u.startsWith('/') ? `${CLEAN_BASE_URL}${u}` : u);

export const api = axios.create({
  baseURL: `${CLEAN_BASE_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = secureStorage.getAuthToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor for standardized error handling and 401 expiration detection
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: string; message?: string; code?: string; reason?: string }>) => {
    // Detect 401 Session Expiration on protected routes
    if (error.response?.status === 401) {
      const data = error.response.data;
      const isLoginOrPublicAuth =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register') ||
        error.config?.url?.includes('/auth/verify-code');

      const isExplicitSessionExpired =
        data?.code === 'SESSION_EXPIRED' ||
        data?.code === 'SESSION_REVOKED' ||
        data?.reason === 'INACTIVITY_TIMEOUT' ||
        data?.reason === 'MAX_LIFETIME_EXCEEDED';

      if (isExplicitSessionExpired && !isLoginOrPublicAuth) {
        triggerSessionExpired({
          reason: data?.reason || data?.code || 'SESSION_EXPIRED',
          message: data?.error || 'Your session expired. Please log in again.',
        });
      }
    }

    let errorMsg =
      error.response?.data?.error ||
      error.response?.data?.message;

    if (!errorMsg) {
      const isDeviceOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

      if (
        isDeviceOffline ||
        error.message?.includes('ERR_INTERNET_DISCONNECTED') ||
        error.message?.includes('ERR_NAME_NOT_RESOLVED')
      ) {
        errorMsg = 'No internet connection. Please check your data or Wi-Fi and try again.';
      } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        errorMsg = 'Unable to connect to the server. Please try again in a moment.';
      } else {
        errorMsg = error.message || 'An unexpected error occurred';
      }
    }
    // keep the status and body so callers can react (e.g. login → "verify your email")
    return Promise.reject(Object.assign(new Error(errorMsg), { status: error.response?.status, data: error.response?.data }));
  }
);

// 1. AUTH SERVICES
export const authService = {
  login: (data: { username?: string; email?: string; password: string }) =>
    api.post('/auth/login', data),
  register: (data: {
    username: string;
    firstname: string;
    lastname: string;
    email: string;
    phone?: string;
    phonenumber?: string;
    gender?: string;
    password: string;
    confirm_password?: string;
    confirmPassword?: string;
    ref?: string;
  }) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  verifyCode: (data: { code: string; email?: string }) =>
    api.post('/auth/verify-code', data),
  resendCode: (data: { email: string }) => api.post('/auth/resend-code', data),
  forgotPassword: (data: { email: string }) =>
    api.post('/auth/forgot-password', data),
  resetPassword: (data: { token: string; password: string }) =>
    api.post('/auth/reset-password', data),
  refreshSession: () => api.post('/auth/refresh-session'),
  getSessionStatus: () => api.get('/auth/session-status'),
};

// 1.1 WEBAUTHN & PASSKEY BIOMETRICS
export const webauthnService = {
  getRegisterOptions: (password?: string) =>
    api.post('/auth/webauthn/register/options', { password }),
  verifyRegistration: (data: { response: any; deviceName?: string; password?: string }) =>
    api.post('/auth/webauthn/register/verify', data),
  getLoginOptions: (identifier?: string) =>
    api.post('/auth/webauthn/login/options', { identifier }),
  verifyLogin: (data: { response: any }) =>
    api.post('/auth/webauthn/login/verify', data),
  getDevices: () => api.get('/auth/webauthn/devices'),
  removeDevice: (id: number) => api.delete(`/auth/webauthn/devices?id=${id}`),
  getActionOptions: () => api.get('/auth/webauthn/verify-action'),
  verifyAction: (data: { response: any }) =>
    api.post('/auth/webauthn/verify-action', data),
};

// 2. USER SERVICES
export const userService = {
  getProfile: () => api.get('/user/profile'),
  updateProfile: (data: any) => api.put('/user/profile', data),
  deleteAccount: () => api.delete('/user/profile'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/user/change-password', data),
  requestTransactionPinOtp: (data?: { pin?: string; action?: string }) =>
    api.post('/user/transaction-pin', { action: 'request_otp', ...(data || {}) }),
  setTransactionPin: (data: { pin: string; otpCode?: string }) =>
    api.post('/user/transaction-pin', data),
  /** The user's personal Bachs account number: see UserVirtualAccount */
  getVirtualAccount: () => api.get('/user/virtual-account'),
  /** Request a personal number. The BVN is sent on to Bachs and not stored. */
  requestVirtualAccount: (data: VirtualAccountKyc) => api.post('/user/virtual-account', data, { timeout: 60000 }),
};

export type VirtualAccountKyc = {
  firstName: string;
  lastName: string;
  dob: string;
  phone: string;
  bvn: string;
  address: string;
  city: string;
  state: string;
};

export type UserVirtualAccount =
  | { enabled: false }
  | {
      enabled: true;
      sandbox: boolean;
      status: 'none' | 'pending' | 'action_required' | 'active' | 'restricted';
      note: string | null;
      triesLeft: number;
      account: { accountNumber: string; accountName: string; bankName: string } | null;
      prefill: { firstName: string; lastName: string; phone: string };
      maxAuto: number;
    };

// 3. DASHBOARD SERVICES
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getTransactions: (markRead?: boolean) =>
    api.get(`/dashboard/transactions${markRead ? '?mark_read=1' : ''}`),
  getNotifications: () => api.get('/dashboard/notifications'),
};

// 5. WALLET & PAYMENTS
export const walletService = {
  /** Bachs hosted checkout: returns { checkoutUrl, checkoutId, reference } */
  /** { enabled, methods: ('card'|'bank_transfer')[], min, sandbox, dsociopay: { enabled, min } } */
  depositOptions: () => api.get('/wallet/deposit/initialize'),
  initializeDeposit: (data: { amount: number; method?: 'card' | 'bank_transfer'; gateway?: 'bachs' | 'dsociopay' }) =>
    api.post('/wallet/deposit/initialize', data, { timeout: 45000 }),
  /** After returning from Bachs: { checkoutId } (or { reference }) → { status: 'credited' | 'pending' | 'failed' } */
  verifyDeposit: (data: { checkoutId?: string; reference?: string }) =>
    api.post('/wallet/deposit/verify', data, { timeout: 45000 }),
  manualDepositInfo: () => api.get('/wallet/deposit/manual'),
  submitManualDeposit: (data: { amount: number; senderName: string; receipt: string }) =>
    api.post('/wallet/deposit/manual', data, { timeout: 60000 }),
};

// 5a. DsocioPay: the user's own account number / USDT address
export type DsocioAccount = { accountNumber: string; accountName: string; bankName: string };
export type DsocioWallet = { address: string; currency: string; network: string };
export const dsociopayService = {
  /** { methods, usdtRate, account, wallet } */
  get: () => api.get('/user/dsociopay'),
  create: (type: 'account' | 'wallet') => api.post('/user/dsociopay', { type }, { timeout: 45000 }),
};

// 5b. ADMIN — manual (bank slip) deposits
export type PaymentGatewaySettings = {
  enabled: boolean;
  mode: 'sandbox' | 'live';
  methods: ('card' | 'bank_transfer')[];
  hasSecretKey: boolean;
  secretKeyHint: string | null;
  hasWebhookSecret: boolean;
  webhookSecretHint: string | null;
  webhookUrl: string;
  ready: boolean;
};
export type DsocioMethod = 'link' | 'account' | 'wallet';
export type DsocioPaySettings = {
  enabled: boolean;
  methods: DsocioMethod[];
  usdtRate: number;
  hasPrivateKey: boolean;
  privateKeyHint: string | null;
  hasWebhookSecret: boolean;
  webhookSecretHint: string | null;
  webhookUrl: string;
  lastWebhookAt: string | null;
  unmatched: { transactionId: string; amount: number; currency: string; email: string | null; result: string; at: string }[];
  ready: boolean;
};
export const adminPaymentGatewayService = {
  saveDsocioPay: (data: Partial<{ enabled: boolean; methods: DsocioMethod[]; usdtRate: number; privateKey: string; webhookSecret: string; clearPrivateKey: boolean; clearWebhookSecret: boolean }>) =>
    api.post('/admin/payment-gateway', { action: 'dsociopay', ...data }),
  get: () => api.get('/admin/payment-gateway'),
  save: (data: Partial<{ enabled: boolean; mode: 'sandbox' | 'live'; methods: ('card' | 'bank_transfer')[]; secretKey: string; webhookSecret: string; clearSecretKey: boolean; clearWebhookSecret: boolean }>) =>
    api.post('/admin/payment-gateway', data),
  test: () => api.post('/admin/payment-gateway', { action: 'test' }, { timeout: 30000 }),
  vaEnable: (enabled: boolean) => api.post('/admin/payment-gateway', { action: 'va_enable', enabled }),
  vaSweep: () => api.post('/admin/payment-gateway', { action: 'va_sweep' }, { timeout: 120000 }),
};

export type AdminVirtualAccount = {
  enabled: boolean;
  live: boolean;
  sandbox: boolean;
  counts: Partial<Record<'pending' | 'action_required' | 'active' | 'restricted', number>>;
  toReview: number;
  unswept: number;
  sweptTotal: number;
  sweepError: string | null;
};

export type BankTransfer = {
  id: number;
  charge_id: string;
  account_id: string | null;
  mode: string;
  amount: number;
  currency: string;
  sender_name: string | null;
  sender_bank: string | null;
  sender_account: string | null;
  narration: string | null;
  session_id: string | null;
  status: 'review' | 'credited' | 'ignored';
  reason: string | null;
  username: string | null;
  fund_code: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
};
export const adminBankTransferService = {
  list: (params: { status?: string; search?: string; page?: number }) => api.get('/admin/bank-transfers', { params }),
  assign: (id: number, username: string) => api.post('/admin/bank-transfers', { action: 'assign', id, username }),
  ignore: (id: number, note?: string) => api.post('/admin/bank-transfers', { action: 'ignore', id, note }),
};

/** Admin → Settings → Email: outgoing mail server (SMTP) */
export const adminEmailSettingsService = {
  get: () => api.get('/admin/email-settings'),
  save: (data: { host: string; port: number | string; user: string; password?: string; clearPassword?: boolean; fromName: string; fromEmail: string }) =>
    api.post('/admin/email-settings', data),
  test: (to: string) => api.post('/admin/email-settings', { action: 'test', to }, { timeout: 60000 }),
};

export const adminAuthSettingsService = {
  get: () => api.get('/admin/auth-settings'),
  setEmailVerification: (on: boolean) => api.post('/admin/auth-settings', { emailVerification: on }),
};

export const adminManualDepositService = {
  list: (params: { status?: string; search?: string; page?: number }) => api.get('/admin/manual-deposits', { params }),
  review: (id: number, action: 'approve' | 'reject', opts: { amount?: number; note?: string } = {}) =>
    api.post('/admin/manual-deposits', { id, action, ...opts }),
  /** the slip file as a Blob (sent with the admin's auth) */
  receipt: (id: number) => api.get('/admin/manual-deposits/receipt', { params: { id }, responseType: 'blob' }),
  getSettings: () => api.get('/admin/manual-deposit-settings'),
  saveSettings: (data: { enabled: boolean; bankName: string; accountName: string; accountNumber: string; note: string }) =>
    api.post('/admin/manual-deposit-settings', data),
};

// 6b. SHOP — numbers, accounts, boost (CodedFone catalog, paid from wallet)
// 6b. BUY NUMBER — 5sim.net activation numbers, paid from the wallet
/** Guest checkout (no account): eSIM, flights and social media accounts, email only, paid by card */
export const guestService = {
  catalog: (service: 'esim' | 'flight' | 'gift') => api.get('/guest/catalog', { params: { service } }),
  /** public verification packages (shown on the Services page) */
  verificationPackages: () => api.get('/public/verification'),
  checkout: (data: Record<string, any>) => api.post('/guest/checkout', data, { timeout: 60000 }),
  order: (ref: string, token: string) => api.get(`/guest/orders/${encodeURIComponent(ref)}`, { params: { t: token }, timeout: 60000 }),
};
/** Store Accounts: accounts the admin stocks himself (the Buy Account page is the third-party supplier) */
export const storeAccountsService = {
  get: () => api.get('/store-accounts'),
  buy: (productId: number, quantity: number) => api.post('/store-accounts', { productId, quantity }, { timeout: 60000 }),
};
export const adminStoreAccountsService = {
  get: (params?: { search?: string; page?: number }) => api.get('/admin/store-accounts', { params }),
  stock: (productId: number) => api.get('/admin/store-accounts', { params: { stock: productId } }),
  save: (data: Record<string, any>) => api.post('/admin/store-accounts', { action: 'save', ...data }),
  saveMany: (products: Record<string, any>[]) => api.post('/admin/store-accounts', { action: 'saveMany', products }, { timeout: 120000 }),
  remove: (id: number) => api.post('/admin/store-accounts', { action: 'delete', id }),
  addStock: (productId: number, text: string, mode: 'line' | 'block') => api.post('/admin/store-accounts', { action: 'addStock', productId, text, mode }, { timeout: 120000 }),
  deleteStock: (productId: number, ids: number[]) => api.post('/admin/store-accounts', { action: 'deleteStock', productId, ids }),
  refund: (id: number, note?: string) => api.post('/admin/store-accounts', { action: 'refund', id, note }),
};
export const adminGuestOrdersService = {
  get: (params?: { status?: string; search?: string; page?: number }) => api.get('/admin/guest-orders', { params }),
  markRefunded: (id: number, note?: string) => api.post('/admin/guest-orders', { action: 'refunded', id, note }),
};
export const numberService = {
  buy: (service: string, country: number) => api.post('/numbers/orders', { service, country }, { timeout: 60000 }),
  orders: () => api.get('/numbers/orders'),
  order: (id: number) => api.get(`/numbers/orders/${id}`),
  cancel: (id: number) => api.post(`/numbers/orders/${id}`, { action: 'cancel' }, { timeout: 30000 }),
};
export const adminNumbersService = {
  get: (params?: { status?: string; search?: string; page?: number }) => api.get('/admin/numbers', { params }),
  save: (data: Record<string, any>) => api.post('/admin/numbers', { action: 'save', ...data }),
  test: () => api.post('/admin/numbers', { action: 'test' }, { timeout: 30000 }),
  refund: (id: number) => api.post('/admin/numbers', { action: 'refund', id }),
  recheck: (id: number) => api.post('/admin/numbers', { action: 'recheck', id }, { timeout: 30000 }),
};

export const shopService = {
  analytics: (days: number = 30) => api.get('/shop/analytics', { params: { days } }),
  numberServices: () => api.get('/shop/catalog', { params: { type: 'numbers' } }),
  numberCountries: (service: string) => api.get('/shop/catalog', { params: { type: 'numbers', service } }),
  accounts: () => api.get('/shop/catalog', { params: { type: 'accounts' } }),
  boostCategories: () => api.get('/shop/catalog', { params: { type: 'boost' } }),
  boostServices: (category: string) => api.get('/shop/catalog', { params: { type: 'boost', category } }),
  buyNumber: (service: string, country: number) => api.post('/shop/orders', { product: 'number', service, country }, { timeout: 60000 }),
  buyAccount: (sku: string, quantity: number) => api.post('/shop/orders', { product: 'log', sku, quantity }, { timeout: 60000 }),
  boost: (sku: string, quantity: number, link: string) =>
    api.post('/shop/orders', { product: 'smm', sku, quantity, link }, { timeout: 60000 }),
  orders: (product?: 'number' | 'log' | 'smm') => api.get('/shop/orders', { params: product ? { product } : {} }),
  publicServices: (type: 'boost' | 'accounts' | 'numbers' | 'bills' = 'boost', country?: number) =>
    api.get('/public/services', { params: { type, ...(country ? { country } : {}) } }),
  orderSummary: () => api.get('/shop/orders', { params: { summary: 1 } }),
  order: (id: number) => api.get(`/shop/orders/${id}`),
  cancelNumber: (id: number) => api.post(`/shop/orders/${id}`, { action: 'cancel' }),
};

// 6c. BILLS — airtime, data, cable, electricity, WAEC, betting (WhogoPay, paid from wallet)
export type VtuType = 'airtime' | 'data' | 'cable' | 'electricity' | 'exam' | 'betting';
export const vtuService = {
  catalog: (type: VtuType) => api.get('/vtu/catalog', { params: { type } }),
  validate: (params: Record<string, string>) => api.get('/vtu/validate', { params, timeout: 45000 }),
  pay: (data: Record<string, any>) => api.post('/vtu/orders', data, { timeout: 120000 }),
  orders: (limit = 10) => api.get('/vtu/orders', { params: { limit } }),
};

export type CatalogKind = 'gifts' | 'flights' | 'esim';
export const catalogService = {
  get: (kind: CatalogKind) => api.get(`/catalog/${kind}`),
  order: (kind: CatalogKind, data: { itemId: number; quantity: number; details: Record<string, any> }) => api.post(`/catalog/${kind}`, data, { timeout: 60000 }),
};
export type AdminCatalogKind = 'gift' | 'flight' | 'esim';
export const adminCatalogService = {
  get: (kind: AdminCatalogKind, params?: { status?: string; search?: string; page?: number }) => api.get('/admin/gifts-flights', { params: { kind, ...params } }),
  saveItem: (kind: AdminCatalogKind, item: Record<string, any>) => api.post('/admin/gifts-flights', { kind, action: 'saveItem', item }),
  deleteItem: (kind: AdminCatalogKind, id: number) => api.post('/admin/gifts-flights', { kind, action: 'deleteItem', id }),
  updateOrder: (kind: AdminCatalogKind, id: number, status: string, note?: string) =>
    api.post('/admin/gifts-flights', { kind, action: 'order', id, status, note }),
  /** eSIM / flight: add the starter products / destinations (same names are skipped) */
  addSamples: (kind: AdminCatalogKind) => api.post('/admin/gifts-flights', { kind, action: 'samples' }, { timeout: 60000 }),
  /** eSIM / flight: email the buyer (custom subject + message, optional PDF as a data URL), then mark delivered */
  approve: (kind: AdminCatalogKind, id: number, data: { to: string; subject: string; message: string; pdf?: string; pdfName?: string }) =>
    api.post('/admin/gifts-flights', { kind, action: 'approve', id, ...data }, { timeout: 90000 }),
};
export const verificationService = {
  packages: () => api.get('/verification'),
  applications: () => api.get('/verification/applications'),
  apply: (data: { packageId: string; durationId: string; info: Record<string, string> }) => api.post('/verification/applications', data, { timeout: 120000 }),
};
export const adminVerificationService = {
  get: (params?: { status?: string; search?: string; page?: number }) => api.get('/admin/verification', { params }),
  save: (data: { markups?: { verification: string }; enabled?: { verification: boolean } }) => api.post('/admin/verification', { action: 'save', ...data }),
  packages: () => api.post('/admin/verification', { action: 'packages' }, { timeout: 60000 }),
  refund: (id: number) => api.post('/admin/verification', { action: 'refund', id }),
  recheck: (id: number) => api.post('/admin/verification', { action: 'recheck', id }, { timeout: 60000 }),
};
export const voiceNoteService = {
  get: () => api.get('/voice-notes'),
  create: (data: { text: string; voiceId: string; language?: string; price: number }) => api.post('/voice-notes', data, { timeout: 150000 }),
  transcribe: (form: FormData) => api.post('/voice-notes/transcribe', form, { timeout: 200000, headers: { 'Content-Type': 'multipart/form-data' } }),
  audio: (id: number, format: 'mp3' | 'ogg') => api.get(`/voice-notes/${id}/audio`, { params: { format }, responseType: 'blob', timeout: 60000 }),
  review: (id: number, stars: number, comment: string) => api.post(`/voice-notes/${id}`, { action: 'review', stars, comment }),
};
export const adminVoiceNoteService = {
  get: (params?: { status?: string; search?: string; page?: number }) => api.get('/admin/voice-notes', { params }),
  save: (data: { markups?: { voice: string }; enabled?: { voice: boolean }; voiceMinNaira?: string }) => api.post('/admin/voice-notes', { action: 'save', ...data }),
  catalog: () => api.post('/admin/voice-notes', { action: 'catalog' }, { timeout: 60000 }),
  refund: (id: number) => api.post('/admin/voice-notes', { action: 'refund', id }),
};
/** The shared Globalgle connection (API key, webhook secret, ₦ per $1) used by Account Verification and Voice Notes */
export const adminGlobalgleService = {
  get: () => api.get('/admin/globalgle'),
  save: (data: Record<string, any>) => api.post('/admin/globalgle', { action: 'save', ...data }),
  test: () => api.post('/admin/globalgle', { action: 'test' }, { timeout: 60000 }),
};
export const adminVtuService = {
  get: (params?: { status?: string; type?: string; search?: string; page?: number }) => api.get('/admin/vtu', { params }),
  save: (data: {
    apiKey?: string;
    appId?: string;
    businessName?: string;
    accountEmail?: string;
    signingSecret?: string;
    webhookKey?: string;
    enabled?: boolean;
    markups?: Record<string, number>;
    clearApiKey?: boolean;
  }) =>
    api.post('/admin/vtu', { action: 'save', ...data }),
  test: () => api.post('/admin/vtu', { action: 'test' }, { timeout: 60000 }),
  resolve: (id: number, resolution: 'refund' | 'complete') => api.post('/admin/vtu', { action: 'resolve', id, resolution }),
  recheck: (id: number) => api.post('/admin/vtu', { action: 'recheck', id }, { timeout: 60000 }),
  // price list
  items: (kind: VtuItemKind, parent?: string) => api.get('/admin/vtu/items', { params: { kind, parent } }),
  saveItem: (data: Record<string, any>) => api.post('/admin/vtu/items', { action: 'save', ...data }),
  toggleItem: (id: number, enabled: boolean) => api.post('/admin/vtu/items', { action: 'toggle', id, enabled }),
  deleteItem: (id: number) => api.post('/admin/vtu/items', { action: 'delete', id }),
  bulkItems: (kind: VtuItemKind, data: Record<string, any>) => api.post('/admin/vtu/items', { action: 'bulk', kind, ...data }),
  syncItems: (kind?: VtuItemKind) => api.post('/admin/vtu/items', { action: 'sync', kind }, { timeout: 120000 }),
  importCable: (cable: string, iuc: string) => api.post('/admin/vtu/items', { action: 'import_cable', cable, iuc }, { timeout: 90000 }),
};
export type VtuItemKind = 'airtime' | 'data' | 'cable' | 'cable_plan' | 'electricity' | 'exam' | 'betting';

// 7. ADMIN SERVICES
export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  getAdmins: () => api.get('/admin/admins'),
  findUsersForAdmin: (find: string) => api.get('/admin/admins', { params: { find } }),
  setAdmin: (action: 'promote' | 'demote', id: number) => api.post('/admin/admins', { action, id }),
  processUserAction: (data: any) => api.post('/admin/users', data),
  getUser: (id: string | number) => api.get(`/admin/users/${id}`),
  getUserDetails: (params: { code?: string; username?: string; id?: string | number }) =>
    api.get('/admin/users/details', { params }),
  processUserDetailsAction: (data: any) => api.post('/admin/users/details', data),
  updateUser: (id: string | number, data: any) =>
    api.post('/admin/users', { action: 'edit', id, ...data }),
  deleteUser: (username: string | number) =>
    api.post('/admin/users', { action: 'delete', username }),
  getKyc: (params?: any) => {
    if (typeof params === 'string') {
      return api.get(`/admin/kyc${params ? `?status=${params}` : ''}`);
    }
    return api.get('/admin/kyc', { params });
  },
  reviewKyc: (
    id: string | number,
    data: { action: 'approve' | 'reject' | 'reverify_ai'; reason?: string } | 'approve' | 'reject' | 'reverify_ai'
  ) => {
    const payload = typeof data === 'string' ? { action: data } : data;
    return api.post(`/admin/kyc`, { id, ...payload });
  },
  deleteKyc: (id: string | number) => api.delete(`/admin/kyc?id=${id}`),
  getDeposits: (params?: any) => {
    if (typeof params === 'string') {
      return api.get(`/admin/deposits${params ? `?status=${params}` : ''}`);
    }
    return api.get('/admin/deposits', { params });
  },
  processDeposit: (data: any) => api.post('/admin/deposits', data),
  getActivities: (params?: any) => api.get('/admin/activities', { params }),
  deleteActivities: (data: { id?: number; ids?: number[] }) => api.delete('/admin/activities', { data }),
  getUserLogins: (params?: any) => api.get('/admin/logins', { params }),
  /** { analytics: AdminAnalytics } for the last `days` (7 | 30 | 90 | 365) */
  getAnalytics: (days: number) => api.get('/admin/analytics', { params: { days } }),
  getVirtualAccounts: (params?: any) =>
    api.get('/admin/virtual-accounts', { params }),
  processVirtualAccount: (data: any) =>
    api.post('/admin/virtual-accounts', data),
  deleteVirtualAccount: (id: number | string) =>
    api.post('/admin/virtual-accounts', { action: 'delete', id }),
  deleteVirtualAccountsBulk: (ids: (number | string)[]) =>
    api.post('/admin/virtual-accounts', { action: 'bulk_delete', ids }),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data: any) => api.put('/admin/settings', data),
  // CodedFone provider (numbers, accounts, boost) — catalog auto-import
  getCodedfone: () => api.get('/admin/codedfone'),
  codedfoneAction: (data: any) => api.post('/admin/codedfone', data, { timeout: 300000 }),
  getCodedfoneCatalog: (params: any) => api.get('/admin/codedfone/catalog', { params }),
  broadcastEmail: (data: { subject: string; message: string; targetRole?: string }) =>
    api.post('/admin/broadcast', data),
  getNotifications: (params?: any) => api.get('/admin/notifications', { params }),
  createNotification: (data: { title: string; message: string; targetRole?: string }) =>
    api.post('/admin/notifications', { action: 'create', ...data }),
  markNotificationsRead: (ids?: (string | number)[]) =>
    api.post('/admin/notifications', { action: 'mark_read', ids }),
};

// 8b. SUPPORT TICKETS
export type TicketInput = { subject: string; category: string; priority: string; orderRef?: string; message: string };
export const supportService = {
  tickets: () => api.get('/user/support'),
  ticket: (id: number) => api.get('/user/support', { params: { id } }),
  create: (data: TicketInput) => api.post('/user/support', data),
  reply: (id: number, message: string) => api.post('/user/support', { id, action: 'reply', message }),
  close: (id: number) => api.post('/user/support', { id, action: 'close' }),
  // admin
  adminList: (params: { status?: string; search?: string; page?: number }) => api.get('/admin/support', { params }),
  adminTicket: (id: number) => api.get('/admin/support', { params: { id } }),
  adminAction: (id: number, action: 'reply' | 'close' | 'reopen', message?: string) => api.post('/admin/support', { id, action, message }),
};

// 8c. RESELLER API KEY
export const apiKeyService = {
  get: () => api.get('/user/api-key'),
  sendCode: () => api.post('/user/api-key', { action: 'send_code' }),
  generate: (code: string) => api.post('/user/api-key', { action: 'generate', code }),
  revoke: () => api.post('/user/api-key', { action: 'revoke' }),
};

// 8d. REFERRALS
export const userReferralService = {
  get: () => api.get('/user/referrals'),
};
export const adminReferralService = {
  get: () => api.get('/admin/referral-settings'),
  save: (rate: number) => api.post('/admin/referral-settings', { rate }),
};

// 8c. BRANDING (site logo, light + dark)
export const brandingService = {
  get: () => api.get('/public/branding'),
  upload: (mode: BrandAssetMode, image: string) => api.post('/admin/branding', { mode, image }, { timeout: 120000 }),
  remove: (mode: BrandAssetMode) => api.delete('/admin/branding', { params: { mode } }),
};
/** light/dark = wide logo · icon_light/icon_dark = square icon mark */
export type BrandAssetMode = 'light' | 'dark' | 'icon_light' | 'icon_dark';
export const logoUrl = (mode: BrandAssetMode, version: number) => `${CLEAN_BASE_URL}/api/public/branding/logo/${mode}?v=${version}`;

// 9. PUBLIC SERVICES
export const publicService = {
  submitContact: (data: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) => api.post('/contact', data),
};

