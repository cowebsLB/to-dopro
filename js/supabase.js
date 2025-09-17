// Supabase client module
// Usage: window.supabaseClient.init({ url, anonKey })
(function(){
  let supabase = null;
  let user = null;

  function loadScript(cb) {
    if (window.createClient) return cb();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/dist/supabase.min.js';
    s.onload = cb;
    document.head.appendChild(s);
  }

  function init(config) {
    // Prefer provided config; fallback to global env; else fetch from serverless function
    const providedUrl = config?.url || window.env?.SUPABASE_URL || '';
    const providedKey = config?.anonKey || window.env?.SUPABASE_ANON_KEY || '';

    const startClient = (url, anonKey) => {
      loadScript(() => {
        supabase = window.createClient(url, anonKey);
        window.supabaseClient.supabase = supabase;
        checkAuth();
      });
    };

    if (providedUrl && providedKey) {
      startClient(providedUrl, providedKey);
    } else {
      // Attempt to fetch env from Netlify function
      try {
        fetch('/.netlify/functions/env', { headers: { 'Cache-Control': 'no-store' } })
          .then(r => r.ok ? r.json() : Promise.reject(new Error('env fetch failed')))
          .then(env => {
            const url = env.SUPABASE_URL || providedUrl;
            const anonKey = env.SUPABASE_ANON_KEY || providedKey;
            if (!url || !anonKey) throw new Error('Missing Supabase env');
            window.env = Object.assign({}, window.env, env);
            startClient(url, anonKey);
          })
          .catch(() => {
            console.warn('Supabase env not found; please configure in Account page');
          });
      } catch (e) {
        console.warn('Env discovery failed', e);
      }
    }
  }

  function checkAuth() {
    supabase.auth.getUser().then(({ data }) => {
      user = data.user;
      window.supabaseClient.user = user;
      if (user && window.onSupabaseLogin) window.onSupabaseLogin(user);
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      user = session?.user || null;
      window.supabaseClient.user = user;
      if (user && window.onSupabaseLogin) window.onSupabaseLogin(user);
      if (!user && window.onSupabaseLogout) window.onSupabaseLogout();
    });
  }

  async function signIn(email, password) {
    return supabase.auth.signInWithPassword({ email, password });
  }
  async function signUp(email, password) {
    return supabase.auth.signUp({ email, password });
  }
  async function signOut() {
    return supabase.auth.signOut();
  }

  // CRUD for tasks
  async function fetchTasks() {
    if (!user) return [];
    const { data } = await supabase.from('tasks').select('*').eq('user_id', user.id);
    return data || [];
  }
  async function saveTask(task) {
    if (!user) return null;
    if (task.id) {
      return supabase.from('tasks').update(task).eq('id', task.id);
    } else {
      return supabase.from('tasks').insert([{ ...task, user_id: user.id }]);
    }
  }
  async function deleteTask(id) {
    if (!user) return null;
    return supabase.from('tasks').delete().eq('id', id);
  }

  // Similar CRUD for categories and reminders can be added

  window.supabaseClient = {
    init,
    signIn,
    signUp,
    signOut,
    fetchTasks,
    saveTask,
    deleteTask,
    get user() { return user; },
    get supabase() { return supabase; }
  };
})();
