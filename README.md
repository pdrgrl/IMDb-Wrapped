# 🎬 IMDb Wrapped 2025

Generate **Spotify Wrapped-style** analytics reports for your IMDb ratings! Upload your exported CSV and get beautiful statistics, AI-powered insights, and shareable reports.

## ✨ Features

✅ **Upload & Parse** - Import your IMDb ratings CSV  
✅ **7 Core Stats** - Movies/series split, avg rating, top genres, rating distribution, peak month, top-rated title, hours watched  
✅ **AI Insights** - Bring your own key: Gemini, Claude, OpenAI or Mistral  
✅ **Posters & Backdrops** - RPDb rating posters and TMDb backdrops (your own keys)  
✅ **Beautiful UI** - Spotify Wrapped-inspired dark theme with smooth animations  
✅ **3 Export Formats** - Shareable web page, PDF download, PNG image cards  
✅ **Yearly** - Upload new CSV each year (2025, 2026, etc.) for updated reports  

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/Dreadfxl/IMDb-Wrapped.git
cd IMDb-Wrapped
npm install
```

### 2. Keys (optional, in the app)
No `.env` file is needed. Every key is bring-your-own and is entered in the app under **Your API keys**:
- **AI insights:** Gemini (free tier), Claude, OpenAI or Mistral (free tier). Without a key the app shows built-in insights.
- **TMDb:** a free v3 API key or v4 read access token, for backdrops and fallback posters.
- **RPDb:** starts with the public free key `t0-free-rpdb`.

Keys stay in the browser (session storage, or local storage if you tick "Remember on this device"). They go only to the service they belong to.

### 3. Run Locally
```bash
npm start
```
App opens at `http://localhost:3000`

### 4. Deploy to Vercel

1. Push to GitHub (already done!)
2. Go to [Vercel](https://vercel.com) → Import project
3. Deploy! 🚀 (no environment variables needed)

## 📮 How to Export Your IMDb Ratings

1. Visit: https://www.imdb.com/list/ratings/
2. Scroll to bottom → Click "Export This List"
3. Save as CSV file
4. Upload to IMDb Wrapped!

## 📊 What You Get

### Stats
- **Total Watched** - Movie vs series breakdown
- **Avg Rating** - Your rating vs IMDb crowd average
- **Top Genres** - What you love most (pie chart)
- **Rating Distribution** - How you rate titles (histogram)
- **Peak Month** - When you watched most
- **Top-Rated** - Your favorite title from the year
- **Hours Invested** - Total time spent watching

### AI Insights
- **Taste Profile** - Personalized 2-3 sentence narrative
- **Hot Take** - Fun observation about your preferences

### Export Options
- **Web Page** - Scrollable report with full animations
- **PDF** - Formatted document for archiving
- **PNG Images** - Social media shareable cards

## 🏗️ Architecture

```
Frontend (React 18)
├── CSV Parser (PapaParse)
├── Stats Engine (Client-side JS)
├── Spotify Wrapped UI
├── Charts (Chart.js)
└── Exports (html2canvas + jsPDF)

AI Layer (bring your own key, called from the browser)
└── Gemini · Claude · OpenAI · Mistral

Media (bring your own key)
├── RPDb (rating posters)
└── TMDb v3 (backdrops, fallback posters)

Deployment
└── Vercel (Auto-deploys from GitHub)
```

## 🔐 Privacy

✅ **Your data never leaves your computer**  
✅ CSV is parsed entirely client-side  
✅ Only aggregated stats go to your chosen AI provider  
✅ Only the IMDb IDs of your top titles go to TMDb and RPDb  
✅ API keys stay in your browser  
✅ No user tracking or storage  

## 📝 Tech Stack

- **React 18** - Frontend framework
- **PapaParse** - Robust CSV parsing
- **Chart.js** - Data visualization
- **Gemini / Claude / OpenAI / Mistral** - AI insights (bring your own key)
- **TMDb & RPDb** - Posters and backdrops
- **html2canvas** - Screenshot export
- **jsPDF** - PDF generation
- **Vercel** - Deployment

## 🎯 Yearly Updates

Each year, export a new CSV from IMDb and upload to get an updated report:
- **2025 Wrap** - Analyzing 2025 ratings
- **2026 Wrap** - Next year's report
- **2027+** - Keep growing your collection!

## 🐛 Troubleshooting

### Installation Issues

**"Cannot find module 'ajv/dist/compile/codegen'"**
```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -r node_modules package-lock.json
npm install
```

**"html2pdf not found" error**
```bash
# Don't install html2pdf - project uses html2canvas + jsPDF
# Just reinstall with clean node_modules
rm -r node_modules package-lock.json
npm install
```

**Multiple deprecation warnings during install**
```bash
# Normal! These are from transitive dependencies in react-scripts
# They won't affect functionality. Ignore unless npm reports vulnerabilities
npm audit
```

### Runtime Issues

**Built-in insights instead of AI insights**  
→ The note under the insights says why: no key, a rejected key, or a rate limit. Fix the key under **Your API keys**, or wait ~1 minute after a rate limit.

**"Something has shimmed the React DevTools" warning**  
→ Harmless warning, doesn't affect functionality. Fixed in latest version.

**CSV parsing error**  
→ Ensure you exported from https://www.imdb.com/list/ratings/ (official format only)

**Images/PDF not exporting**  
→ Check browser console for errors. Try:
  - Refresh the page
  - Clear browser cache
  - Try in Incognito mode

**Slow performance with large CSV**  
→ Files with 1000+ titles may take 10-30s to process. Normal!

## 🤝 Contributing

Found a bug? Have an idea? 
1. Fork the repo
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 💝 License

MIT - Feel free to fork and modify!

---

**Made with 💜 for IMDb lovers**  
Upload your CSV and share your wrapped! 🎬
