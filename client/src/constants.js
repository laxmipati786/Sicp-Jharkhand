export const DISTRICTS = [
  'Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum', 'Garhwa', 'Giridih',
  'Godda', 'Gumla', 'Hazaribagh', 'Jamtara', 'Khunti', 'Koderma', 'Latehar', 'Lohardaga',
  'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela Kharsawan', 'Simdega',
  'West Singhbhum',
];

export const DOMAINS = [
  'Agriculture', 'Water & Sanitation', 'Health', 'Education', 'Energy', 'Livelihood & Skills',
  'Infrastructure & Transport', 'Environment & Mining', 'Governance & Services', 'General',
];

export const STATUSES = ['submitted', 'validated', 'assigned', 'in_progress', 'completed', 'rejected', 'duplicate'];

export const label = (s) => (s || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
