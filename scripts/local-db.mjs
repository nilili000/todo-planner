// 개발용 임시 MongoDB (127.0.0.1:27017, 인증 없음). 데이터는 .localdb/ 에 남는다.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dbPath = fileURLToPath(new URL('../.localdb', import.meta.url));
mkdirSync(dbPath, { recursive: true });

await MongoMemoryServer.create({ instance: { port: 27017, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' } });
console.log('local MongoDB ready on 127.0.0.1:27017');
setInterval(() => {}, 60_000);
