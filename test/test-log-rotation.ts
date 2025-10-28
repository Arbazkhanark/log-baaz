const http = require('http');

const largePayload = JSON.stringify({
  email: 'john@example.com',
  username: 'john123',
  largeData: 'x'.repeat(10000), // ~10KB per request
});

for (let i = 0; i < 20; i++) {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/users/register',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  };

  const req = http.request(options, (res: import('http').IncomingMessage) => {
    res.on('data', () => {});
    res.on('end', () => console.log(`Request ${i + 1} sent`));
  });

  req.write(largePayload);
  req.end();
}