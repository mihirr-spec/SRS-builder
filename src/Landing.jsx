import "./Landing.css";

export default function Landing({ onOpenApp }) {
  return (
    <div className="landing">

      {/* ──────────── NAV ──────────── */}
      <nav className="nav">
        <div className="nav-inner">
          <a href="#" className="brand" onClick={(e) => e.preventDefault()}>
            <span className="mark">S</span>
            <span>SRS Generator</span>
          </a>
          <ul className="nav-links">
            <li><a href="#features">Features</a></li>
            <li><a href="#how">How it works</a></li>
            <li><a href="#contents">What's inside</a></li>
          </ul>
          <button className="nav-cta" onClick={onOpenApp}>
            Open app
          </button>
        </div>
      </nav>

      {/* ──────────── HERO ──────────── */}
      <header className="hero container">
        <div className="badge">
          <span className="dot" />
          IEEE 29148 · Overleaf Ready
        </div>
        <h1>README to LaTeX,<br />in one&nbsp;paste.</h1>
        <p className="lede">
          Paste a project README. Get a 600-line, IEEE&nbsp;29148-compliant
          Software Requirements Specification — formatted, sectioned, and
          ready to compile in Overleaf.
        </p>
        <div className="actions">
          <button className="btn-primary" onClick={onOpenApp}>
            Generate your SRS
          </button>
          <a href="#how" className="btn-secondary">
            See how it works
          </a>
        </div>
        <div className="meta-row">
          <div className="meta-item"><span className="k">100%</span>&nbsp;client-side</div>
          <div className="meta-item"><span className="k">0</span>&nbsp;backend</div>
          <div className="meta-item"><span className="k">9</span>&nbsp;sections + 3 appendices</div>
        </div>
      </header>

      {/* ──────────── DEMO ──────────── */}
      <section className="demo-wrap container">
        <div className="demo">
          <div className="demo-bar">
            <div className="dots"><span /><span /><span /></div>
            <span>srs-generator.app</span>
          </div>
          <div className="demo-body">
            <div className="demo-left">
              <div className="demo-label">Input — README</div>
              <textarea
                rows={6}
                readOnly
                defaultValue={`# SEHAI\nAI-Powered Voice-Enabled Rural Healthcare Assistant.\n\n## Features\n- Voice-first triage\n- Multilingual support\n- Offline-ready`}
              />
              <div className="demo-fields">
                <input type="text" readOnly defaultValue="University — Manipal University Jaipur" />
                <input type="text" readOnly defaultValue="Prepared by — Mihir Sanghvi (2427010544)" />
              </div>
            </div>
            <div className="demo-right">
              <pre className="demo-output">
                <span className="c">{"% IEEE 29148 — Overleaf ready\n"}</span>
                <span className="k">{"\\documentclass"}</span>{"[11pt,a4paper]{report}\n"}
                <span className="k">{"\\usepackage"}</span>{"{geometry,titlesec}\n\n"}
                <span className="k">{"\\title"}</span>{"{SEHAI : Smart E-Health AI}\n"}
                <span className="k">{"\\author"}</span>{"{Mihir Sanghvi}\n"}
                <span className="k">{"\\date"}</span>{"{May 25, 2026}\n\n"}
                <span className="k">{"\\begin"}</span>{"{"}<span className="a">{"document"}</span>{"}\n"}
                <span className="k">{"\\maketitle\n\\tableofcontents\n\n"}</span>
                <span className="k">{"\\chapter"}</span>{"{Introduction}\n"}
                <span className="k">{"\\section"}</span>{"{Purpose}\n"}
                {"This SRS describes the functional and\nnon-functional requirements of SEHAI,\nprepared per IEEE Std 29148-2018.\n\n"}
                <span className="k">{"\\chapter"}</span>{"{System Features}\n"}
                <span className="k">{"\\subsection"}</span>{"{Voice-first triage}\n"}
                {"FR-1.1 — When the user requests voice\ntriage, the system shall respond\nwithin 2 seconds...\n"}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* ──────────── FEATURES ──────────── */}
      <section className="features" id="features">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Why it exists</div>
            <h2>Built for the night before submission.</h2>
          </div>
          <div className="feature-grid">
            <Feature
              num="01"
              title="Standards-compliant"
              body="Every document follows the IEEE 29148 structure — title page, scope, EARS-format requirements, FMEA matrix, traceability appendix."
            />
            <Feature
              num="02"
              title="Runs in your browser"
              body="No backend, no API key, no account. Everything happens client-side — your README never leaves your machine."
            />
            <Feature
              num="03"
              title="Patches your template"
              body="Upload your university's .tex template and we'll patch only the title, author, and date fields — leaving your formatting intact."
            />
          </div>
        </div>
      </section>

      {/* ──────────── HOW IT WORKS ──────────── */}
      <section className="how" id="how">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">How it works</div>
            <h2>Four steps. No friction.</h2>
          </div>
          <div className="how-grid">
            <Step n="01" title="Paste README"    body="Drop in any README or freeform project description." />
            <Step n="02" title="Fill cover"       body="University, title, version, author — seven optional fields." />
            <Step n="03" title="Generate"         body="Click once. A 600-line LaTeX document appears instantly." />
            <Step n="04" title="Compile"          body="Paste into Overleaf. Compile. Submit." last />
          </div>
        </div>
      </section>

      {/* ──────────── CONTENTS ──────────── */}
      <section className="contents" id="contents">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">What's inside</div>
            <h2>Nine sections. Three appendices.</h2>
          </div>
          <ul className="toc-grid">
            <TocItem num="§1" label="Introduction, Scope & Definitions" />
            <TocItem num="§2" label="Overall Description & User Classes" />
            <TocItem num="§3" label="System Features & EARS Requirements" />
            <TocItem num="§4" label="External Interface Requirements" />
            <TocItem num="§5" label="Non-Functional Requirements" />
            <TocItem num="§6" label="FMEA Risk Matrix, DB & Legal" />
            <TocItem num="A"  label="Requirements Traceability Matrix" />
            <TocItem num="B"  label="To-Be-Determined (TBD) List" />
            <TocItem num="C"  label="Glossary" />
            <TocItem num="+"  label="Auto-generated title page" />
          </ul>
        </div>
      </section>

      {/* ──────────── CTA ──────────── */}
      <section className="cta" id="cta">
        <div className="container">
          <h2>Generate your SRS now.</h2>
          <p>Free. No signup. No backend.</p>
          <div className="actions">
            <button className="btn-primary" onClick={onOpenApp}>
              Open the generator →
            </button>
            <a href="#features" className="btn-secondary">
              Learn more
            </a>
          </div>
        </div>
      </section>

      {/* ──────────── FOOTER ──────────── */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="brand">
            <span className="mark">S</span>
            <span>SRS Generator</span>
          </div>
          <ul>
            <li><a href="#features">Features</a></li>
            <li><a href="#how">How it works</a></li>
            <li><a href="#contents">Contents</a></li>
          </ul>
          <div>© 2026</div>
        </div>
      </footer>
    </div>
  );
}

/* ─────────────────────────────────────────
   SUB-COMPONENTS
───────────────────────────────────────── */
function Feature({ num, title, body }) {
  return (
    <div className="feature">
      <div className="num">{num}</div>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

function Step({ n, title, body, last }) {
  return (
    <div className={"step" + (last ? " step-last" : "")}>
      <div className="n">Step {n}</div>
      <h4>{title}</h4>
      <p>{body}</p>
    </div>
  );
}

function TocItem({ num, label }) {
  return (
    <li>
      <span className="toc-num">{num}</span>
      <span className="toc-label">{label}</span>
    </li>
  );
}
