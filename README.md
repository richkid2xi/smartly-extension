<div align="center">
  <img src="public/icons/icon128.png" alt="Smart.ly Logo" width="128" />
  <h1>Smart.ly</h1>
  <p><strong>A smart, automated lecturer evaluation assistant for the GCTU Student Portal.</strong></p>

  <p>
    <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-blue.svg?cacheSeconds=2592000" />
    <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg" />
    <img alt="Platform" src="https://img.shields.io/badge/platform-Chrome_Extension-success.svg" />
  </p>
</div>

---

## Overview

**Smart.ly** takes the hassle out of end-of-semester course evaluations at the Ghana Communication Technology University (GCTU). 

Designed to seamlessly integrate with the GCTU SIP portal, Smart.ly provides a sleek, modern popup interface where you can bulk-assign performance tiers (e.g., "Excellent", "Good") to your lecturers. Smart.ly then uses intelligent text-matching and a floating web assistant to automatically fill out the tedious evaluation forms on your behalf—while leaving the final "Submit" button to you, keeping you entirely in control.

---

## Features

- **Intelligent Form Filling:** Automatically fills out standard and custom radio-button evaluation grids based on your preferred tier.
- **Smart Fallbacks:** Dynamically handles unexpected or edge-case questions (like percentage-based grids) without breaking.
- **Premium UI/UX:** A stunning, modern Chrome Extension popup built with React and Tailwind CSS, featuring beautiful micro-animations, customizable dark/light modes, and hover effects.
- **Floating Web Assistant:** An interactive, animated floating widget on the portal page that keeps you informed of the automation status (Happy/Sad states).
- **Celebratory Feedback:** Built-in lightweight confetti and satisfying sound effects for a premium user experience when forms are completed.
- **Privacy First:** 100% local automation. No telemetry, no external servers, and no tracking.

---

## Screenshots

*Here is a preview of Smart.ly in action:*

- **Popup Dashboard:**
  ![Popup Dashboard](screenshots/popup.png)
- **Happy Assistant State:**
  ![Happy Assistant State](screenshots/happy-assistant.png)
- **In-Action Form Filling:**
  ![In-Action Form Filling](screenshots/action.png)
- **Confetti-Clicking-Animation:**
  ![Confetti-Clicking-Animation](screenshots/happy-assistant-confetti.png)

---

## Installation

Since Smart.ly is currently in beta/open-source release, you can install it manually by loading it into Chrome as an "Unpacked Extension".

1. **Download the Release:** Download the latest `Smartly-v1.0.0.zip` from the [GitHub Releases](https://github.com/your-username/smartly/releases) page.
2. **Extract:** Extract the ZIP file to a folder on your computer.
3. **Open Chrome Extensions:** Open Google Chrome and navigate to `chrome://extensions/`.
4. **Enable Developer Mode:** Toggle the **Developer mode** switch in the top right corner.
5. **Load Unpacked:** Click the **Load unpacked** button in the top left and select the folder where you extracted Smart.ly.
6. **Pin to Toolbar:** Click the puzzle icon in Chrome's top bar and pin Smart.ly for easy access!

---

## How to Use

1. Log into your **GCTU Student Portal**.
2. Navigate to the **Course Evaluation** section (List View).
3. Click the **Smart.ly extension icon** in your browser toolbar.
4. The extension will automatically detect all your available courses. Select a performance tier (e.g., "Good", "Excellent") for each lecturer using the beautiful dropdowns.
5. Click the play/action button next to a course.
6. Smart.ly will automatically navigate to the form, fill all the radio buttons instantly, and show a confetti celebration! 
7. Review the answers and manually click **Submit** on the portal page.

For a more detailed, non-technical walkthrough, check out the [User Guide (GUIDE.md)](GUIDE.md).

---

## Requirements & Compatibility

- **Browser:** Google Chrome (Version 88 or newer), Microsoft Edge, or Brave.
- **Platform:** Designed specifically for the Ghana Communication Technology University (GCTU) SIP Portal. 

---

## Project Structure

```text
/
├── manifest.json         # Extension manifest (v3)
├── src/
│   ├── popup/            # React UI for the extension popup
│   ├── content/          # Content scripts (Widget, Route Watcher, Scrapers)
│   └── shared/           # Shared types and utilities
├── public/               # Static assets (icons, etc.)
└── package.json          # Node dependencies
```

---

## Privacy Statement

**Smart.ly does not collect, store, or transmit any of your personal data.** 
The extension operates entirely locally within your browser. It only reads the DOM of the GCTU portal to identify course names, lecturer names, and form fields to automate the clicking process. 

---

## Known Limitations

- **Portal Specificity:** Smart.ly relies on the exact DOM structure of the GCTU portal as of late 2026. If the university significantly updates the portal UI, the extension may require an update.
- **Manual Submission:** By design, Smart.ly will fill the forms but will *not* click the final Submit button. This ensures you always have a chance to review the evaluation.

---

## Contributing

Contributions, issues, and feature requests are welcome! 
Feel free to check the [issues page](https://github.com/your-username/smartly/issues) if you want to contribute. 

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<div align="center">
  <i>Built with modern web tools for GCTU Students.</i>
</div>
