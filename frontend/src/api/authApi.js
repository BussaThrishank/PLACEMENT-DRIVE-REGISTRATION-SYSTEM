import apiClient from './client';

export const registerStudentApi = async (payload) => {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
};

export const loginApi = async (payload) => {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
};

export const getMeApi = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data;
};

export const provisionOfficerApi = async (payload) => {
  const response = await apiClient.post('/auth/officers', payload);
  return response.data;
};
