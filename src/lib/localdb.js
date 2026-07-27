// In-memory + localStorage database (temporary until MySQL integration)
const USERS_KEY = "aegis_users";
const SESSION_KEY = "aegis_session";
const PROFILES_KEY = "aegis_profiles";
const ASSESSMENTS_KEY = "aegis_assessments";

function load(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? []; } catch { return []; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// --- Auth ---
export const auth = {
  signUp({ email, password, options }) {
    const users = load(USERS_KEY);
    if (users.find((u) => u.email === email)) return { error: { message: "Email already registered" } };
    const user = { id: crypto.randomUUID(), email, password, full_name: options?.data?.full_name ?? "" };
    save(USERS_KEY, [...users, user]);
    const session = { access_token: user.id, user };
    save(SESSION_KEY, session);
    return { data: { user, session }, error: null };
  },
  signInWithPassword({ email, password }) {
    const user = load(USERS_KEY).find((u) => u.email === email && u.password === password);
    if (!user) return { error: { message: "Invalid email or password" } };
    const session = { access_token: user.id, user };
    save(SESSION_KEY, session);
    return { data: { user, session }, error: null };
  },
  signOut() { localStorage.removeItem(SESSION_KEY); return {}; },
  getSession() {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    return { data: { session } };
  },
  getUser() {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    return { data: { user: session?.user ?? null } };
  },
};

// --- Profiles ---
export const profiles = {
  get(userId) {
    return load(PROFILES_KEY).find((p) => p.id === userId) ?? null;
  },
  upsert(data) {
    const all = load(PROFILES_KEY).filter((p) => p.id !== data.id);
    save(PROFILES_KEY, [...all, data]);
    return { error: null };
  },
};

// --- Assessments ---
export const assessments = {
  getAll(userId) {
    return load(ASSESSMENTS_KEY)
      .filter((a) => a.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  getById(id) {
    return load(ASSESSMENTS_KEY).find((a) => a.id === id) ?? null;
  },
  insert(data) {
    const row = { ...data, id: crypto.randomUUID(), created_at: new Date().toISOString() };
    save(ASSESSMENTS_KEY, [...load(ASSESSMENTS_KEY), row]);
    return { data: row, error: null };
  },
};
