import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import { Inter, Montserrat, Noto_Naskh_Arabic } from "next/font/google"
import { getLocale } from "@lib/i18n/get-locale"
import { dirOf } from "@lib/i18n/config"
import Script from "next/script"
import "styles/globals.css"
import "styles/bachat.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" })
const montserrat = Montserrat({
  subsets: ["latin"], variable: "--font-montserrat", display: "swap", weight: ["600", "700"],
})
const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"], variable: "--font-naskh", display: "swap", weight: ["500", "700"],
})

// Google Tag Manager container (manages Google Analytics tags).
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-NMWVR28P"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: "Bachat Karo Mart",
  description: "Save more on atta, rice, oil, ghee and daily groceries.",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      data-mode="light"
      className={`${inter.variable} ${montserrat.variable} ${naskh.variable}`}
    >
      <body className={`bg-white text-stone-800 antialiased ${locale === "ur" ? "font-urdu" : "font-sans"}`}>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <main className="relative">{children}</main>
        <Script id="gtm" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});gtag('js',new Date());
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';document.head.appendChild(s);`}
        </Script>
      </body>
    </html>
  )
}
