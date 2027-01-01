/* ==========================================================================
   CampusAI – Smart Student Help Assistant Script
   Preserves all original features + Local Storage + Optional Gemini API
   + Google Calendar Sync + .ics Export + Study Resources + Settings
   ========================================================================== */

/* --------------------------------------------------------------------------
   SAFE STORAGE HELPERS
   -------------------------------------------------------------------------- */
function readStorageJson(key, fallback, expectedType) {
    try {
        var raw = localStorage.getItem(key);
        if (!raw) return fallback;
        var parsed = JSON.parse(raw);
        if (parsed === null || parsed === undefined) return fallback;
        if (expectedType === "array" && !Array.isArray(parsed)) {
            console.warn("CampusAI storage type mismatch for " + key + ": expected array.");
            return fallback;
        }
        if (expectedType === "object" && (typeof parsed !== "object" || Array.isArray(parsed))) {
            console.warn("CampusAI storage type mismatch for " + key + ": expected object.");
            return fallback;
        }
        return parsed;
    } catch (err) {
        console.warn("CampusAI storage read warning for " + key + ":", err);
        return fallback;
    }
}

function isValidDateStr(dateStr) {
    if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
    var parts = dateStr.split("-").map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    return !isNaN(d.getTime()) &&
        d.getFullYear() === parts[0] &&
        d.getMonth() === parts[1] - 1 &&
        d.getDate() === parts[2];
}

function sanitizeUrl(url) {
    if (typeof url !== "string") return "";
    var trimmed = url.trim();
    if (!trimmed) return "";
    try {
        var parsed = new URL(trimmed);
        return (parsed.protocol === "https:" || parsed.protocol === "http:") ? parsed.href : "";
    } catch (err) {
        return "";
    }
}

function escapeIcsText(str) {
    return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
}

function handleKeyActivate(event, callback) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (typeof callback === "function") callback();
    }
}

function getRelativeDateISO(daysOffset) {
    var d = new Date();
    d.setDate(d.getDate() + daysOffset);
    var yyyy = d.getFullYear();
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return yyyy + "-" + mm + "-" + dd;
}

/* --------------------------------------------------------------------------
   DEFAULT & PERSISTED DATA
   -------------------------------------------------------------------------- */
var defaultProfile = {
    name: "Devanshi Goyal",
    course: "B.Tech CSE"
};

var defaultAssignments = [
    {
        id: "asgn_1",
        name: "ER Diagram and SQL Queries",
        subject: "Database Management System",
        description: "Design relational schema, construct ER diagram, and write SQL queries for Assignment 2.",
        date: "2026-10-30",
        completed: false
    },
    {
        id: "asgn_2",
        name: "Stack and Queue Implementation",
        subject: "Data Structures",
        description: "Implement circular queue and stack using linked lists in C++.",
        date: "2026-11-02",
        completed: false
    },
    {
        id: "asgn_3",
        name: "OSI Model and Network Devices",
        subject: "Computer Networks",
        description: "Prepare short notes on 7 layers of OSI model, TCP/IP differences, and router configurations.",
        date: "2026-11-05",
        completed: false
    },
    {
        id: "asgn_4",
        name: "CPU Scheduling Algorithms Simulation",
        subject: "Operating Systems",
        description: "Compare FCFS, SJF, and Round Robin scheduling with Gantt charts and average waiting time calculations.",
        date: "2027-01-05",
        completed: false
    },
    {
        id: "asgn_5",
        name: "Responsive Portfolio Landing Page",
        subject: "Web Development",
        description: "Build a mobile-friendly landing page using semantic HTML5, CSS Grid, Flexbox, and interactive JS navigation.",
        date: "2026-12-20",
        completed: true
    }
];

var defaultNotices = [
    {
        id: "notice_1",
        title: "Internal Examination Timetable Announced",
        content: "The mid-semester internal examinations will commence from 15th October. Detailed datesheet and room allocation have been posted on the college portal. Students are advised to verify their subjects.",
        date: "24 September 2026",
        category: "Exams"
    },
    {
        id: "notice_2",
        title: "College Hackathon 2026 Registration Open",
        content: "Registrations are officially open for the Annual Campus AI & Web Hackathon! Form teams of 2-4 members. Exciting prizes, internships, and certificates await participants.",
        date: "23 September 2026",
        category: "Events"
    },
    {
        id: "notice_3",
        title: "Assignment Submission Reminder",
        content: "Students are reminded to submit pending Database Management and Data Structures assignments before their deadlines to ensure on-time continuous evaluation grading.",
        date: "22 September 2026",
        category: "Academic"
    }
];

var defaultResources = [
    {
        id: "res_1",
        title: "DBMS Normalization & SQL Joins",
        subject: "Database Management",
        type: "Cheat Sheet",
        description: "Quick revision notes covering 1NF, 2NF, 3NF, BCNF, INNER/LEFT/RIGHT joins, and indexing basics.",
        url: "",
        custom: false
    },
    {
        id: "res_2",
        title: "Data Structures Complexity Guide",
        subject: "Data Structures",
        type: "Notes",
        description: "Time and space complexity comparison for arrays, linked lists, stacks, queues, trees, and sorting algorithms.",
        url: "",
        custom: false
    },
    {
        id: "res_3",
        title: "OSI 7 Layers & TCP/IP Summary",
        subject: "Computer Networks",
        type: "Notes",
        description: "Layer-by-layer breakdown of protocols, PDUs, ports, switches vs routers, and TCP vs UDP differences.",
        url: "",
        custom: false
    },
    {
        id: "res_4",
        title: "OS Process Scheduling Practice",
        subject: "Operating Systems",
        type: "Practice",
        description: "Practice questions on FCFS, SJF, Round Robin, deadlocks, Banker's algorithm, and paging formulas.",
        url: "",
        custom: false
    },
    {
        id: "res_5",
        title: "Modern HTML, CSS Grid & JS Reference",
        subject: "Web Development",
        type: "Link",
        description: "MDN Web Docs reference for semantic HTML5, Flexbox, CSS Grid layouts, and ES6+ JavaScript APIs.",
        url: "https://developer.mozilla.org/en-US/docs/Web",
        custom: false
    },
    {
        id: "res_6",
        title: "Discrete Mathematics Formula Sheet",
        subject: "Mathematics",
        type: "Cheat Sheet",
        description: "Key identities for propositional logic, set theory, relations, graph theory, and recurrence equations.",
        url: "",
        custom: false
    }
];

// Weekly Timetable
var timetable = {
    Monday: [
        { time: "09:00 AM - 10:00 AM", subject: "Data Structures", room: "Room 204" },
        { time: "10:00 AM - 11:00 AM", subject: "Database Management", room: "Room 302" },
        { time: "11:30 AM - 12:30 PM", subject: "Mathematics", room: "Room 101" },
        { time: "01:30 PM - 02:30 PM", subject: "Computer Networks", room: "Room 105" }
    ],
    Tuesday: [
        { time: "09:00 AM - 10:00 AM", subject: "Operating Systems", room: "Room 201" },
        { time: "10:00 AM - 11:00 AM", subject: "Data Structures", room: "Room 204" },
        { time: "11:30 AM - 12:30 PM", subject: "Web Development", room: "Lab 3" },
        { time: "01:30 PM - 02:30 PM", subject: "Database Management", room: "Room 302" }
    ],
    Wednesday: [
        { time: "09:00 AM - 10:00 AM", subject: "Computer Networks", room: "Room 105" },
        { time: "10:00 AM - 11:00 AM", subject: "Mathematics", room: "Room 101" },
        { time: "11:30 AM - 12:30 PM", subject: "Operating Systems", room: "Room 201" },
        { time: "01:30 PM - 03:30 PM", subject: "Web Development Lab", room: "Lab 2" }
    ],
    Thursday: [
        { time: "09:00 AM - 10:00 AM", subject: "Database Management", room: "Room 302" },
        { time: "10:00 AM - 11:00 AM", subject: "Data Structures", room: "Room 204" },
        { time: "11:30 AM - 12:30 PM", subject: "Computer Networks", room: "Room 105" },
        { time: "01:30 PM - 02:30 PM", subject: "Mathematics", room: "Room 101" }
    ],
    Friday: [
        { time: "09:00 AM - 10:00 AM", subject: "Web Development", room: "Lab 3" },
        { time: "10:00 AM - 11:00 AM", subject: "Operating Systems", room: "Room 201" },
        { time: "11:30 AM - 12:30 PM", subject: "Data Structures", room: "Room 204" },
        { time: "01:30 PM - 03:30 PM", subject: "DBMS Practical Lab", room: "Lab 1" }
    ]
};

// Active Application State (type-checked against corrupted LocalStorage)
var studentProfile = readStorageJson("campusProfile", defaultProfile, "object");
var assignments = readStorageJson("campusAssignments", defaultAssignments, "array");
var notices = readStorageJson("campusNotices", defaultNotices, "array");
var resources = readStorageJson("campusResources", defaultResources, "array");

// Personalised Mascot Configuration (neutral by default; never inferred from name)
var MASCOT_STORAGE_KEY = "campusMascot";
var MASCOT_OPTIONS = {
    neutral: {
        id: "neutral",
        label: "Gender-Neutral Assistant",
        desc: "Classic CampusAI robot buddy — active everywhere in the app.",
        badge: "Default: Neutral",
        src: "assets/mascot-neutral.png"
    },
    female: {
        id: "female",
        label: "Female Student",
        desc: "Friendly student study buddy — active everywhere in the app.",
        badge: "Selected: Female",
        src: "assets/mascot-female.png"
    },
    male: {
        id: "male",
        label: "Male Student",
        desc: "Helpful peer study assistant — active everywhere in the app.",
        badge: "Selected: Male",
        src: "assets/mascot-male.png"
    }
};

function getSavedMascotId() {
    try {
        var stored = localStorage.getItem(MASCOT_STORAGE_KEY);
        return MASCOT_OPTIONS[stored] ? stored : "neutral";
    } catch (err) {
        return "neutral";
    }
}

function getMascotConfig(id) {
    var key = id || getSavedMascotId();
    return MASCOT_OPTIONS[key] || MASCOT_OPTIONS.neutral;
}

var selectedMascot = getSavedMascotId();
var previewMascot = selectedMascot;
var isAiRequestInFlight = false;

// One-time seed migration: append newly added default assignments (asgn_4, asgn_5)
// for returning browsers without overwriting any existing user data.
(function ensureLatestDefaultAssignments() {
    var SEED_KEY = "campusAssignmentsSeedVersion";
    var CURRENT_VERSION = "2";
    try {
        if (localStorage.getItem(SEED_KEY) === CURRENT_VERSION) return;
        var existingIds = {};
        assignments.forEach(function (a) { existingIds[a.id] = true; });
        var added = false;
        ["asgn_4", "asgn_5"].forEach(function (targetId) {
            if (!existingIds[targetId]) {
                var seedItem = defaultAssignments.find(function (d) { return d.id === targetId; });
                if (seedItem) {
                    assignments.push(JSON.parse(JSON.stringify(seedItem)));
                    added = true;
                }
            }
        });
        if (added) {
            localStorage.setItem("campusAssignments", JSON.stringify(assignments));
        }
        localStorage.setItem(SEED_KEY, CURRENT_VERSION);
    } catch (err) {
        console.warn("CampusAI seed migration warning:", err);
    }
})();

// Keep window.assignments synced for optional integrations.js Firebase sync
window.assignments = assignments;

var currentAssignmentFilter = "all";
var currentNoticeCategory = "All";
var currentResourceCategory = "All";
var currentChatMode = "general";
var currentDashboardDay = getTodayName();

var SUBJECT_STYLES = [
    { match: "data structure", icon: "🧩", tone: "tone-blue", bar: "#2563eb" },
    { match: "database", icon: "🗄️", tone: "tone-lavender", bar: "#7c4dff" },
    { match: "dbms", icon: "🗄️", tone: "tone-lavender", bar: "#7c4dff" },
    { match: "network", icon: "🌐", tone: "tone-mint", bar: "#0ea371" },
    { match: "operating", icon: "⚙️", tone: "tone-yellow", bar: "#d98a08" },
    { match: "web", icon: "💻", tone: "tone-rose", bar: "#dc4c64" },
    { match: "math", icon: "📐", tone: "tone-blue", bar: "#3b82f6" }
];

function getSubjectStyle(subjectName) {
    var lower = String(subjectName || "").toLowerCase();
    for (var i = 0; i < SUBJECT_STYLES.length; i++) {
        if (lower.includes(SUBJECT_STYLES[i].match)) return SUBJECT_STYLES[i];
    }
    return { icon: "📘", tone: "tone-blue", bar: "#2563eb" };
}

function getBaseSubjectName(rawName) {
    var cleaned = String(rawName || "")
        .replace(/\s+Practical\s+Lab$/i, "")
        .replace(/\s+Lab$/i, "")
        .replace(/\s+System$/i, "")
        .trim();
    if (/^dbms$/i.test(cleaned)) return "Database Management";
    return cleaned;
}

function getInitials(name) {
    var parts = String(name || "Student").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "ST";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getFirstName(name) {
    return String(name || "Student").trim().split(/\s+/)[0] || "Student";
}

function getTimeGreeting() {
    var hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
}

/* --------------------------------------------------------------------------
   NAVIGATION & RESPONSIVE SIDEBAR
   -------------------------------------------------------------------------- */
function showPage(pageName) {
    var pages = document.querySelectorAll(".page");
    pages.forEach(function (page) {
        page.classList.add("hidden");
    });

    var targetPage = document.getElementById(pageName);
    if (targetPage) {
        targetPage.classList.remove("hidden");
    }

    var buttons = document.querySelectorAll(".sidebar .menu-btn");
    buttons.forEach(function (button) {
        var btnPage = button.getAttribute("data-page");
        if (btnPage === pageName) {
            button.classList.add("active");
        } else {
            button.classList.remove("active");
        }
    });

    // Close sidebar drawer on mobile after navigation
    toggleSidebar(false);

    // Hide popovers
    var gs = document.getElementById("globalSearchResults");
    if (gs) gs.classList.add("hidden");
    toggleNotifDropdown(false);

    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: "instant" });

    // Refresh relevant views
    if (pageName === "dashboard") {
        updateDashboard();
    } else if (pageName === "assignments") {
        populateSubjectFilterOptions();
        displayAssignments();
    } else if (pageName === "notices") {
        displayNotices();
    } else if (pageName === "timetable") {
        renderWeeklyGrid();
    } else if (pageName === "resources") {
        displayResources();
    } else if (pageName === "chat") {
        updateChatContextSummary();
        updateAiStatusIndicator();
    } else if (pageName === "settings") {
        populateSettingsPage();
    }
}

function toggleSidebar(open) {
    var sidebar = document.getElementById("sidebar");
    var backdrop = document.getElementById("sidebarBackdrop");
    if (!sidebar || !backdrop) return;
    if (open) {
        sidebar.classList.add("open");
        backdrop.classList.add("show");
    } else {
        sidebar.classList.remove("open");
        backdrop.classList.remove("show");
    }
}

function openAssignmentsWithFilter(filter) {
    currentAssignmentFilter = filter;
    var tabs = document.querySelectorAll(".filter-btn");
    tabs.forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-filter") === filter);
    });
    showPage("assignments");
}

/* --------------------------------------------------------------------------
   PROFILE SYNC
   -------------------------------------------------------------------------- */
function applyProfileUI() {
    var fullName = studentProfile.name || defaultProfile.name;
    var firstName = getFirstName(fullName);
    var course = studentProfile.course || defaultProfile.course;
    var initials = getInitials(fullName);

    var greetingEl = document.getElementById("welcomeGreeting");
    if (greetingEl) {
        greetingEl.innerHTML = escapeHtml(getTimeGreeting()) + ", " + escapeHtml(firstName) + '! <span class="wave">👋</span>';
    }

    var railGreet = document.getElementById("railAiGreeting");
    if (railGreet) {
        railGreet.innerText = "Hi " + firstName + "! What would you like to learn today?";
    }

    var topbarName = document.getElementById("topbarUserName");
    var topbarRole = document.getElementById("topbarUserRole");
    var topbarAvatar = document.getElementById("topbarAvatar");
    if (topbarName) topbarName.innerText = fullName;
    if (topbarRole) topbarRole.innerText = course;
    if (topbarAvatar) topbarAvatar.innerText = initials;
}

function saveStudentProfile() {
    var nameInput = document.getElementById("profileNameInput");
    var courseInput = document.getElementById("profileCourseInput");
    var name = (nameInput ? nameInput.value : "").trim();
    var course = (courseInput ? courseInput.value : "").trim();

    if (!name) {
        showToast("Please enter your name.", "warning");
        return;
    }

    studentProfile = {
        name: name.slice(0, 60),
        course: (course || "Student").slice(0, 60)
    };
    localStorage.setItem("campusProfile", JSON.stringify(studentProfile));
    applyProfileUI();
    showToast("Profile updated successfully!", "success");
}

/* --------------------------------------------------------------------------
   PERSONALISED MASCOT LOGIC
   -------------------------------------------------------------------------- */
function applyMascotUI() {
    var cfg = getMascotConfig(selectedMascot);
    var imgs = document.querySelectorAll(".js-mascot-img");
    imgs.forEach(function (img) {
        img.src = cfg.src;
        img.alt = "CampusAI – " + cfg.label;
        img.style.display = "";
    });
    syncMascotSettingsUI(previewMascot || selectedMascot);
}

function syncMascotSettingsUI(activeId) {
    var cfg = getMascotConfig(activeId);
    var savedCfg = getMascotConfig(selectedMascot);

    var previewImg = document.getElementById("mascotPreviewImg");
    var previewTitle = document.getElementById("mascotPreviewTitle");
    var previewDesc = document.getElementById("mascotPreviewDesc");
    var savedBadge = document.getElementById("mascotSavedBadge");

    if (previewImg) {
        previewImg.src = cfg.src;
        previewImg.alt = cfg.label + " preview";
    }
    if (previewTitle) previewTitle.innerText = cfg.label;
    if (previewDesc) {
        previewDesc.innerText = activeId === selectedMascot
            ? cfg.desc
            : "Previewing " + cfg.label + " — click \"Save Mascot\" to apply everywhere.";
    }
    if (savedBadge) savedBadge.innerText = savedCfg.badge;

    var cards = document.querySelectorAll(".mascot-option-card");
    cards.forEach(function (card) {
        var cardId = card.getAttribute("data-mascot");
        var isMatch = cardId === activeId;
        card.classList.toggle("selected", isMatch);
        var radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = isMatch;
    });
}

function previewMascotChoice(id) {
    previewMascot = MASCOT_OPTIONS[id] ? id : "neutral";
    syncMascotSettingsUI(previewMascot);
}

function resetMascotPreview() {
    previewMascot = selectedMascot;
    syncMascotSettingsUI(selectedMascot);
    showToast("Preview reset to saved mascot.", "info");
}

function saveMascotPreference() {
    selectedMascot = MASCOT_OPTIONS[previewMascot] ? previewMascot : "neutral";
    try {
        localStorage.setItem(MASCOT_STORAGE_KEY, selectedMascot);
    } catch (err) {
        console.warn("Unable to persist mascot choice:", err);
    }
    applyMascotUI();
    showToast("Mascot updated to " + getMascotConfig(selectedMascot).label + "!", "success");
}

/* --------------------------------------------------------------------------
   ASSIGNMENT TRACKER LOGIC (PRESERVED & ENHANCED)
   -------------------------------------------------------------------------- */
function getDueStatus(dateStr, isCompleted) {
    if (isCompleted) {
        return { text: "Completed", className: "badge-completed", isOverdue: false };
    }
    if (!isValidDateStr(dateStr)) {
        return { text: "No Due Date", className: "badge-upcoming", isOverdue: false };
    }

    var today = new Date();
    today.setHours(0, 0, 0, 0);

    var parts = dateStr.split("-").map(Number);
    var due = new Date(parts[0], parts[1] - 1, parts[2]);
    due.setHours(0, 0, 0, 0);

    var diffTime = due.getTime() - today.getTime();
    var diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        var daysAgo = Math.abs(diffDays);
        return {
            text: "Overdue (" + daysAgo + "d)",
            className: "badge-overdue",
            isOverdue: true
        };
    } else if (diffDays === 0) {
        return { text: "Due Today", className: "badge-today", isOverdue: false };
    } else if (diffDays === 1) {
        return { text: "Due Tomorrow", className: "badge-today", isOverdue: false };
    } else {
        return {
            text: "Due in " + diffDays + " days",
            className: "badge-upcoming",
            isOverdue: false
        };
    }
}

function formatDisplayDate(dateStr) {
    if (!isValidDateStr(dateStr)) return "N/A";
    var parts = dateStr.split("-").map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getGoogleCalendarUrl(assignment) {
    var safeDate = isValidDateStr(assignment.date) ? assignment.date : getRelativeDateISO(1);
    var title = encodeURIComponent((assignment.name || "Assignment") + " (" + (assignment.subject || "Course") + " Due)");
    var details = encodeURIComponent(
        "Subject: " + (assignment.subject || "Course") + "\n" +
        "Details: " + (assignment.description || "Coursework Assignment") + "\n\n" +
        "Tracked via CampusAI Student Help Assistant"
    );

    var dateClean = safeDate.replace(/-/g, "");
    var parts = safeDate.split("-").map(Number);
    var nextDay = new Date(parts[0], parts[1] - 1, parts[2] + 1);
    var nextClean = nextDay.getFullYear() +
        String(nextDay.getMonth() + 1).padStart(2, "0") +
        String(nextDay.getDate()).padStart(2, "0");

    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
        title + "&details=" + details + "&dates=" + dateClean + "/" + nextClean;
}

function addToGoogleCalendar(id) {
    var assignment = assignments.find(function (a) { return a.id === id; });
    if (!assignment) return;
    window.open(getGoogleCalendarUrl(assignment), "_blank", "noopener,noreferrer");
    showToast("Opening Google Calendar...", "info");
}

function downloadIcsFile(id) {
    var assignment = assignments.find(function (a) { return a.id === id; });
    if (!assignment) return;

    var safeDate = isValidDateStr(assignment.date) ? assignment.date : getRelativeDateISO(1);
    var dateClean = safeDate.replace(/-/g, "");
    var parts = safeDate.split("-").map(Number);
    var nextDay = new Date(parts[0], parts[1] - 1, parts[2] + 1);
    var nextClean = nextDay.getFullYear() +
        String(nextDay.getMonth() + 1).padStart(2, "0") +
        String(nextDay.getDate()).padStart(2, "0");

    var icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//CampusAI//Student Help Desk//EN",
        "BEGIN:VEVENT",
        "UID:campusai-" + escapeIcsText(assignment.id) + "@campusai.local",
        "DTSTAMP:" + dateClean + "T090000Z",
        "DTSTART;VALUE=DATE:" + dateClean,
        "DTEND;VALUE=DATE:" + nextClean,
        "SUMMARY:" + escapeIcsText((assignment.name || "Assignment") + " (" + (assignment.subject || "Course") + ")"),
        "DESCRIPTION:" + escapeIcsText(assignment.description || ""),
        "STATUS:CONFIRMED",
        "END:VEVENT",
        "END:VCALENDAR"
    ].join("\r\n");

    var blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    var objectUrl = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = objectUrl;
    link.download = assignment.name.replace(/[^a-zA-Z0-9]/g, "_") + ".ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 500);
    showToast("Downloaded .ics calendar file!", "success");
}

function populateSubjectFilterOptions() {
    var select = document.getElementById("assignmentSubjectFilter");
    if (!select) return;
    var currentVal = select.value || "all";

    var unique = {};
    assignments.forEach(function (a) {
        if (a.subject) unique[a.subject] = true;
    });
    var subjects = Object.keys(unique).sort();

    select.innerHTML = '<option value="all">All Subjects</option>';
    subjects.forEach(function (s) {
        var opt = document.createElement("option");
        opt.value = s;
        opt.innerText = s;
        select.appendChild(opt);
    });
    if (subjects.indexOf(currentVal) !== -1) {
        select.value = currentVal;
    }
}

function displayAssignments(filter) {
    if (filter) currentAssignmentFilter = filter;
    var list = document.getElementById("assignmentList");
    if (!list) return;

    var searchEl = document.getElementById("assignmentSearch");
    var subjectEl = document.getElementById("assignmentSubjectFilter");
    var q = (searchEl ? searchEl.value : "").toLowerCase().trim();
    var subj = subjectEl ? subjectEl.value : "all";

    var filtered = assignments.filter(function (a) {
        if (currentAssignmentFilter === "pending" && a.completed) return false;
        if (currentAssignmentFilter === "completed" && !a.completed) return false;
        if (subj !== "all" && a.subject !== subj) return false;
        if (q) {
            return (a.name || "").toLowerCase().includes(q) ||
                (a.subject || "").toLowerCase().includes(q) ||
                (a.description || "").toLowerCase().includes(q);
        }
        return true;
    });

    filtered.sort(function (a, b) {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.date || "").localeCompare(b.date || "");
    });

    list.innerHTML = "";

    if (filtered.length === 0) {
        list.innerHTML = [
            '<div class="empty-state">',
            '  <div class="empty-icon">🎉</div>',
            '  <h3>No assignments found</h3>',
            '  <p>' + (currentAssignmentFilter === "completed"
                ? "You have not completed any assignments yet."
                : "All caught up! Click \"Add Assignment\" to track a new task.") + '</p>',
            '</div>'
        ].join("");
    } else {
        filtered.forEach(function (assignment) {
            var status = getDueStatus(assignment.date, assignment.completed);
            var isDone = assignment.completed;

            var card = document.createElement("article");
            card.className = "assignment-card" + (isDone ? " completed" : "");
            card.dataset.id = assignment.id;

            card.innerHTML = [
                '<div>',
                '  <div class="assignment-header">',
                '    <div class="assignment-title-wrap">',
                '      <span class="subject-tag">' + escapeHtml(assignment.subject) + '</span>',
                '      <h3 class="assignment-title">' + escapeHtml(assignment.name) + '</h3>',
                '    </div>',
                '    <span class="due-badge ' + status.className + '">' + escapeHtml(status.text) + '</span>',
                '  </div>',
                '  <p class="assignment-desc" style="margin-top:10px;">' + escapeHtml(assignment.description || "No additional description.") + '</p>',
                '</div>',
                '<div class="assignment-footer">',
                '  <div class="due-date-info">📅 Due: ' + escapeHtml(formatDisplayDate(assignment.date)) + '</div>',
                '  <div class="assignment-actions">',
                '    <button type="button" class="btn-action toggle-btn" onclick="toggleAssignmentStatus(\'' + escapeAttr(assignment.id) + '\')">' + (isDone ? "↩ Pending" : "✓ Mark Done") + '</button>',
                '    <button type="button" class="btn-action edit-btn" onclick="editAssignment(\'' + escapeAttr(assignment.id) + '\')">Edit</button>',
                '    <button type="button" class="btn-action cal-btn" onclick="addToGoogleCalendar(\'' + escapeAttr(assignment.id) + '\')" title="Add to Google Calendar">Calendar</button>',
                '    <button type="button" class="btn-action" onclick="downloadIcsFile(\'' + escapeAttr(assignment.id) + '\')" title="Download .ics">.ics</button>',
                '    <button type="button" class="btn-action delete-btn" onclick="deleteAssignment(\'' + escapeAttr(assignment.id) + '\')" title="Delete">Delete</button>',
                '  </div>',
                '</div>'
            ].join("");

            list.appendChild(card);
        });
    }

    updateAssignmentCounts();
    updateDashboard();
    updateNotifications();
}

function updateAssignmentCounts() {
    var total = assignments.length;
    var pending = assignments.filter(function (a) { return !a.completed; }).length;
    var completed = assignments.filter(function (a) { return a.completed; }).length;
    var overdue = assignments.filter(function (a) {
        return !a.completed && getDueStatus(a.date, false).isOverdue;
    }).length;

    setText("allCount", total);
    setText("pendingCount", pending);
    setText("completedCount", completed);
    setText("asgnStatTotal", total);
    setText("asgnStatPending", pending);
    setText("asgnStatCompleted", completed);
    setText("asgnStatOverdue", overdue);

    var sideBadge = document.getElementById("sidebarPendingBadge");
    if (sideBadge) {
        sideBadge.innerText = pending;
        sideBadge.classList.toggle("empty", pending === 0);
    }
}

function setAssignmentFilter(filter, btn) {
    currentAssignmentFilter = filter;
    var buttons = document.querySelectorAll(".filter-btn");
    buttons.forEach(function (b) { b.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    displayAssignments();
}

function openAssignmentPopup() {
    var popup = document.getElementById("assignmentPopup");
    if (!popup) return;

    document.getElementById("editingAssignmentId").value = "";
    document.getElementById("assignmentPopupTitle").innerText = "Add New Assignment";
    document.getElementById("assignmentSubmitBtn").innerText = "Save Assignment";
    document.getElementById("assignmentName").value = "";
    document.getElementById("assignmentSubject").value = "";
    document.getElementById("assignmentDescription").value = "";
    document.getElementById("assignmentDate").value = getRelativeDateISO(3);

    popup.style.display = "flex";
    setTimeout(function () {
        var el = document.getElementById("assignmentName");
        if (el) el.focus();
    }, 80);
}

function editAssignment(id) {
    var item = assignments.find(function (a) { return a.id === id; });
    if (!item) return;

    var popup = document.getElementById("assignmentPopup");
    if (!popup) return;

    document.getElementById("editingAssignmentId").value = item.id;
    document.getElementById("assignmentPopupTitle").innerText = "Edit Assignment";
    document.getElementById("assignmentSubmitBtn").innerText = "Update Assignment";
    document.getElementById("assignmentName").value = item.name || "";
    document.getElementById("assignmentSubject").value = item.subject || "";
    document.getElementById("assignmentDescription").value = item.description || "";
    document.getElementById("assignmentDate").value = item.date || getRelativeDateISO(3);

    popup.style.display = "flex";
}

function closeAssignmentPopup() {
    var popup = document.getElementById("assignmentPopup");
    if (popup) popup.style.display = "none";
}

function saveAssignmentForm() {
    var editId = (document.getElementById("editingAssignmentId").value || "").trim();
    if (editId) {
        updateExistingAssignment(editId);
    } else {
        addAssignment();
    }
}

function addAssignment() {
    var name = (document.getElementById("assignmentName").value || "").trim();
    var subject = (document.getElementById("assignmentSubject").value || "").trim();
    var description = (document.getElementById("assignmentDescription").value || "").trim();
    var date = document.getElementById("assignmentDate").value;

    if (!name || !subject || !date) {
        showToast("Please fill in Assignment Title, Subject, and Due Date.", "warning");
        return;
    }

    var newAssignment = {
        id: "asgn_" + Date.now(),
        name: name,
        subject: subject,
        description: description,
        date: date,
        completed: false
    };

    assignments.push(newAssignment);
    saveAssignments();
    populateSubjectFilterOptions();
    closeAssignmentPopup();
    displayAssignments();
    showToast("Assignment added successfully!", "success");
}

function updateExistingAssignment(id) {
    var item = assignments.find(function (a) { return a.id === id; });
    if (!item) return;

    var name = (document.getElementById("assignmentName").value || "").trim();
    var subject = (document.getElementById("assignmentSubject").value || "").trim();
    var description = (document.getElementById("assignmentDescription").value || "").trim();
    var date = document.getElementById("assignmentDate").value;

    if (!name || !subject || !date) {
        showToast("Please fill in all required fields.", "warning");
        return;
    }

    item.name = name;
    item.subject = subject;
    item.description = description;
    item.date = date;

    saveAssignments();
    populateSubjectFilterOptions();
    closeAssignmentPopup();
    displayAssignments();
    showToast("Assignment updated!", "success");
}

function toggleAssignmentStatus(id) {
    var assignment = assignments.find(function (a) { return a.id === id; });
    if (!assignment) return;

    assignment.completed = !assignment.completed;
    saveAssignments();
    displayAssignments();
    showToast(assignment.completed ? "Marked as completed!" : "Marked as pending.", assignment.completed ? "success" : "info");
}

function deleteAssignment(id) {
    if (typeof id === "object" && id !== null) {
        var card = id.closest(".assignment-card");
        id = card ? card.dataset.id : null;
    }

    var assignment = assignments.find(function (a) { return a.id === id; });
    if (!assignment) return;

    if (!confirm('Are you sure you want to delete "' + assignment.name + '"?')) return;

    assignments = assignments.filter(function (a) { return a.id !== id; });
    saveAssignments();
    populateSubjectFilterOptions();
    displayAssignments();
    showToast("Assignment deleted.", "info");
}

function saveAssignments() {
    window.assignments = assignments;
    localStorage.setItem("campusAssignments", JSON.stringify(assignments));
}

/* --------------------------------------------------------------------------
   COLLEGE NOTICES LOGIC (PRESERVED & ENHANCED)
   -------------------------------------------------------------------------- */
function displayNotices(searchQuery) {
    var list = document.getElementById("noticeList");
    if (!list) return;

    var inputEl = document.getElementById("noticeSearch");
    var query = (searchQuery !== undefined ? searchQuery : (inputEl ? inputEl.value : "")).toLowerCase().trim();

    var filtered = notices.filter(function (n) {
        if (currentNoticeCategory !== "All" && (n.category || "General") !== currentNoticeCategory) {
            return false;
        }
        if (!query) return true;
        return (n.title || "").toLowerCase().includes(query) ||
            (n.content || "").toLowerCase().includes(query) ||
            (n.category || "").toLowerCase().includes(query);
    });

    list.innerHTML = "";

    if (filtered.length === 0) {
        list.innerHTML = [
            '<div class="empty-state">',
            '  <div class="empty-icon">📢</div>',
            '  <h3>No notices found</h3>',
            '  <p>Try clearing your search or selecting another category filter.</p>',
            '</div>'
        ].join("");
    } else {
        filtered.forEach(function (notice) {
            var cat = notice.category || "General";
            var catClass = "cat-" + cat.toLowerCase();
            var div = document.createElement("article");
            div.className = "notice";
            div.innerHTML = [
                '<div class="notice-header">',
                '  <h3>' + escapeHtml(notice.title) + '</h3>',
                '  <span class="notice-category ' + escapeAttr(catClass) + '">' + escapeHtml(cat) + '</span>',
                '</div>',
                '<p>' + escapeHtml(notice.content) + '</p>',
                '<div class="notice-footer">',
                '  <span class="notice-date">📅 ' + escapeHtml(notice.date) + '</span>',
                '  <div style="display:flex; gap:6px;">',
                '    <button type="button" class="btn-action cal-btn" onclick="askAiAboutNotice(\'' + escapeAttr(notice.id) + '\')">Ask AI</button>',
                (notice.custom
                    ? '<button type="button" class="btn-action delete-btn" onclick="deleteNotice(\'' + escapeAttr(notice.id) + '\')">Delete</button>'
                    : ''),
                '  </div>',
                '</div>'
            ].join("");
            list.appendChild(div);
        });
    }

    setText("noticeCount", notices.length);
    updateNotifications();
}

function searchNotices() {
    var input = document.getElementById("noticeSearch");
    displayNotices(input ? input.value : "");
}

function setNoticeCategory(category, btn) {
    currentNoticeCategory = category;
    var chips = document.querySelectorAll("#noticeCategoryChips .cat-chip");
    chips.forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    displayNotices();
}

function openNoticePopup() {
    var popup = document.getElementById("noticePopup");
    if (!popup) return;
    document.getElementById("noticeTitle").value = "";
    document.getElementById("noticeCategory").value = "Academic";
    document.getElementById("noticeContent").value = "";
    popup.style.display = "flex";
    setTimeout(function () {
        var el = document.getElementById("noticeTitle");
        if (el) el.focus();
    }, 80);
}

function closeNoticePopup() {
    var popup = document.getElementById("noticePopup");
    if (popup) popup.style.display = "none";
}

function addNotice() {
    var title = (document.getElementById("noticeTitle").value || "").trim();
    var category = document.getElementById("noticeCategory").value || "General";
    var content = (document.getElementById("noticeContent").value || "").trim();

    if (!title || !content) {
        showToast("Please enter notice title and details.", "warning");
        return;
    }

    var dateLabel = new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    notices.unshift({
        id: "notice_" + Date.now(),
        title: title,
        category: category,
        content: content,
        date: dateLabel,
        custom: true
    });

    localStorage.setItem("campusNotices", JSON.stringify(notices));
    closeNoticePopup();
    displayNotices();
    updateDashboard();
    showToast("Notice posted!", "success");
}

function deleteNotice(id) {
    if (!confirm("Delete this notice?")) return;
    notices = notices.filter(function (n) { return n.id !== id; });
    localStorage.setItem("campusNotices", JSON.stringify(notices));
    displayNotices();
    updateDashboard();
    showToast("Notice removed.", "info");
}

function askAiAboutNotice(id) {
    var n = notices.find(function (item) { return item.id === id; });
    if (!n) return;
    showPage("chat");
    setChatMode("summarize");
    quickAskPrompt("Summarise this college notice and tell me what action I should take:\n" + n.title + " - " + n.content);
}

/* --------------------------------------------------------------------------
   STUDY RESOURCES LOGIC
   -------------------------------------------------------------------------- */
function saveResources() {
    localStorage.setItem("campusResources", JSON.stringify(resources));
}

function setResourceCategory(category, btn) {
    currentResourceCategory = category;
    var chips = document.querySelectorAll("#resourceCategoryChips .cat-chip");
    chips.forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    displayResources();
}

function displayResources() {
    var grid = document.getElementById("resourcesGrid");
    if (!grid) return;

    var searchEl = document.getElementById("resourceSearch");
    var q = (searchEl ? searchEl.value : "").toLowerCase().trim();

    var filtered = resources.filter(function (r) {
        if (currentResourceCategory !== "All" && r.type !== currentResourceCategory) return false;
        if (q) {
            return (r.title || "").toLowerCase().includes(q) ||
                (r.subject || "").toLowerCase().includes(q) ||
                (r.description || "").toLowerCase().includes(q) ||
                (r.type || "").toLowerCase().includes(q);
        }
        return true;
    });

    grid.innerHTML = "";

    if (filtered.length === 0) {
        grid.innerHTML = [
            '<div class="empty-state">',
            '  <div class="empty-icon">📚</div>',
            '  <h3>No study resources matched</h3>',
            '  <p>Try another keyword or add your own notes and bookmarks.</p>',
            '</div>'
        ].join("");
        return;
    }

    filtered.forEach(function (res) {
        var style = getSubjectStyle(res.subject);
        var typeTone = res.type === "Cheat Sheet" ? "pill-yellow"
            : res.type === "Practice" ? "pill-lavender"
            : res.type === "Link" ? "pill-blue"
            : "badge-completed";

        var safeResourceUrl = sanitizeUrl(res.url);
        var card = document.createElement("article");
        card.className = "resource-card";
        card.innerHTML = [
            '<div class="resource-top">',
            '  <span class="subj-icon-box ' + style.tone + '">' + style.icon + '</span>',
            '  <span class="resource-type ' + typeTone + '">' + escapeHtml(res.type) + '</span>',
            '</div>',
            '<div>',
            '  <h3>' + escapeHtml(res.title) + '</h3>',
            '  <div class="resource-subject">' + escapeHtml(res.subject) + '</div>',
            '</div>',
            '<p>' + escapeHtml(res.description) + '</p>',
            '<div class="resource-actions">',
            '  <button type="button" class="btn-action cal-btn" onclick="askAiAboutResource(\'' + escapeAttr(res.id) + '\', \'explain\')">Explain</button>',
            '  <button type="button" class="btn-action toggle-btn" onclick="askAiAboutResource(\'' + escapeAttr(res.id) + '\', \'summarize\')">Summarise</button>',
            (safeResourceUrl ? '<a class="btn-action" href="' + escapeAttr(safeResourceUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Open Link ↗</a>' : ''),
            (res.custom ? '<button type="button" class="btn-action delete-btn" onclick="deleteResource(\'' + escapeAttr(res.id) + '\')">Delete</button>' : ''),
            '</div>'
        ].join("");
        grid.appendChild(card);
    });
}

function askAiAboutResource(id, mode) {
    var r = resources.find(function (item) { return item.id === id; });
    if (!r) return;
    showPage("chat");
    setChatMode(mode);
    var prompt = mode === "summarize"
        ? "Summarise the key exam points for: " + r.title + " (" + r.subject + "). " + r.description
        : "Explain the topic clearly with examples: " + r.title + " in " + r.subject;
    quickAskPrompt(prompt);
}

function openResourcePopup() {
    var popup = document.getElementById("resourcePopup");
    if (!popup) return;
    document.getElementById("resourceTitle").value = "";
    document.getElementById("resourceSubject").value = "";
    document.getElementById("resourceType").value = "Notes";
    document.getElementById("resourceDesc").value = "";
    document.getElementById("resourceUrl").value = "";
    popup.style.display = "flex";
}

function closeResourcePopup() {
    var popup = document.getElementById("resourcePopup");
    if (popup) popup.style.display = "none";
}

function addResource() {
    var title = (document.getElementById("resourceTitle").value || "").trim();
    var subject = (document.getElementById("resourceSubject").value || "").trim();
    var type = document.getElementById("resourceType").value || "Notes";
    var desc = (document.getElementById("resourceDesc").value || "").trim();
    var url = (document.getElementById("resourceUrl").value || "").trim();

    if (!title || !subject || !desc) {
        showToast("Please fill in title, subject, and summary.", "warning");
        return;
    }

    var cleanUrl = "";
    if (url) {
        cleanUrl = sanitizeUrl(url);
        if (!cleanUrl) {
            showToast("Resource URL must be a valid http:// or https:// link.", "warning");
            return;
        }
    }

    resources.unshift({
        id: "res_" + Date.now(),
        title: title,
        subject: subject,
        type: type,
        description: desc,
        url: cleanUrl,
        custom: true
    });

    saveResources();
    closeResourcePopup();
    displayResources();
    showToast("Study resource saved!", "success");
}

function deleteResource(id) {
    if (!confirm("Remove this study resource?")) return;
    resources = resources.filter(function (r) { return r.id !== id; });
    saveResources();
    displayResources();
    showToast("Resource removed.", "info");
}

/* --------------------------------------------------------------------------
   TIMETABLE LOGIC
   -------------------------------------------------------------------------- */
function getTodayName() {
    var dayIndex = new Date().getDay();
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var name = days[dayIndex];
    if (name === "Saturday" || name === "Sunday") return "Monday";
    return name;
}

function parseTimeToMinutes(timeStr) {
    var match = String(timeStr || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!match) return -1;
    var h = parseInt(match[1], 10);
    var m = parseInt(match[2], 10);
    var ampm = match[3].toUpperCase();
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return h * 60 + m;
}

function getSlotState(rangeStr) {
    var parts = String(rangeStr || "").split("-");
    if (parts.length < 2) return "next";
    var start = parseTimeToMinutes(parts[0]);
    var end = parseTimeToMinutes(parts[1]);
    var now = new Date();
    var currentMin = now.getHours() * 60 + now.getMinutes();

    if (end > 0 && currentMin >= end) return "done";
    if (start > 0 && end > 0 && currentMin >= start && currentMin < end) return "now";
    return "next";
}

function showDay(day) {
    setText("dayTitle", day);

    var list = document.getElementById("timetableList");
    if (!list) return;

    var dayButtons = document.querySelectorAll("#timetableDays .day-btn");
    dayButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.innerText.trim() === day);
    });

    var dayClasses = timetable[day] || [];
    setText("dayClassBadge", dayClasses.length + (dayClasses.length === 1 ? " lecture" : " lectures"));

    list.innerHTML = "";
    if (dayClasses.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="empty-icon">☀️</div><h3>No classes scheduled</h3><p>Enjoy your free day!</p></div>';
        return;
    }

    dayClasses.forEach(function (item) {
        var style = getSubjectStyle(item.subject);
        var div = document.createElement("div");
        div.className = "class-item";
        div.innerHTML = [
            '<div class="class-left">',
            '  <div class="class-time">' + escapeHtml(item.time) + '</div>',
            '  <div class="class-details">',
            '    <h3>' + style.icon + ' ' + escapeHtml(item.subject) + '</h3>',
            '    <p>📍 ' + escapeHtml(item.room) + '</p>',
            '  </div>',
            '</div>',
            '<button type="button" class="btn-action cal-btn" onclick="askAiExplainSubject(\'' + escapeAttr(item.subject) + '\')">Ask AI</button>'
        ].join("");
        list.appendChild(div);
    });
}

function setTimetableView(mode) {
    var dayView = document.getElementById("timetableDayView");
    var weekView = document.getElementById("timetableWeekView");
    var dayBtn = document.getElementById("ttDayViewBtn");
    var weekBtn = document.getElementById("ttWeekViewBtn");

    if (mode === "week") {
        dayView.classList.add("hidden");
        weekView.classList.remove("hidden");
        dayBtn.classList.remove("active");
        weekBtn.classList.add("active");
        renderWeeklyGrid();
    } else {
        weekView.classList.add("hidden");
        dayView.classList.remove("hidden");
        weekBtn.classList.remove("active");
        dayBtn.classList.add("active");
    }
}

function renderWeeklyGrid() {
    var container = document.getElementById("timetableWeekView");
    if (!container) return;

    var todayName = getTodayName();
    var days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    container.innerHTML = "";

    days.forEach(function (day) {
        var col = document.createElement("div");
        col.className = "week-col" + (day === todayName ? " is-today" : "");
        var slots = timetable[day] || [];

        var slotsHtml = slots.map(function (s) {
            return [
                '<div class="week-slot">',
                '  <strong>' + escapeHtml(s.subject) + '</strong>',
                '  <span>' + escapeHtml(s.time.replace(":00 ", " ")) + '</span>',
                '  <small>📍 ' + escapeHtml(s.room) + '</small>',
                '</div>'
            ].join("");
        }).join("");

        col.innerHTML = [
            '<div class="week-col-head">',
            '  <h3>' + day + '</h3>',
            (day === todayName ? '<span class="subtle-badge">Today</span>' : '<span class="muted-small">' + slots.length + '</span>'),
            '</div>',
            slotsHtml
        ].join("");
        container.appendChild(col);
    });
}

function renderDashboardTimetable(day) {
    currentDashboardDay = day;
    var shortDay = day.slice(0, 3);
    var btns = document.querySelectorAll("#dashDayTabs .mini-day-btn");
    btns.forEach(function (b) {
        b.classList.toggle("active", b.innerText.trim() === shortDay);
    });

    var list = document.getElementById("dashWeeklyList");
    if (!list) return;

    var classes = timetable[day] || [];
    list.innerHTML = "";

    classes.forEach(function (c) {
        var row = document.createElement("div");
        row.className = "dash-class-row";
        row.innerHTML = [
            '<div class="dash-class-info">',
            '  <strong>' + escapeHtml(c.subject) + '</strong>',
            '  <small>📍 ' + escapeHtml(c.room) + '</small>',
            '</div>',
            '<span class="dash-class-time">' + escapeHtml(c.time.split("-")[0].trim()) + '</span>'
        ].join("");
        list.appendChild(row);
    });
}

/* --------------------------------------------------------------------------
   DASHBOARD ANALYTICS & WIDGETS (100% REAL DATA)
   -------------------------------------------------------------------------- */
function getUniqueSubjectsList() {
    var map = {};

    Object.keys(timetable).forEach(function (day) {
        timetable[day].forEach(function (cls) {
            var base = getBaseSubjectName(cls.subject);
            if (!map[base]) {
                map[base] = { name: base, lectures: 0, totalAsgn: 0, completedAsgn: 0, pendingAsgn: 0 };
            }
            map[base].lectures += 1;
        });
    });

    assignments.forEach(function (a) {
        var base = getBaseSubjectName(a.subject);
        if (!map[base]) {
            map[base] = { name: base, lectures: 0, totalAsgn: 0, completedAsgn: 0, pendingAsgn: 0 };
        }
        map[base].totalAsgn += 1;
        if (a.completed) map[base].completedAsgn += 1;
        else map[base].pendingAsgn += 1;
    });

    return Object.keys(map).map(function (k) { return map[k]; });
}

function updateDashboard() {
    applyProfileUI();

    var total = assignments.length;
    var pending = assignments.filter(function (a) { return !a.completed; });
    var completed = assignments.filter(function (a) { return a.completed; });
    var overdue = pending.filter(function (a) { return getDueStatus(a.date, false).isOverdue; });
    var completionPct = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    var subjects = getUniqueSubjectsList();
    var todayName = getTodayName();
    var todayClasses = timetable[todayName] || [];

    // Hero pills
    setText("heroSubjectPill", subjects.length + (subjects.length === 1 ? " subject" : " subjects"));
    setText("heroDuePill", pending.length + (pending.length === 1 ? " assignment due" : " assignments due"));
    setText("heroNoticePill", notices.length + (notices.length === 1 ? " notice" : " notices"));

    // 4 KPI Cards
    setText("totalAssignmentCount", total);
    setText("totalAssignmentSub", "Across " + subjects.length + " subjects");

    setText("assignmentCount", pending.length);
    setText("pendingAssignmentSub", overdue.length > 0 ? (overdue.length + " overdue • Check now") : (pending.length === 0 ? "All caught up!" : "Upcoming deadlines"));

    setText("completedAssignmentCardCount", completed.length);
    setText("completedAssignmentSub", completionPct + "% completion rate");

    setText("noticeCount", notices.length);
    setText("noticeCardSub", notices.length > 0 ? ("Latest: " + (notices[0].category || "General")) : "No notices yet");

    // Today date badge & rail subtitle
    var dateBadge = document.getElementById("todayDateBadge");
    if (dateBadge) {
        dateBadge.innerText = new Date().toLocaleDateString("en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short"
        });
    }

    var railLabel = document.getElementById("railDayLabel");
    if (railLabel) {
        railLabel.innerHTML = escapeHtml(todayName) + ' &bull; <span id="classCount">' + todayClasses.length + '</span> classes';
    }

    // Widgets
    renderSubjectsStrip(subjects);
    renderAssignmentDonut(completed.length, pending.length - overdue.length, overdue.length, total);
    renderDashboardNotices();
    renderDashboardTimetable(currentDashboardDay || todayName);
    renderUpcomingDeadlines(pending);
    renderRailTimetable(todayClasses);
    renderProgressWidget(completed.length, total, completionPct, subjects);
    updateAssignmentCounts();
    updateNotifications();
}

function renderSubjectsStrip(subjects) {
    var strip = document.getElementById("subjectsStrip");
    if (!strip) return;
    strip.innerHTML = "";

    subjects.slice(0, 6).forEach(function (s) {
        var style = getSubjectStyle(s.name);
        var card = document.createElement("div");
        card.className = "subject-card";
        card.onclick = function () { askAiExplainSubject(s.name); };
        card.innerHTML = [
            '<div class="subject-card-top">',
            '  <span class="subj-icon-box ' + style.tone + '">' + style.icon + '</span>',
            '  <h4>' + escapeHtml(s.name) + '</h4>',
            '</div>',
            '<div class="subject-card-meta">',
            '  <span>' + s.lectures + ' cls/wk</span>',
            '  <span class="subj-pill ' + (s.pendingAsgn > 0 ? 'pill-yellow' : 'badge-completed') + '">' + (s.pendingAsgn > 0 ? s.pendingAsgn + ' due' : 'Clear') + '</span>',
            '</div>'
        ].join("");
        strip.appendChild(card);
    });
}

function askAiExplainSubject(subjectName) {
    showPage("chat");
    setChatMode("explain");
    quickAskPrompt("Give me a quick overview and key exam topics for " + subjectName);
}

function renderAssignmentDonut(completedCount, upcomingCount, overdueCount, total) {
    var wrap = document.getElementById("assignmentDonutWrap");
    var legend = document.getElementById("assignmentDonutLegend");
    if (!wrap || !legend) return;

    var r = 46;
    var circumference = 2 * Math.PI * r;
    var safeTotal = total || 1;

    var segments = [
        { count: completedCount, color: "#0ea371", label: "Completed" },
        { count: upcomingCount, color: "#f59e0b", label: "Pending" },
        { count: overdueCount, color: "#dc4c64", label: "Overdue" }
    ];

    var offset = 0;
    var circles = '<circle cx="59" cy="59" r="' + r + '" fill="none" stroke="#edf2f8" stroke-width="13" />';
    if (total > 0) {
        segments.forEach(function (seg) {
            if (seg.count <= 0) return;
            var dash = (seg.count / safeTotal) * circumference;
            circles += '<circle cx="59" cy="59" r="' + r + '" fill="none" stroke="' + seg.color + '" stroke-width="13" stroke-dasharray="' + dash.toFixed(2) + ' ' + circumference.toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" stroke-linecap="round" />';
            offset += dash;
        });
    }

    wrap.innerHTML = '<svg viewBox="0 0 118 118">' + circles + '</svg>' +
        '<div class="donut-center"><strong>' + total + '</strong><span>Total</span></div>';

    legend.innerHTML = segments.map(function (seg) {
        return [
            '<div class="legend-row">',
            '  <span class="legend-left"><span class="legend-dot" style="background:' + seg.color + ';"></span>' + seg.label + '</span>',
            '  <strong>' + seg.count + '</strong>',
            '</div>'
        ].join("");
    }).join("");
}

function renderDashboardNotices() {
    var container = document.getElementById("dashboardNoticesList");
    if (!container) return;
    container.innerHTML = "";

    if (notices.length === 0) {
        container.innerHTML = '<p class="muted-small">No college notices posted yet.</p>';
        return;
    }

    var tones = ["tone-blue", "tone-lavender", "tone-mint"];
    notices.slice(0, 3).forEach(function (n, idx) {
        var dateParts = String(n.date || "Today").split(" ");
        var dayNum = dateParts[0] || "•";
        var monthShort = (dateParts[1] || "NEW").slice(0, 3);

        var el = document.createElement("div");
        el.className = "compact-notice-item";
        el.onclick = function () { showPage("notices"); };
        el.innerHTML = [
            '<div class="date-tile ' + tones[idx % tones.length] + '">',
            '  <span>' + escapeHtml(monthShort) + '</span>',
            '  <strong>' + escapeHtml(dayNum) + '</strong>',
            '</div>',
            '<div class="compact-notice-body">',
            '  <strong>' + escapeHtml(n.title) + '</strong>',
            '  <small>' + escapeHtml(n.category || "General") + ' • ' + escapeHtml(n.date) + '</small>',
            '</div>'
        ].join("");
        container.appendChild(el);
    });
}

function renderUpcomingDeadlines(pending) {
    var updatesList = document.getElementById("updatesList");
    if (!updatesList) return;
    updatesList.innerHTML = "";

    var sorted = pending.slice().sort(function (a, b) {
        return (a.date || "").localeCompare(b.date || "");
    });

    if (sorted.length === 0) {
        updatesList.innerHTML = '<div class="update"><b>🎉 All caught up!</b><p>You have no pending assignment deadlines right now.</p></div>';
        return;
    }

    sorted.slice(0, 4).forEach(function (a) {
        var status = getDueStatus(a.date, a.completed);
        var item = document.createElement("div");
        item.className = "update";
        item.onclick = function () { showPage("assignments"); };
        item.innerHTML = [
            '<div class="update-top">',
            '  <b>' + escapeHtml(a.name) + '</b>',
            '  <span class="due-badge ' + status.className + '">' + escapeHtml(status.text) + '</span>',
            '</div>',
            '<p>' + escapeHtml(a.subject) + '</p>',
            '<small>Due: ' + escapeHtml(formatDisplayDate(a.date)) + '</small>'
        ].join("");
        updatesList.appendChild(item);
    });
}

function renderRailTimetable(todayClasses) {
    var container = document.getElementById("railTimetableList");
    if (!container) return;
    container.innerHTML = "";

    if (todayClasses.length === 0) {
        container.innerHTML = '<p class="muted-small">No lectures scheduled today.</p>';
        return;
    }

    todayClasses.forEach(function (cls) {
        var state = getSlotState(cls.time);
        var pillLabel = state === "done" ? "Done" : state === "now" ? "Now" : "Upcoming";
        var row = document.createElement("div");
        row.className = "timeline-row" + (state === "now" ? " is-now" : state === "done" ? " is-done" : "");
        row.innerHTML = [
            '<div class="tl-time">' + escapeHtml(cls.time.split("-")[0].trim()) + '</div>',
            '<div class="tl-info">',
            '  <strong>' + escapeHtml(cls.subject) + '</strong>',
            '  <small>' + escapeHtml(cls.room) + '</small>',
            '</div>',
            '<span class="tl-pill ' + state + '">' + pillLabel + '</span>'
        ].join("");
        container.appendChild(row);
    });
}

function renderProgressWidget(completedCount, total, pct, subjects) {
    var ringWrap = document.getElementById("progressRingWrap");
    if (ringWrap) {
        var r = 28;
        var circ = 2 * Math.PI * r;
        var dash = (pct / 100) * circ;
        ringWrap.innerHTML = [
            '<svg viewBox="0 0 72 72">',
            '  <circle cx="36" cy="36" r="' + r + '" fill="none" stroke="#e9eff8" stroke-width="7" />',
            '  <circle cx="36" cy="36" r="' + r + '" fill="none" stroke="#2563eb" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(2) + ' ' + circ.toFixed(2) + '" />',
            '</svg>',
            '<span class="progress-ring-label">' + pct + '%</span>'
        ].join("");
    }

    setText("progressSummaryText", completedCount + " / " + total + " completed");
    setText("progressSubHint", pct === 100 && total > 0 ? "Amazing work!" : (total - completedCount) + " left to submit");

    var barList = document.getElementById("subjectProgressList");
    if (!barList) return;
    barList.innerHTML = "";

    var withAsgns = subjects.filter(function (s) { return s.totalAsgn > 0; });
    if (withAsgns.length === 0) {
        barList.innerHTML = '<p class="muted-small">Add assignments to track progress by subject.</p>';
        return;
    }

    withAsgns.slice(0, 4).forEach(function (s) {
        var style = getSubjectStyle(s.name);
        var spPct = Math.round((s.completedAsgn / s.totalAsgn) * 100);
        var row = document.createElement("div");
        row.className = "sp-row";
        row.innerHTML = [
            '<div class="sp-label">',
            '  <span>' + escapeHtml(s.name) + '</span>',
            '  <span>' + s.completedAsgn + '/' + s.totalAsgn + '</span>',
            '</div>',
            '<div class="sp-track"><div class="sp-fill" style="width:' + spPct + '%; background:' + style.bar + ';"></div></div>'
        ].join("");
        barList.appendChild(row);
    });
}

/* --------------------------------------------------------------------------
   GLOBAL SEARCH & NOTIFICATIONS
   -------------------------------------------------------------------------- */
function initGlobalSearch() {
    var input = document.getElementById("globalSearchInput");
    var dropdown = document.getElementById("globalSearchResults");
    if (!input || !dropdown) return;

    input.addEventListener("input", function () {
        var q = input.value.toLowerCase().trim();
        if (!q) {
            dropdown.classList.add("hidden");
            return;
        }

        var results = [];

        assignments.forEach(function (a) {
            if ((a.name || "").toLowerCase().includes(q) || (a.subject || "").toLowerCase().includes(q)) {
                results.push({ title: a.name, sub: a.subject + " • Due " + formatDisplayDate(a.date), type: "Assignment", page: "assignments" });
            }
        });

        notices.forEach(function (n) {
            if ((n.title || "").toLowerCase().includes(q) || (n.content || "").toLowerCase().includes(q)) {
                results.push({ title: n.title, sub: n.category + " • " + n.date, type: "Notice", page: "notices" });
            }
        });

        resources.forEach(function (r) {
            if ((r.title || "").toLowerCase().includes(q) || (r.subject || "").toLowerCase().includes(q)) {
                results.push({ title: r.title, sub: r.subject + " • " + r.type, type: "Resource", page: "resources" });
            }
        });

        Object.keys(timetable).forEach(function (day) {
            timetable[day].forEach(function (cls) {
                if (cls.subject.toLowerCase().includes(q) || cls.room.toLowerCase().includes(q)) {
                    results.push({ title: cls.subject, sub: day + " • " + cls.time + " (" + cls.room + ")", type: "Class", page: "timetable" });
                }
            });
        });

        if (results.length === 0) {
            dropdown.innerHTML = '<div class="gs-empty">No matches found for "' + escapeHtml(q) + '".</div>';
        } else {
            dropdown.innerHTML = results.slice(0, 7).map(function (item) {
                return [
                    '<button type="button" class="gs-item" onclick="showPage(\'' + item.page + '\')">',
                    '  <span><strong class="gs-title">' + escapeHtml(item.title) + '</strong><span class="gs-sub">' + escapeHtml(item.sub) + '</span></span>',
                    '  <span class="gs-type">' + item.type + '</span>',
                    '</button>'
                ].join("");
            }).join("");
        }

        dropdown.classList.remove("hidden");
    });

    input.addEventListener("focus", function () {
        if (input.value.trim()) {
            dropdown.classList.remove("hidden");
        }
    });
}

function updateNotifications() {
    var pending = assignments.filter(function (a) { return !a.completed; });
    var count = pending.length + (notices.length > 0 ? 1 : 0);

    var badge = document.getElementById("notifBadge");
    if (badge) {
        badge.innerText = count > 9 ? "9+" : count;
        badge.classList.toggle("empty", count === 0);
    }

    var list = document.getElementById("notifList");
    if (!list) return;
    list.innerHTML = "";

    var items = [];
    pending.slice(0, 4).forEach(function (a) {
        var st = getDueStatus(a.date, false);
        items.push({
            title: a.name,
            sub: a.subject + " • " + st.text,
            page: "assignments"
        });
    });

    notices.slice(0, 2).forEach(function (n) {
        items.push({
            title: "📢 " + n.title,
            sub: n.category + " • " + n.date,
            page: "notices"
        });
    });

    if (items.length === 0) {
        list.innerHTML = '<div class="gs-empty">All caught up! No new alerts.</div>';
        return;
    }

    items.forEach(function (it) {
        var div = document.createElement("div");
        div.className = "notif-item";
        div.onclick = function () { showPage(it.page); toggleNotifDropdown(false); };
        div.innerHTML = "<strong>" + escapeHtml(it.title) + "</strong><small>" + escapeHtml(it.sub) + "</small>";
        list.appendChild(div);
    });
}

function toggleNotifDropdown(eventOrForce) {
    var dropdown = document.getElementById("notifDropdown");
    if (!dropdown) return;
    if (eventOrForce === false) {
        dropdown.classList.add("hidden");
        return;
    }
    if (eventOrForce && typeof eventOrForce.stopPropagation === "function") {
        eventOrForce.stopPropagation();
    }
    dropdown.classList.toggle("hidden");
}

/* --------------------------------------------------------------------------
   GEMINI AI & CHAT ASSISTANT (PRESERVED & ENHANCED)
   -------------------------------------------------------------------------- */
var GEMINI_STORAGE_KEY = "campusai_gemini_api_key";
var GEMINI_MODEL_KEY = "campusai_gemini_model";

function getGeminiApiKey() {
    return localStorage.getItem(GEMINI_STORAGE_KEY) || "";
}

function getGeminiModel() {
    return localStorage.getItem(GEMINI_MODEL_KEY) || "gemini-2.0-flash";
}

function updateAiStatusIndicator() {
    var key = getGeminiApiKey();
    var hasKey = Boolean(key && key.trim().length > 10);
    var model = getGeminiModel();

    var sideDot = document.getElementById("sidebarStatusDot");
    var sideText = document.getElementById("sidebarStatusText");
    if (sideDot && sideText) {
        sideDot.className = hasKey ? "status-dot online" : "status-dot";
        sideText.innerText = hasKey ? "Gemini AI Active" : "Campus Mode";
    }

    var chatPill = document.getElementById("chatStatusPill");
    var chatLabel = document.getElementById("chatStatusLabel");
    if (chatPill && chatLabel) {
        chatPill.className = hasKey ? "ai-status-pill online" : "ai-status-pill offline";
        chatLabel.innerText = hasKey ? (model + " Connected") : "Smart Campus Mode";
    }

    var setBadge = document.getElementById("settingsAiBadge");
    var setText = document.getElementById("settingsAiBadgeText");
    if (setBadge && setText) {
        setBadge.className = hasKey ? "ai-status-pill online" : "ai-status-pill offline";
        setText.innerText = hasKey ? "Connected" : "Offline Mode";
    }
}

function updateChatContextSummary() {
    var container = document.getElementById("chatContextSummary");
    if (!container) return;
    var pendingCount = assignments.filter(function (a) { return !a.completed; }).length;
    var todayCount = (timetable[getTodayName()] || []).length;
    container.innerHTML = [
        '<span class="summary-pill pill-yellow">' + pendingCount + ' due</span>',
        '<span class="summary-pill pill-blue">' + todayCount + ' classes</span>',
        '<span class="summary-pill pill-lavender">' + notices.length + ' notices</span>'
    ].join("");
}

var CHAT_MODES = {
    general: {
        banner: "",
        placeholder: "Ask CampusAI anything (Enter to send, Shift+Enter for new line)...",
        prefix: ""
    },
    explain: {
        banner: "💡 Explain a Topic mode — Enter any concept and CampusAI will explain it simply with examples.",
        placeholder: "e.g. Explain Normalization in DBMS with examples...",
        prefix: "Explain this topic clearly for a college student with simple examples and key takeaways: "
    },
    summarize: {
        banner: "📝 Summarise Notes mode — Paste lecture notes or a topic for concise bullet-point revision notes.",
        placeholder: "Paste your notes or topic here to summarise...",
        prefix: "Summarise the following notes into crisp, exam-ready bullet points: "
    },
    question: {
        banner: "❓ Ask a Question mode — Ask any academic doubt or campus-related question.",
        placeholder: "Type your study doubt or campus question...",
        prefix: "Answer this student question accurately and concisely: "
    }
};

function setChatMode(mode) {
    currentChatMode = CHAT_MODES[mode] ? mode : "general";
    var tabs = document.querySelectorAll("#chatModeBar .mode-tab");
    tabs.forEach(function (t) {
        t.classList.toggle("active", t.getAttribute("data-mode") === currentChatMode);
    });

    var banner = document.getElementById("chatModeBanner");
    var input = document.getElementById("userInput");
    var cfg = CHAT_MODES[currentChatMode];

    if (banner) {
        if (cfg.banner) {
            banner.innerText = cfg.banner;
            banner.classList.remove("hidden");
        } else {
            banner.classList.add("hidden");
        }
    }
    if (input) {
        input.placeholder = cfg.placeholder;
    }
}

function launchAiMode(mode) {
    showPage("chat");
    setChatMode(mode);
    setTimeout(function () {
        var input = document.getElementById("userInput");
        if (input) input.focus();
    }, 100);
}

function prefillChatInput(text) {
    var input = document.getElementById("userInput");
    if (!input) return;
    input.value = text;
    input.focus();
}

function askFromQuickInput(inputId) {
    var el = document.getElementById(inputId);
    if (!el) return;
    var text = el.value.trim();
    if (!text) return;
    el.value = "";
    showPage("chat");
    quickAskPrompt(text);
}

function quickAskPrompt(text) {
    showPage("chat");
    var input = document.getElementById("userInput");
    if (input) {
        input.value = text;
        sendMessage();
    }
}

function openAiSettings() {
    var popup = document.getElementById("aiSettingsPopup");
    if (!popup) return;

    var keyInput = document.getElementById("geminiApiKey");
    var modelSelect = document.getElementById("geminiModelSelect");
    var statusMsg = document.getElementById("apiTestStatus");

    if (keyInput) keyInput.value = getGeminiApiKey();
    if (modelSelect) modelSelect.value = getGeminiModel();
    if (statusMsg) {
        statusMsg.innerText = "";
        statusMsg.className = "api-status-msg";
    }

    popup.style.display = "flex";
}

function closeAiSettings() {
    var popup = document.getElementById("aiSettingsPopup");
    if (popup) popup.style.display = "none";
}

function toggleApiKeyVisibility() {
    toggleInputVisibility("geminiApiKey");
}

function toggleInputVisibility(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.type = el.type === "password" ? "text" : "password";
}

async function verifyAndPersistGeminiKey(key, model, statusEl, shouldCloseModal) {
    key = String(key || "").trim();
    model = model || "gemini-2.0-flash";

    if (!key) {
        if (statusEl) {
            statusEl.className = "api-status-msg error";
            statusEl.innerText = "Please enter an API key or click Remove Key to stay in Campus Mode.";
        }
        return;
    }

    if (statusEl) {
        statusEl.className = "api-status-msg info";
        statusEl.innerText = "Testing connection with Google Gemini...";
    }

    try {
        var testUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
        var response = await fetch(testUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": key
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Reply with OK if you can read this." }] }]
            })
        });
        var data = await response.json();

        if (!response.ok || data.error) {
            var errMsg = (data.error && data.error.message) ? data.error.message : ("HTTP Error " + response.status);
            if (statusEl) {
                statusEl.className = "api-status-msg error";
                statusEl.innerText = "Connection failed: " + errMsg;
            }
            showToast("Failed to verify API key.", "error");
            return;
        }

        localStorage.setItem(GEMINI_STORAGE_KEY, key);
        localStorage.setItem(GEMINI_MODEL_KEY, model);

        if (statusEl) {
            statusEl.className = "api-status-msg success";
            statusEl.innerText = "✅ Connected to Google Gemini (" + model + ")!";
        }
        updateAiStatusIndicator();
        populateSettingsPage();
        showToast("Gemini AI API Connected!", "success");

        if (shouldCloseModal) {
            setTimeout(closeAiSettings, 1000);
        }
    } catch (err) {
        if (statusEl) {
            statusEl.className = "api-status-msg error";
            statusEl.innerText = "Network error: " + err.message;
        }
        showToast("Network error while testing Gemini API.", "error");
    }
}

function saveAndTestApiKey() {
    var key = document.getElementById("geminiApiKey").value;
    var model = document.getElementById("geminiModelSelect").value;
    var statusMsg = document.getElementById("apiTestStatus");
    verifyAndPersistGeminiKey(key, model, statusMsg, true);
}

function saveAndTestApiKeyFromSettings() {
    var key = document.getElementById("settingsGeminiKey").value;
    var model = document.getElementById("settingsGeminiModel").value;
    var statusMsg = document.getElementById("settingsApiStatus");
    verifyAndPersistGeminiKey(key, model, statusMsg, false);
}

function clearApiKey() {
    localStorage.removeItem(GEMINI_STORAGE_KEY);
    var mKey = document.getElementById("geminiApiKey");
    var sKey = document.getElementById("settingsGeminiKey");
    if (mKey) mKey.value = "";
    if (sKey) sKey.value = "";

    var statusMsg = document.getElementById("apiTestStatus");
    if (statusMsg) {
        statusMsg.className = "api-status-msg info";
        statusMsg.innerText = "API key removed. Running in Smart Campus Mode.";
    }
    var setMsg = document.getElementById("settingsApiStatus");
    if (setMsg) {
        setMsg.className = "api-status-msg info";
        setMsg.innerText = "API key removed. Running in Smart Campus Mode.";
    }

    updateAiStatusIndicator();
    showToast("API key removed.", "info");
}

function buildCampusContext() {
    var todayStr = new Date().toDateString();
    var todayName = getTodayName();

    var pendingList = assignments
        .filter(function (a) { return !a.completed; })
        .map(function (a) {
            return "- " + a.name + " (" + a.subject + "), Due: " + a.date + ", Details: " + (a.description || "N/A");
        }).join("\n");

    var completedList = assignments
        .filter(function (a) { return a.completed; })
        .map(function (a) { return "- " + a.name + " (" + a.subject + ")"; })
        .join("\n");

    var noticeList = notices.map(function (n) {
        return "- [" + (n.category || "General") + "] " + n.title + ": " + n.content + " (Posted: " + n.date + ")";
    }).join("\n");

    var todayClasses = (timetable[todayName] || []).map(function (c) {
        return "- " + c.time + ": " + c.subject + " (" + c.room + ")";
    }).join("\n");

    return [
        "CAMPUS LIVE INFORMATION:",
        "Student Name: " + (studentProfile.name || "Student"),
        "Course: " + (studentProfile.course || "Student"),
        "Today's Date: " + todayStr + " (" + todayName + ")",
        "",
        "TODAY'S CLASSES (" + todayName + "):",
        todayClasses || "No classes scheduled.",
        "",
        "PENDING ASSIGNMENTS:",
        pendingList || "No pending assignments.",
        "",
        "COMPLETED ASSIGNMENTS:",
        completedList || "None yet.",
        "",
        "LATEST COLLEGE NOTICES:",
        noticeList || "No notices posted."
    ].join("\n");
}

async function sendMessage() {
    var input = document.getElementById("userInput");
    var sendBtn = document.getElementById("sendBtn");
    if (!input || isAiRequestInFlight) return;

    var rawText = input.value.trim();
    if (!rawText) return;

    isAiRequestInFlight = true;
    if (sendBtn) sendBtn.disabled = true;

    appendMessage(rawText, "user");
    input.value = "";
    input.style.height = "auto";

    var thinkingDiv = appendThinkingMessage();
    var modePrefix = (CHAT_MODES[currentChatMode] && CHAT_MODES[currentChatMode].prefix) || "";
    var promptForAi = modePrefix ? (modePrefix + rawText) : rawText;

    var apiKey = getGeminiApiKey();
    var model = getGeminiModel();

    if (apiKey) {
        try {
            var url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
            var systemPrompt = [
                "You are CampusAI, a friendly, encouraging, and accurate EdTech student assistant.",
                "Answer using the live campus data provided below when relevant, and give clear educational explanations for study questions.",
                "Format answers cleanly with short paragraphs and bullet points.",
                "",
                buildCampusContext()
            ].join("\n");

            var response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                body: JSON.stringify({
                    contents: [{
                        role: "user",
                        parts: [{ text: systemPrompt + "\n\nSTUDENT REQUEST: " + promptForAi }]
                    }],
                    generationConfig: {
                        temperature: 0.6,
                        maxOutputTokens: 700
                    }
                })
            });

            var data = await response.json();

            if (!response.ok || data.error) {
                var errDesc = (data.error && data.error.message) ? data.error.message : "API request failed";
                removeMessage(thinkingDiv);
                appendMessage("⚠️ **Gemini API Notice:** " + errDesc + "\n\n*Falling back to Smart Campus Mode:*", "bot");
                appendMessage(getSmartAnswer(rawText, currentChatMode), "bot");
                return;
            }

            var aiResponse = "";
            if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
                aiResponse = data.candidates[0].content.parts.map(function (p) { return p.text; }).join("\n");
            }

            removeMessage(thinkingDiv);
            appendMessage(aiResponse || "I didn't receive a response. Please try rephrasing.", "bot");
        } catch (err) {
            removeMessage(thinkingDiv);
            appendMessage("⚠️ *Network error connecting to Gemini API. Showing Smart Campus answer instead:*", "bot");
            appendMessage(getSmartAnswer(rawText, currentChatMode), "bot");
        } finally {
            isAiRequestInFlight = false;
            if (sendBtn) sendBtn.disabled = false;
        }
    } else {
        setTimeout(function () {
            removeMessage(thinkingDiv);
            appendMessage(getSmartAnswer(rawText, currentChatMode), "bot");
            isAiRequestInFlight = false;
            if (sendBtn) sendBtn.disabled = false;
        }, 380);
    }
}

function getSmartAnswer(message, mode) {
    var lower = String(message || "").toLowerCase();
    var firstName = getFirstName(studentProfile.name);

    if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey") || lower.includes("kaise")) {
        return "Hello " + firstName + "! 👋 Welcome to CampusAI. I can help check your assignments, deadlines, timetable, college notices, and explain key CSE concepts. What would you like to work on?";
    }

    if (lower.includes("assignment") || lower.includes("homework") || lower.includes("task") || lower.includes("due")) {
        var pending = assignments.filter(function (a) { return !a.completed; });
        if (pending.length === 0) {
            return "🎉 Fantastic news, " + firstName + "! You have **no pending assignments** right now. All caught up!";
        }
        var list = pending.map(function (a) {
            var st = getDueStatus(a.date, false);
            return "• **" + a.name + "** (" + a.subject + ") — Due " + formatDisplayDate(a.date) + " *" + st.text + "*";
        }).join("\n");
        return "Here are your currently pending assignments:\n\n" + list + "\n\nOpen **My Assignments** to mark tasks done, edit them, or sync to Google Calendar!";
    }

    if (lower.includes("timetable") || lower.includes("class") || lower.includes("lecture") || lower.includes("schedule")) {
        var todayName = getTodayName();
        var todayClasses = timetable[todayName] || [];
        var classStr = todayClasses.map(function (c) {
            return "• **" + c.time + "**: " + c.subject + " (" + c.room + ")";
        }).join("\n");
        return "Here is your schedule for **" + todayName + "**:\n\n" + classStr + "\n\nVisit the **Timetable** page for the full weekly grid.";
    }

    if (lower.includes("notice") || lower.includes("announcement") || lower.includes("update") || lower.includes("news")) {
        var noticeStr = notices.map(function (n) {
            return "• **" + n.title + "** (" + (n.category || "General") + " • " + n.date + ")\n  " + n.content;
        }).join("\n\n");
        return "Here are the latest college notices:\n\n" + noticeStr;
    }

    if (lower.includes("normaliz") || lower.includes("dbms")) {
        return "**DBMS Normalization — Quick Guide**\n• **1NF:** Atomic (indivisible) values in every cell; no repeating groups.\n• **2NF:** In 1NF + no partial dependency on a composite primary key.\n• **3NF:** In 2NF + no transitive dependency between non-key attributes.\n• **BCNF:** Every determinant must be a candidate key.\n\n*Tip:* Connect a Gemini API key in **Settings** for custom SQL queries and deeper examples!";
    }

    if (lower.includes("osi") || lower.includes("tcp") || lower.includes("udp") || lower.includes("network")) {
        return "**Computer Networks — Quick Summary**\n• **OSI 7 Layers:** Physical → Data Link → Network → Transport → Session → Presentation → Application.\n• **TCP vs UDP:** TCP is connection-oriented & reliable (HTTP, SSH); UDP is faster & connectionless (streaming, DNS).\n• **Devices:** Hub (Physical), Switch (Data Link), Router (Network).";
    }

    if (lower.includes("stack") || lower.includes("queue") || lower.includes("data structure") || lower.includes("complexity") || lower.includes("big-o")) {
        return "**Data Structures Essentials**\n• **Stack (LIFO):** Push/Pop at top — used for recursion, undo/redo, and expression evaluation (`O(1)`).\n• **Queue (FIFO):** Enqueue at rear, dequeue at front — used for scheduling & BFS (`O(1)`).\n• **Common Complexities:** Array access `O(1)`, Binary Search `O(log n)`, Merge Sort `O(n log n)`.";
    }

    if (lower.includes("quiz")) {
        return "**Quick Practice Quiz (3 Questions)**\n1. Which normal form removes transitive dependencies?\n2. What is the time complexity of inserting at the head of a linked list?\n3. Which OSI layer is responsible for logical IP routing?\n\nReply with your answers or connect your Gemini API key for interactive grading!";
    }

    if (lower.includes("exam") || lower.includes("test") || lower.includes("midsem")) {
        return "📝 **Examination Notice:** Mid-semester internal examinations start from **15th October**. Check the **College Notices** page for complete details.";
    }

    if (lower.includes("hackathon") || lower.includes("event")) {
        return "🚀 **Hackathon Alert:** Registrations are open for the Annual Campus AI & Web Hackathon (teams of 2–4). View full details in **College Notices**.";
    }

    if (mode === "summarize") {
        var snippet = message.length > 140 ? message.slice(0, 140) + "..." : message;
        return "**Quick Summary Note:**\n• Topic: " + snippet + "\n• For AI-powered full text summarization of custom lecture notes, connect your free **Google Gemini API key** inside **Settings**!";
    }

    return "I can instantly help you with:\n• Pending assignments & due dates\n• Today's classes & room numbers\n• Latest college notices & hackathons\n• Study summaries for **DBMS**, **Data Structures**, and **Computer Networks**\n\n*(💡 Tip: Click **Configure API** to connect your optional Google Gemini API key for unlimited explanations and note summaries!)*";
}

function appendMessage(text, type) {
    var chatBox = document.getElementById("chatMessages");
    if (!chatBox) return null;

    var mascot = getMascotConfig(selectedMascot);
    var div = document.createElement("div");
    div.className = "message " + type;

    var author = type === "bot" ? "CampusAI" : "You";
    var avatarHtml = type === "bot"
        ? '<img src="' + escapeAttr(mascot.src) + '" alt="CampusAI – ' + escapeAttr(mascot.label) + '" class="js-mascot-img" onerror="this.style.display=\'none\'">'
        : escapeHtml(getInitials(studentProfile.name));

    div.innerHTML = [
        '<div class="msg-avatar">' + avatarHtml + '</div>',
        '<div class="msg-bubble"><b>' + author + '</b>' + formatChatMessage(text) + '</div>'
    ].join("");

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}

function appendThinkingMessage() {
    var chatBox = document.getElementById("chatMessages");
    if (!chatBox) return null;

    var mascot = getMascotConfig(selectedMascot);
    var div = document.createElement("div");
    div.className = "message bot thinking-msg";
    div.innerHTML = [
        '<div class="msg-avatar"><img src="' + escapeAttr(mascot.src) + '" alt="CampusAI – ' + escapeAttr(mascot.label) + '" class="js-mascot-img" onerror="this.style.display=\'none\'"></div>',
        '<div class="msg-bubble"><b>CampusAI</b><div class="thinking-dots"><span></span><span></span><span></span></div></div>'
    ].join("");
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}

function removeMessage(element) {
    if (element && element.parentNode) element.parentNode.removeChild(element);
}

function clearChat() {
    var chatBox = document.getElementById("chatMessages");
    if (!chatBox) return;
    var mascot = getMascotConfig(selectedMascot);
    chatBox.innerHTML = [
        '<div class="message bot">',
        '  <div class="msg-avatar"><img src="' + escapeAttr(mascot.src) + '" alt="CampusAI – ' + escapeAttr(mascot.label) + '" class="js-mascot-img" onerror="this.style.display=\'none\'"></div>',
        '  <div class="msg-bubble"><b>CampusAI</b><p>Hello ' + escapeHtml(getFirstName(studentProfile.name)) + '! 👋 Chat history cleared. How can I help you study today?</p></div>',
        '</div>'
    ].join("");
    showToast("Chat cleared.", "info");
}

function checkEnter(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function formatChatMessage(text) {
    if (!text) return "";
    var lines = String(text).split("\n");
    var html = [];

    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line) {
            html.push("<br>");
            continue;
        }
        var formatted = escapeHtml(line)
            .replace(/`([^`]+)`/g, "<code>$1</code>")
            .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>")
            .replace(/\*(.*?)\*/g, "<i>$1</i>");

        if (formatted.startsWith("• ") || formatted.startsWith("- ") || formatted.startsWith("* ")) {
            html.push('<p class="chat-bullet">' + formatted + "</p>");
        } else {
            html.push("<p>" + formatted + "</p>");
        }
    }
    return html.join("");
}

/* --------------------------------------------------------------------------
   SETTINGS, BACKUP & RESET
   -------------------------------------------------------------------------- */
function populateSettingsPage() {
    var nameInput = document.getElementById("profileNameInput");
    var courseInput = document.getElementById("profileCourseInput");
    if (nameInput) nameInput.value = studentProfile.name || defaultProfile.name;
    if (courseInput) courseInput.value = studentProfile.course || defaultProfile.course;

    var keyInput = document.getElementById("settingsGeminiKey");
    var modelSelect = document.getElementById("settingsGeminiModel");
    if (keyInput) keyInput.value = getGeminiApiKey();
    if (modelSelect) modelSelect.value = getGeminiModel();

    var stats = document.getElementById("storageStats");
    if (stats) {
        stats.innerHTML = [
            '<div class="storage-stat"><strong>' + assignments.length + '</strong><span>Assignments</span></div>',
            '<div class="storage-stat"><strong>' + notices.length + '</strong><span>Notices</span></div>',
            '<div class="storage-stat"><strong>' + resources.length + '</strong><span>Resources</span></div>'
        ].join("");
    }

    updateAiStatusIndicator();
    previewMascot = selectedMascot;
    syncMascotSettingsUI(selectedMascot);
}

function exportCampusData() {
    var backup = {
        exportedAt: new Date().toISOString(),
        profile: studentProfile,
        mascot: selectedMascot,
        assignments: assignments,
        notices: notices,
        resources: resources
    };
    var blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "CampusAI-Backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    showToast("Backup exported as JSON!", "success");
}

function resetDemoData() {
    if (!confirm("Reset assignments, notices, study resources, profile, and mascot back to default CampusAI data? (Your Gemini API key will remain untouched.)")) return;

    assignments = JSON.parse(JSON.stringify(defaultAssignments));
    notices = JSON.parse(JSON.stringify(defaultNotices));
    resources = JSON.parse(JSON.stringify(defaultResources));
    studentProfile = JSON.parse(JSON.stringify(defaultProfile));
    selectedMascot = "neutral";
    previewMascot = "neutral";

    saveAssignments();
    localStorage.setItem("campusAssignmentsSeedVersion", "2");
    localStorage.setItem("campusNotices", JSON.stringify(notices));
    saveResources();
    localStorage.setItem("campusProfile", JSON.stringify(studentProfile));
    localStorage.setItem(MASCOT_STORAGE_KEY, selectedMascot);

    populateSubjectFilterOptions();
    displayAssignments();
    displayNotices();
    displayResources();
    applyMascotUI();
    updateDashboard();
    populateSettingsPage();
    showToast("Default CampusAI data restored.", "info");
}

/* --------------------------------------------------------------------------
   UTILITIES
   -------------------------------------------------------------------------- */
function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.innerText = value;
}

function escapeHtml(str) {
    if (!str && str !== 0) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeAttr(str) {
    return escapeHtml(str);
}

var toastTimeout = null;
function showToast(message, type) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    if (toastTimeout) clearTimeout(toastTimeout);
    toast.innerText = message;
    toast.className = "toast show " + (type || "info");
    toastTimeout = setTimeout(function () {
        toast.className = "toast";
    }, 3200);
}

/* --------------------------------------------------------------------------
   BOOTSTRAP
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", function () {
    applyProfileUI();
    applyMascotUI();
    populateSubjectFilterOptions();
    displayAssignments();
    displayNotices();
    displayResources();

    var today = getTodayName();
    showDay(today);
    renderDashboardTimetable(today);
    renderWeeklyGrid();

    updateDashboard();
    updateAiStatusIndicator();
    updateChatContextSummary();
    initGlobalSearch();

    // Auto-grow chat textarea
    var chatInput = document.getElementById("userInput");
    if (chatInput) {
        chatInput.addEventListener("input", function () {
            chatInput.style.height = "auto";
            chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + "px";
        });
    }

    // Close modals/popovers on outside click
    document.addEventListener("click", function (event) {
        if (event.target.classList && event.target.classList.contains("popup")) {
            event.target.style.display = "none";
        }
        var searchWrap = document.getElementById("globalSearchWrap");
        var searchDrop = document.getElementById("globalSearchResults");
        if (searchWrap && searchDrop && !searchWrap.contains(event.target)) {
            searchDrop.classList.add("hidden");
        }
        var notifWrap = document.getElementById("notifWrap");
        var notifDrop = document.getElementById("notifDropdown");
        if (notifWrap && notifDrop && !notifWrap.contains(event.target)) {
            notifDrop.classList.add("hidden");
        }
    });

    // Global keyboard shortcuts (Escape & Ctrl/Cmd+K)
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeAssignmentPopup();
            closeNoticePopup();
            closeResourcePopup();
            closeAiSettings();
            toggleSidebar(false);
            toggleNotifDropdown(false);
            var gs = document.getElementById("globalSearchResults");
            if (gs) gs.classList.add("hidden");
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            var gsInput = document.getElementById("globalSearchInput");
            if (gsInput) gsInput.focus();
        }
    });
});
