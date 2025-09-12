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
    // Use Netlify env vars if available
    const url = config?.url || window.env?.SUPABASE_URL || '';
    const anonKey = config?.anonKey || window.env?.SUPABASE_ANON_KEY || '';
    loadScript(() => {
      supabase = window.createClient(url, anonKey);
      window.supabaseClient.supabase = supabase;
      checkAuth();
    });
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
