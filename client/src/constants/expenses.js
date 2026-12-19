export const categories = ['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'];
export const emptyForm = {
  provider: 'AWS',
  serviceName: '',
  category: 'Compute',
  amount: '',
  currency: 'USD',
  billingDate: new Date().toISOString().slice(0, 10),
  environment: 'Production',
  projectName: '',
  description: '',
};
