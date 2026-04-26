import { signInWithPopup, signOut } from 'firebase/auth';
import { getGoogleSSOClient } from './firebaseClient';
import { ensureUserProfileFromGoogle } from './userService';

export const loginWithGoogle = async () => {
  const sso = await getGoogleSSOClient();
  
  if (!sso) {
    throw new Error('Konfigurasi Google SSO tidak ditemukan atau tidak lengkap.');
  }

  const { auth, provider } = sso;

  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Pastikan profil user ada di Firestore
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

export const logoutUser = async () => {
  const sso = await getGoogleSSOClient();
  if (sso) {
    await signOut(sso.auth);
  }
};
