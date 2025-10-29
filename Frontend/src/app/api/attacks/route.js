import { MEVDetector } from '@/lib/detector';

let detector = null;

if (!detector && process.env.NEXT_PUBLIC_ALCHEMY_API_KEY) {
  detector = new MEVDetector(process.env.NEXT_PUBLIC_ALCHEMY_API_KEY);
  detector.startMonitoring();
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  if (!detector) {
    return Response.json({ error: 'Detector not initialized' }, { status: 500 });
  }

  if (action === 'stats') {
    return Response.json(detector.getStats());
  }

  if (action === 'recent') {
    const limit = parseInt(searchParams.get('limit') || '20');
    return Response.json(detector.getRecentAttacks(limit));
  }

  return Response.json(detector.getAttacks());
}