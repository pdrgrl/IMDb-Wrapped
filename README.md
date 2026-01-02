# 🎬 IMDb Wrapped 2025

Generate **Spotify Wrapped-style** analytics reports for your IMDb ratings! Upload your exported CSV and get beautiful statistics, AI-powered insights, and shareable reports.

## ✨ Features

✅ **Upload & Parse** - Import your IMDb ratings CSV  
✅ **7 Core Stats** - Movies/series split, avg rating, top genres, rating distribution, peak month, top-rated title, hours watched  
✅ **AI Insights** - Gemini API generates personalized narrative and hot takes about your taste  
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

### 2. Set Up Gemini API Key

1. Get your **free** Gemini API key: https://aistudio.google.com/app/apikey
2. Create `.env.local` file in project root:
   ```
   REACT_APP_GEMINI_API_KEY=your_key_here
   ```

### 3. Run Locally
```bash
npm start
```
App opens at `http://localhost:3000`

### 4. Deploy to Vercel

1. Push to GitHub (already done!)
2. Go to [Vercel](https://vercel.com) → Import project
3. Add environment variable: `REACT_APP_GEMINI_API_KEY`
4. Deploy! 🚀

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

AI Layer
└── Gemini API (via GitHub Secrets)

Deployment
└── Vercel (Auto-deploys from GitHub)
```

## 🔐 Privacy

✅ **Your data never leaves your computer**  
✅ CSV is parsed entirely client-side  
✅ Only aggregated stats sent to Gemini API  
✅ No user tracking or storage  

## 📝 Tech Stack

- **React 18** - Frontend framework
- **PapaParse** - Robust CSV parsing
- **Chart.js** - Data visualization
- **Gemini API** - AI insights
- **html2canvas** - Screenshot export
- **jsPDF** - PDF generation
- **Vercel** - Deployment

## 🎯 Yearly Updates

Each year, export a new CSV from IMDb and upload to get an updated report:
- **2025 Wrap** - Analyzing 2025 ratings
- **2026 Wrap** - Next year's report
- **2027+** - Keep growing your collection!

## 🐛 Troubleshooting

**"GEMINI_API_KEY not configured"**  
→ Set up environment variable in `.env.local`

**CSV parsing error**  
→ Ensure you exported from https://www.imdb.com/list/ratings/ (official format)

**Images/PDF not exporting**  
→ Check browser console for errors

## 💝 License

MIT - Feel free to fork and modify!

---

**Made with 💜 for IMDb lovers**  
Upload your CSV and share your wrapped! 🎬
