import JsonLd from './JsonLd';
import { organizationSchema } from '@/lib/site-info';

export default function OrganizationSchema() {
  return <JsonLd data={organizationSchema} />;
}
