import { useState, useRef } from "react";

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
`;

function parseInput(text) {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

  // Project name
  let name = "Unnamed Project";
  const h1 = lines.find(l => l.startsWith("# "));
  if (h1) name = h1.replace(/^#+\s*/, "");
  else if (lines[0] && lines[0].length < 80) name = lines[0].replace(/^#+\s*/, "");

  // Description: first paragraph-like block
  let descLines = [];
  let started = false;
  for (const l of lines) {
    if (l.startsWith("#") || l.startsWith("-") || l.startsWith("*") || /^\d+\./.test(l)) {
      if (started) break;
      continue;
    }
    if (l.length > 20) { started = true; descLines.push(l); }
    if (descLines.length >= 3) break;
  }
  const description = descLines.join(" ") || "A software system designed to meet user needs effectively.";

  // Features from bullet points
  const bullets = lines.filter(l => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l))
    .map(l => l.replace(/^[-*•\d.]+\s+/, "").trim())
    .filter(l => l.length > 5)
    .slice(0, 8);

  // Tech stack
  const stackMatch = text.match(/(?:built with|technologies|tech stack|stack|frameworks?)[:\s]+([^\n]+)/i);
  const techStack = stackMatch ? stackMatch[1].trim() : "Standard web technologies";

  // Version
  const versionMatch = text.match(/v(\d+\.\d+[\.\d]*)|version\s*[:\s]*(\d+[\.\d]*)/i);
  const version = versionMatch ? (versionMatch[1] || versionMatch[2]) : "1.0";

  // Author
  const authorMatch = text.match(/(?:author|by|created by|team)[:\s]+([^\n]+)/i);
  const author = authorMatch ? authorMatch[1].trim() : "Development Team";

  return { name, description, features: bullets, techStack, version, author };
}

function generateLatex(parsed, template) {
  if (template) {
    let tex = template;
    tex = tex.replace(/\\title\{[^}]*\}/, `\\title{Software Requirements Specification\\\\${parsed.name}}`);
    tex = tex.replace(/\\author\{[^}]*\}/, `\\author{${parsed.author}}`);
    tex = tex.replace(/\\date\{[^}]*\}/, `\\date{\\today}`);
    return tex;
  }

  // Build detailed, testable requirements for each feature
  const featureSections = parsed.features.map((feat, i) => {
    const n = i + 1;
    const featName = feat.length > 60 ? feat.substring(0, 60) + "..." : feat;
    const featLow = feat.toLowerCase();
    return `
\\subsection{Feature ${n}: ${featName}}

\\subsubsection{Description and Priority}
\\textbf{Description:} ${feat} enables users to interact with the system in a structured and verifiable way.
\\textbf{Priority:} High. \\textbf{Stability:} Baselined.

\\subsubsection{Use Case: UC-${n}0${n}}
\\begin{longtable}{|p{3.5cm}|p{9cm}|}
\\hline
\\textbf{Field} & \\textbf{Detail} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Field} & \\textbf{Detail} \\\\
\\hline
\\endhead
Use Case ID & UC-${n}0${n} \\\\
\\hline
Name & ${featName} \\\\
\\hline
Actor(s) & Registered User, System \\\\
\\hline
Precondition & User is authenticated and session token is valid (JWT, not expired). \\\\
\\hline
Main Flow & 1. User navigates to the ${featLow} interface. \\newline 2. System loads current state from database within 500ms. \\newline 3. User submits a request with required fields populated. \\newline 4. System validates all input fields against defined schema. \\newline 5. System persists the change and returns HTTP 200 with updated resource in JSON. \\newline 6. UI reflects the change within one render cycle ($\\leq$100ms). \\\\
\\hline
Alternate Flow & 3a. User submits form with one or more required fields empty. \\newline 4a. System returns HTTP 422 with a field-level error map within 300ms. \\newline UI highlights each invalid field and displays a specific error message. \\\\
\\hline
Exception Flow & 5a. Database write fails. System returns HTTP 500, rolls back the transaction, and logs the error with a correlation ID. \\\\
\\hline
Postcondition & Data is persisted, audit log entry created, and UI state is consistent with server state. \\\\
\\hline
\\end{longtable}

\\subsubsection{Functional Requirements (EARS Format)}

\\begin{longtable}{|p{1.5cm}|p{5.8cm}|p{3cm}|p{1.8cm}|p{1cm}|}
\\hline
\\textbf{ID} & \\textbf{Requirement Statement (EARS)} & \\textbf{Acceptance Criteria} & \\textbf{Verification} & \\textbf{Pri.} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{ID} & \\textbf{Requirement Statement (EARS)} & \\textbf{Acceptance Criteria} & \\textbf{Verification} & \\textbf{Pri.} \\\\
\\hline
\\endhead
FR-${n}.1 & When a user submits a valid request for ${featLow}, the system shall persist the data and return HTTP 200 within 500ms under normal load ($\\leq$100 concurrent users). & Given valid input, when submitted, then HTTP 200 is returned and data is stored within 500ms. & Test & High \\\\
\\hline
FR-${n}.2 & When any required input field for ${featLow} is missing or malformed, the system shall reject the request with HTTP 422 and return a field-level JSON error map within 300ms. & Given invalid input, when submitted, then HTTP 422 is returned with named field errors within 300ms. & Test & High \\\\
\\hline
FR-${n}.3 & When a state-changing operation on ${featLow} completes, the system shall write an audit log entry containing user ID, ISO 8601 UTC timestamp, action type, and resource ID within 50ms. & Given any write operation, then an audit log entry with all required fields exists within 50ms. & Test + Inspection & High \\\\
\\hline
FR-${n}.4 & When a backend error occurs during ${featLow}, the system shall display a user-facing message free of stack traces, and assign a unique correlation ID for support tracing. & Given a simulated backend failure, then no internal detail is exposed and a correlation ID is present. & Test + Review & Med \\\\
\\hline
FR-${n}.5 & When a user accesses the ${featLow} interface, the system shall provide full keyboard operability conforming to WCAG 2.1 Level AA criterion 2.1.1. & Given keyboard-only input, all interactive elements shall be reachable and operable without a mouse. & Inspection & Med \\\\
\\hline
\\end{longtable}`;
  }).join("\n");

  // RTM rows — one row per requirement per feature
  const traceRows = parsed.features.flatMap((feat, i) => {
    const n = i + 1;
    const short = feat.length > 30 ? feat.substring(0, 30) + "..." : feat;
    return [
      `FR-${n}.1 & ${short} --- persist \& respond $\\leq$500ms & HTTP 200 within 500ms & UC-${n}0${n} & 3.${n} & High & Test \\\\`,
      `\\hline`,
      `FR-${n}.2 & ${short} --- input validation HTTP 422 & Field-level error map returned & UC-${n}0${n} & 3.${n} & High & Test \\\\`,
      `\\hline`,
      `FR-${n}.3 & ${short} --- audit log within 50ms & Log entry with 4 required fields & UC-${n}0${n} & 3.${n} & High & Test+Inspect \\\\`,
      `\\hline`,
      `FR-${n}.4 & ${short} --- safe error + correlation ID & No stack trace, correlation ID present & UC-${n}0${n} & 3.${n} & Med & Test+Review \\\\`,
      `\\hline`,
      `FR-${n}.5 & ${short} --- WCAG 2.1 AA keyboard nav & All elements reachable via keyboard & UC-${n}0${n} & 3.${n} & Med & Inspection \\\\`,
      `\\hline`,
    ];
  }).join("\n");

  return `\\documentclass[12pt,a4paper]{article}

\\usepackage[margin=1in]{geometry}
\\usepackage{hyperref}
\\usepackage{enumitem}
\\usepackage{titlesec}
\\usepackage{fancyhdr}
\\usepackage{xcolor}
\\usepackage{booktabs}
\\usepackage{longtable}
\\usepackage{array}
\\usepackage{parskip}

\\hypersetup{
    colorlinks=true,
    linkcolor=blue,
    urlcolor=blue,
    citecolor=blue
}

\\pagestyle{fancy}
\\fancyhf{}
\\rhead{SRS --- ${parsed.name}}
\\lhead{Version ${parsed.version}}
\\cfoot{\\thepage}

\\title{
    \\vspace{2cm}
    \\textbf{\\Large Software Requirements Specification}\\\\[0.5cm]
    \\textbf{\\Huge ${parsed.name}}\\\\[1cm]
    \\large Version ${parsed.version}\\\\[0.3cm]
    \\large \\today\\\\[0.3cm]
    \\large Prepared by: ${parsed.author}
    \\vspace{2cm}
}
\\author{}
\\date{}

\\begin{document}

\\maketitle
\\thispagestyle{empty}
\\newpage

\\tableofcontents
\\newpage

%%------------------------------------------------------------
\\section{Introduction}
%%------------------------------------------------------------

\\subsection{Purpose}
This Software Requirements Specification (SRS) document provides a complete, unambiguous, and verifiable description of all functional and non-functional requirements for the \\textbf{${parsed.name}} system. It is intended for developers, testers, architects, and stakeholders. This document conforms to \\textbf{IEEE Std 29148-2018} (Requirements Engineering), which supersedes IEEE 830-1998. Each requirement is stated with a unique identifier, a condition, a subject, an action, and a measurable criterion to satisfy IEEE 29148 clause 5.2.6 (well-formed requirements).

\\subsection{Scope}
${parsed.description}

The system will:
\\begin{itemize}
${parsed.features.slice(0,4).map(f => `  \\item ${f}`).join("\n")}
\\end{itemize}

The system will \\textbf{not} include legacy system migration, third-party integrations not explicitly listed, or hardware procurement.

\\subsection{Definitions, Acronyms, and Abbreviations}
\\begin{longtable}{|p{3.5cm}|p{9cm}|}
\\hline
\\textbf{Term} & \\textbf{Definition} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Term} & \\textbf{Definition} \\\\
\\hline
\\endhead
SRS & Software Requirements Specification \\\\
\\hline
IEEE & Institute of Electrical and Electronics Engineers \\\\
\\hline
FR & Functional Requirement \\\\
\\hline
NFR & Non-Functional Requirement \\\\
\\hline
UI & User Interface \\\\
\\hline
API & Application Programming Interface \\\\
\\hline
DB & Database \\\\
\\hline
RTM & Requirements Traceability Matrix \\\\
\\hline
\\end{longtable}

\\subsection{References}
\\begin{itemize}
  \\item IEEE Std 29148-2018, Systems and Software Engineering --- Life Cycle Processes --- Requirements Engineering (replaces IEEE 830-1998)
  \\item Project README and technical documentation
  \\item ${parsed.techStack} official documentation
\\end{itemize}

\\subsection{Document Overview}
Section 2 provides an overall description of the product. Section 3 details the specific functional requirements. Section 4 covers external interface requirements. Section 5 lists non-functional requirements. Appendices provide the traceability matrix and glossary.

\\newpage

%%------------------------------------------------------------
\\section{Overall Description}
%%------------------------------------------------------------

\\subsection{Product Perspective}
${parsed.name} is a \\textbf{new, self-contained product}. It interfaces with external systems via standard APIs and operates within the following context:

\\begin{itemize}
  \\item The system operates as a standalone application
  \\item It communicates with external services using standard protocols (HTTP/HTTPS)
  \\item Data persistence is handled through a dedicated database layer
  \\item The system is designed for scalability and maintainability
\\end{itemize}

\\subsection{Product Functions}
The major functions of ${parsed.name} include:

\\begin{longtable}{|p{0.5cm}|p{4cm}|p{8cm}|}
\\hline
\\textbf{\\#} & \\textbf{Function} & \\textbf{Description} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{\\#} & \\textbf{Function} & \\textbf{Description} \\\\
\\hline
\\endhead
${parsed.features.map((f,i) => `${i+1} & ${f.length>35?f.substring(0,35)+"...":f} & Enables users to ${f.toLowerCase()} within the system. \\\\\n\\hline`).join("\n")}
\\end{longtable}

\\subsection{User Classes and Characteristics}
\\begin{longtable}{|p{3cm}|p{4cm}|p{5.5cm}|}
\\hline
\\textbf{User Class} & \\textbf{Characteristics} & \\textbf{Privileges} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{User Class} & \\textbf{Characteristics} & \\textbf{Privileges} \\\\
\\hline
\\endhead
Administrator & Technical users managing the system & Full access to all features and configuration \\\\
\\hline
Regular User & End users interacting with core features & Access to standard features based on role \\\\
\\hline
Guest & Unauthenticated visitors & Read-only access to public content \\\\
\\hline
\\end{longtable}

\\subsection{Operating Environment}
The system shall operate in the following environment:
\\begin{itemize}
  \\item \\textbf{Technology Stack:} ${parsed.techStack}
  \\item \\textbf{Client:} Modern web browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
  \\item \\textbf{Server:} Linux-based server environment with 64-bit architecture
  \\item \\textbf{Database:} Relational or NoSQL database as appropriate
  \\item \\textbf{Network:} Standard HTTP/HTTPS protocols over TCP/IP
\\end{itemize}

\\subsection{Design and Implementation Constraints}
\\begin{itemize}
  \\item The system must comply with applicable data protection regulations (e.g., GDPR)
  \\item All communications must use HTTPS with TLS 1.2 or higher
  \\item The system must follow RESTful API design principles
  \\item Code must adhere to the team's established coding standards and style guides
  \\item Third-party libraries must be open-source or properly licensed
\\end{itemize}

\\subsection{Assumptions and Dependencies}
\\begin{itemize}
  \\item Users have access to a modern web browser and stable internet connection
  \\item The deployment environment supports ${parsed.techStack}
  \\item Required third-party services and APIs will remain available
  \\item Stakeholders will provide timely feedback during development iterations
\\end{itemize}

\\newpage

%%------------------------------------------------------------
\\section{System Features}
%%------------------------------------------------------------
${featureSections}

\\newpage

%%------------------------------------------------------------
\\section{External Interface Requirements}
%%------------------------------------------------------------

\\subsection{User Interfaces}
\\begin{itemize}
  \\item The UI shall be responsive and function on desktop (1280px+) and mobile (320px+) screens
  \\item All pages shall conform to WCAG 2.1 Level AA accessibility standards
  \\item The interface shall provide clear error messages and loading states
  \\item Navigation shall be consistent and intuitive across all pages
  \\item Forms shall validate input in real time and on submission
\\end{itemize}

\\subsection{Hardware Interfaces}
\\begin{itemize}
  \\item The system does not directly interface with specialized hardware
  \\item Standard input devices (keyboard, mouse, touchscreen) shall be supported
  \\item The system shall function on devices with minimum 2GB RAM
\\end{itemize}

\\subsection{Software Interfaces}
\\begin{itemize}
  \\item \\textbf{Technology Stack:} ${parsed.techStack}
  \\item \\textbf{Authentication:} OAuth 2.0 / JWT-based authentication
  \\item \\textbf{Storage:} RESTful API for data access and manipulation
  \\item \\textbf{Email:} SMTP-compatible email service for notifications
\\end{itemize}

\\subsection{Communications Interfaces}
\\begin{itemize}
  \\item All client-server communication shall use HTTPS (TLS 1.2+)
  \\item REST API responses shall use JSON format with appropriate HTTP status codes
  \\item WebSocket connections may be used for real-time features where applicable
  \\item API rate limiting shall be enforced to prevent abuse
\\end{itemize}

\\newpage

%%------------------------------------------------------------
\\section{Non-Functional Requirements}
%%------------------------------------------------------------

\\subsection{Performance Requirements}
\\begin{longtable}{|p{4cm}|p{5cm}|p{4cm}|}
\\hline
\\textbf{Metric} & \\textbf{Requirement} & \\textbf{Rationale} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Metric} & \\textbf{Requirement} & \\textbf{Rationale} \\\\
\\hline
\\endhead
Page Load Time & $\\leq$ 3 seconds on 4G & Acceptable UX threshold \\\\
\\hline
API Response Time & $\\leq$ 500ms (95th percentile) & Industry standard \\\\
\\hline
Concurrent Users & Support 100+ simultaneous users & Business requirement \\\\
\\hline
Uptime & 99.5\\% monthly availability & SLA requirement \\\\
\\hline
Database Query & $\\leq$ 200ms for standard queries & Performance baseline \\\\
\\hline
\\end{longtable}

\\subsection{Safety Requirements}
\\begin{itemize}
  \\item The system shall create automatic backups every 24 hours
  \\item Data recovery point objective (RPO) shall not exceed 24 hours
  \\item Recovery time objective (RTO) shall not exceed 4 hours
  \\item The system shall gracefully degrade under high load rather than fail completely
\\end{itemize}

\\subsection{Security Requirements}
\\begin{itemize}
  \\item All passwords shall be hashed using bcrypt or equivalent (minimum cost factor 10)
  \\item Session tokens shall expire after 24 hours of inactivity
  \\item The system shall implement CSRF protection on all state-changing operations
  \\item SQL injection and XSS vulnerabilities shall be prevented through input sanitization
  \\item Security audits shall be conducted at least once per year
  \\item Role-based access control (RBAC) shall be enforced on all endpoints
\\end{itemize}

\\subsection{Software Quality Attributes}
\\begin{longtable}{|p{3cm}|p{5.5cm}|p{4cm}|}
\\hline
\\textbf{Attribute} & \\textbf{Description} & \\textbf{Target Metric} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Attribute} & \\textbf{Description} & \\textbf{Target Metric} \\\\
\\hline
\\endhead
Reliability & System operates without failure under normal conditions & MTBF $\\geq$ 720 hours \\\\
\\hline
Maintainability & Ease of bug fixing and feature addition & Code coverage $\\geq$ 80\\% \\\\
\\hline
Portability & Deployable across different environments & Docker containerized \\\\
\\hline
Usability & Ease of learning and use for target users & SUS score $\\geq$ 70 \\\\
\\hline
Scalability & Handle growth in users and data & Horizontal scaling \\\\
\\hline
\\end{longtable}

\\newpage

%%------------------------------------------------------------
\\section{Other Requirements}
%%------------------------------------------------------------

\\subsection{Risk Management --- FMEA Matrix}
The following Failure Modes and Effects Analysis (FMEA) table identifies potential failure modes for the system's key features. The Risk Priority Number is calculated as: $RPN = Severity \\times Occurrence \\times Detection$.

\\begin{longtable}{|p{2.5cm}|p{2.5cm}|p{2cm}|p{1cm}|p{1cm}|p{1cm}|p{1cm}|p{2cm}|}
\\hline
\\textbf{Feature} & \\textbf{Failure Mode} & \\textbf{Effect} & \\textbf{Sev.} & \\textbf{Occ.} & \\textbf{Det.} & \\textbf{RPN} & \\textbf{Mitigation} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Feature} & \\textbf{Failure Mode} & \\textbf{Effect} & \\textbf{Sev.} & \\textbf{Occ.} & \\textbf{Det.} & \\textbf{RPN} & \\textbf{Mitigation} \\\\
\\hline
\\endhead
${parsed.features.map(f => {
  const short = f.length > 25 ? f.substring(0, 25) + "..." : f;
  return `${short} & Data not persisted & User data loss & 8 & 3 & 4 & 96 & Retry logic + transaction rollback \\\\\\n\\hline`;
}).join("\n")}
\\end{longtable}

\\textit{Scale: Severity / Occurrence / Detection each rated 1--10. RPN $\\geq$ 80 requires immediate mitigation action.}

\\subsection{Database Requirements}
\\begin{itemize}
  \\item All critical data shall be stored in a persistent, ACID-compliant database
  \\item Database schema changes shall be managed through versioned migrations
  \\item Sensitive data (passwords, tokens) shall be encrypted at rest
  \\item Database backups shall be automated and tested quarterly
\\end{itemize}

\\subsection{Internationalization Requirements}
\\begin{itemize}
  \\item The system shall support UTF-8 encoding for all text data
  \\item Date and time displays shall respect user locale settings
  \\item The UI shall be designed to accommodate text expansion for future translations
  \\item Currency display shall use locale-appropriate formatting
\\end{itemize}

\\subsection{Legal and Compliance Requirements}
\\begin{itemize}
  \\item The system shall comply with applicable data protection laws (GDPR, CCPA)
  \\item All third-party libraries must have compatible open-source licenses
  \\item Privacy policy and terms of service must be accessible from the application
  \\item User data deletion requests must be fulfilled within 30 days
\\end{itemize}

\\newpage

%%------------------------------------------------------------
\\appendix
\\section{Requirements Traceability Matrix}
%%------------------------------------------------------------

\\begin{longtable}{|p{1.2cm}|p{3cm}|p{2.8cm}|p{1.2cm}|p{1.2cm}|p{1cm}|p{1.8cm}|}
\\hline
\\textbf{FR-ID} & \\textbf{Requirement Summary} & \\textbf{Acceptance Criteria} & \\textbf{Use Case} & \\textbf{Section} & \\textbf{Pri.} & \\textbf{Verification} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{FR-ID} & \\textbf{Requirement Summary} & \\textbf{Acceptance Criteria} & \\textbf{Use Case} & \\textbf{Section} & \\textbf{Pri.} & \\textbf{Verification} \\\\
\\hline
\\endhead
${traceRows}
\\end{longtable}

\\newpage

%%------------------------------------------------------------
\\appendix
\\section{To Be Determined (TBD) List}
%%------------------------------------------------------------

The following items require further clarification or stakeholder input before the SRS can be considered complete. Each TBD must be resolved prior to implementation of the related requirement.

\\begin{longtable}{|p{1.5cm}|p{4cm}|p{4cm}|p{3cm}|}
\\hline
\\textbf{TBD-ID} & \\textbf{Description} & \\textbf{Impact if Unresolved} & \\textbf{Owner} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{TBD-ID} & \\textbf{Description} & \\textbf{Impact if Unresolved} & \\textbf{Owner} \\\\
\\hline
\\endhead
TBD-001 & Exact third-party integrations not specified in README & External interface requirements remain incomplete & Product Owner \\\\
\\hline
TBD-002 & Specific user roles and permission levels not defined & Access control requirements cannot be finalised & Business Analyst \\\\
\\hline
TBD-003 & Data retention and archival policy not specified & Database and compliance requirements incomplete & Legal / Compliance \\\\
\\hline
TBD-004 & Localisation and supported languages not confirmed & Internationalisation scope cannot be determined & Product Owner \\\\
\\hline
\\end{longtable}

\\newpage

%%------------------------------------------------------------
\\appendix
\\section{Glossary}
%%------------------------------------------------------------

\\begin{description}
  \\item[API] Application Programming Interface --- a set of rules for how software components interact.
  \\item[Authentication] The process of verifying the identity of a user or system.
  \\item[Authorization] The process of determining what an authenticated user is allowed to do.
  \\item[CRUD] Create, Read, Update, Delete --- the four basic operations for persistent storage.
  \\item[Endpoint] A specific URL at which an API can be accessed.
  \\item[IEEE 29148] IEEE/ISO/IEC standard for requirements engineering (2018), supersedes IEEE 830-1998.
  \\item[JWT] JSON Web Token --- a compact, URL-safe token format for authentication.
  \\item[REST] Representational State Transfer --- an architectural style for distributed hypermedia systems.
  \\item[SRS] Software Requirements Specification --- this document.
  \\item[TLS] Transport Layer Security --- a cryptographic protocol for secure communications.
  \\item[UI] User Interface --- the means by which the user interacts with the system.
  \\item[UX] User Experience --- the overall experience of a person using the product.
\\end{description}

\\end{document}`;
}

export default function SRSGenerator() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [template, setTemplate] = useState(null);
  const [templateName, setTemplateName] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [shakeInput, setShakeInput] = useState(false);
  const [generated, setGenerated] = useState(false);
  const fileRef = useRef();

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.endsWith(".tex")) {
      setError("Only .tex files are supported.");
      return;
    }
    setError("");
    setTemplateName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setTemplate(ev.target.result);
    reader.readAsText(file);
  };

  const handleGenerate = () => {
    if (!input.trim()) {
      setShakeInput(true);
      setError("Please paste your README or project details first.");
      setTimeout(() => setShakeInput(false), 600);
      return;
    }
    setError("");
    const parsed = parseInput(input);
    if (parsed.features.length === 0) {
      setError("The README does not contain enough information to generate an SRS. Please include a project description and a feature list (bullet points).");
      return;
    }
    const latex = generateLatex(parsed, template);
    setOutput(latex);
    setGenerated(true);
  };

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(output).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => fallbackCopy());
    } else {
      fallbackCopy();
    }
  };

  const fallbackCopy = () => {
    const el = document.createElement("textarea");
    el.value = output;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.focus();
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const removeTemplate = () => {
    setTemplate(null);
    setTemplateName("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <>
      <style>{FONTS}{`
        @keyframes shake {
          0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-5px)} 80%{transform:translateX(5px)}
        }
        @keyframes fadeIn {
          from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)}
        }
        @keyframes shimmer {
          0%{background-position:200% center} 100%{background-position:-200% center}
        }
        .shake{animation:shake 0.5s ease;}
        .fade-in{animation:fadeIn 0.4s ease forwards;}
        .gen-btn {
          background: linear-gradient(135deg,#2563eb,#06b6d4,#2563eb);
          background-size: 200% auto;
          transition: background-position 0.4s ease, opacity 0.2s;
        }
        .gen-btn:hover{background-position:right center;opacity:0.92;}
        .gen-btn:active{transform:scale(0.98);}
        textarea:focus{outline:none;border-color:#2563eb!important;}
        .copy-btn:hover{background:rgba(99,102,241,0.15);}
        .overleaf-btn:hover{background:rgba(70,185,120,0.15);}
        ::-webkit-scrollbar{width:6px;height:6px}
        ::-webkit-scrollbar-track{background:#0f1629}
        ::-webkit-scrollbar-thumb{background:#1e2d4a;border-radius:3px}
      `}</style>

      <div style={{
        fontFamily:"'IBM Plex Sans',sans-serif",
        background:"#080d1a",
        minHeight:"100vh",
        color:"#f1f5f9",
        padding:"0"
      }}>
        {/* Header */}
        <div style={{
          background:"#0f1629",
          borderBottom:"1px solid #1e2d4a",
          padding:"0 24px",
          display:"flex",
          alignItems:"center",
          height:"56px",
          gap:"10px"
        }}>
          <div style={{
            width:32,height:32,borderRadius:8,
            background:"linear-gradient(135deg,#2563eb,#06b6d4)",
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:16,fontWeight:700,color:"white",flexShrink:0
          }}>S</div>
          <span style={{fontWeight:600,fontSize:17,letterSpacing:"-0.3px"}}>SRS Generator</span>
          <div style={{marginLeft:"auto",fontSize:12,color:"#475569"}}>IEEE 29148 · Overleaf Ready</div>
        </div>

        {/* Main */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",
          gap:"20px",
          padding:"24px",
          maxWidth:1400,
          margin:"0 auto",
          boxSizing:"border-box"
        }}
          className="main-grid"
        >
          {/* LEFT PANEL */}
          <div style={{display:"flex",flexDirection:"column",gap:"16px"}}>
            <div style={{
              background:"#0f1629",
              border:"1px solid #1e2d4a",
              borderRadius:12,
              padding:"20px"
            }}>
              <div style={{
                fontSize:11,fontWeight:600,letterSpacing:"0.08em",
                color:"#64748b",textTransform:"uppercase",marginBottom:12
              }}>Project Details / README</div>

              <textarea
                className={shakeInput ? "shake" : ""}
                value={input}
                onChange={e => { setInput(e.target.value); setError(""); }}
                placeholder={"Paste your GitHub README or describe your project here...\n\nExamples:\n• README.md content\n• Project name, features list\n• Tech stack description\n• Any project documentation"}
                style={{
                  width:"100%",
                  minHeight:260,
                  background:"#080d1a",
                  border:`1px solid ${error && !input.trim() ? "#ef4444" : "#1e2d4a"}`,
                  borderRadius:8,
                  color:"#e2e8f0",
                  fontSize:13,
                  fontFamily:"'JetBrains Mono',monospace",
                  padding:"14px",
                  resize:"vertical",
                  lineHeight:1.6,
                  boxSizing:"border-box",
                  transition:"border-color 0.2s"
                }}
              />

              {/* Template upload */}
              <div style={{marginTop:16}}>
                <div style={{
                  fontSize:11,fontWeight:600,letterSpacing:"0.08em",
                  color:"#64748b",textTransform:"uppercase",marginBottom:10,
                  display:"flex",alignItems:"center",gap:8
                }}>
                  LaTeX Template
                  <span style={{
                    fontSize:10,fontWeight:500,
                    background:"rgba(100,116,139,0.15)",
                    color:"#64748b",padding:"1px 8px",borderRadius:20,
                    border:"1px solid rgba(100,116,139,0.2)",textTransform:"lowercase",
                    letterSpacing:"normal"
                  }}>optional</span>
                </div>

                {!template ? (
                  <div
                    onClick={() => fileRef.current?.click()}
                    style={{
                      border:"1.5px dashed #1e2d4a",
                      borderRadius:8,
                      padding:"20px",
                      textAlign:"center",
                      cursor:"pointer",
                      transition:"border-color 0.2s, background 0.2s",
                      color:"#475569",
                      fontSize:13
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor="#2563eb"; e.currentTarget.style.background="rgba(37,99,235,0.04)"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor="#1e2d4a"; e.currentTarget.style.background="transparent"; }}
                  >
                    <div style={{fontSize:22,marginBottom:6}}>📄</div>
                    <div style={{fontWeight:500,color:"#94a3b8",marginBottom:3}}>Upload your .tex template</div>
                    <div style={{fontSize:12}}>Click to browse · .tex files only</div>
                  </div>
                ) : (
                  <div style={{
                    display:"flex",alignItems:"center",gap:10,
                    background:"rgba(16,185,129,0.08)",
                    border:"1px solid rgba(16,185,129,0.25)",
                    borderRadius:8,padding:"10px 14px"
                  }}>
                    <span style={{fontSize:16}}>✓</span>
                    <span style={{fontSize:13,color:"#6ee7b7",fontFamily:"'JetBrains Mono',monospace",flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{templateName}</span>
                    <button onClick={removeTemplate} style={{
                      background:"none",border:"none",color:"#64748b",cursor:"pointer",
                      fontSize:16,padding:"0 4px",lineHeight:1
                    }}>×</button>
                  </div>
                )}
                <input ref={fileRef} type="file" accept=".tex" onChange={handleFileUpload} style={{display:"none"}} />
              </div>

              {error && (
                <div style={{
                  marginTop:12,background:"rgba(239,68,68,0.08)",
                  border:"1px solid rgba(239,68,68,0.3)",
                  borderRadius:8,padding:"10px 14px",
                  color:"#fca5a5",fontSize:13
                }}>{error}</div>
              )}

              <button
                className="gen-btn"
                onClick={handleGenerate}
                style={{
                  width:"100%",marginTop:16,
                  padding:"14px 0",borderRadius:10,
                  border:"none",color:"white",
                  fontSize:15,fontWeight:600,
                  cursor:"pointer",letterSpacing:"-0.2px"
                }}
              >
                ⚡ Generate SRS Document
              </button>
            </div>

            {/* Info card */}
            <div style={{
              background:"#0f1629",border:"1px solid #1e2d4a",
              borderRadius:12,padding:"16px 20px"
            }}>
              <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.08em",color:"#64748b",textTransform:"uppercase",marginBottom:12}}>What gets generated</div>
              {[
                ["§1","Introduction, Scope & Definitions"],
                ["§2","Overall Description & User Classes"],
                ["§3","System Features, Use Cases & EARS Req."],
                ["§4","External Interface Requirements"],
                ["§5","Non-Functional Requirements"],
                ["§6","FMEA Risk Matrix, DB & Legal Requirements"],
                ["A","Requirements Traceability Matrix"],
                ["B","To Be Determined (TBD) List"],
                ["C","Glossary"],
              ].map(([tag, label]) => (
                <div key={tag} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                  <span style={{
                    fontSize:10,fontWeight:600,
                    background:"rgba(37,99,235,0.15)",color:"#60a5fa",
                    padding:"1px 7px",borderRadius:5,minWidth:22,textAlign:"center",
                    border:"1px solid rgba(37,99,235,0.2)"
                  }}>{tag}</span>
                  <span style={{fontSize:13,color:"#94a3b8"}}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div style={{display:"flex",flexDirection:"column",gap:0}}>
            <div style={{
              background:"#0f1629",
              border:"1px solid #1e2d4a",
              borderRadius:12,
              overflow:"hidden",
              display:"flex",
              flexDirection:"column",
              height:"100%",
              minHeight:500
            }}>
              {/* Output toolbar */}
              <div style={{
                display:"flex",alignItems:"center",
                padding:"12px 16px",
                borderBottom:"1px solid #1e2d4a",
                gap:10,flexShrink:0
              }}>
                <div style={{
                  width:28,height:28,borderRadius:6,
                  background:"#46b96a",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:11,fontWeight:700,color:"white",flexShrink:0
                }}>OL</div>
                <span style={{fontSize:13,fontWeight:500,color:"#94a3b8",flex:1}}>LaTeX Output</span>

                {generated && (
                  <span style={{
                    fontSize:11,fontWeight:600,
                    background:"rgba(16,185,129,0.1)",color:"#34d399",
                    padding:"3px 10px",borderRadius:20,
                    border:"1px solid rgba(16,185,129,0.25)"
                  }}>✓ Ready for Overleaf</span>
                )}

                {output && (<>
                  <button
                    className="copy-btn"
                    onClick={handleCopy}
                    style={{
                      background:"transparent",border:"1px solid #1e2d4a",
                      color: copied ? "#34d399" : "#94a3b8",
                      borderRadius:7,padding:"5px 12px",
                      fontSize:12,fontWeight:500,cursor:"pointer",
                      transition:"all 0.2s",whiteSpace:"nowrap"
                    }}
                  >{copied ? "✓ Copied!" : "Copy LaTeX"}</button>
                </>)}
              </div>

              {/* Output body */}
              <div style={{flex:1,overflow:"auto",position:"relative"}}>
                {!output ? (
                  <div style={{
                    display:"flex",flexDirection:"column",
                    alignItems:"center",justifyContent:"center",
                    height:"100%",minHeight:400,
                    color:"#334155",gap:12
                  }}>
                    <div style={{fontSize:48,opacity:0.4}}>📋</div>
                    <div style={{fontSize:14,fontWeight:500,color:"#475569"}}>Your SRS will appear here</div>
                    <div style={{fontSize:12,color:"#334155",textAlign:"center",maxWidth:260}}>
                      Paste your README or project details on the left and click Generate
                    </div>
                  </div>
                ) : (
                  <pre className="fade-in" style={{
                    margin:0,
                    padding:"20px",
                    fontFamily:"'JetBrains Mono',monospace",
                    fontSize:11.5,
                    lineHeight:1.7,
                    color:"#e2e8f0",
                    whiteSpace:"pre-wrap",
                    wordBreak:"break-word",
                    userSelect:"all"
                  }}>{output}</pre>
                )}
              </div>
            </div>
          </div>
        </div>

        <style>{`
          @media (max-width: 768px) {
            .main-grid { grid-template-columns: 1fr !important; }
          }
        `}</style>
      </div>
    </>
  );
}