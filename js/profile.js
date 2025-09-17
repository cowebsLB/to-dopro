// Profile UI controller
(function(){
  const $ = (id) => document.getElementById(id);
  let open = false;

  function initialsFromEmail(email) {
    if (!email) return 'G';
    const name = email.split('@')[0] || 'u';
    return (name[0] || 'U').toUpperCase();
  }

  function setProfile(user) {
    const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Guest';
    const email = user?.email || 'Not signed in';
    const initial = user?.user_metadata?.avatar_letter || initialsFromEmail(user?.email);
    // Small
    const nameEl = $('profile-name');
    const avatarEl = $('profile-avatar');
    if (nameEl) nameEl.textContent = name;
    if (avatarEl) avatarEl.textContent = (initial || 'G').slice(0,1).toUpperCase();
    // Large
    const nameLg = $('profile-name-lg');
    const emailEl = $('profile-email');
    const avatarLg = $('profile-avatar-lg');
    if (nameLg) nameLg.textContent = name;
    if (emailEl) emailEl.textContent = email;
    if (avatarLg) avatarLg.textContent = (initial || 'G').slice(0,1).toUpperCase();

    const signInBtn = $('profile-signin');
    const signOutBtn = $('profile-signout');
    if (signInBtn && signOutBtn) {
      if (user) {
        signInBtn.classList.add('hidden');
        signOutBtn.classList.remove('hidden');
      } else {
        signInBtn.classList.remove('hidden');
        signOutBtn.classList.add('hidden');
      }
    }
  }

  function toggleMenu(show) {
    const menu = $('profile-menu');
    if (!menu) return;
    if (typeof show === 'boolean') open = show; else open = !open;
    if (open) menu.classList.remove('hidden'); else menu.classList.add('hidden');
    const btn = $('profile-button');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  function bindUI() {
    const area = $('profile-area');
    const btn = $('profile-button');
    const signInBtn = $('profile-signin');
    const signOutBtn = $('profile-signout');

    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMenu();
      });
    }
    document.addEventListener('click', (e) => {
      const menu = $('profile-menu');
      if (!menu || !open) return;
      if (!area.contains(e.target)) {
        toggleMenu(false);
      }
    });

    if (signInBtn) {
      signInBtn.addEventListener('click', () => {
        toggleMenu(false);
        window.showAuthModal?.();
      });
    }
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        try {
          await window.supabaseClient?.signOut?.();
          window.utils?.showToast('Signed out', 'info');
        } catch (e) {
          console.warn('Sign out failed', e);
        } finally {
          toggleMenu(false);
        }
      });
    }
  }

  // Initialize on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    bindUI();
    setProfile(window.supabaseClient?.user || null);
  });

  // React to auth state changes
  const prevLogin = window.onSupabaseLogin;
  const prevLogout = window.onSupabaseLogout;
  window.onSupabaseLogin = function(user){
    setProfile(user);
    if (typeof prevLogin === 'function') prevLogin(user);
  };
  window.onSupabaseLogout = function(){
    setProfile(null);
    if (typeof prevLogout === 'function') prevLogout();
  };
})();
