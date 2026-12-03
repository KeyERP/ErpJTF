import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// When using USB debugging, we use localhost with 'adb reverse tcp:8000 tcp:8000'
const API_BASE_URL = 'http://192.168.8.49:8000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;

