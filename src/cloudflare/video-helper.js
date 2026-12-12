// ============================================================
// cloudflare/video-helper.js
// Lets phones load videos and music piece by piece on Cloudflare.
// ============================================================

// Cloudflare always sends whole files, and iPhones may not play those.
// wrangler.jsonc decides which files come here. The rest skips this.
export default {
  async fetch(request, env, ctx) {
    const file = await env.ASSETS.fetch(request);
    if (file.status !== 200) return file;

    const headers = new Headers(file.headers);
    headers.set('Accept-Ranges', 'bytes');

    const asked = request.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    // If-Range: the browser has part of an older version, so it needs the whole new one.
    const ifRange = request.headers.get('If-Range');
    const changed = ifRange && ifRange !== headers.get('ETag');
    if (!asked || asked[0] === 'bytes=-' || changed) return new Response(file.body, { status: 200, headers });

    let body = file.body;
    let size = Number(headers.get('Content-Length'));
    if (!size) {
      body = await file.arrayBuffer();
      size = body.byteLength;
      body = new Response(body).body;
    }

    const fromEnd = asked[1] === '';
    const start = fromEnd ? Math.max(0, size - Number(asked[2])) : Number(asked[1]);
    const end = fromEnd || asked[2] === '' ? size - 1 : Math.min(Number(asked[2]), size - 1);
    if (start > end) {
      await body.cancel();
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }

    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.delete('Content-Length'); // FixedLengthStream sets the right one
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    ctx.waitUntil(copyPiece(body, writable, start, end));
    return new Response(readable, { status: 206, headers });
  }
};

async function copyPiece(body, writable, start, end) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  let position = 0;
  try {
    while (position <= end) {
      const { done, value } = await reader.read();
      if (done) break;
      const piece = value.subarray(Math.max(0, start - position), end - position + 1);
      position += value.length;
      if (piece.length) await writer.write(piece);
    }
    await writer.close();
  } catch {
    // The visitor closed the video or skipped ahead.
  }
  await reader.cancel().catch(() => {});
}
