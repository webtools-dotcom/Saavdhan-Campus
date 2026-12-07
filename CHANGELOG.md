# Changelog

## 1.0.0 (2026-12-07)

### Added

- Student report page: free text in English, Hindi or Marathi, or an offline form. A Gemini agent
  extracts the facts; rule code gives the NRCP 2019 exposure category and vaccine dates.
- Nodal officer dashboard: campus map, logbook, dose adherence, repeat dogs and an eight-check
  compliance score, refreshed every 5 seconds.
- Officer actions behind a PIN: mark doses taken, report to the municipality, record the dog outcome,
  log an inspection, close a case, reset the demo.
- Dog photo: Gemini vision turns a photo into features used to link repeat dogs. The photo is not
  stored.
- Firestore storage shared across devices, with an in-memory fallback.
- Gemini safety settings on every call (block only high-probability harm, so wound descriptions
  still go through).

- NMIET Talegaon live pilot tab on the officer desk: a satellite map of the real campus, reports
  filed from `/?campus=nmiet`, kept apart from the demo data. Sample data appears only behind a
  switch and is labelled as sample data on screen.
- Redesigned interface: split report layout with a step timeline, KPI strip, site-plan campus map
  with dog routes, consistent light and dark themes, reduced motion respected.

### Fixed

- Dates use India time, so a bite at 1:30 AM is not logged as the previous day.
- Case numbers are unique.
- The dashboard no longer flickers back to old data after an officer action.
- The dashboard allows 120 reads a minute per IP, so shared campus Wi-Fi does not hit the rate limit.
