// Account / Sign In page controller
(function(){
  const $ = (id) => document.getElementById(id);
  const LS_URL = 'sb.url';
  const LS_KEY = 'sb.anonKey';

  function getSavedConfig() {
    const url = localStorage.getItem(LS_URL) || window.env?.SUPABASE_URL || '';
    const anonKey = localStorage.getItem(LS_KEY) || window.env?.SUPABASE_ANON_KEY || '';
    return { url, anonKey };
  }

  function saveConfig(url, anonKey) {
    localStorage.setItem(LS_URL, url || '');
    localStorage.setItem(LS_KEY, anonKey || '');
  }

  function updateConnStatus() {
    const status = $('sb-conn-status');
    if (!status) return;
    const ready = !!window.supabaseClient?.supabase;
    status.textContent = ready ? 'Connected' : 'Disconnected';
    status.className = 'px-2 py-1 text-xs rounded ' + (ready ? 'bg-green-700 text-green-100' : 'bg-gray-700 text-gray-300');
  }

  function updateAuthStatus() {
    const user = window.supabaseClient?.user || null;
    const status = $('sb-auth-status');
    const info = $('sb-user-info');
    const btnOut = $('sb-signout');
    if (status) {
      status.textContent = user ? 'Logged in' : 'Logged out';
      status.className = 'px-2 py-1 text-xs rounded ' + (user ? 'bg-green-700 text-green-100' : 'bg-gray-700 text-gray-300');
    }
    if (info) {
      info.textContent = user ? `Signed in as ${user.email}` : 'Not signed in.';
    }
    if (btnOut) {
      if (user) btnOut.classList.remove('hidden'); else btnOut.classList.add('hidden');
    }
  }

  function ensureSupabaseInitialized() {
    // If already initialized, skip
    if (window.supabaseClient?.supabase) return true;
    // Try from saved config or env
    const { url, anonKey } = getSavedConfig();
    if (!url || !anonKey) return false;
    try {
      window.supabaseClient.init({ url, anonKey });
      return true;
    } catch (e) {
      console.warn('Supabase init failed', e);
      return false;
    }
  }

  function bindUI() {
    // Populate fields from storage
    const { url, anonKey } = getSavedConfig();
    if ($('sb-url')) $('sb-url').value = url;
    if ($('sb-key')) $('sb-key').value = anonKey;

    // If env is provided by Netlify function, mark as managed and disable inputs
    if (window.env?.SUPABASE_URL && window.env?.SUPABASE_ANON_KEY) {
      $('sb-url')?.setAttribute('disabled', 'true');
      $('sb-key')?.setAttribute('disabled', 'true');
      const status = $('sb-conn-status');
      if (status) {
        status.textContent = 'Managed by env';
        status.className = 'px-2 py-1 text-xs rounded bg-blue-700 text-blue-100';
      }
    }

    $('sb-save-connect')?.addEventListener('click', () => {
      const u = $('sb-url').value.trim();
      const k = $('sb-key').value.trim();
      saveConfig(u, k);
      window.supabaseClient?.init?.({ url: u, anonKey: k });
      setTimeout(updateConnStatus, 300);
      window.utils?.showToast?.('Supabase config saved', 'success');
    });

    $('sb-test')?.addEventListener('click', async () => {
      if (!ensureSupabaseInitialized()) {
        window.utils?.showToast?.('Please save URL and key first', 'warning');
        return;
      }
      try {
        const { data: { user } } = await window.supabaseClient.supabase.auth.getUser();
        window.utils?.showToast?.(user ? 'Authenticated' : 'Connected (not logged in)', 'info');
      } catch (e) {
        window.utils?.showToast?.('Connection failed', 'error');
      }
    });

    $('sb-signin')?.addEventListener('click', async () => {
      if (!ensureSupabaseInitialized()) {
        window.utils?.showToast?.('Connect to Supabase first', 'warning');
        return;
      }
      const email = $('sb-email').value.trim();
      const password = $('sb-password').value;
      try {
        const { error } = await window.supabaseClient.signIn(email, password);
        if (error) throw error;
        window.utils?.showToast?.('Signed in!', 'success');
      } catch (e) {
        window.utils?.showToast?.(e.message || 'Sign in failed', 'error');
      } finally {
        updateAuthStatus();
      }
    });

    $('sb-signup')?.addEventListener('click', async () => {
      if (!ensureSupabaseInitialized()) {
        window.utils?.showToast?.('Connect to Supabase first', 'warning');
        return;
      }
      const email = $('sb-email').value.trim();
      const password = $('sb-password').value;
      try {
        const { error } = await window.supabaseClient.signUp(email, password);
        if (error) throw error;
        window.utils?.showToast?.('Account created, check email to confirm', 'success');
      } catch (e) {
        window.utils?.showToast?.(e.message || 'Sign up failed', 'error');
      }
    });

    $('sb-signout')?.addEventListener('click', async () => {
      try {
        await window.supabaseClient?.signOut?.();
        window.utils?.showToast?.('Signed out', 'info');
      } catch (e) {
        window.utils?.showToast?.('Sign out failed', 'error');
      } finally {
        updateAuthStatus();
      }
    });
  }

  function autoInitOnLoad() {
    // Attempt to init once on page load if config exists
    const { url, anonKey } = getSavedConfig();
    if (url && anonKey && !window.supabaseClient?.supabase) {
      window.supabaseClient.init({ url, anonKey });
    }
  }

  // Auth state hooking
  const prevLogin = window.onSupabaseLogin;
  const prevLogout = window.onSupabaseLogout;
  window.onSupabaseLogin = function(user){
    updateConnStatus();
    updateAuthStatus();
    if (typeof prevLogin === 'function') prevLogin(user);
  };
  window.onSupabaseLogout = function(){
    updateConnStatus();
    updateAuthStatus();
    if (typeof prevLogout === 'function') prevLogout();
  };

  document.addEventListener('DOMContentLoaded', () => {
    autoInitOnLoad();
    bindUI();
    setTimeout(() => { updateConnStatus(); updateAuthStatus(); }, 300);
  });
})();
