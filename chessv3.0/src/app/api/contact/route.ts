import { NextRequest } from 'next/server';
import { handleForm } from '@/lib/form-handler';
import { validateTrial } from '@/lib/form-validation';

export async function POST(req: NextRequest) {
  return handleForm(req, (body) => {
    const { data, errors } = validateTrial(body);
    const { parentName, childName, childAge, email, phone } = data;
    const level = data.level || 'Not provided';
    const preferredTime = data.preferredTime || 'Flexible';
    const message = data.message || 'No message';

    return {
      errors,
      submission: { type: 'trial', name: parentName, email, phone },
      email: {
        subject: `New Free Trial Booking - ${childName} (Age ${childAge})`,
        replyTo: { name: parentName, address: email },
        details: [
          `Parent / Guardian: ${parentName}`,
          `Child: ${childName}`,
          `Age: ${childAge}`,
          `Email: ${email}`,
          `WhatsApp: ${phone}`,
          `Level: ${level}`,
          `Preferred Time: ${preferredTime}`,
          `Message: ${message}`,
        ].join('\n'),
        templateParams: {
          form_type: 'Free Trial Booking',
          parent_name: parentName, child_name: childName, child_age: childAge,
          name: parentName, email, phone, level, preferred_time: preferredTime, message,
        },
      },
    };
  });
}
