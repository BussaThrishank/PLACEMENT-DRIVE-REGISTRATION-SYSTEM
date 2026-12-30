import apiClient from './client';

export const registerForDriveApi = async (driveId, resumeFile) => {
  const formData = new FormData();
  if (resumeFile) {
    formData.append('resume', resumeFile);
  }
  const response = await apiClient.post(`/drives/${driveId}/register`, formData);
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

export const fetchRegistrationResumeBlobApi = async (registrationId, download = false) => {
  const response = await apiClient.get(`/registrations/${registrationId}/resume`, {
    params: download ? { download: '1' } : undefined,
    responseType: 'blob',
  });
  return response.data;
};

export const openRegistrationResume = async (
  registrationId,
  fileName = 'resume.pdf',
  download = false
) => {
  const blob = await fetchRegistrationResumeBlobApi(registrationId, download);
  const url = window.URL.createObjectURL(
    new Blob([blob], { type: 'application/pdf' })
  );

  if (download) {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName || 'resume.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  }
};
