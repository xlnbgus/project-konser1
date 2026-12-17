const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');

function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function uniqueEmail(prefix = 'user') {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`;
}

test('GET /health returns success payload', async () => {
  const { server, port } = await startServer();
  try {
    const response = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/health' }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
  } finally {
    server.close();
  }
});

test('POST /api/auth/login allows direct admin login', async () => {
  const { server, port } = await startServer();
  try {
    const payload = JSON.stringify({
      email: 'admin@konserojol.com',
      password: 'Admin12345',
    });

    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(payload);
      req.end();
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.equal(body.user.role, 'admin');
  } finally {
    server.close();
  }
});

test('POST /api/checkout allows checkout without auth token', async () => {
  const { server, port } = await startServer();
  try {
    const checkoutPayload = JSON.stringify({ eventId: 1, quantity: 2, paymentMethod: 'debit' });

    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/checkout', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(checkoutPayload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(checkoutPayload);
      req.end();
    });

    assert.equal(response.statusCode, 201);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.equal(body.order.quantity, 2);
  } finally {
    server.close();
  }
});

test('GET /api/admin/events returns data for admin', async () => {
  const { server, port } = await startServer();
  try {
    const loginPayload = JSON.stringify({ email: 'admin@konserojol.com', password: 'Admin12345' });
    const loginResponse = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginPayload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(loginPayload);
      req.end();
    });

    const { token } = JSON.parse(loginResponse.body);
    const response = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/api/admin/events', headers: { Authorization: `Bearer ${token}` } }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.events));
  } finally {
    server.close();
  }
});

test('PATCH /api/admin/orders/:id/status updates order status', async () => {
  const { server, port } = await startServer();
  try {
    const loginPayload = JSON.stringify({ email: 'admin@konserojol.com', password: 'Admin12345' });
    const loginResponse = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginPayload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(loginPayload);
      req.end();
    });

    const { token } = JSON.parse(loginResponse.body);
    const checkoutPayload = JSON.stringify({ eventId: 1, quantity: 1, paymentMethod: 'debit' });
    const checkoutResponse = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/checkout', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(checkoutPayload), Authorization: `Bearer ${token}` } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(checkoutPayload);
      req.end();
    });

    const { order } = JSON.parse(checkoutResponse.body);
    const updatePayload = JSON.stringify({ status: 'paid' });
    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: `/api/admin/orders/${order.id}/status`, method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(updatePayload), Authorization: `Bearer ${token}` } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(updatePayload);
      req.end();
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.order.status, 'paid');
  } finally {
    server.close();
  }
});

test('GET /api/admin/categories returns ticket categories for admin', async () => {
  const { server, port } = await startServer();
  try {
    const loginPayload = JSON.stringify({ email: 'admin@konserojol.com', password: 'Admin12345' });
    const loginResponse = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(loginPayload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(loginPayload);
      req.end();
    });

    const { token } = JSON.parse(loginResponse.body);
    const response = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/api/admin/categories', headers: { Authorization: `Bearer ${token}` } }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.categories));
  } finally {
    server.close();
  }
});

test('POST /api/auth/register creates a user', async () => {
  const { server, port } = await startServer();
  try {
    const email = uniqueEmail('budi');
    const payload = JSON.stringify({
      name: 'Budi',
      email,
      password: 'Password123',
      phone: '08123456789',
    });

    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/register', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(payload);
      req.end();
    });

    assert.equal(response.statusCode, 201);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.equal(body.user.email, email);
  } finally {
    server.close();
  }
});

test('GET /api/promos returns available promo codes', async () => {
  const { server, port } = await startServer();
  try {
    const response = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/api/promos' }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.promos));
    assert.ok(body.promos.length > 0);
  } finally {
    server.close();
  }
});

test('GET /api/payment-methods returns supported payment options', async () => {
  const { server, port } = await startServer();
  try {
    const response = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/api/payment-methods' }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.deepEqual(body.paymentMethods.map((method) => method.value), ['debit', 'bank', 'e-wallet', 'qris']);
  } finally {
    server.close();
  }
});

test('POST /api/checkout creates order summary with promo', async () => {
  const { server, port } = await startServer();
  try {
    const email = uniqueEmail('citra');
    const registerPayload = JSON.stringify({
      name: 'Citra',
      email,
      password: 'Password123',
      phone: '08111111111',
    });

    const registerResponse = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/auth/register', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(registerPayload) } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(registerPayload);
      req.end();
    });

    const { token } = JSON.parse(registerResponse.body);
    const checkoutPayload = JSON.stringify({ eventId: 1, quantity: 2, promoCode: 'EARLYBIRD30' });

    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        { hostname: '127.0.0.1', port, path: '/api/checkout', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(checkoutPayload), Authorization: `Bearer ${token}` } },
        (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.write(checkoutPayload);
      req.end();
    });

    assert.equal(response.statusCode, 201);
    const body = JSON.parse(response.body);
    assert.equal(body.success, true);
    assert.equal(body.order.promoCode, 'EARLYBIRD30');
    assert.ok(body.order.total < body.order.subtotal);
  } finally {
    server.close();
  }
});

function jsonRequest(port, method, urlPath, payload, token) {
  const bodyStr = payload ? JSON.stringify(payload) : '';
  const headers = {
    ...(payload
      ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
        }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: urlPath, method, headers },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let json = {};
          try {
            json = JSON.parse(data);
          } catch {
            json = {};
          }
          resolve({ statusCode: res.statusCode, body: json });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('admin vs super_admin role separation, structured concert address, purchase email & Tiket Saya', async () => {
  const { server, port } = await startServer();
  try {
    // 1. Login admin & super_admin
    const adminLogin = await jsonRequest(port, 'POST', '/api/auth/login', {
      email: 'admin@sonata.id',
      password: 'Admin12345',
    });
    assert.equal(adminLogin.statusCode, 200);
    assert.equal(adminLogin.body.user.role, 'admin');

    const superLogin = await jsonRequest(port, 'POST', '/api/auth/login', {
      email: 'superadmin@sonata.id',
      password: 'Super12345',
    });
    assert.equal(superLogin.statusCode, 200);
    assert.equal(superLogin.body.user.role, 'super_admin');

    // 2. Admin blocked from super-admin route; super_admin allowed
    const forbiddenUsers = await jsonRequest(
      port,
      'GET',
      '/api/super-admin/users',
      null,
      adminLogin.body.token
    );
    assert.equal(forbiddenUsers.statusCode, 403);

    const allowedUsers = await jsonRequest(
      port,
      'GET',
      '/api/super-admin/users',
      null,
      superLogin.body.token
    );
    assert.equal(allowedUsers.statusCode, 200);

    // 3. Admin & Super Admin blocked from buyer purchase & Tiket Saya endpoints
    const staffBuyAttempt = await jsonRequest(
      port,
      'POST',
      '/api/orders/purchase',
      { eventId: 1, quantity: 1, buyerEmail: 'admin@sonata.id' },
      adminLogin.body.token
    );
    assert.equal(staffBuyAttempt.statusCode, 403);

    const staffTicketsAttempt = await jsonRequest(
      port,
      'GET',
      '/api/tickets/my',
      null,
      superLogin.body.token
    );
    assert.equal(staffTicketsAttempt.statusCode, 403);

    // 4. Add concert enforces structured address + imageUrl and syncs to GET /api/events
    const incompleteEvent = await jsonRequest(
      port,
      'POST',
      '/api/admin/events',
      {
        title: 'Konser Tanpa Alamat',
        date: '2026-11-11',
        price: 350000,
        venueName: 'Hall A',
      },
      adminLogin.body.token
    );
    assert.equal(incompleteEvent.statusCode, 400);

    const validEvent = await jsonRequest(
      port,
      'POST',
      '/api/admin/events',
      {
        title: 'Jazz Under The Stars 2026',
        description: 'Malam musik jazz orkestra.',
        date: '2026-11-28',
        venueName: 'Istora Senayan',
        addressDetail: 'Jl. Pintu Satu Senayan No. 3, Gelora',
        city: 'Jakarta Pusat',
        province: 'DKI Jakarta',
        postalCode: '10270',
        price: 680000,
        quota: 150,
        category: 'Jazz',
        organizer: 'Sonata Live',
        imageUrl: '/uploads/seed/raisa.jpg',
      },
      adminLogin.body.token
    );
    assert.equal(validEvent.statusCode, 201);
    assert.equal(validEvent.body.event.venueName, 'Istora Senayan');
    assert.equal(validEvent.body.event.postalCode, '10270');
    assert.ok(validEvent.body.event.fullAddress.includes('10270'));

    // 5. Buyer registers, logs in, purchases ticket -> receives Nodemailer email & appears in Tiket Saya
    const buyerEmail = uniqueEmail('pembeli');
    const reg = await jsonRequest(port, 'POST', '/api/auth/register', {
      name: 'Dina Maharani',
      email: buyerEmail,
      password: 'Password123',
      phone: '081299887766',
    });
    assert.equal(reg.statusCode, 201);

    const buyerLogin = await jsonRequest(port, 'POST', '/api/auth/login', {
      email: buyerEmail,
      password: 'Password123',
    });
    assert.equal(buyerLogin.statusCode, 200);
    assert.equal(buyerLogin.body.user.role, 'user');

    const purchase = await jsonRequest(
      port,
      'POST',
      '/api/orders/purchase',
      {
        eventId: validEvent.body.event.id,
        tierName: 'VIP',
        quantity: 2,
        paymentMethod: 'qris',
        paymentLabel: 'QRIS Instan',
        buyerName: 'Dina Maharani',
        buyerEmail,
        buyerPhone: '081299887766',
      },
      buyerLogin.body.token
    );
    assert.equal(purchase.statusCode, 201);
    assert.equal(purchase.body.emailDelivery.sent, true);
    assert.equal(purchase.body.emailDelivery.to, buyerEmail);

    const myTickets = await jsonRequest(
      port,
      'GET',
      '/api/tickets/my',
      null,
      buyerLogin.body.token
    );
    assert.equal(myTickets.statusCode, 200);
    assert.equal(myTickets.body.tickets.length, 1);
    assert.equal(myTickets.body.tickets[0].eventTitle, 'Jazz Under The Stars 2026');
  } finally {
    server.close();
  }
});
