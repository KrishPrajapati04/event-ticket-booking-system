import { apiRequest } from '../../lib/api/client.js';

export const login = ({ email, password }) => apiRequest('/auth/login', {
  method: 'POST',
  auth: false,
  body: { email: email.trim(), password }
});

export const register = ({ name, email, password }) => apiRequest('/auth/register', {
  method: 'POST',
  auth: false,
  body: { name: name.trim(), email: email.trim(), password }
});
