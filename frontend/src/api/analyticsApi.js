import apiClient from './client';

export const getOfficerOverviewApi = async () => {
  const response = await apiClient.get('/analytics/overview');
  return response.data;
};

export const getStudentOverviewApi = async () => {
  const response = await apiClient.get('/analytics/student');
  return response.data;
};

export const getAuditLogsApi = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await apiClient.get('/audit/logs', { params: cleanParams });
  return response.data;
};

export const getHealthApi = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};
