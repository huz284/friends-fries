import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { requireAdmin } from '@/lib/admin';
import { audit } from '@/lib/audit';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const session = await requireAdmin(req); if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (Number(req.headers.get('content-length') || 0) > 9 * 1024 * 1024) return NextResponse.json({ error: 'Max 8 MB' }, { status: 413 });
  const file = (await req.formData()).get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file' }, { status: 400 });
  if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Only images allowed' }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: 'Max 8 MB' }, { status: 413 });
  if (!process.env.CLOUDINARY_CLOUD_NAME) return NextResponse.json({ error: 'Cloudinary keys missing in .env.local' }, { status: 500 });

  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
  const buf = Buffer.from(await file.arrayBuffer());
  try {
    const url = await new Promise((res, rej) =>
      cloudinary.uploader.upload_stream({ folder: 'friend-fries', resource_type: 'image' }, (e, r) => (e ? rej(e) : res(r.secure_url))).end(buf)
    );
    await audit(req, 'image_uploaded', { user: session.user });
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 500 });
  }
}
