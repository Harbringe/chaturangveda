import { NextRequest } from 'next/server';
import { handleForm } from '@/lib/form-handler';
import { validateCoach } from '@/lib/form-validation';

export async function POST(req: NextRequest) {
  return handleForm(req, (body) => {
    const { data, errors } = validateCoach(body);
    const { name, email, phone } = data;
    const experience = data.experience || 'Not provided';
    const rating = data.rating || 'Not rated';
    const availability = data.availability || 'Flexible';
    const message = data.message || 'No message';

    return {
      errors,
      submission: { type: 'coach', name, email, phone },
      email: {
        subject: `New Coach Application - ${name}`,
        replyTo: { name, address: email },
        details: [
          `Full Name: ${name}`,
          `Email: ${email}`,
          `Phone / WhatsApp: ${phone}`,
          `Experience: ${experience}`,
          `FIDE Rating: ${rating}`,
          `Availability: ${availability}`,
          `About: ${message}`,
        ].join('\n'),
        templateParams: { form_type: 'Coach Application', name, email, phone, experience, rating, availability, message },
      },
    };
  });
}
