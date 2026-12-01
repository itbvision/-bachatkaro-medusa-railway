// "View order" page linked from the order confirmation email
// (STOREFRONT_URL/order/:id). Works for guests: the order id is the key,
// the same as the /order/:id/confirmed page shown after checkout.
import { retrieveOrder } from "@lib/data/orders"
import { Heading } from "@modules/common/components/ui"
import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: "Your order",
  description: "Order details",
  robots: { index: false },
}

export default async function OrderPage(props: Props) {
  const { id } = await props.params
  const order = await retrieveOrder(id).catch(() => null)

  if (!order) {
    return notFound()
  }

  return (
    <div className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col gap-4 max-w-4xl w-full bg-white py-10">
        <Heading level="h1" className="text-3xl mb-4">
          Order #{order.display_id}
        </Heading>
        <OrderDetails order={order} showStatus />
        <Heading level="h2" className="text-3xl-regular">
          Summary
        </Heading>
        <Items order={order} />
        <CartTotals totals={order} />
        <ShippingDetails order={order} />
        <PaymentDetails order={order} />
        <Help />
      </div>
    </div>
  )
}
