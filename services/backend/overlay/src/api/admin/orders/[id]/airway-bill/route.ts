import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getOrderForDocuments, renderAirwayBill } from "../../../../../lib/order-documents"

// Admin only (session or token auth is applied to every /admin route).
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
  res.send(renderAirwayBill(order, req.query.print === "1"))
}
