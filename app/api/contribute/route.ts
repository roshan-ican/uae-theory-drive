import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (!question) {
      return NextResponse.json({ error: 'Please enter a question.' }, { status: 400 });
    }

    const entry = {
      id: `contrib_${Date.now()}`,
      topic: typeof body.topic === 'string' ? body.topic : 'General',
      question,
      correctAnswer: typeof body.correctAnswer === 'string' ? body.correctAnswer.trim() : '',
      submittedAt: new Date().toISOString(),
    };

    let delivered = false;

    // 1. Forward via Webhook (Discord / Slack / Formspree) if configured
    const webhookUrl = process.env.CONTRIBUTE_WEBHOOK_URL;
    if (webhookUrl) {
      const payload = webhookUrl.includes('discord.com')
        ? {
            content: `**New UAE Theory Question (${entry.topic})**\n${entry.question}${
              entry.correctAnswer ? `\n*Answer:* ${entry.correctAnswer}` : ''
            }`,
          }
        : entry;
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) delivered = true;
    }

    // 2. Forward via Resend email API if configured
    const resendKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.CONTRIBUTE_TO_EMAIL;
    if (resendKey && toEmail) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'UAE Theory Drive <onboarding@resend.dev>',
          to: [toEmail],
          subject: `New Theory Question — ${entry.topic}`,
          text: `Topic: ${entry.topic}\n\nQuestion:\n${entry.question}\n\nCorrect Answer:\n${
            entry.correctAnswer || '(not provided)'
          }\n\nSubmitted: ${entry.submittedAt}`,
        }),
      });
      if (res.ok) delivered = true;
    }

    // 3. Also append to local data/contributions.json in self-hosted/dev environments
    try {
      const filePath = path.join(process.cwd(), 'data', 'contributions.json');
      let existing: unknown[] = [];
      try {
        existing = JSON.parse(await fs.readFile(filePath, 'utf-8'));
      } catch {
        existing = [];
      }
      existing.push(entry);
      await fs.writeFile(filePath, JSON.stringify(existing, null, 2), 'utf-8');
      delivered = true;
    } catch {
      // Read-only serverless host; relies on webhook or Resend above
    }

    return NextResponse.json({ ok: true, delivered }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not submit question.' }, { status: 400 });
  }
}
