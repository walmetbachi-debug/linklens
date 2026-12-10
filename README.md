LinkLens 🔐

URL Security Inspector

LinkLens is a browser-based URL security inspection tool that analyses suspicious links using local heuristic checks.

It helps users identify potentially suspicious URL characteristics without opening or visiting the submitted link.

Features

- HTTPS encryption detection
- IP address hostname identification
- Embedded credential detection
- Punycode domain detection
- Suspicious URL pattern analysis
- Brand impersonation indicators
- Excessive subdomain detection
- URL length analysis
- Character-trickery detection

How It Works

LinkLens analyses the submitted URL locally in the browser.

Its detection engine evaluates different URL characteristics and assigns severity levels to findings.

The application produces a trust score from 0 to 100, alongside individual security checks explaining the findings.

A higher score means fewer warning indicators were detected.

Privacy

- No external threat-intelligence APIs.
- No URL submission to external scanning services.
- No automatic visiting of submitted links.
- Analysis runs locally in the browser.

Technology

- React
- Vite
- Tailwind CSS
- JavaScript/TypeScript project tooling

Testing

The project includes automated tests covering URL parsing, suspicious patterns, brand impersonation, IP classification, and other detection scenarios.

Limitations

LinkLens uses heuristic analysis only.

It does not establish whether a website is genuinely safe or malicious. A high trust score is not a guarantee of safety.

It does not currently provide live threat-intelligence reputation checks.

Project Status

Active development.

Built by Walmet.
