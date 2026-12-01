import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOrderForDocuments, renderInvoice } from "../../../lib/order-documents"

// Shopper invoice. Public like GET /store/orders/:id: the unguessable order id
// (also used in the order email link) is what grants access.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id
  if (!/^order_[0-9A-Z]+$/i.test(id)) {
    return res.status(404).send("Order not found")
  }
  const order = await getOrderForDocuments(req.scope, id)
  if (!order) {
    return res.status(404).send("Order not found")
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.setHeader("Cache-Control", "private, no-store")
  res.setHeader("X-Robots-Tag", "noindex")
  res.send(renderInvoice(order, req.query.print === "1"))
}
