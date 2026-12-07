import { MongoClient } from 'mongodb';

export async function db() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in .env.local');
  if (!global._mongoPromise) global._mongoPromise = new MongoClient(process.env.MONGODB_URI).connect();
  return (await global._mongoPromise).db();
}
