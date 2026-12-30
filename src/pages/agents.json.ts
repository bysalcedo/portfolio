import { agents } from '../lib/agents';

export const GET = () => new Response(`${JSON.stringify(agents, null, 2)}\n`, { headers: { 'Content-Type': 'application/json' } });
