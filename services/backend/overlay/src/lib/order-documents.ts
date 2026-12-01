/**
 * Printable order documents: customer invoice and courier airway bill.
 *
 * Both are self-contained HTML pages styled for A4 / label printing. The
 * browser's Print dialog ("Save as PDF") turns them into PDFs, so no PDF
 * library or headless browser is needed in the image.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type Data = Record<string, any>

const STORE = {
  name: process.env.STORE_NAME || "BachatKaro Mart",
  address: process.env.STORE_ADDRESS || "",
  phone: process.env.STORE_PHONE || "",
  email: process.env.STORE_EMAIL || "contact@bachatkaro.pk",
  ntn: process.env.STORE_NTN || "",
}

const ORDER_FIELDS = [
  "id",
  "display_id",
  "created_at",
  "email",
  "currency_code",
  "subtotal",
  "item_subtotal",
  "tax_total",
  "shipping_total",
  "discount_total",
  "total",
  "items.title",
  "items.product_title",
  "items.variant_title",
  "items.variant_sku",
  "items.quantity",
  "items.unit_price",
  "items.total",
  "items.variant.weight",
  "shipping_address.*",
  "billing_address.*",
  "shipping_methods.name",
  "payment_collections.status",
  "payment_collections.payments.provider_id",
]

export async function getOrderForDocuments(
  container: MedusaContainer,
  id: string
): Promise<Data | undefined> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [order],
  } = await query.graph({ entity: "order", fields: ORDER_FIELDS, filters: { id } })
  return order as Data | undefined
}

const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

const num = (v: unknown) => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

const money = (amount: unknown, currency: unknown) => {
  const n = num(amount)
  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: String(currency || "PKR").toUpperCase(),
    }).format(n)
  } catch {
    return `${String(currency ?? "").toUpperCase()} ${n.toFixed(2)}`
  }
}

const date = (v: unknown) =>
  v ? new Date(String(v)).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : ""

const addressBlock = (a: Data | null | undefined) => {
  if (!a) return "<em>No address</em>"
  const name = [a.first_name, a.last_name].filter(Boolean).join(" ")
  const lines = [
    name,
    a.company,
    a.address_1,
    a.address_2,
    [a.city, a.province, a.postal_code].filter(Boolean).join(", "),
    a.country_code ? String(a.country_code).toUpperCase() : "",
    a.phone ? `Phone: ${a.phone}` : "",
  ].filter(Boolean)
  return lines.map(esc).join("<br>")
}

/** Payment shown on documents: cash on delivery unless a card provider was used. */
const paymentInfo = (order: Data) => {
  const collections: Data[] = order.payment_collections ?? []
  const providers = collections.flatMap((c) => (c.payments ?? []).map((p: Data) => String(p.provider_id ?? "")))
  const paid = collections.some((c) => ["captured", "completed"].includes(String(c.status)))
  const isCod = providers.length === 0 || providers.every((p) => p.includes("system_default") || p.includes("manual"))
  return { isCod, paid, label: isCod ? "Cash on Delivery" : "Paid online" }
}

// ---- Code 39 barcode (SVG, no dependency) ----------------------------------
const CODE39: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
  "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn",
  P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn",
  Z: "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
}

const barcodeSvg = (text: string, height = 60) => {
  const value = `*${text.toUpperCase().replace(/[^0-9A-Z. -]/g, "-")}*`
  const narrow = 2
  const wide = 5
  let x = 0
  let bars = ""
  for (const ch of value) {
    const pattern = CODE39[ch] ?? CODE39["-"]
    pattern.split("").forEach((p, i) => {
      const w = p === "w" ? wide : narrow
      if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="${height}"/>`
      x += w
    })
    x += narrow
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${height}" viewBox="0 0 ${x} ${height}" fill="#000">${bars}</svg>`
}

// ---- page shell --------------------------------------------------------------
const page = (title: string, body: string, autoPrint: boolean) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<style>
  *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;background:#f3f4f6}
  .sheet{background:#fff;max-width:800px;margin:24px auto;padding:32px}
  h1{margin:0;font-size:26px} h2{font-size:14px;text-transform:uppercase;color:#555;margin:0 0 6px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:left;vertical-align:top}
  th{background:#f9fafb} .r{text-align:right} .muted{color:#666;font-size:12px}
  .row{display:flex;gap:24px;justify-content:space-between} .row>div{flex:1}
  .totals td{border:none;padding:4px 8px} .grand td{font-size:16px;font-weight:bold;border-top:2px solid #111}
  .toolbar{max-width:800px;margin:16px auto 0;text-align:right}
  .toolbar button{background:#16a34a;color:#fff;border:0;border-radius:6px;padding:10px 18px;font-size:14px;cursor:pointer}
  .box{border:2px solid #111;padding:10px} .big{font-size:22px;font-weight:bold}
  .awb{max-width:560px} .awb td,.awb th{border:1px solid #111}
  @media print{body{background:#fff}.sheet{margin:0;max-width:none;padding:0}.toolbar{display:none}@page{margin:12mm}}
</style></head><body>
<div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button></div>
${body}
${autoPrint ? "<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300))</script>" : ""}
</body></html>`

export function renderInvoice(order: Data, autoPrint = false) {
  const cur = order.currency_code
  const pay = paymentInfo(order)
  const rows = (order.items ?? [])
    .map(
      (i: Data, idx: number) => `<tr>
        <td>${idx + 1}</td>
        <td>${esc(i.product_title || i.title)}${i.variant_title && i.variant_title !== "Default variant" ? `<div class="muted">${esc(i.variant_title)}</div>` : ""}${i.variant_sku ? `<div class="muted">SKU: ${esc(i.variant_sku)}</div>` : ""}</td>
        <td class="r">${esc(i.quantity)}</td>
        <td class="r">${money(i.unit_price, cur)}</td>
        <td class="r">${money(i.total, cur)}</td></tr>`
    )
    .join("")

  const body = `<div class="sheet">
  <div class="row">
    <div><h1>${esc(STORE.name)}</h1>
      <div class="muted">${[STORE.address, STORE.phone, STORE.email].filter(Boolean).map(esc).join("<br>")}${STORE.ntn ? `<br>NTN: ${esc(STORE.ntn)}` : ""}</div></div>
    <div class="r"><h1>INVOICE</h1>
      <div>Invoice #: <strong>INV-${esc(order.display_id)}</strong></div>
      <div>Order #: ${esc(order.display_id)}</div>
      <div>Date: ${esc(date(order.created_at))}</div>
      <div>Payment: ${esc(pay.label)}${pay.paid ? " (Paid)" : ""}</div></div>
  </div>
  <hr style="margin:20px 0;border:none;border-top:1px solid #e5e7eb">
  <div class="row">
    <div><h2>Bill to</h2>${addressBlock(order.billing_address ?? order.shipping_address)}<br>${esc(order.email)}</div>
    <div><h2>Ship to</h2>${addressBlock(order.shipping_address)}</div>
  </div>
  <table style="margin-top:24px">
    <thead><tr><th>#</th><th>Item</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <table class="totals" style="width:320px;margin:16px 0 0 auto">
    <tr><td>Subtotal</td><td class="r">${money(order.item_subtotal ?? order.subtotal, cur)}</td></tr>
    ${num(order.discount_total) ? `<tr><td>Discount</td><td class="r">-${money(order.discount_total, cur)}</td></tr>` : ""}
    <tr><td>Shipping</td><td class="r">${money(order.shipping_total, cur)}</td></tr>
    ${num(order.tax_total) ? `<tr><td>Tax</td><td class="r">${money(order.tax_total, cur)}</td></tr>` : ""}
    <tr class="grand"><td>Total</td><td class="r">${money(order.total, cur)}</td></tr>
  </table>
  <p class="muted" style="margin-top:40px">Thank you for shopping with ${esc(STORE.name)}. This is a computer-generated invoice and needs no signature.</p>
</div>`
  return page(`Invoice ${order.display_id} - ${STORE.name}`, body, autoPrint)
}

export function renderAirwayBill(order: Data, autoPrint = false) {
  const cur = order.currency_code
  const pay = paymentInfo(order)
  const items: Data[] = order.items ?? []
  const pieces = items.reduce((s, i) => s + num(i.quantity), 0)
  const grams = items.reduce((s, i) => s + num(i.variant?.weight) * num(i.quantity), 0)
  const codAmount = pay.isCod && !pay.paid ? money(order.total, cur) : money(0, cur)
  const ref = `BK${order.display_id}`
  const contents = items.map((i) => `${esc(i.product_title || i.title)} x${esc(i.quantity)}`).join(", ")

  const body = `<div class="sheet awb">
  <table>
    <tr><td colspan="2" style="text-align:center">
      <div class="big">${esc(STORE.name)} — Airway Bill</div>
      <div style="margin:10px 0">${barcodeSvg(ref)}</div>
      <div><strong>${esc(ref)}</strong> &nbsp;·&nbsp; Order #${esc(order.display_id)} &nbsp;·&nbsp; ${esc(date(order.created_at))}</div>
    </td></tr>
    <tr>
      <td style="width:50%"><h2>From (Shipper)</h2><strong>${esc(STORE.name)}</strong><br>${[STORE.address, STORE.phone].filter(Boolean).map(esc).join("<br>")}</td>
      <td><h2>To (Consignee)</h2><div style="font-size:15px">${addressBlock(order.shipping_address)}</div></td>
    </tr>
    <tr>
      <td><h2>Payment</h2><div class="big">${pay.isCod && !pay.paid ? "COD" : "PREPAID"}</div></td>
      <td><h2>Amount to collect</h2><div class="big">${codAmount}</div></td>
    </tr>
    <tr>
      <td><h2>Pieces</h2>${pieces} item(s)</td>
      <td><h2>Weight</h2>${grams ? `${(grams / 1000).toFixed(2)} kg` : "—"}</td>
    </tr>
    <tr><td colspan="2"><h2>Service</h2>${esc((order.shipping_methods ?? []).map((m: Data) => m.name).join(", ") || "Standard delivery")}</td></tr>
    <tr><td colspan="2"><h2>Contents</h2><span class="muted">${contents}</span></td></tr>
    <tr><td colspan="2" style="height:60px"><h2>Receiver signature / date</h2></td></tr>
  </table>
</div>`
  return page(`Airway Bill ${order.display_id} - ${STORE.name}`, body, autoPrint)
}
