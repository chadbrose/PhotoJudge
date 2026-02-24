# 📸 PhotoJudge — AI Photography Contest Ratings

A free website where anyone can upload photos and get brutally honest AI contest ratings. No sign-up required for visitors.

## How It Works

- Visitors upload photos and pick a contest category
- Your server sends the photo to Google's Gemini AI for analysis
- The AI judges composition, lighting, technical quality, subject, and creativity
- Visitors get detailed scores, critiques, strengths, and improvement tips

## Deploy to Vercel (Free) — 5 Minutes

### Step 1: Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key

### Step 2: Deploy to Vercel

1. Push this code to a GitHub repository (or use the "Import" option below)
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub/Google
3. Click **"New Project"** → Import your GitHub repo
4. Before deploying, go to **Settings → Environment Variables** and add:
   - Name: `GEMINI_API_KEY`
   - Value: *(paste your key from Step 1)*
5. Click **Deploy**

Your site will be live at `https://your-project.vercel.app` in about 60 seconds.

### Alternative: Deploy Without GitHub

1. Install Vercel CLI: `npm i -g vercel`
2. In this project folder, create `.env.local` with your key:
   ```
   GEMINI_API_KEY=your_key_here
   ```
3. Run `vercel` and follow the prompts
4. Run `vercel --prod` to deploy to production

## Share With Anyone

Once deployed, just share the URL. Visitors can:
- Upload up to 10 photos
- Choose from 12 contest categories
- Get AI-powered ratings with detailed breakdowns
- No account, no login, no setup needed

## API Costs

- **Gemini 2.0 Flash** free tier: ~1,500 requests/day
- **Gemini Pro subscribers**: Higher limits
- Each photo = 1 API call
- Estimated cost for heavy use: pennies per day

## Local Development

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your Gemini API key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- **Frontend**: Next.js + React (single page, mobile-first)
- **Backend**: Next.js API route (serverless function)
- **AI**: Google Gemini 2.0 Flash (vision + text)
- **Hosting**: Vercel (free tier)
