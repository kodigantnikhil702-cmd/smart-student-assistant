# Smart Student Assistant

A responsive, browser-based dashboard that helps students organize exams, assignments, focus sessions, expenses, and study questions.

**Author:** 360

## Features

- **Exam and assignment tracker:** Add deadlines and see live countdowns.
- **Study-next suggestion:** Highlights the nearest upcoming deadline.
- **Deadline highlighting:** Marks items due within three days.
- **Focus timer:** 25-minute focus sessions with pause and reset controls, followed by a five-minute break reminder.
- **Expense tracker:** Record expenses and view the current month's total in Indian rupees (₹).
- **Student AI chatbot:** Ask study questions and get general student guidance.
- **Photo question solver:** Select multiple question images and process them one by one.

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Browser `localStorage`
- Google Gemini API when run outside a Claude artifact environment

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern web browser.
3. The dashboard, deadline tracker, focus timer, and expense tracker run in the browser.

No build step or package installation is required.

## Configure AI features

When the app runs outside a Claude artifact environment, the chatbot and photo solver use the Google Gemini API.

1. Create an API key through [Google AI Studio](https://aistudio.google.com/).
2. Open the app and enter the key when prompted.
3. The app stores the key in that browser's `localStorage` for later use.

The app currently tries `gemini-flash-latest` and then `gemini-3.5-flash-lite`.

**Security and privacy notes**

- Do not paste your API key into source code or commit it to GitHub.
- The key is stored in browser `localStorage), which is not secure secret storage. Use this only on a trusted device; clear the stored key when finished on a shared device.
- Chat requests include the question, saved deadlines, and saved expenses. Photo questions are sent to the configured AI provider for processing.
- Tasks, expenses, and the saved key are stored locally in the browser. They are not backed up or synchronized to a cloud account by this project.

## Project files

- `index.html` — page structure and dashboard controls
- `style.css` — responsive visual styling
- `app.js` — timers, local storage, expense tracking, chatbot, and photo-question logic
- `LICENSE` — MIT License

## Roadmap

- [ ] Add a backend so users do not need to provide their own API key
- [ ] Add secure account-based sync across devices
- [ ] Add attendance and GPA tracking

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).
