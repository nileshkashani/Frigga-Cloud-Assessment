import axios from 'axios';

const api = axios.create({
  baseURL: 'https://frigga-cloud-assessment.onrender.com/api',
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
