import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { doc, getDoc, getDocs, setDoc, updateDoc, collection, query, where } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';

const AuthContext = createContext(null);

async function resolveUserProfile(firebaseUser) {
  // 1. Check `admins` collection first (by UID, then by email)
  const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
  if (adminSnap.exists()) {
    return { id: firebaseUser.uid, collectionName: 'admins', ...adminSnap.data(), role: 'admin' };
  }
  if (firebaseUser.email) {
    const adminByEmail = await getDocs(
      query(collection(db, 'admins'), where('email', '==', firebaseUser.email.toLowerCase()))
    );
    if (!adminByEmail.empty) {
      const adminDoc = adminByEmail.docs[0];
      return { id: firebaseUser.uid, adminDocId: adminDoc.id, collectionName: 'admins', ...adminDoc.data(), role: 'admin' };
    }
  }

  // 2. Check `customers` collection
  const custSnap = await getDoc(doc(db, 'customers', firebaseUser.uid));
  if (custSnap.exists()) {
    return { id: firebaseUser.uid, collectionName: 'customers', ...custSnap.data(), role: 'customer' };
  }

  // 3. Fallback: legacy `users` collection if any account was created earlier
  const legacySnap = await getDoc(doc(db, 'users', firebaseUser.uid));
  if (legacySnap.exists()) {
    const data = legacySnap.data();
    const role = data.role === 'admin' ? 'admin' : 'customer';
    return { id: firebaseUser.uid, collectionName: 'users', ...data, role };
  }

  // 4. Default new customer profile in `customers` collection
  const fallbackProfile = {
    full_name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Customer',
    email: firebaseUser.email || '',
    phone: '',
    role: 'customer',
    is_active: true,
    created_at: new Date().toISOString(),
  };
  await setDoc(doc(db, 'customers', firebaseUser.uid), fallbackProfile);
  return { id: firebaseUser.uid, collectionName: 'customers', ...fallbackProfile };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await resolveUserProfile(firebaseUser);
        if (profile.is_active === false) {
          await signOut(auth);
          setUser(null);
        } else {
          setUser(profile);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const ensureConfigured = () => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error(
        'Firebase is not configured yet. Copy frontend/.env.example to frontend/.env and add your Firebase credentials.'
      );
    }
  };

  const login = async (email, password) => {
    ensureConfigured();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await resolveUserProfile(cred.user);
    if (profile.is_active === false) {
      await signOut(auth);
      throw new Error('Your account has been deactivated. Please contact AquaPure support.');
    }
    setUser(profile);
    return profile;
  };

  const register = async ({ full_name, email, phone, password }) => {
    ensureConfigured();
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const profile = {
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role: 'customer',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    await setDoc(doc(db, 'customers', cred.user.uid), profile);
    const registered = { id: cred.user.uid, collectionName: 'customers', ...profile };
    setUser(registered);
    return registered;
  };

  const updateProfile = async ({ full_name, phone }) => {
    ensureConfigured();
    if (!auth.currentUser) throw new Error('Not authenticated.');
    const targetCollection = user?.collectionName || (user?.role === 'admin' ? 'admins' : 'customers');
    const userRef = doc(db, targetCollection, auth.currentUser.uid);
    await updateDoc(userRef, {
      full_name: full_name.trim(),
      phone: phone.trim(),
      updated_at: new Date().toISOString(),
    });
    const updated = { ...user, full_name: full_name.trim(), phone: phone.trim() };
    setUser(updated);
    return updated;
  };

  const changePassword = async (currentPassword, newPassword) => {
    ensureConfigured();
    if (!auth.currentUser || !auth.currentUser.email) throw new Error('Not authenticated.');
    const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
    await reauthenticateWithCredential(auth.currentUser, credential);
    await updatePassword(auth.currentUser, newPassword);
  };

  const logout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        register,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
