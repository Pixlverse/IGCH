import { buildServiceMetadata, ServicePageView } from '@/components/page/ServicePageView'

export const generateMetadata = () => buildServiceMetadata('heartCare')

export default function Page() {
  return <ServicePageView pageKey="heartCare" />
}
