import { NextRequest, NextResponse } from 'next/server';
import { sendFormEmail } from '@/lib/mailer';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, countryCode, phone, email, experience, rating, availability, message } = body;

  if (!name || !phone || !email) {
    return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
  }

  const fullPhone = `${countryCode || ''}${String(phone).replace(/[\s\-()]/g, '')}`;

  try {
    await sendFormEmail({
      subject: `New Coach Application - ${name}`,
      replyTo: { name, address: email },
      details: [
        `Full Name: ${name}`,
        `Email: ${email}`,
        `Phone / WhatsApp: ${fullPhone}`,
        `Experience: ${experience || 'Not provided'}`,
        `FIDE Rating: ${rating || 'Not rated'}`,
        `Availability: ${availability || 'Flexible'}`,
        `About: ${message || 'No message'}`,
      ].join('\n'),
      templateParams: {
        form_type: 'Coach Application',
        name,
        email,
        phone: fullPhone,
        experience: experience || 'Not provided',
        rating: rating || 'Not rated',
        availability: availability || 'Flexible',
        message: message || 'No message',
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Form email error:', err);
    return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 });
  }
}
