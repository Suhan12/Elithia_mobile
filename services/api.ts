import axios, { AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../stores/authStore';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.example.com';

export const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
});

api.interceptors.request.use(async (config) => {
    const token = await SecureStore.getItemAsync('auth_token');
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config;
        if (!originalRequest) return Promise.reject(error);

        // 401 Unauthorized
        if (error.response?.status === 401) {
            useAuthStore.getState().logout();
            // Router redirection logic usually handled at the layout level responding to state change,
            // or we can import router from expo-router to push. We'll rely on the layout watching state.
            return Promise.reject(error);
        }

        // 5xx Retry Logic
        if (error.response && error.response.status >= 500) {
            const retryCount = (originalRequest as any)._retryCount || 0;
            if (retryCount < 3) {
                (originalRequest as any)._retryCount = retryCount + 1;
                const delay = [1000, 2000, 4000][retryCount];
                await sleep(delay);
                return api(originalRequest);
            }
        }

        return Promise.reject(error);
    }
);
