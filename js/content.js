// ─────────────────────────────────────────────────────────────
//  ALL SITE TEXT LIVES HERE. Edit this file to update the site.
//  No build step is needed after editing — just refresh the page.
// ─────────────────────────────────────────────────────────────
window.PORTFOLIO = {
  name: "Dhawal Kushwaha",
  first: "DHAWAL",
  last: "KUSHWAHA",
  role: "Software Engineer",
  tagline: "Full-stack · Applied ML · Automation",
  location: "Koblenz, Germany",

  summary:
    "Software engineer with full-stack, applied-ML and low-code experience across Python, Node.js, Java/Spring and OutSystems. Currently pursuing an M.Sc. in Web and Data Science at Universität Koblenz.",

  metrics: [
    { value: "10K+", label: "daily API requests served at under 200 ms" },
    { value: "1.4M+", label: "products behind a sub-10 ms recommender" },
    { value: "500+", label: "algorithmic problems solved" },
  ],

  education: [
    { title: "M.Sc. Web and Data Science", place: "Universität Koblenz, Germany", time: "Oct 2025 – Present" },
    { title: "B.Tech Industrial IoT (IIoT)", place: "USAR, GGSIPU, Delhi, India", time: "Nov 2021 – Jul 2025" },
  ],

  status: [
    ["Location", "Koblenz, Germany"],
    ["Permit", "Student residence permit"],
    ["Werkstudent", "20 h/week in semester, full-time in breaks"],
    ["Relocation", "Open, anywhere in Germany"],
    ["English", "C1/C2 — fluent"],
    ["German", "B1 — actively improving"],
  ],

  projects: [
    {
      name: "AI Job Search Dashboard",
      stack: "Next.js 15 · TypeScript · Node.js · Claude AI · MCP · Docker · Vercel",
      points: [
        "Production full-stack job application tracker on Vercel, replacing manual markdown edits with one live dashboard.",
        "Bidirectional GitHub Contents API sync across 7 REST endpoints with SHA-based conflict detection — no database needed.",
        "Automated data extraction from 57+ company portals via Greenhouse, Ashby and Lever ATS APIs.",
        "AI evaluation pipeline via Claude Code MCP tools, processing 100+ roles with scoring and tailored CVs.",
      ],
      links: [["GitHub", "https://github.com/diovalo/career-ops-private"]],
    },
    {
      name: "Job Hunter",
      stack: "Python · Streamlit · Pandas · JobSpy · LaTeX",
      points: [
        "End-to-end job search dashboard scraping 4 job boards across multiple locations.",
        "Auto-tags seniority in 4 languages (EN/DE/FR/NL) and scores listings against resume variants.",
        "LLM-powered resume tailoring pipeline that outputs scored LaTeX with a Career Coach insights report.",
      ],
      links: [["GitHub", "https://github.com/diovalo/job-application-workflow"]],
    },
    {
      name: "Ecommerce Recommender",
      stack: "Python · scikit-learn · Gensim · TF-IDF · Word2Vec · NLP",
      points: [
        "Dual-approach content-based engine on 1.4M+ real Amazon product listings across 248 categories.",
        "TF-IDF at 6.2 ms median and Word2Vec at 3.5 ms median; 100% of responses under 100 ms.",
        "Word2Vec vocabulary of 117K+ terms trained on product titles.",
      ],
      links: [
        ["GitHub", "https://github.com/diovalo/E-commerce-recommendation-system"],
        ["Live", "https://e-commerce-recommendation-system-8zjl6qf4zau7hofwckwjaf.streamlit.app/"],
      ],
    },
    {
      name: "Air Quality Prediction",
      stack: "Python · Pandas · scikit-learn · Random Forest",
      points: [
        "Validated 7,700+ real sensor readings from 81% to 100% completeness.",
        "Random Forest ensemble with a time-series-aware chronological split to prevent data leakage.",
        "WHO-threshold alert system flagged 34 high-pollution breach periods.",
      ],
      links: [
        ["GitHub", "https://github.com/diovalo/air-quality-prediction"],
        ["Live", "https://air-quality-prediction-pzaw9n7hxlbxn8hxsth86j.streamlit.app/"],
      ],
    },
    {
      name: "Twitter Clone",
      stack: "Spring MVC · PostgreSQL · HTML · CSS · JavaScript",
      points: [
        "Full-stack tweet-sharing platform architected to scale to 1M+ users.",
        "10+ features including login, signup, tweet creation and follow.",
        "PostgreSQL reads under 10 ms, API latency under 50 ms, 100% REST API test coverage.",
      ],
      links: [],
    },
    {
      name: "Flatmate Chore Manager",
      stack: "OutSystems (Low-Code) · Role-Based Access · Workflow Automation",
      points: [
        "Task management app with admin and flatmate roles, live on OutSystems Cloud.",
        "Chore assignment with a Pending-to-Completed workflow and completion analytics dashboard.",
      ],
      links: [["Live", "https://personal-lhuot1tv-dev.outsystems.app/FlatmateWorkflowOrganizer/"]],
    },
    {
      name: "Data Quality Monitor",
      stack: "Python · PostgreSQL · SQL · Looker Studio",
      points: [
        "Daily automated pipeline with 96 validation checks across 4 datasets.",
        "One-click Looker Studio dashboard replacing manual SQL spot-checks.",
        "All incidents logged in PostgreSQL with timestamps for a full audit trail.",
      ],
      links: [],
    },
    {
      name: "Face Detection (KNN)",
      stack: "Python · KNN · OpenCV",
      points: [
        "KNN classifier for face identification with 97% test accuracy.",
        "OpenCV and HaarCascades for frontal face detection under 700 ms.",
      ],
      links: [],
    },
    {
      name: "Bollywood Songs Downloader",
      stack: "Java · Spring MVC · Multithreading",
      points: [
        "Multithreaded crawling that achieved 50× faster downloads.",
        "Java HttpClient for stable connections with a 95% download success rate.",
      ],
      links: [],
    },
    {
      name: "Wikipedia Fetcher API",
      stack: "Java · Spring MVC · PostgreSQL",
      points: [
        "Wikipedia query engine supporting JSON and HTML outputs, responses under 400 ms.",
        "Tested with 1,000+ keyword queries at a 99.9% success rate.",
      ],
      links: [],
    },
  ],

  experience: [
    {
      role: "Software Developer Intern",
      org: "Coding Club India",
      time: "Jul – Sep 2025",
      points: [
        "Backend modules in Java and Spring MVC; RESTful APIs with optimized SQL queries.",
        "Pandas and Matplotlib dashboards that sped up business decisions by 15%.",
        "UI experiment analysis improved engagement by 30% and cut drop-off by 25%.",
        "Competitive landscape research across 3 top competitors that surfaced an untapped market gap.",
      ],
    },
    {
      role: "Software Development Engineer Intern",
      org: "Marketwicks Pvt. Ltd",
      time: "Feb – Jul 2025",
      points: [
        "3 backend services in Node.js and Express handling 10K+ daily API requests under 200 ms.",
        "Redis caching and restructured PostgreSQL schemas reduced server load by 60%.",
      ],
    },
    {
      role: "Frontend Developer Intern",
      org: "Marketwicks Pvt. Ltd",
      time: "Jun – Aug 2024",
      points: [
        "Built and revamped 17+ reusable Angular components across 5+ modules.",
        "REST API integration in user dashboards raised engagement by 20%.",
      ],
    },
  ],

  skills: [
    ["Languages", ["Java", "Python", "JavaScript", "SQL", "C++", "HTML", "CSS", "Bash"]],
    ["Backend", ["Spring MVC", "Spring Boot", "Node.js", "Express", "REST APIs", "Microservices"]],
    ["Frontend", ["React", "Angular", "Vue.js", "Bootstrap"]],
    ["Databases", ["PostgreSQL", "MySQL", "MongoDB", "Redis"]],
    ["Cloud & DevOps", ["AWS (S3, EC2)", "Google Cloud", "Azure (basic)", "Docker", "GitHub Actions", "Jenkins", "CI/CD"]],
    ["Machine Learning", ["Regression", "Classification", "Cross-validation", "NLP", "TF-IDF", "Word2Vec"]],
    ["Data & Analytics", ["Pandas", "NumPy", "Matplotlib", "Looker Studio", "Power BI", "Tableau"]],
    ["Automation", ["Claude + MCP orchestration", "Python process automation"]],
    ["Tools & Methods", ["Git", "Postman", "JUnit", "Jupyter", "Agile/Scrum", "A/B testing"]],
  ],

  certifications: [
    ["Data Analytics Job Simulation", "Deloitte (via Forage) · Oct 2026"],
    ["Java Full Stack Development with Spring MVC", "Coding Club India"],
    ["Machine Learning Specialization", "Coding Club India"],
    ["Python for Data Science", "Coding Club India"],
    ["Web Development (HTML/CSS/JS)", "Coding Club India"],
  ],

  achievement: "Solved 500+ algorithmic problems across LeetCode, CodeChef, HackerRank, InterviewBit and SPOJ.",

  contact: {
    email: "dhawalkushwaha121@gmail.com",
    phone: "+49 15510850557",
    linkedin: "https://www.linkedin.com/in/dhawal-kushwaha-67b2241ba/",
    github: "https://github.com/diovalo",
  },
};
