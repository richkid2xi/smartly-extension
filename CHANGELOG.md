# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v1.0.0] - 2026-08-05

### Added
- **Popup Dashboard:** A modern, beautiful dashboard built with React and Tailwind CSS to manage evaluation tiers for all courses simultaneously.
- **Smart Form Filler:** Intelligent DOM scraping and form filling that matches radio buttons to preferred rating tiers seamlessly.
- **Smart Fallback System:** Dynamically parses percentage-based options (e.g., "100%", "90%") when standard word-based choices are not available.
- **Floating Web Assistant:** An interactive on-page widget that tracks application state (Happy/Sad) based on the user's current view within the portal.
- **Celebratory Feedback:** Built-in instant confetti animations and UI sound effects upon successfully completing a form.
- **Dark & Light Mode:** Fully responsive theme switching that saves to Chrome local storage.

### Improved
- **Speed & Reliability:** Migrated from a font-based icon setup to embedded SVGs and disabled Web Workers for Confetti, resulting in zero network latency when rendering the Floating Assistant.
- **Form Parsing Logistics:** Added resilient parsing that strips out redundant "Course" text prefixes, displaying full, clean course titles elegantly within hover tooltips.

### Fixed
- Widget state synchronization errors that caused the "Happy" state to persist incorrectly across non-evaluation pages.
- Content script invalidation handling, which now gracefully prompts the user to refresh the page when the extension updates in the background.
