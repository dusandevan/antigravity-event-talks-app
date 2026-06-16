# BigQuery Release Notes Explorer

A modern, highly interactive, and responsive web application built using Python Flask, vanilla HTML5, CSS3, and JavaScript. It connects to the official Google Cloud BigQuery Release Notes RSS feed, parses the entries, splits them by date and category, and allows you to easily search, filter, and share updates on Twitter/X.

## Features

- **Dynamic Feed Parser**: Fetches Google Cloud's RSS feed, parses the Atom entries, and groups them dynamically into granular sub-updates.
- **Advanced Filtering**: Categorize releases by Features, Issues, Changes/Deprecations, and General Info.
- **Real-Time Search**: Search through release note titles, body texts, and dates with live keyword highlighting.
- **Glassmorphic UI**: Beautiful responsive design with custom slow-rotating gradients, glow backgrounds, and dark/light theme support.
- **Draft Composer Modal**: View a link preview cards, write/edit a tweet draft, and track character limits with an SVG-rendered circular progress ring.
- **One-Click Share**: Seamless integration with Twitter/X Web Intents to tweet selected updates.
- **Refresh Control**: Instantly fetch the latest release logs with a responsive spinning reload button.

---

## Directory Structure

```text
agy-cli-projects/
│
├── app.py                  # Python Flask server & RSS parsing pipeline
├── templates/
│   └── index.html          # Main HTML5 layout and modal overlays
├── static/
│   ├── css/
│   │   └── style.css       # Core design system stylesheet & animations
│   └── js/
│       └── app.js          # Client-side routing, filters, and Tweet actions
├── .gitignore              # Git ignore rules configuration
└── README.md               # Project documentation
```

---

## Getting Started

### Prerequisites

You need **Python 3.8+** installed on your machine.

### Installation

1. Clone or download this project workspace.
2. Install the required dependencies:
   ```bash
   pip install flask requests beautifulsoup4
   ```

### Running the App

1. Run the Flask application:
   ```bash
   python app.py
   ```
2. Open your web browser and go to:
   ```text
   http://127.0.0.1:5000
   ```

---

## Architecture Breakdown

### Server-Side
[app.py](file:///c:/antigravity/agy-cli-projects/app.py) handles requesting the Google Cloud RSS feed, utilizing `xml.etree.ElementTree` and `BeautifulSoup` to split text blocks by headers (`<h3>`) into structured update nodes. These updates are exposed as a JSON payload at the `/api/release-notes` API route.

### Client-Side
[app.js](file:///c:/antigravity/agy-cli-projects/static/js/app.js) loads and caches the feed, controls search indexes, executes highlighted rendering, toggles theme modes, and implements the character-limit calculations (maximum 280 characters including the docs link URL) inside the compose overlay.

---

## License

This project is licensed under the MIT License.
