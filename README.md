<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/11edb691-c93f-4495-8b49-a77f36452230

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Deploy to Vercel

1. Import this repository into Vercel.
2. Select the Vite framework preset.
3. Set the build command to `npm run build` and output directory to `dist`.
4. Add `OPENWEATHERMAP_API_KEY` in Vercel Project Settings → Environment Variables for live weather.
5. Redeploy after adding the environment variable.

The existing dashboard UI and components are preserved. The `/api/weather` endpoint is provided by `api/weather.ts`.
Do not commit your real `.env` file or API keys.
