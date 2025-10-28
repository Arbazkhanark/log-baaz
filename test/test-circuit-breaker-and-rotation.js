const http = require('http');

function sendRequest(payload, path = '/api/v1/users/register') {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    };
    const req = http.request(options, (res) => {
      res.on('data', () => {});
      res.on('end', () => resolve());
    });
    req.write(JSON.stringify(payload));
    req.end();
  });
}

async function testCircuitBreaker() {
  console.log('Testing circuit breaker...');
  for (let i = 0; i < 5; i++) {
    await sendRequest({ email: 'invalid-email', username: 'john123' });
    console.log(`Sent error request ${i + 1}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  console.log('Waiting for circuit breaker to trip...');
  await new Promise((resolve) => setTimeout(resolve, 5000));
  await sendRequest({ email: 'invalid-email', username: 'john123' });
  console.log('Sent request after trip (should not log)');
  await new Promise((resolve) => setTimeout(resolve, 60000));
  await sendRequest({ email: 'john@example.com', username: 'john123' });
  console.log('Sent request after cooldown (should log)');
}

async function testLogRotation() {
  console.log('Testing log rotation...');
  const largePayload = { email: 'john@example.com', username: 'john123', largeData: 'x'.repeat(10000) };
  for (let i = 0; i < 20; i++) {
    await sendRequest(largePayload);
    console.log(`Sent large request ${i + 1}`);
  }
}

async function runTests() {
  await testCircuitBreaker();
  await testLogRotation();
}

runTests().then(() => console.log('Tests completed'));