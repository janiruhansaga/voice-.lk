# Voice Text Application

A real-time Speech-to-Text web application using the Web Speech API.

## Running the Application

Modern browsers often block microphone access for files opened directly from the hard drive (e.g., `file://...`). To use the microphone, you must serve the application files via a local web server (using `http://localhost`).

### Option 1: Using the included Server Script (Recommended)
1. Ensure you have Node.js installed.
2. Open a terminal in this directory.
3. Run the following command:
   ```bash
   node server.js
   ```
4. Open your browser and navigate to:
   [http://localhost:8080](http://localhost:8080)

### Option 2: Using VS Code Live Server
If you use Visual Studio Code:
1. Install the "Live Server" extension.
2. Right-click `index.html` and select "Open with Live Server".

## Files
- `index.html`: The main user interface.
- `style.css`: Stylesheet for the modern card design.
- `script.js`: Logic for speech recognition.
- `server.js`: Simple utility to run the app locally.
