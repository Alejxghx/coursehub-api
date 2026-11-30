import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

// Servicio independiente: resumen de un curso existente, sin acceso directo a BD.
export function createSummaryService(apiUrl) {
  const base = new URL(apiUrl);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname))
    throw new Error('Esta práctica solo admite una API local');
  return createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    const match = /^\/course-summary\/([1-9]\d*)$/.exec(req.url ?? '');
    if (req.method !== 'GET' || !match) return send(404, { message: 'Not found' });
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer '))
      return send(401, { message: 'Bearer JWT required' });
    try {
      // La API valida firma, vencimiento y estado actual de la cuenta.
      const identity = await fetch(new URL('/v1/auth/me', base), {
        headers: { authorization }, signal: AbortSignal.timeout(3000),
      });
      if (identity.status === 401) return send(401, { message: 'Invalid identity' });
      if (!identity.ok) return send(502, { message: 'Identity service unavailable' });
      const response = await fetch(new URL('/v1/courses/' + match[1], base),
        { signal: AbortSignal.timeout(3000) });
      if (response.status === 404) return send(404, { message: 'Course not found' });
      if (!response.ok) return send(502, { message: 'Course service unavailable' });
      const course = await response.json();
      return send(200, { id: course.id, title: course.title, level: course.level });
    } catch { return send(502, { message: 'API unavailable' }); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createSummaryService(process.env.COURSEHUB_API_URL ?? 'http://127.0.0.1:3000');
  server.listen(Number(process.env.SUMMARY_PORT ?? 3015), '127.0.0.1');
}
