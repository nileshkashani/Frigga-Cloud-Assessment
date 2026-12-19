import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  withCredentials: true,
});
export function messageFor(error) {
  return (
    error.response?.data?.error ||
    (error.code === 'ERR_NETWORK'
      ? 'Cannot reach CloudCost API. Start the server and check its MongoDB connection.'
      : 'Something went wrong. Please try again.')
  );
}
export default api;
