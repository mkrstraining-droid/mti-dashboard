// Data layer. Two backends with the same API:
//  - Local: browser storage only (demo / single device). Syncs across tabs.
//  - Supabase: shared cloud database with logins and real-time updates for everyone.
// Every record lives in one table `records` as { id, kind, data(jsonb), updated_at, updated_by }.
import { seedData } from './seed.js';
import { DEFAULT_COMPANY } from './catalog.js';

const KINDS = ['intakes', 'salesLines', 'targets', 'leads', 'reminders', 'pettycash', 'staff', 'trainers', 'courses', 'documents', 'compliance', 'subscriptions', 'subpayments', 'tasks', 'settings'];
const LS_KEY = 'mti-dashboard-db-v4';
const listeners = new Set();
let cache = Object.fromEntries(KINDS.map(k => [k, []]));
let backend = 'local';
let sb = null;
let currentUser = null;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const emit = (kind) => listeners.forEach(fn => fn(kind));

const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
function loadLocal() {
  const raw = ls.get(LS_KEY);
  if (raw) { try { cache = { ...cache, ...JSON.parse(raw) }; return; } catch {} }
  cache = { ...cache, ...seedData() };
  cache.settings = [{ id: 'app', demo: true }];
  saveLocal();
}
function saveLocal() { ls.set(LS_KEY, JSON.stringify(cache)); }

export const Store = {
  get backend() { return backend; },
  get user() { return currentUser; },

  async init() {
    const cfg = window.MTI_CONFIG || {};
    if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      sb = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      backend = 'supabase';
      const { data } = await sb.auth.getSession();
      currentUser = data.session?.user || null;
      return { needsLogin: !currentUser };
    }
    loadLocal();
    window.addEventListener('storage', (e) => { if (e.key === LS_KEY) { loadLocal(); emit('*'); } });
    currentUser = { email: 'local device' };
    return { needsLogin: false };
  },

  async login(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data.user;
  },
  async logout() { if (sb) await sb.auth.signOut(); location.reload(); },

  async load() {
    if (backend !== 'supabase') return;
    const all = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('records').select('id,kind,data').range(from, from + 999);
      if (error) throw error;
      all.push(...data);
      if (data.length < 1000) break;
    }
    cache = Object.fromEntries(KINDS.map(k => [k, []]));
    for (const r of all) (cache[r.kind] ||= []).push({ ...r.data, id: r.id });
    sb.channel('records-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, (p) => {
        const row = p.new && p.new.id ? p.new : p.old;
        const kind = row.kind || Object.keys(cache).find(k => cache[k].some(x => x.id === row.id));
        if (!kind) return;
        const list = cache[kind] ||= [];
        const i = list.findIndex(x => x.id === row.id);
        if (p.eventType === 'DELETE') { if (i >= 0) list.splice(i, 1); }
        else { const rec = { ...p.new.data, id: p.new.id }; if (i >= 0) list[i] = rec; else list.push(rec); }
        emit(kind);
      })
      .subscribe();
  },

  list(kind) { return cache[kind] || []; },
  get(kind, id) { return this.list(kind).find(r => r.id === id); },
  setting(key, fallback) { const s = this.get('settings', 'app') || {}; const v = s[key]; return v !== undefined && v !== '' ? v : (DEFAULT_COMPANY[key] ?? fallback); },

  async save(kind, rec) {
    const r = { ...rec, id: rec.id || uid() };
    const list = cache[kind] ||= [];
    const i = list.findIndex(x => x.id === r.id);
    if (i >= 0) list[i] = r; else list.push(r);
    if (backend === 'supabase') {
      const { id, ...data } = r;
      const { error } = await sb.from('records').upsert({ id, kind, data, updated_by: currentUser?.email });
      if (error) throw error;
    } else saveLocal();
    emit(kind);
    return r;
  },

  async saveMany(kind, recs) {
    const rows = recs.map(r => ({ ...r, id: r.id || uid() }));
    (cache[kind] ||= []).push(...rows);
    if (backend === 'supabase') {
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500).map(({ id, ...data }) => ({ id, kind, data, updated_by: currentUser?.email }));
        const { error } = await sb.from('records').upsert(chunk);
        if (error) throw error;
      }
    } else saveLocal();
    emit(kind);
  },

  async remove(kind, id) {
    cache[kind] = this.list(kind).filter(r => r.id !== id);
    if (backend === 'supabase') {
      const { error } = await sb.from('records').delete().eq('id', id);
      if (error) throw error;
    } else saveLocal();
    emit(kind);
  },

  async removeMany(kind, ids) {
    if (!ids.length) return;
    const set = new Set(ids);
    cache[kind] = this.list(kind).filter(r => !set.has(r.id));
    if (backend === 'supabase') {
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from('records').delete().in('id', ids.slice(i, i + 200));
        if (error) throw error;
      }
    } else saveLocal();
    emit(kind);
  },

  async clearKind(kind) {
    const ids = this.list(kind).map(r => r.id);
    cache[kind] = [];
    if (backend === 'supabase') {
      const { error } = await sb.from('records').delete().eq('kind', kind);
      if (error) throw error;
    } else saveLocal();
    emit(kind);
    return ids.length;
  },

  exportAll() { return JSON.parse(JSON.stringify(cache)); },
  async importAll(obj) {
    for (const k of KINDS) if (Array.isArray(obj[k])) { await this.clearKind(k); await this.saveMany(k, obj[k]); }
  },
  resetDemo() { ls.del(LS_KEY); location.reload(); },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
