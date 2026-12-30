import apiClient from './client';

export const registerForDriveApi = async (driveId) => {
  const response = await apiClient.post(`/drives/${driveId}/register`);
  return response.data;
};

export const getMyRegistrationsApi = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await apiClient.get('/registrations/my', { params: cleanParams });
  return response.data;
};

export const getDriveRegistrationsApi = async (driveId, params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await apiClient.get(`/drives/${driveId}/registrations`, {
    params: cleanParams,
  });
  return response.data;
};

export const updateRegistrationStatusApi = async (registrationId, status) => {
  const response = await apiClient.patch(`/registrations/${registrationId}/status`, {
    status,
  });
  return response.data;
};

export const exportDriveRegistrationsCsvApi = async (driveId) => {
  const response = await apiClient.get(`/drives/${driveId}/registrations/export`, {
    responseType: 'blob',
  });
  return response;
};
