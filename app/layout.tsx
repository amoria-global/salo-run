import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Inter, Pragati_Narrow, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./glass.css";
import "./glass-shell.css";
import "./glass-home.css";
import "./glass-referral.css";
import "./glass-pages.css";
import "./glass-ui.css";
import "./glass-polish.css";
import "./look/sizes.css";
import "./look/base.css";
import "./look/metal.css";
import "./look/dialog.css";
import "./look/frame.css";
import "./look/old-pages.css";
import { HEAD_SCRIPT, ICONS_CSS } from "./lib/uiGlass";
import { LOOK_HEADER, LOOK_SCRIPT, THEME_COOKIE, themeOf } from "./look/look";
import { Later, LookProvider } from "./look/LookContext";
// Bootstrap Icons 1.11.3 is self-hosted under public/vendor (no CDN): preloaded here, applied by the head script so
// the stylesheet never blocks the first paint (app/lib/uiGlass.ts).
import { DashboardAuthProvider } from "./providers/AuthProvider";
import { ThemeProvider } from "./context/ThemeContext";
import { UserProfileProvider } from "./context/UserProfileContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { LanguageProvider } from "./context/LanguageContext";
import { PermissionProvider } from "./lib/usePermissions";
import { WorkspaceProvider } from "./providers/WorkspaceProvider";
import PasswordChangeGate from "./components/PasswordChangeGate";
import PlatformAlert from "./components/PlatformAlert";
import ErrorHost from "./components/errors/ErrorHost";
import CardPaymentReturn from "./components/payments/CardPaymentReturn";
import HostWishesHost from "./components/live/HostWishesHost";
import AppInstallWizard from "./components/AppInstallWizard";

const pragatiNarrow = Pragati_Narrow({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-pragati-narrow",
});

// Compact Glass type (app/glass.css): Space Grotesk for titles and numbers, Inter for text. Self-hosted by next/font
// and not preloaded, so a browser only fetches them when a ui-glass page uses them; the old UI never does.
const spaceGrotesk = Space_Grotesk({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
  preload: false,
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Connekyt Dashboard",
  description: "Dashboard application for Connekyt",
};

export const viewport: Viewport = { themeColor: "#0b111d", viewportFit: "cover" };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // What the first paint needs is in the request: the look, the colours and the language. Nothing is guessed and corrected afterwards.
  const jar = await cookies();
  const look = (await headers()).get(LOOK_HEADER) === "1";
  const theme = themeOf(jar.get(THEME_COOKIE)?.value);
  const said = jar.get("connekt_locale")?.value;
  const locale = said === "fr" || said === "es" ? said : "en";
  return (
    // suppressHydrationWarning: the head script sets data-theme and the ui-glass class before React hydrates.
    <html lang={locale} suppressHydrationWarning {...(look ? { className: "ui-glass ui-look", "data-theme": theme, "data-ck-theme": theme === "dark" ? "dark" : undefined } : {})}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: look ? HEAD_SCRIPT + LOOK_SCRIPT : HEAD_SCRIPT }} />
        <link rel="preload" as="style" href={ICONS_CSS} />
      </head>
      <body className={`${look ? "lk " : ""}${pragatiNarrow.variable} ${spaceGrotesk.variable} ${inter.variable} font-sans antialiased`}>
        <LookProvider on={look}>
        <DashboardAuthProvider>
          <PermissionProvider>
            <WorkspaceProvider>
            <ThemeProvider>
              <LanguageProvider start={look ? locale : undefined}>
                <CurrencyProvider>
                  <UserProfileProvider>
                    {/* Forced first-login password change for invited team
                        members. Fires on every dashboard route except
                        /user/auth/* so login/reset/change-password itself
                        stay reachable. */}
                    <PasswordChangeGate />
                    {/* The older pages were never drawn on the server, so they still wait for the browser. */}
                    {look ? children : <Later>{children}</Later>}
                    {/* Global platform alert: replaces native browser alert() with brand-styled modal. */}
                    <PlatformAlert />
                    {/* Toasts and decision dialogs raised by showError() from any page. */}
                    <ErrorHost />
                    {/* Back from the card page: says what became of the payment. */}
                    <CardPaymentReturn />
                    {/* The host's Event wishes page, opened from any event card. */}
                    <HostWishesHost />
                    {/* Get-the-app wizard for a collaboration invite opened on a phone. */}
                    <Suspense fallback={null}>
                      <AppInstallWizard />
                    </Suspense>
                  </UserProfileProvider>
                </CurrencyProvider>
              </LanguageProvider>
            </ThemeProvider>
            </WorkspaceProvider>
          </PermissionProvider>
        </DashboardAuthProvider>
        </LookProvider>
      </body>
    </html>
  );
}
