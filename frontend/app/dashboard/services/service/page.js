'use client';
import ServicePage from '../../../../components/services/ServicePage';
import { SERVICE_FIELDS } from '../../../../lib/serviceFields';

export default function ChurchServicePage() {
  return <ServicePage title="Church Service" endpoint="service" fields={SERVICE_FIELDS} />;
}
