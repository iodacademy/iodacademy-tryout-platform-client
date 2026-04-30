import { signInWithPopup, signOut } from 'firebase/auth';
import { getGoogleSSOClient, getRedirectResult, signInWithRedirect } from './firebaseClient';
import { ensureUserProfileFromGoogle } from './userService';

/**
 * Login dengan Google.
 * - Di iPhone/iPad/Safari: Gunakan signInWithRedirect (halaman diarahkan ke Google, lalu kembali)
 * - Di perangkat lain: Gunakan signInWithPopup (popup biasa)
 */
export const loginWithGoogle = async () => {
  const sso = await getGoogleSSOClient();
  
  if (!sso) {
    throw new Error('Konfigurasi Google SSO tidak ditemukan atau tidak lengkap.');
  }

  const { auth, provider, useRedirect } = sso;

  // Jika iOS/Safari, pakai redirect (tidak bisa popup)
  if (useRedirect) {
    await signInWithRedirect(auth, provider);
    // Fungsi ini tidak akan lanjut karena halaman akan di-redirect.
    // Hasilnya ditangani oleh handleRedirectResult() di LoginScreen.
    return null;
  }

  // Perangkat biasa: pakai popup
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    const profile = await ensureUserProfileFromGoogle({
      uid: user.uid,
      email: user.email || '',
      name: user.displayName || '',
      photoURL: user.photoURL || '',
    });

    return profile;
  } catch (error: any) {
    console.error('Error during Google login:', error);
    throw error;
  }
};

/**
 * Menyelesaikan proses redirect login dari Google (khusus iOS/Safari).
 * Harus dipanggil saat komponen login pertama kali dimuat.
 * Mengembalikan profil user jika berhasil, atau null jika tidak ada redirect yang pending.
 */
export const handleRedirectResult = async () => {
  const sso = await getGoogleSSOClient();
  if (!sso) return null;

  try {
    const result = await getRedirectResult(sso.auth);
    if (!result) return null; // Tidak ada redirect yang pending

    const user = result.user;
    const profile = await ensureUserProfileFromGoogle({
      uid: user.uid,
      email: user.email || '',
      name: user.displayName || '',
      photoURL: user.photoURL || '',
    });

    return profile;
  } catch (error: any) {
    console.error('Error handling redirect result:', error);
    throw error;
  }
};

export const logoutUser = async () => {
  const sso = await getGoogleSSOClient();
  if (sso) {
    await signOut(sso.auth);
  }
};
