import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '30s', target: 50 },
    { duration: '45s', target: 100 },
    { duration: '45s', target: 200 },
    { duration: '45s', target: 300 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],      // Error rate under 1%
    http_req_duration: ['p(95)<2000'],   // p(95) response time under 2000ms
  },
};

export default function () {
  const baseUrl = 'http://localhost:8000';

  // 1. Login to get Auth Token
  const loginRes = http.post(
    `${baseUrl}/api/auth/login`,
    JSON.stringify({
      email: 'loadtest@example.com',
      password: 'password123',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (loginRes.status !== 200) {
    console.error(`Login failed: status ${loginRes.status}`);
    sleep(1);
    return;
  }

  const token = loginRes.json('token');
  const authHeaders = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  sleep(1); // Small pacing delay

  // 2. Load Dashboard Stats
  http.get(`${baseUrl}/api/dashboard/stats`, { headers: authHeaders });

  sleep(1);

  // 3. Search/List Invoices
  http.get(`${baseUrl}/api/sales/invoices`, { headers: authHeaders });

  sleep(1);

  // 4. Create a Customer record
  const uniqueId = `${__VU}-${__ITER}-${Math.floor(Math.random() * 100000)}`;
  const createPayload = JSON.stringify({
    customer_name: `LoadTest Customer ${uniqueId}`,
    customer_code: `CUST-${uniqueId}`,
    customer_email: `customer_${uniqueId}@loadtest.com`,
    customer_mobile_number: `98765${Math.floor(10000 + Math.random() * 90000)}`,
    customer_type_of_customer: 'External',
    is_active: 1,
    customer_status: 1,
  });

  http.post(`${baseUrl}/api/master/customers`, createPayload, { headers: authHeaders });

  sleep(1);

  // 5. Report Generation (Heavy PDF request)
  http.get(`${baseUrl}/api/reports/sales/summary?format=pdf`, { headers: authHeaders });

  sleep(2); // End of iteration pacing delay
}
