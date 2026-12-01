import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Text } from "@medusajs/ui"
import { DetailWidgetProps, AdminOrder } from "@medusajs/framework/types"

// The dashboard is served by the backend itself, so the session cookie is sent
// with these same-origin links. VITE_BACKEND_URL is set only for split setups.
const BASE = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "")

const open = (path: string) => window.open(`${BASE}${path}?print=1`, "_blank", "noopener")

const OrderDocumentsWidget = ({ data }: DetailWidgetProps<AdminOrder>) => (
  <Container className="divide-y p-0">
    <div className="px-6 py-4">
      <Heading level="h2">Documents</Heading>
      <Text size="small" className="text-ui-fg-subtle">
        Opens a printable page. Use "Save as PDF" in the print dialog for a PDF.
      </Text>
    </div>
    <div className="flex flex-col gap-2 px-6 py-4">
      <Button variant="secondary" onClick={() => open(`/admin/orders/${data.id}/airway-bill`)}>
        Print Airway Bill
      </Button>
      <Button variant="secondary" onClick={() => open(`/admin/orders/${data.id}/invoice`)}>
        Generate Invoice
      </Button>
    </div>
  </Container>
)

export const config = defineWidgetConfig({
  zone: "order.details.side.before",
})

export default OrderDocumentsWidget
