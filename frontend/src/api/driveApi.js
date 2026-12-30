import apiClient from './client';

export const listDrivesApi = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await apiClient.get('/drives', { params: cleanParams });
  return response.data;
};

export const getDriveByIdApi = async (id) => {
  const response = await apiClient.get(`/drives/${id}`);
  return response.data;
};

export const createDriveApi = async (payload) => {
  const response = await apiClient.post('/drives', payload);
  return response.data;
};

export const updateDriveApi = async (id, payload) => {
  const response = await apiClient.put(`/drives/${id}`, payload);
  return response.data;
};

export const updateDriveStatusApi = async (id, payload) => {
  const response = await apiClient.patch(`/drives/${id}/status`, payload);
  return response.data;
};

export const deleteDriveApi = async (id) => {
  const response = await apiClient.delete(`/drives/${id}`);
  return response.data;
};
