// @ts-check
import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";

export default defineConfig({
    output: 'static',
    site: 'https://leobarrantes.dev',
    base: '/',
    integrations: [
        tailwind()
    ],
    vite: {
        assetsInclude: ['**/*.jpg', '**/*.jpeg', '**/*.png', '**/*.svg', '**/*.mp4']
    }
});
