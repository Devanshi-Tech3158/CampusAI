# 🎓 CampusAI – Student Help Assistant

> 🔗 **Live Deployed Application:** [https://devanshi-tech3158.github.io/CampusAI/](https://devanshi-tech3158.github.io/CampusAI/)

CampusAI is a modern, pastel-accented EdTech student dashboard and smart help desk built to keep coursework deadlines, college notices, class timetables, study resources, and AI-powered study help in one unified portal.

Built purely with **HTML5, CSS3, and Vanilla JavaScript**, CampusAI runs completely client-side using **Local Storage**, with optional **Google Gemini AI API** integration and **Google Calendar** sync.

---

## 📸 Project Preview

![CampusAI Preview](CampusAI-Preview.png)

---

## 🌐 Live Demo

👉 **Deployed Website Link:** [https://devanshi-tech3158.github.io/CampusAI/](https://devanshi-tech3158.github.io/CampusAI/)

---

## ✨ Key Features

- 🏠 **Modern Student Dashboard**:
  - Personalised welcome banner with time-based greeting (*Good Morning / Afternoon / Evening*), motivational quote, custom student illustration, and live subject/assignment/notice summaries.
  - Inline **Ask CampusAI** card with quick shortcuts (**Explain a Topic**, **Summarise Notes**, **Ask a Question**).
  - Real-time KPI cards for **Total Assignments**, **Pending Assignments**, **Completed Assignments**, and **College Notices** (computed directly from live data).
  - **My Subjects** overview derived from your timetable and assignments.
  - **Assignment Overview** SVG donut chart, **Recent College Notices**, **Quick Actions**, **Weekly Timetable** preview, and **Upcoming Deadlines**.
  - Right-rail utility panel with **Today's Timetable** live status timeline, **Assignment Progress** ring with per-subject bars, and a quick **AI Study Assistant** card.
- 📝 **My Assignments**:
  - Add, edit, mark done/pending, and delete assignments with Local Storage persistence.
  - Filter tabs (**All**, **Pending**, **Completed**), live search, and subject dropdown filter.
  - Status badges: *Overdue*, *Due Today / Tomorrow*, *Due in X days*, and *Completed*.
  - **Google Calendar Sync** (one-click event link) and offline **`.ics` calendar file download**.
- 📢 **College Notices**:
  - Search notices by title, content, or category.
  - Category filter chips (*All*, *Exams*, *Events*, *Academic*, *General*).
  - Post new custom notices, delete custom notices, and click **Ask AI** on any notice for a summary.
- ⏱️ **Timetable**:
  - Monday–Friday lecture schedule auto-selecting today's day of the week.
  - Toggle between **Day View** and a full **Weekly Grid** view.
  - Quick **Ask AI** button per subject to review key topics.
- 🤖 **AI Study Assistant**:
  - Full-featured chat interface with custom CampusAI mascot avatar, modern chat bubbles, safe markdown formatting, and animated loading dots.
  - Dedicated assistant modes: **General Chat**, **Explain a Topic**, **Summarise Notes**, and **Ask a Question**.
  - Suggested question chips and live campus context awareness (assignments, classes, and notices).
  - **Optional Google Gemini API integration** (Gemini 2.0 Flash / 2.5 Flash / 1.5 Flash / 1.5 Pro) with in-browser connection testing.
  - Built-in **Smart Campus Mode** fallback that works out-of-the-box without an API key.
- 📚 **Study Resources**:
  - Curated CSE notes, cheat sheets, practice guides, and web links matched to your subjects.
  - Search and filter by type (*Notes*, *Cheat Sheets*, *Practice*, *Saved Links*).
  - Add/delete your own custom notes and bookmarks, plus one-click **Explain** and **Summarise** AI shortcuts.
- ⚙️ **Settings, Mascot Personalisation & Data Management**:
  - **Personalise Your Mascot**: Choose between **Female Student**, **Male Student**, or **Gender-Neutral Assistant** (default) with a live preview before saving. Your choice persists in Local Storage (`campusMascot`) and updates the mascot across every dashboard card, chat avatar, and side panel. Never inferred from your name.
  - Editable student profile (name and course/branch) that updates greetings across the app.
  - Inline optional **Gemini AI API** setup (your BYO key stays solely in browser Local Storage and is sent via the `x-goog-api-key` header). For shared production deployments, use the included optional `server/server.js` proxy with a server-side `GEMINI_API_KEY`.
  - Live Local Storage usage stats, **Export JSON Backup**, and **Reset Default Data** controls.
- 🔍 **Global Search & Notifications**:
  - Sticky top search bar (`Ctrl K`) searching across assignments, notices, study resources, and classes.
  - Notification bell dropdown displaying real pending deadlines and recent announcements.
- 📱 **Fully Responsive Design**:
  - Adapts smoothly across desktop, laptop, tablet, and mobile with a collapsible sidebar drawer on smaller screens.

---

## 🛠️ Technologies Used

- **HTML5**: Semantic dashboard shell, accessible dialogs, and inline vector icons.
- **CSS3**: Soft pastel design system (`Plus Jakarta Sans`), CSS Grid, Flexbox, custom properties, SVG charts, and responsive media queries.
- **JavaScript (ES6+)**: Zero-dependency DOM rendering, Local Storage persistence, safe markdown chat formatting, REST API fetch, Google Calendar intents, `.ics` generation, and JSON backup export.
- **Google Gemini REST API** *(optional)*: Live generative AI study assistance.
- **Firebase** *(optional)*: Client-side cloud sync scaffold via `firebase-config.js` and `integrations.js`.

---

## 📂 Project Structure

```text
CampusAI/
├── assets/
│   ├── ai-mascot.jpg      # Legacy CampusAI mascot artwork (preserved)
│   ├── mascot-female.png  # Female Student mascot option (512×512)
│   ├── mascot-male.png    # Male Student mascot option (512×512)
│   ├── mascot-neutral.png # Gender-Neutral Assistant mascot (default, 512×512)
│   └── student-hero.jpg   # Welcome banner student illustration
├── server/
│   ├── package.json       # Optional zero-dependency Gemini backend proxy
│   └── server.js          # Server-side proxy reading GEMINI_API_KEY from .env
├── .env.example           # Template for server-side Gemini env variables
├── .gitignore             # Excludes .env, secrets, and node_modules
├── index.html             # Dashboard shell, pages, and modal dialogs
├── style.css              # Pastel EdTech theme and responsive styles
├── script.js              # Core logic, Local Storage, charts, mascots & Gemini AI
├── integrations.js        # Optional Firebase auth & read-only Firestore scaffold
├── firebase-config.js     # Optional Firebase configuration template
├── CampusAI-Preview.png   # Current dashboard screenshot preview
└── README.md              # Project documentation
```

---

## 🚀 How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/Devanshi-Tech3158/CampusAI.git
   ```
2. Open the `CampusAI` folder in Visual Studio Code.
3. Open `index.html` in your browser (or launch with the VS Code **Live Server** extension).

---

## ⚙️ Optional: Connect Google Gemini API

1. Create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Open CampusAI and go to **Settings** (or click the **CampusAI 2026** status card in the sidebar / **Configure API** in the chat view).
3. Paste your API key, choose a model (e.g. **Gemini 2.0 Flash**), and click **Save & Test**.
4. Your key is stored strictly in your browser's Local Storage and is never committed to GitHub. Remove it anytime to switch back to **Smart Campus Mode**.

---

## 👩‍💻 Developed By

**Devanshi Goyal**  
GitHub: [@Devanshi-Tech3158](https://github.com/Devanshi-Tech3158)

⭐ If you find CampusAI helpful, feel free to star the repository!
