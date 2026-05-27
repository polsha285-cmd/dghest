interface HeartbeatPayload {
  server_name: string;
  ip_address: string;
  port: number;
  current_players: number;
  max_players: number;
  description: string;
  assets_url: string;
}

const config = {
  masterUrl: process.env.MASTER_URL ?? 'http://localhost:4000',
  serverName: process.env.SERVER_NAME ?? 'Los Santos Test Instance',
  ipAddress: process.env.SERVER_IP ?? '127.0.0.1',
  port: Number(process.env.SERVER_PORT ?? 22005),
  maxPlayers: Number(process.env.MAX_PLAYERS ?? 128),
  assetsUrl: process.env.ASSETS_URL ?? 'https://speed.hetzner.de/1MB.bin',
  intervalMs: Number(process.env.HEARTBEAT_INTERVAL_MS ?? 15_000)
};

let tick = 0;

function currentPlayers() {
  tick += 1;
  return Math.min(config.maxPlayers, Math.floor((Math.sin(tick / 3) + 1) * (config.maxPlayers / 3)));
}

async function sendHeartbeat() {
  const payload: HeartbeatPayload = {
    server_name: config.serverName,
    ip_address: config.ipAddress,
    port: config.port,
    current_players: currentPlayers(),
    max_players: config.maxPlayers,
    description: 'Dedicated server emulator publishing heartbeat data to the master server.',
    assets_url: config.assetsUrl
  };

  const response = await fetch(`${config.masterUrl.replace(/\/$/, '')}/servers/heartbeat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Heartbeat failed with HTTP ${response.status}`);
  }

  console.log(`[heartbeat] ${payload.server_name} ${payload.current_players}/${payload.max_players} -> ${response.status}`);
}

async function main() {
  console.log(`Dedicated emulator sending heartbeats to ${config.masterUrl}`);
  await sendHeartbeat();
  setInterval(() => {
    sendHeartbeat().catch((error) => console.error(`[heartbeat:error] ${error instanceof Error ? error.message : String(error)}`));
  }, config.intervalMs);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
