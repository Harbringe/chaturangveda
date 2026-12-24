import { NextRequest, NextResponse } from 'next/server';
import { sendFormEmail } from '@/lib/mailer';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { parentName, childName, childAge, phone, level, preferredTime, message, email } = body;

  if (!parentName || !childName || !childAge || !phone || !email) {
    return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
  }

  try {
    await sendFormEmail({
      subject: `New Free Trial Booking - ${childName} (Age ${childAge})`,
      replyTo: { name: parentName, address: email },
      details: [
        `Parent / Guardian: ${parentName}`,
        `Child: ${childName}`,
        `Age: ${childAge}`,
        `Email: ${email}`,
        `WhatsApp: ${phone}`,
        `Level: ${level || 'Not provided'}`,
        `Preferred Time: ${preferredTime || 'Flexible'}`,
        `Message: ${message || 'No message'}`,
      ].join('\n'),
      templateParams: {
        form_type: 'Free Trial Booking',
        parent_name: parentName,
        child_name: childName,
        child_age: childAge,
        name: parentName,
        email,
        phone,
        level: level || 'Not provided',
        preferred_time: preferredTime || 'Flexible',
        message: message || 'No message',
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Form email error:', err);
    return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 });
  }
}
