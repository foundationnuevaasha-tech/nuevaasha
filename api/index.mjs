// Vercel serverless entry: runs the built Angular SSR + Express server (src/server.ts) for every
// request that isn't a static file. Vercel rewrites all such requests here (see vercel.json).
let handler;

export default async function vercelHandler(req, res) {
  handler ??= (await import('../dist/nuevaasha-angular/server/server.mjs')).reqHandler;
  return handler(req, res);
}
