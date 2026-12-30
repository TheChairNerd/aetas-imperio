// The meeting place (server/meet.js) as one Lambda behind an API Gateway WebSocket API: $connect, $disconnect and $default all land here.
import { createMeet, askAt } from '../meet.js'; import { bucketOf } from '../songs.js'; import { filmsOf } from '../films.js';
/** kv: the table. post(id, text) sends to one socket and throws a 410 when it is gone. */
export function makeHandler({ kv, post, origins = [], verify = null, songs = null, bins = null, now, log = (e) => console.error(e) }) {
  const meet = createMeet({ kv, verify, songs, bins, ...(now ? { now } : {}), send: async (id, m) => { try { await post(id, JSON.stringify(m)); return true; } catch (e) { const s = e.statusCode || e.$metadata?.httpStatusCode; if (s === 410 || s === 400 || e.name === 'GoneException') return false; throw e; } } });
  return async (event) => {
    const { routeKey, connectionId: id } = event.requestContext, ok = { statusCode: 200, body: 'ok' }; try {
      if (routeKey === '$connect') { const h = event.headers || {}, o = h.Origin || h.origin || ''; return origins.length && !origins.includes(o) ? { statusCode: 403, body: 'not from here' } : ok; }
      if (routeKey === '$disconnect') { await meet.drop(id); return ok; } if (!event.body || event.body.length > 64000) return { statusCode: 400, body: 'bad message' }; let m; try { m = JSON.parse(event.body); } catch { return { statusCode: 400, body: 'bad message' }; } await meet.hear(id, m); return ok;
    } catch (e) { log(e); return { statusCode: 500, body: 'sorry' }; }
  };
}
let real = null;
export async function handler(event) {
  if (!real) {
    const [{ DynamoDBClient }, lib, { ApiGatewayManagementApiClient, PostToConnectionCommand }, { ddbKv }] = await Promise.all([import('@aws-sdk/client-dynamodb'), import('@aws-sdk/lib-dynamodb'), import('@aws-sdk/client-apigatewaymanagementapi'), import('./kv-ddb.mjs')]);
    const doc = lib.DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } }), api = new ApiGatewayManagementApiClient({ endpoint: `https://${event.requestContext.domainName}/${event.requestContext.stage}` });
    real = makeHandler({ kv: ddbKv(doc, process.env.TABLE, lib), post: (id, text) => api.send(new PostToConnectionCommand({ ConnectionId: id, Data: text })), origins: (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean), verify: process.env.OWNER_CHECK ? askAt(process.env.OWNER_CHECK) : null, songs: process.env.SONGS ? bucketOf({ bucket: process.env.SONGS, region: process.env.AWS_REGION }) : null, bins: process.env.FILMS ? filmsOf({ bucket: process.env.FILMS, region: process.env.AWS_REGION }) : null });
  }
  return real(event);
}
