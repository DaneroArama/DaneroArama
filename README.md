<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/411103d0-0d27-4c88-adcf-0d4918673e74

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Contact form (Summon)

1. Create a form at [Formspree](https://formspree.io/) and configure your verified email as the notification recipient.
2. Copy the form ID from the endpoint `https://formspree.io/f/<form-id>`.
3. For local development, set `VITE_FORMSPREE_FORM_ID=<form-id>` in `.env.local` and restart Vite.
4. In Vercel, set `VITE_FORMSPREE_FORM_ID` under Project Settings → Environment Variables for Preview and Production as appropriate. Redeploy after setting it, since Vite injects this public value at build time.
5. Submit a test message and confirm that it appears in your Formspree dashboard and reaches your inbox. Configure spam protection and notification settings in Formspree.

The form submits directly to Formspree over HTTPS. No private email API key belongs in a `VITE_` variable. The UI reports success only after a successful HTTP response and preserves the visitor's input when submission fails. Until configured, visitors can use the existing email or LinkedIn links.
