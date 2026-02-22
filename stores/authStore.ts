import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export type UserRole = 'worker' | 'admin' | 'supervisor';

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isBiometricEnabled: boolean | null; // null = hasn't explicitly chosen yes/no yet
    login: (token: string, user: User) => Promise<void>;
    logout: () => Promise<void>;
    restoreSession: () => Promise<void>;
    setBiometricPreference: (enabled: boolean) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isBiometricEnabled: null,

    login: async (token: string, user: User) => {
        await SecureStore.setItemAsync('auth_token', token);
        await SecureStore.setItemAsync('auth_user', JSON.stringify(user));
        set({ token, user, isAuthenticated: true });
    },

    logout: async () => {
        await SecureStore.deleteItemAsync('auth_token');
        await SecureStore.deleteItemAsync('auth_user');
        set({ token: null, user: null, isAuthenticated: false });
    },

    restoreSession: async () => {
        try {
            const token = await SecureStore.getItemAsync('auth_token');
            const userStr = await SecureStore.getItemAsync('auth_user');
            const bioPref = await SecureStore.getItemAsync('bio_pref');

            let isBiometricEnabled = null;
            if (bioPref !== null) {
                isBiometricEnabled = bioPref === 'true';
            }

            if (token && userStr) {
                const user = JSON.parse(userStr) as User;
                set({ token, user, isAuthenticated: false, isBiometricEnabled }); // isAuthenticated remains false until biometric prompt clears them (if enabled)
            } else {
                set({ token: null, user: null, isAuthenticated: false, isBiometricEnabled });
            }
        } catch (e) {
            console.error('Failed to restore session:', e);
        }
    },

    setBiometricPreference: async (enabled: boolean) => {
        await SecureStore.setItemAsync('bio_pref', enabled ? 'true' : 'false');
        set({ isBiometricEnabled: enabled });
    }
}));
