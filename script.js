/**
 * Speech to Text Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const resultText = document.getElementById('resultText');
    const interimText = document.getElementById('interimText');
    const btnStart = document.getElementById('btnStart');
    const btnStop = document.getElementById('btnStop');
    const btnClear = document.getElementById('btnClear');
    const btnCopy = document.getElementById('btnCopy');
    const btnExport = document.getElementById('btnExport');
    const statusIndicator = document.getElementById('statusIndicator');
    const errorMessage = document.getElementById('errorMessage');
    const languageSelect = document.getElementById('languageSelect');

    // Check browser support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        showError("Your browser does not support the Web Speech API. Please try Google Chrome, Edge, or Safari.");
        btnStart.disabled = true;
        return;
    }

    // Initialize Recognition
    const recognition = new SpeechRecognition();
    recognition.continuous = true; // Keep listening even after current sentence
    recognition.interimResults = true; // Show results while speaking

    // Set initial language from dropdown
    recognition.lang = languageSelect.value;

    let isListening = false;
    let finalTranscript = '';

    // --- Event Listeners ---

    // Language change listener
    languageSelect.addEventListener('change', () => {
        recognition.lang = languageSelect.value;
        console.log(`Language changed to: ${recognition.lang}`);

        // If currently listening, restart to apply language change? 
        // Usually required for Web Speech API to pick up new lang.
        if (isListening) {
            recognition.stop();
            // Logic: stop() -> onend() -> we could auto-restart if we wanted?
            // For now, let's just let the user restart, or alert them.
            // Better UX: Just restart automatically if listening.
        }
    });

    btnStart.addEventListener('click', async () => {
        errorMessage.classList.add('hidden');

        // 1. Check Internet Connection
        if (!navigator.onLine) {
            showError("You appear to be offline. The Web Speech API requires an active internet connection.");
            return;
        }

        // 2. Check Input Devices
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const hasMic = devices.some(device => device.kind === 'audioinput');
            if (!hasMic) {
                showError("No microphone detected on your system.");
                return;
            }
        } catch (e) {
            console.warn("Could not check devices:", e);
        }

        try {
            recognition.start();
        } catch (err) {
            console.warn("Recognition already started or error: ", err);
        }
    });

    btnStop.addEventListener('click', () => {
        recognition.stop();
    });

    btnClear.addEventListener('click', () => {
        finalTranscript = '';
        resultText.innerText = '';
        interimText.innerText = '';
        resultText.focus(); // Keep focus
    });

    // --- Recognition Events ---

    recognition.onstart = () => {
        isListening = true;
        updateUIState(true);
        console.log('Voice recognition activated. Try speaking into the microphone.');
    };

    recognition.onend = () => {
        if (isListening && recognition.lang !== languageSelect.value) {
            // This case handles if we stopped ON PURPOSE to change language
            // But simpler implementation: just let it stop. User can hit start again.
        }

        isListening = false;
        updateUIState(false);
        console.log('Voice recognition stopped.');

        // Auto-restart check could go here if we implemented a "restart needed" flag.
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript + ' ';
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        // Update the DOM
        // We accumulate final transcript in our variable, but we also respect manual edits
        // Ideally, we append to the existing text in the div

        // Simple approach: append final text to the box and keep our local var updated
        // However, if user edits text, our local 'finalTranscript' might be out of sync.
        // Let's just append the *new* final chunk to the visible text.

        // Actually, for a simple robust solution:
        // 1. Display content = (Previous Final) + (Current Final Chunk) -> This logic is complex if we allow editing.
        // 2. Standard approach for these demos: Just display what the API gives us.

        // Let's refine the specific display logic to support the prompt's "Live Preview" well.

        if (finalTranscript) {
            // Check if we need to append to the existing manual changes?
            // For now, let's treat the div as the source of truth for "past" text, 
            // and we ONLY append NEW final results.

            // To do this correctly without overwriting user edits:
            // The API returns *all* results in the current session if continuous=false, 
            // but with continuous=true, resultIndex tells us where to start.
        }

        // Re-display logic:
        // format: [Existing Text] [New Final Text] [Interim Text]

        // Actually, the simplest UX for "Speech to Text" is:
        // - Final results get appended to the main box.
        // - Interim results show in a placeholder or separate span.

        // Let's handle the Text updates safely:
        if (event.results[event.resultIndex].isFinal) {
            // Append the FINAL transcript of this sentence to the main div
            // We use innerText to preserve safety, but add a space
            const newSentence = event.results[event.resultIndex][0].transcript;
            resultText.innerText = (resultText.innerText + ' ' + newSentence).trim();
            // Clear interim
            interimText.innerText = '';

            // Reset finalTranscript for next pass if needed, though 'continuous' handles it.
            // We don't really need the global 'finalTranscript' variable if we just append to DOM.
        } else {
            // Show interim
            interimText.innerText = interimTranscript;
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error detected: ' + event.error);
        if (event.error === 'no-speech') {
            // Ignore, just silence
        } else if (event.error === 'audio-capture') {
            showError("No microphone was found. Ensure that a microphone is installed and that microphone settings are configured correctly.");
            updateUIState(false);
        } else if (event.error === 'not-allowed') {
            showError("Microphone access is blocked. Please check:\n1. Browser permissions (click lock icon in address bar).\n2. Windows Privacy Settings -> Microphone -> 'Let desktop apps access your microphone'.");
            updateUIState(false);
        } else if (event.error === 'network') {
            showError("Network Error: Could not connect to Google's Speech Servers.\n1. Check your internet connection.\n2. Disable any VPN or Proxy.\n3. Try selecting 'English (US)' to see if it works.");
            updateUIState(false);
        } else {
            showError("Error: " + event.error);
            updateUIState(false);
        }
    };

    // --- Action Buttons ---

    // Copy Text
    btnCopy.addEventListener('click', () => {
        const text = resultText.innerText;
        if (!text) return;

        navigator.clipboard.writeText(text).then(() => {
            const originalHTML = btnCopy.innerHTML;
            btnCopy.innerHTML = 'Copied!';
            setTimeout(() => {
                btnCopy.innerHTML = originalHTML;
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            showError("Failed to copy text.");
        });
    });

    // Export PDF
    btnExport.addEventListener('click', () => {
        const text = resultText.innerText;

        if (!text.trim()) {
            showError("No text to export.");
            return;
        }

        // Create a temporary container to format the PDF content like a document
        const element = document.createElement('div');
        element.innerHTML = `
            <h2 style="text-align: center; margin-bottom: 20px; font-family: 'Inter', sans-serif;">Voice Transcription</h2>
            <div style="font-size: 14px; line-height: 1.6; font-family: 'Inter', sans-serif; white-space: pre-wrap; color: #000;">
                ${text}
            </div>
            <div style="margin-top: 30px; font-size: 10px; color: #666; text-align: right;">
                Generated by Voice Text App
            </div>
        `;

        // Style the container to simulate a page
        element.style.width = '100%';
        element.style.padding = '20px';
        element.style.backgroundColor = 'white';

        const opt = {
            margin: 0.5,
            filename: 'transcription.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, letterRendering: true }, // letterRendering helps with text
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        // Use html2pdf to render the specific element
        html2pdf().set(opt).from(element).save().then(() => {
            // Success
        }).catch(err => {
            console.error("PDF Export Error:", err);
            showError("Failed to export PDF.");
        });
    });

    // --- Helper Functions ---

    function updateUIState(listening) {
        if (listening) {
            btnStart.disabled = true;
            btnStart.classList.add('hidden'); // Optional: hide start, show stop?
            // Or just disable/enable
            btnStop.disabled = false;

            statusIndicator.textContent = 'Listening...';
            statusIndicator.classList.remove('stopped');
            statusIndicator.classList.add('listening');
        } else {
            btnStart.disabled = false;
            btnStart.classList.remove('hidden');

            btnStop.disabled = true;

            statusIndicator.textContent = 'Stopped';
            statusIndicator.classList.remove('listening');
            statusIndicator.classList.add('stopped');

            interimText.innerText = ''; // Clear interim on stop
        }
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
    }
});
