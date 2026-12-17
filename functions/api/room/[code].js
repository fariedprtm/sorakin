/**
 * SorakIN. — Cloudflare Pages Function Bridge to ClassroomRoom Durable Object
 * Endpoint: /api/room/:code (HTTP GET snapshot, HTTP POST publish, & WebSocket Upgrade!)
 */
export async function onRequest(context) {
  const { request, env, params } = context;
  const rawCode = String(params.code || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 16);

  if (!rawCode) {
    return new Response(JSON.stringify({ ok: false, error: 'Kode room tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  if (!env.CLASSROOM_ROOMS) {
    return new Response(JSON.stringify({ ok: false, error: 'Realtime Durable Object belum terhubung.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  try {
    const id = env.CLASSROOM_ROOMS.idFromName(`room-${rawCode}`);
    const stub = env.CLASSROOM_ROOMS.get(id);
    const targetUrl = new URL(request.url);
    targetUrl.searchParams.set('code', rawCode);
    return stub.fetch(new Request(targetUrl.toString(), request));
  } catch (err) {
    console.error(JSON.stringify({
      event: 'room_bridge_error',
      code: rawCode,
      error: err instanceof Error ? err.message : String(err)
    }));
    return new Response(JSON.stringify({ ok: false, error: 'Gagal menghubungkan ke room real-time.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}
