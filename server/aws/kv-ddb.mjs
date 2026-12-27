// The small table of server/meet.js on DynamoDB (pk, sk, v, data, ttl). `data` is one JSON string, so nothing depends on DynamoDB's types.
// The command classes are handed in: the Lambda runtime brings them, nothing has to be installed.
export function ddbKv(doc, TableName, { GetCommand, PutCommand, DeleteCommand }) {
  return {
    async get(pk, sk) { const { Item: it } = await doc.send(new GetCommand({ TableName, Key: { pk, sk }, ConsistentRead: true })); return it ? { v: it.v || 0, data: JSON.parse(it.data), ...(it.ttl ? { ttl: it.ttl } : {}) } : null; },
    async put(pk, sk, { v = 0, data, ttl }, ifV) { const only = ifV === undefined ? {} : ifV === 0 ? { ConditionExpression: 'attribute_not_exists(pk)' } : { ConditionExpression: 'v = :v', ExpressionAttributeValues: { ':v': ifV } }; try { await doc.send(new PutCommand({ TableName, Item: { pk, sk, v, data: JSON.stringify(data), ...(ttl ? { ttl } : {}) }, ...only })); return true; } catch (e) { if (e.name === 'ConditionalCheckFailedException') return false; throw e; } },
    async del(pk, sk) { await doc.send(new DeleteCommand({ TableName, Key: { pk, sk } })); },
  };
}
