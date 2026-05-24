import { useState, useMemo, useRef } from "react";
import "./App.css";

/* ─────────────────────────────────────────
   README PARSER
───────────────────────────────────────── */
function parseReadme(text) {
  const out = { name: "", description: "", features: [], techStack: [], version: "", author: "" };
  if (!text.trim()) return out;

  const lines = text.split(/\r?\n/);

  // name = first H1
  const h1 = lines.find((l) => /^#\s+/.test(l));
  if (h1) out.name = h1.replace(/^#\s+/, "").trim();

  // description = first non-empty, non-heading, non-bullet line after H1
  const h1Idx = h1 ? lines.indexOf(h1) : -1;
  for (let i = h1Idx + 1; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l) continue;
    if (l.startsWith("#") || /^[-*]/.test(l)) break;
    out.description = l;
    break;
  }

  // features = bullets under "## Features"
  const featIdx = lines.findIndex((l) => /^#+\s*features/i.test(l));
  if (featIdx !== -1) {
    for (let i = featIdx + 1; i < lines.length; i++) {
      const l = lines[i].trim();
      if (/^#+\s/.test(l)) break;
      if (/^[-*]\s+/.test(l)) out.features.push(l.replace(/^[-*]\s+/, "").trim());
    }
  }

  // tech stack = bullets under "## Tech Stack" or similar
  const stackIdx = lines.findIndex((l) =>
    /^#+\s*(tech[\s-]*stack|stack|built\s*with|technologies)/i.test(l)
  );
  if (stackIdx !== -1) {
    for (let i = stackIdx + 1; i < lines.length; i++) {
      const l = lines[i].trim();
      if (/^#+\s/.test(l)) break;
      if (/^[-*]\s+/.test(l)) out.techStack.push(l.replace(/^[-*]\s+/, "").trim());
      else if (l && !out.techStack.length) {
        out.techStack = l.split(/[,·•]/).map((s) => s.trim()).filter(Boolean);
      }
    }
  }

  // version / author fallbacks
  const vMatch = text.match(/version[:\s]+v?(\d+\.\d+(?:\.\d+)?)/i);
  if (vMatch) out.version = vMatch[1];
  const aMatch = text.match(/author[:\s]+([^\n]+)/i);
  if (aMatch) out.author = aMatch[1].trim();

  return out;
}

/* ─────────────────────────────────────────
   LATEX HELPERS
───────────────────────────────────────── */
function E(s = "") {
  return String(s)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    .replace(/</g, "\\textless{}")
    .replace(/>/g, "\\textgreater{}");
}

/* ─────────────────────────────────────────
   LATEX BUILDER
───────────────────────────────────────── */
function buildLatex(cover, parsed) {
  const title      = cover.title       || parsed.name        || "Untitled Project";
  const tagline    = cover.tagline     || parsed.description || "";
  const author     = cover.preparedBy  || parsed.author      || "";
  const date       = cover.date        || todayLabel();
  const version    = cover.version     || parsed.version     || "1.0";
  const university = cover.university  || "";
  const submittedTo = cover.submittedTo || "";
  const features   = parsed.features.length ? parsed.features : ["Core Feature (TBD)"];
  const stack      = parsed.techStack.length ? parsed.techStack : ["TBD"];

  // ── Title page (matches Manipal-style cover from the image) ──────────────
  const universityLine = university
    ? `{\\Large\\textbf{${E(university)}}}\\\\[2.8cm]\n`
    : `\\vspace{1.5cm}\n`;

  const taglineLine = tagline
    ? `{\\normalsize\\textit{${E(tagline)}}}\\\\[2.4cm]\n`
    : `\\vspace{2cm}\n`;

  const preparedLine  = author      ? `{\\normalsize Prepared by : ${E(author)}}\\\\[0.4cm]\n` : "";
  const submittedLine = submittedTo ? `{\\normalsize Submitted to : ${E(submittedTo)}}\\\\[0.4cm]\n` : "";

  const titlePage = `\\begin{titlepage}
\\centering
\\vspace*{1.5cm}
${universityLine}{\\large\\textbf{SOFTWARE REQUIREMENTS}\\\\[0.3cm]
\\large\\textbf{SPECIFICATION}}\\\\[1.2cm]
{\\normalsize for}\\\\[0.9cm]
{\\Large\\textbf{${E(title)}}}\\\\[0.4cm]
${taglineLine}{\\normalsize Version ${E(version)}}\\\\[0.5cm]
${preparedLine}${submittedLine}{\\normalsize ${E(date)}}
\\vspace*{\\fill}
\\end{titlepage}`;

  // ── Per-feature sections (EARS format) ───────────────────────────────────
  const featureSections = features.map((f, i) => {
    const n = i + 1;
    return `\\subsection{Feature ${n}: ${E(f)}}
\\textbf{Description.} ${E(f)}

\\textbf{Use Cases.}
\\begin{itemize}
  \\item UC-${n}.1 --- Primary actor invokes the feature.
  \\item UC-${n}.2 --- System validates and responds.
\\end{itemize}

\\textbf{Functional Requirements (EARS).}
\\begin{itemize}
  \\item FR-${n}.1 --- \\emph{When} the user requests \\emph{${E(f)}}, the system \\emph{shall} process the request within 2 seconds.
  \\item FR-${n}.2 --- \\emph{While} processing, the system \\emph{shall} display a progress indicator.
  \\item FR-${n}.3 --- \\emph{If} processing fails, \\emph{then} the system \\emph{shall} display a user-friendly error and log the event with a correlation ID.
\\end{itemize}`;
  }).join("\n\n");

  // ── RTM rows ─────────────────────────────────────────────────────────────
  const rtmRows = features.map((f, i) => {
    const n = i + 1;
    const short = f.length > 35 ? f.substring(0, 35) + "..." : f;
    return `FR-${n}.1 & ${E(short)} & \\S3.${n} \\\\`;
  }).join("\n");

  return `% =====================================================
% Software Requirements Specification
% Generated by SRS Generator -- IEEE 29148 compliant
% =====================================================
\\documentclass[11pt,a4paper]{report}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=1in]{geometry}
\\usepackage{titlesec,fancyhdr}
\\usepackage{tabularx,booktabs,longtable,array}
\\usepackage{hyperref,enumitem,parskip}

\\hypersetup{colorlinks=true,linkcolor=black,urlcolor=black,citecolor=black}

\\pagestyle{fancy}
\\fancyhf{}
\\rhead{SRS --- ${E(title)}}
\\lhead{Version ${E(version)}}
\\cfoot{\\thepage}

\\begin{document}

${titlePage}

\\tableofcontents
\\newpage

% =====================================================
\\chapter{Introduction}
% =====================================================

\\section{Purpose}
This Software Requirements Specification (SRS) describes the
functional and non-functional requirements of the \\textbf{${E(title)}}
system, prepared in accordance with IEEE~Std~29148-2018.

\\section{Scope}
${E(tagline || title)} is a software system that provides the following
core capabilities:
\\begin{itemize}
${features.slice(0, 4).map((f) => `  \\item ${E(f)}`).join("\n")}
\\end{itemize}

\\section{Definitions, Acronyms, and Abbreviations}
\\begin{itemize}
  \\item \\textbf{SRS} --- Software Requirements Specification
  \\item \\textbf{EARS} --- Easy Approach to Requirements Syntax
  \\item \\textbf{FMEA} --- Failure Mode and Effects Analysis
  \\item \\textbf{IEEE} --- Institute of Electrical and Electronics Engineers
  \\item \\textbf{FR} --- Functional Requirement
  \\item \\textbf{NFR} --- Non-Functional Requirement
  \\item \\textbf{RTM} --- Requirements Traceability Matrix
\\end{itemize}

\\section{References}
\\begin{itemize}
  \\item IEEE Std 29148-2018, Requirements Engineering
  \\item Project README and technical documentation
  \\item ${E(stack.join(", "))} official documentation
\\end{itemize}

% =====================================================
\\chapter{Overall Description}
% =====================================================

\\section{Product Perspective}
\\textbf{${E(title)}} is a standalone software system. It communicates
with external services via standard HTTP/HTTPS APIs and requires no
specialised hardware beyond a standard computing device.

\\section{User Classes and Characteristics}
\\begin{longtable}{|p{3cm}|p{4.5cm}|p{5.5cm}|}
\\hline
\\textbf{User Class} & \\textbf{Characteristics} & \\textbf{Privileges} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{User Class} & \\textbf{Characteristics} & \\textbf{Privileges} \\\\
\\hline
\\endhead
Administrator & Technical; manages configuration & Full access \\\\
\\hline
Regular User  & End-user of core features         & Standard role-based access \\\\
\\hline
Guest         & Unauthenticated visitor            & Read-only public content \\\\
\\hline
\\end{longtable}

\\section{Operating Environment}
\\begin{itemize}
  \\item \\textbf{Tech Stack:} ${E(stack.join(", "))}
  \\item \\textbf{Client:} Modern browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
  \\item \\textbf{Network:} HTTP/HTTPS over TCP/IP
\\end{itemize}

\\section{Assumptions and Dependencies}
\\begin{itemize}
  \\item Users have access to a modern browser and stable internet connection.
  \\item Third-party services listed in the tech stack remain available.
  \\item Stakeholders provide timely feedback during development iterations.
\\end{itemize}

% =====================================================
\\chapter{System Features}
% =====================================================

${featureSections}

% =====================================================
\\chapter{External Interface Requirements}
% =====================================================

\\section{User Interfaces}
\\begin{itemize}
  \\item The UI shall be responsive for desktop (1280px+) and mobile (320px+).
  \\item All pages shall conform to WCAG~2.1 Level~AA accessibility standards.
  \\item Forms shall validate input in real time and on submission.
\\end{itemize}

\\section{Hardware Interfaces}
No specialised hardware required beyond a standard computing device with
keyboard, mouse, or touchscreen.

\\section{Software Interfaces}
\\begin{itemize}
  \\item \\textbf{Tech Stack:} ${E(stack.join(", "))}
  \\item \\textbf{Authentication:} OAuth~2.0 / JWT-based tokens
  \\item \\textbf{Data Transport:} RESTful JSON over HTTPS
\\end{itemize}

\\section{Communications Interfaces}
All client--server communication shall use HTTPS (TLS~1.2+). REST API
responses shall use JSON with standard HTTP status codes.

% =====================================================
\\chapter{Non-Functional Requirements}
% =====================================================

\\section{Performance}
\\begin{longtable}{|p{4cm}|p{5.5cm}|p{3.5cm}|}
\\hline
\\textbf{Metric} & \\textbf{Requirement} & \\textbf{Rationale} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Metric} & \\textbf{Requirement} & \\textbf{Rationale} \\\\
\\hline
\\endhead
Page Load Time  & $\\leq$3 s on 4G           & Acceptable UX threshold \\\\
\\hline
API Response    & $\\leq$500 ms (p95)         & Industry standard       \\\\
\\hline
Concurrency     & 100+ simultaneous users     & Business requirement    \\\\
\\hline
Uptime          & 99.5\\% monthly             & SLA requirement         \\\\
\\hline
\\end{longtable}

\\section{Security}
\\begin{itemize}
  \\item Passwords shall be hashed with bcrypt (cost factor $\\geq$10).
  \\item Session tokens shall expire after 24 hours of inactivity.
  \\item CSRF protection on all state-changing operations.
  \\item SQL injection and XSS prevented through input sanitisation.
  \\item All traffic over TLS~1.2 or higher.
\\end{itemize}

\\section{Availability}
NFR-AV-1 --- The system shall maintain 99.5\\% uptime measured monthly.

% =====================================================
\\chapter{Risk, Database \\& Legal}
% =====================================================

\\section{FMEA Risk Matrix}
RPN $=$ Severity $\\times$ Occurrence $\\times$ Detection.
\\begin{longtable}{|p{2.8cm}|p{3cm}|p{2cm}|p{1cm}|p{1cm}|p{1cm}|p{1.5cm}|}
\\hline
\\textbf{Feature} & \\textbf{Failure Mode} & \\textbf{Effect} & \\textbf{Sev.} & \\textbf{Occ.} & \\textbf{Det.} & \\textbf{RPN} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{Feature} & \\textbf{Failure Mode} & \\textbf{Effect} & \\textbf{Sev.} & \\textbf{Occ.} & \\textbf{Det.} & \\textbf{RPN} \\\\
\\hline
\\endhead
${features.map((f) => {
  const short = f.length > 25 ? f.substring(0, 25) + "..." : f;
  return `${E(short)} & Data not persisted & User data loss & 8 & 3 & 4 & 96 \\\\`;
}).join("\n\\hline\n")}
\\hline
\\end{longtable}

\\section{Database Requirements}
\\begin{itemize}
  \\item All critical data shall be stored in an ACID-compliant database.
  \\item Schema changes shall be managed through versioned migrations.
  \\item Sensitive data shall be encrypted at rest.
  \\item Automated backups shall be tested quarterly.
\\end{itemize}

\\section{Legal Requirements}
\\begin{itemize}
  \\item The system shall comply with applicable data-protection regulations (GDPR, CCPA).
  \\item All third-party libraries must carry compatible open-source licences.
  \\item User data deletion requests must be fulfilled within 30 days.
\\end{itemize}

% =====================================================
\\appendix
\\chapter{Requirements Traceability Matrix}
% =====================================================

\\begin{longtable}{|p{1.5cm}|p{5cm}|p{2cm}|}
\\hline
\\textbf{FR-ID} & \\textbf{Requirement Summary} & \\textbf{Section} \\\\
\\hline
\\endfirsthead
\\hline
\\textbf{FR-ID} & \\textbf{Requirement Summary} & \\textbf{Section} \\\\
\\hline
\\endhead
${rtmRows}
\\hline
\\end{longtable}

% =====================================================
\\appendix
\\chapter{To-Be-Determined (TBD) List}
% =====================================================

\\begin{itemize}
  \\item Final hosting environment and infrastructure.
  \\item Backup and recovery policy (RPO/RTO targets).
  \\item Specific user roles and permission levels.
  \\item Data retention and archival policy.
  \\item Accepted languages and localisation scope.
\\end{itemize}

% =====================================================
\\appendix
\\chapter{Glossary}
% =====================================================

\\begin{description}
  \\item[API] Application Programming Interface.
  \\item[CRUD] Create, Read, Update, Delete.
  \\item[EARS] Easy Approach to Requirements Syntax.
  \\item[FMEA] Failure Mode and Effects Analysis.
  \\item[IEEE 29148] IEEE/ISO/IEC standard for requirements engineering (2018).
  \\item[JWT] JSON Web Token.
  \\item[REST] Representational State Transfer.
  \\item[SRS] Software Requirements Specification.
  \\item[TLS] Transport Layer Security.
\\end{description}

\\end{document}
`;
}

/* ─────────────────────────────────────────
   TEMPLATE PATCHER
───────────────────────────────────────── */
function patchTemplate(tpl, cover, parsed) {
  const title  = cover.title      || parsed.name   || "";
  const author = cover.preparedBy || parsed.author || "";
  const date   = cover.date       || todayLabel();
  return tpl
    .replace(/\\title\{[^}]*\}/,  `\\title{${E(title)}}`)
    .replace(/\\author\{[^}]*\}/, `\\author{${E(author)}}`)
    .replace(/\\date\{[^}]*\}/,   `\\date{${E(date)}}`);
}

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */
function todayLabel() {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
}

function slugify(s = "") {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/* ─────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────── */
const SECTIONS = [
  { num: "§1", label: "Introduction, Scope & Definitions" },
  { num: "§2", label: "Overall Description & User Classes" },
  { num: "§3", label: "System Features, Use Cases & EARS Requirements" },
  { num: "§4", label: "External Interface Requirements" },
  { num: "§5", label: "Non-Functional Requirements" },
  { num: "§6", label: "FMEA Risk Matrix, DB & Legal" },
  { num: "A",  label: "Requirements Traceability Matrix" },
  { num: "B",  label: "To-Be-Determined (TBD) List" },
  { num: "C",  label: "Glossary" },
];

/* ─────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────── */
export default function App({ onBack }) {
  const [cover, setCover] = useState({
    university:  "",
    title:       "",
    tagline:     "",
    version:     "",
    date:        todayLabel(),
    preparedBy:  "",
    submittedTo: "",
  });
  const [readme,       setReadme]       = useState("");
  const [template,     setTemplate]     = useState("");
  const [templateName, setTemplateName] = useState("");
  const [output,       setOutput]       = useState("");
  const [copied,       setCopied]       = useState(false);
  const [generating,   setGenerating]   = useState(false);
  const fileRef = useRef(null);

  const set = (k) => (e) => setCover((prev) => ({ ...prev, [k]: e.target.value }));
  const parsed = useMemo(() => parseReadme(readme), [readme]);

  const handleTemplate = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.endsWith(".tex")) return;
    setTemplateName(f.name);
    const r = new FileReader();
    r.onload = () => setTemplate(String(r.result || ""));
    r.readAsText(f);
  };

  const removeTemplate = () => {
    setTemplate("");
    setTemplateName("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const generate = () => {
    setGenerating(true);
    setTimeout(() => {
      const tex = template
        ? patchTemplate(template, cover, parsed)
        : buildLatex(cover, parsed);
      setOutput(tex);
      setGenerating(false);
    }, 350);
  };

  const copy = () => {
    if (!output) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(output).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }).catch(fallbackCopy);
    } else fallbackCopy();
  };

  const fallbackCopy = () => {
    const el = document.createElement("textarea");
    el.value = output;
    Object.assign(el.style, { position: "fixed", opacity: "0" });
    document.body.appendChild(el);
    el.focus(); el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const download = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/x-tex" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `${slugify(cover.title || parsed.name || "srs")}.tex`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lineCount = output ? output.split("\n").length : 0;
  const byteCount = output ? new Blob([output]).size : 0;
  const fileName  = slugify(cover.title || parsed.name || "") || "main";

  return (
    <div className="app">
      {/* ── HEADER ── */}
      <header className="masthead">
        <div className="brand">
          <div className="mark">S</div>
          <span>SRS Generator</span>
        </div>
        <div className="meta">
          <span>IEEE 29148</span>
          <span>Overleaf Ready</span>
        </div>
        {onBack && (
          <button className="back-btn" onClick={onBack}>← Back</button>
        )}
      </header>

      <main className="grid">
        {/* ═══════════════ LEFT PANE ═══════════════ */}
        <section className="pane pane-left">

          {/* Cover Page Details */}
          <div className="section">
            <h2 className="h2">Cover Page Details</h2>

            <Field label="University / College" optional>
              <input
                type="text"
                value={cover.university}
                onChange={set("university")}
                placeholder="Manipal University Jaipur"
              />
            </Field>

            <Field label="Project Title" optional>
              <input
                type="text"
                value={cover.title}
                onChange={set("title")}
                placeholder="SEHAI : Smart E-Health AI"
              />
            </Field>

            <Field label="Tagline" optional>
              <input
                type="text"
                value={cover.tagline}
                onChange={set("tagline")}
                placeholder="AI-powered voice-enabled rural healthcare assistant"
              />
            </Field>

            <div className="grid-2">
              <Field label="Version" optional>
                <input
                  type="text"
                  value={cover.version}
                  onChange={set("version")}
                  placeholder="1.0"
                />
              </Field>
              <Field label="Date" optional>
                <input
                  type="text"
                  value={cover.date}
                  onChange={set("date")}
                  placeholder={todayLabel()}
                />
              </Field>
            </div>

            <Field label="Prepared By" optional>
              <input
                type="text"
                value={cover.preparedBy}
                onChange={set("preparedBy")}
                placeholder="Mihir Sanghvi (2427010544)"
              />
            </Field>

            <Field label="Submitted To" optional>
              <input
                type="text"
                value={cover.submittedTo}
                onChange={set("submittedTo")}
                placeholder="Ms. Stuti Pandey"
              />
            </Field>
          </div>

          {/* README Input */}
          <div className="section">
            <h2 className="h2">README / Description</h2>
            <Field label="Paste your project source" required>
              <textarea
                rows={8}
                value={readme}
                onChange={(e) => setReadme(e.target.value)}
                placeholder={`# My Project\nShort description.\n\n## Features\n- Feature one\n- Feature two\n\n## Tech Stack\nReact, Node.js, ...`}
              />
            </Field>
            {parsed.name && (
              <p className="parsed-hint">
                Detected: <strong>{parsed.name}</strong>
                {parsed.features.length > 0 && ` · ${parsed.features.length} feature${parsed.features.length === 1 ? "" : "s"}`}
                {parsed.techStack.length > 0 && ` · ${parsed.techStack.length} tech item${parsed.techStack.length === 1 ? "" : "s"}`}
              </p>
            )}
          </div>

          {/* LaTeX Template */}
          <div className="section">
            <h2 className="h2">LaTeX Template</h2>
            {!templateName ? (
              <label className="upload" htmlFor="tpl-upload">
                <div className="upload-t1">Upload your .tex template</div>
                <div className="upload-t2">Optional · patches title, author and date only</div>
              </label>
            ) : (
              <label className={"upload upload-loaded"} htmlFor="tpl-upload">
                <div className="upload-t1">{templateName}</div>
                <div className="upload-t2">
                  Loaded · will patch title / author / date&nbsp;
                  <span
                    onClick={(e) => { e.preventDefault(); removeTemplate(); }}
                    style={{ cursor: "pointer", textDecoration: "underline" }}
                  >
                    Remove
                  </span>
                </div>
              </label>
            )}
            <input
              ref={fileRef}
              id="tpl-upload"
              type="file"
              accept=".tex"
              onChange={handleTemplate}
              style={{ display: "none" }}
            />
          </div>

          {/* Generate Button */}
          <div className="section">
            <button className="btn" onClick={generate} disabled={generating}>
              {generating ? "Generating…" : "Generate SRS Document"}
            </button>
          </div>

          {/* TOC */}
          <div className="section">
            <h2 className="h2">What gets generated</h2>
            <ol className="toc">
              {SECTIONS.map((s) => (
                <li key={s.num}>
                  <span className="toc-num">{s.num}</span>
                  <span>{s.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ═══════════════ RIGHT PANE ═══════════════ */}
        <section className="pane pane-right">
          <div className="output-head">
            <div>
              <h2 className="h2">LaTeX Output</h2>
              <p className="output-meta">
                {output
                  ? `${lineCount} lines · ${(byteCount / 1024).toFixed(1)} KB · ready for Overleaf`
                  : "Fill in the form on the left and click Generate."}
              </p>
            </div>
            <div className="actions">
              <button className="btn-ghost" onClick={copy} disabled={!output}>
                {copied ? "Copied!" : "Copy"}
              </button>
              <button className="btn-solid" onClick={download} disabled={!output}>
                Download .tex
              </button>
            </div>
          </div>

          <div className="code-wrap">
            <div className="code-bar">
              <span className="file">{fileName}.tex</span>
              <span>UTF-8 · LaTeX</span>
            </div>

            {output ? (
              <CodeView code={output} />
            ) : (
              <div className="empty">
                <div className="empty-icon">{ }</div>
                <div className="empty-t1">No document yet</div>
                <div className="empty-t2">
                  Paste a README and press <em>Generate SRS Document</em>.
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

/* ─────────────────────────────────────────
   SUB-COMPONENTS
───────────────────────────────────────── */
function Field({ label, optional, required, children }) {
  return (
    <div className="field">
      <div className="field-row">
        <label>{label}</label>
        {optional  && <span className="opt">optional</span>}
        {required  && <span className="opt">required</span>}
      </div>
      {children}
    </div>
  );
}

function CodeView({ code }) {
  const lines = code.split("\n");
  return (
    <div className="code-body">
      <div className="gutter">
        {lines.map((_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <pre className="code">{code}</pre>
    </div>
  );
}
