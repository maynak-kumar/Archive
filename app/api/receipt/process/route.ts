import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { processReceiptWithAI } from '@/lib/ai-service';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { imageBase64 } = body;

    const receiptData = await processReceiptWithAI(imageBase64);

    if (!receiptData) {
      return NextResponse.json({ error: 'Failed to process receipt' }, { status: 500 });
    }

    return NextResponse.json({ receiptData });
  } catch (error) {
    console.error('Process receipt error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
