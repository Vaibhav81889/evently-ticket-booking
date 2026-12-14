import { apiRequest } from './client';

export function loginRequest(credentials) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function registerRequest(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function signupSendOtp(payload) {
  return apiRequest('/api/auth/signup/send-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function signupVerifyOtp(payload) {
  return apiRequest('/api/auth/signup/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function forgotPasswordSendOtp(payload) {
  return apiRequest('/api/auth/forgot-password/send-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function forgotPasswordReset(payload) {
  return apiRequest('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
