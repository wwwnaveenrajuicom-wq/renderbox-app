/* RenderBox backend config.
   Leave SUPABASE_URL / SUPABASE_ANON_KEY empty = local demo mode (localStorage).
   Fill both = live multi-user mode (Supabase Auth + analytics_events table). See README.md. */
window.RB_CONFIG = {
  SUPABASE_URL: '',            // e.g. https://abcd1234.supabase.co
  SUPABASE_ANON_KEY: '',       // Project Settings > API > anon public key
  OWNER_EMAIL: 'owner@renderbox.io',
  OWNER_PASSWORD_SHA256: '4227316186c4f5eaf2f0f28a81d656d534a7a9f76b7fe871001a4558ef5f0614' // local mode only: SHA-256 of the owner password (see README to change)
};
window.RB_DB = {
  enabled: false, client: null,
  async init() { // loads the Supabase client only when configured
    const c = window.RB_CONFIG;
    if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY) return;
    await new Promise((ok, no) => { const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    this.client = supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY); this.enabled = true;
  },
  async insert(e) { // anyone may insert (RLS insert policy)
    await this.client.from('analytics_events').insert({ ts: new Date(e.ts).toISOString(), type: e.type, user_email: e.user, detail: e.detail });
  },
  async fetchAll() { // RLS: only the owner's signed-in session can read
    const { data, error } = await this.client.from('analytics_events').select('*').order('ts', { ascending: false }).limit(5000);
    if (error) throw error;
    return data.map(r => ({ ts: Date.parse(r.ts), type: r.type, user: r.user_email, detail: r.detail || {} }));
  },
  async reset() { const { error } = await this.client.from('analytics_events').delete().gt('id', 0); if (error) throw error; },
  async signUp(email, password) { const { data, error } = await this.client.auth.signUp({ email, password }); if (error) throw error.message; return data.session; },
  async signIn(email, password) { const { error } = await this.client.auth.signInWithPassword({ email, password }); if (error) throw error.message; },
  async signOut() { await this.client.auth.signOut(); }
};
