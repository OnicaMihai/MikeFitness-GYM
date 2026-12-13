const BASE_URL = process.env.TEST_URL || 'http://localhost:5000';
const CONCURRENCY = 50;
const DURATION_MS = 10000;

async function runLoadTest() {
  console.log(`🚀 Pornire Load Test pe ${BASE_URL}`);
  console.log(`👥 Utilizatori concurenți: ${CONCURRENCY} | ⏱️ Durată: ${DURATION_MS / 1000}s\n`);

  // 1. Obține token JWT valid prin login
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@mikefit.ro', parola: 'parola123' })
  });

  if (!loginRes.ok) {
    console.error('❌ Nu s-a putut obține token-ul JWT. Verifică dacă serverul este pornit.');
    process.exit(1);
  }

  const { token } = await loginRes.json();
  const headers = { Authorization: `Bearer ${token}` };
  const endpoints = ['/api/classes', '/api/subscriptions', '/api/bookings', '/api/memberships'];

  let totalRequests = 0;
  let successCount = 0;
  let errorCount = 0;
  const latencies = [];
  const endTime = Date.now() + DURATION_MS;

  async function worker() {
    while (Date.now() < endTime) {
      const endpoint = endpoints[totalRequests % endpoints.length];
      const start = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${endpoint}`, { headers });
        const elapsed = performance.now() - start;
        latencies.push(elapsed);
        totalRequests++;
        if (res.ok) successCount++;
        else errorCount++;
      } catch {
        totalRequests++;
        errorCount++;
      }
    }
  }

  const startBench = Date.now();
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const totalSeconds = (Date.now() - startBench) / 1000;

  latencies.sort((a, b) => a - b);
  const avgLatency = latencies.reduce((a, b) => a + b, 0) / (latencies.length || 1);
  const p95Latency = latencies[Math.floor(latencies.length * 0.95)] || 0;
  const rps = (totalRequests / totalSeconds).toFixed(2);

  console.log('================ REZULTATE LOAD TEST ================');
  console.log(`Total cereri procesate : ${totalRequests}`);
  console.log(`Cereri reușite (200)   : ${successCount}`);
  console.log(`Erori                  : ${errorCount}`);
  console.log(`Throughput             : ${rps} cereri / secundă`);
  console.log(`Latență medie          : ${avgLatency.toFixed(2)} ms`);
  console.log(`Latență P95 (95%)      : ${p95Latency.toFixed(2)} ms`);
  console.log('=====================================================');
}

runLoadTest();