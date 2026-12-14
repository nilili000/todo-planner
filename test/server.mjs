// 메모리 MongoDB + `next start`를 띄운다. `npm run build`가 먼저 필요하다.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { SignJWT } from 'jose';

const root = fileURLToPath(new URL('..', import.meta.url));
const SECRET = 'test-only-secret-test-only-secret-1234';

export async function startApp(port) {
  const db = await MongoMemoryServer.create();
  const uri = db.getUri('app');
  const conn = await mongoose.createConnection(uri).asPromise();
  const { insertedId } = await conn.collection('users').insertOne({ githubId: '1', username: 'tester', avatarUrl: '' });
  await conn.close();

  const token = await new SignJWT({ userId: String(insertedId), githubId: '1', username: 'tester' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(SECRET));

  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
    cwd: root,
    env: { ...process.env, MONGODB_URI: uri, SESSION_SECRET: SECRET },
    stdio: 'ignore',
  });
  const base = `http://localhost:${port}`;
  const stop = async () => {
    server.kill();
    await db.stop();
  };
  for (let i = 0; ; i++) {
    try {
      await fetch(`${base}/login`);
      break;
    } catch {
      if (i > 100 || server.exitCode !== null) {
        await stop();
        throw new Error('next start failed (did you run `npm run build`?)');
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  return { base, token, stop };
}
