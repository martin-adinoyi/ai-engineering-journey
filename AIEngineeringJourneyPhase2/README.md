# Undertone

Undertone is a small web app for reading the tone and likely intent of a message
or conversation. Create a space for a person, a situation, or your own
reflections; each space keeps its context and analysis history in this browser.

## Run locally

1. Add your Google AI Studio key to the repository-root `.env` file:

   ```text
   GEMINI_API_KEY=your_api_key
   ```

2. From the repository root, start the app:

   ```powershell
   .venv\Scripts\python.exe AIEngineeringJourneyPhase2\sentiment-classifier.py
   ```

3. Open <http://127.0.0.1:5000>.

Set `GEMINI_MODEL` in `.env` to use a different Gemini model; the default is
`gemini-2.5-flash`.

Spaces and analyses are stored in browser local storage. Pasted conversations
and optional space context are sent to the Gemini API for analysis. The result
is a text-based interpretation, not a definitive claim about a person's
thoughts or feelings. Avoid pasting highly sensitive information.
