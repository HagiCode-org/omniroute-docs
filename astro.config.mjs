import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import starlight from "@astrojs/starlight"
import hagilight from "@hagicode/hagilight-starlight"
import { hagilight as hagilightDiscovery } from "@hagicode/hagilight/integration"
import { locales as hagilightLocales } from "@hagicode/hagilight-starlight/locales"
import { fileURLToPath } from "node:url"
import { discoverTopics } from "./scripts/upstream-topics.mjs"
import { sidebarFromTopics } from "./src/lib/sidebar.mjs"
import { THEME_CLASS_SYNC_SCRIPT } from "./src/lib/theme-class-sync.mjs"

const topics = await discoverTopics(fileURLToPath(new URL("./vendor/OmniRoute", import.meta.url)))

export default defineConfig({
  site: "https://omniroute.hagicode.com",
  base: "/",
  integrations: [
    starlight({
      // hagilight-starlight 0.25.0 no longer injects a default logo; keep the HagiCode icon explicitly.
      logo: { src: "@hagicode/hagilight-core/logo.png", alt: "HagiCode" },
      title: "OmniRoute Docs",
      description: "OmniRoute provider and model routing documentation",
      // public/favicon.ico is the HagiCode icon shipped by @hagicode/hagilight-core; Starlight needs a local path here.
      favicon: "/favicon.ico",
      defaultLocale: "en-US",
      locales: Object.fromEntries(Object.values(hagilightLocales).map((locale) => [locale.lang, locale])),
      customCss: ["./src/styles/site.css"],
      // Sets the `dark` class on <html> for @hagicode/ui tokens; runs before the stylesheets load.
      head: [{ tag: "script", content: THEME_CLASS_SYNC_SCRIPT }],
      sidebar: sidebarFromTopics(Object.values(topics)),
      components: {
        MarkdownContent: "./src/components/EnglishFallbackMarkdownContent.astro",
        PageTitle: "./src/components/EnglishFallbackPageTitle.astro",
      },
      social: [{ icon: "github", label: "OmniRoute source", href: "https://github.com/diegosouzapw/OmniRoute" }],
      plugins: [
        hagilight({
          links: {
            siteId: "omniroute-docs",
            siteUrl: "https://omniroute.hagicode.com/",
          },
          seo: {
            title: "OmniRoute Docs",
            description: "OmniRoute provider and model routing documentation",
            organization: { name: "HagiCode", url: "https://www.hagicode.com/" },
          },
          aiDisclosures: {
            sourceLocale: "en-US",
          },
          contentComponents: {
            pageTitle: false,
            markdownContent: false,
          },
        }),
      ],
    }),
    sitemap(),
    hagilightDiscovery(),
  ],
})
