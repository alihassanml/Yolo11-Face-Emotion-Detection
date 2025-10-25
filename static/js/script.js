// Global variables
let video = null;
let canvas = null;
let ctx = null;
let stream = null;
let detectionInterval = null;
let isDetecting = false;
let updateInterval = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('Face Emotion Detection App Initialized');

    // Get DOM elements
    video = document.getElementById('videoElement');
    canvas = document.getElementById('canvasElement');
    ctx = canvas.getContext('2d');

    // Setup event listeners
    setupEventListeners();

    // Start updating statistics
    startStatsUpdate();
});

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    const startButton = document.getElementById('startButton');
    const stopButton = document.getElementById('stopButton');
    const captureButton = document.getElementById('captureButton');
    const resetButton = document.getElementById('resetStats');

    if (startButton) {
        startButton.addEventListener('click', startCamera);
    }

    if (stopButton) {
        stopButton.addEventListener('click', stopCamera);
    }

    if (captureButton) {
        captureButton.addEventListener('click', toggleDetection);
    }

    if (resetButton) {
        resetButton.addEventListener('click', resetStats);
    }
}

/**
 * Start camera stream
 */
async function startCamera() {
    try {
        // Request camera access
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user'
            },
            audio: false
        });

        // Set video source
        video.srcObject = stream;

        // Wait for video to load
        await new Promise((resolve) => {
            video.onloadedmetadata = () => {
                resolve();
            };
        });

        // Set canvas size to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Show video and canvas
        video.classList.add('active');
        canvas.classList.add('active');

        // Hide start screen
        const startScreen = document.getElementById('startScreen');
        if (startScreen) {
            startScreen.classList.add('hidden');
        }

        // Show control buttons
        const stopButton = document.getElementById('stopButton');
        const captureButton = document.getElementById('captureButton');
        if (stopButton) stopButton.style.display = 'inline-flex';
        if (captureButton) captureButton.style.display = 'inline-flex';

        // Update status
        updateStatus(true, 'Live');

        // Start detection automatically
        startDetection();

        console.log('Camera started successfully');
    } catch (error) {
        console.error('Error accessing camera:', error);
        alert('Could not access camera. Please ensure you have granted camera permissions.');
    }
}

/**
 * Stop camera stream
 */
function stopCamera() {
    // Stop detection
    stopDetection();

    // Stop video stream
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    // Hide video and canvas
    video.classList.remove('active');
    canvas.classList.remove('active');

    // Show start screen
    const startScreen = document.getElementById('startScreen');
    if (startScreen) {
        startScreen.classList.remove('hidden');
    }

    // Hide control buttons
    const stopButton = document.getElementById('stopButton');
    const captureButton = document.getElementById('captureButton');
    if (stopButton) stopButton.style.display = 'none';
    if (captureButton) captureButton.style.display = 'none';

    // Update status
    updateStatus(false, 'Offline');

    console.log('Camera stopped');
}

/**
 * Start emotion detection
 */
function startDetection() {
    if (isDetecting) return;

    isDetecting = true;

    // Process frames every 200ms (5 FPS for detection)
    detectionInterval = setInterval(async () => {
        await processFrame();
    }, 200);

    // Update button
    const captureButton = document.getElementById('captureButton');
    if (captureButton) {
        captureButton.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="6" y="4" width="4" height="16" fill="currentColor"/>
                <rect x="14" y="4" width="4" height="16" fill="currentColor"/>
            </svg>
            Pause
        `;
    }

    console.log('Detection started');
}

/**
 * Stop emotion detection
 */
function stopDetection() {
    if (!isDetecting) return;

    isDetecting = false;

    if (detectionInterval) {
        clearInterval(detectionInterval);
        detectionInterval = null;
    }

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update button
    const captureButton = document.getElementById('captureButton');
    if (captureButton) {
        captureButton.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
                <path d="M9 2L7.17 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4H16.83L15 2H9Z" stroke="currentColor" stroke-width="2"/>
            </svg>
            Resume
        `;
    }

    console.log('Detection stopped');
}

/**
 * Toggle detection on/off
 */
function toggleDetection() {
    if (isDetecting) {
        stopDetection();
    } else {
        startDetection();
    }
}

/**
 * Process current video frame
 */
async function processFrame() {
    if (!video || !canvas || !ctx) return;

    try {
        // Draw current video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Get image data as base64
        const frameData = canvas.toDataURL('image/jpeg', 0.8);

        // Send to server for processing
        const response = await fetch('/api/process_frame', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ frame: frameData })
        });

        if (!response.ok) {
            console.error('Failed to process frame');
            return;
        }

        const data = await response.json();

        // Draw detections
        drawDetections(data.detections);
    } catch (error) {
        console.error('Error processing frame:', error);
    }
}

/**
 * Draw emotion detections on canvas
 */
function drawDetections(detections) {
    if (!detections || detections.length === 0) {
        // Redraw video frame without detections
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        return;
    }

    // Redraw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Draw each detection
    detections.forEach(detection => {
        const { x1, y1, x2, y2, emotion, confidence, color } = detection;

        // Draw bounding box
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        // Draw label background
        const label = `${emotion}: ${(confidence * 100).toFixed(0)}%`;
        ctx.font = 'bold 16px Poppins';
        const textMetrics = ctx.measureText(label);
        const textWidth = textMetrics.width;
        const textHeight = 20;

        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - textHeight - 8, textWidth + 16, textHeight + 8);

        // Draw label text
        ctx.fillStyle = '#000000';
        ctx.fillText(label, x1 + 8, y1 - 8);
    });
}

/**
 * Update status indicator
 */
function updateStatus(isActive, text) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');

    if (statusDot && statusText) {
        if (isActive) {
            statusDot.style.background = 'var(--success-color)';
            statusText.style.color = 'var(--success-color)';
            statusText.textContent = text;
        } else {
            statusDot.style.background = 'var(--text-secondary)';
            statusText.style.color = 'var(--text-secondary)';
            statusText.textContent = text;
        }
    }
}

/**
 * Start periodic statistics updates
 */
function startStatsUpdate() {
    // Initial update
    updateStats();

    // Update every 2 seconds
    updateInterval = setInterval(updateStats, 2000);
}

/**
 * Fetch and update statistics from the server
 */
async function updateStats() {
    try {
        const response = await fetch('/api/stats');

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // Update total detections
        updateTotalDetections(data.total_detections);

        // Update active status
        updateActiveStatus(data.is_active);

        // Update emotion breakdown
        updateEmotionBreakdown(data.emotions_detected);
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

/**
 * Update total detections display with animation
 */
function updateTotalDetections(count) {
    const element = document.getElementById('totalDetections');
    if (!element) return;

    const currentValue = parseInt(element.textContent) || 0;

    if (count !== currentValue) {
        animateValue(element, currentValue, count, 500);
    }
}

/**
 * Animate number changes
 */
function animateValue(element, start, end, duration) {
    const range = end - start;
    const increment = range / (duration / 16); // 60fps
    let current = start;

    const timer = setInterval(() => {
        current += increment;

        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }

        element.textContent = Math.floor(current);
    }, 16);
}

/**
 * Update active status display
 */
function updateActiveStatus(isActive) {
    const element = document.getElementById('activeStatus');
    if (!element) return;

    if (isActive) {
        element.textContent = 'Active';
        element.style.color = 'var(--success-color)';
    } else {
        element.textContent = 'Inactive';
        element.style.color = 'var(--text-secondary)';
    }
}

/**
 * Update emotion breakdown display
 */
function updateEmotionBreakdown(emotions) {
    const listElement = document.getElementById('emotionList');
    if (!listElement) return;

    // Check if there are any emotions
    if (!emotions || Object.keys(emotions).length === 0) {
        listElement.innerHTML = '<p class="empty-state">No emotions detected yet</p>';
        return;
    }

    // Sort emotions by count (descending)
    const sortedEmotions = Object.entries(emotions).sort((a, b) => b[1] - a[1]);

    // Build HTML for emotion items
    let html = '';
    sortedEmotions.forEach(([emotion, count]) => {
        html += `
            <div class="emotion-item" data-emotion="${emotion.toLowerCase()}" style="animation: fadeIn 0.5s ease-out;">
                <div class="emotion-name">${emotion}</div>
                <div class="emotion-count">${count}</div>
            </div>
        `;
    });

    listElement.innerHTML = html;
}

/**
 * Reset detection statistics
 */
async function resetStats() {
    const resetBtn = document.getElementById('resetStats');
    if (!resetBtn) return;

    try {
        // Add loading state
        resetBtn.disabled = true;
        resetBtn.innerHTML = `
            <span class="loading"></span>
            Resetting...
        `;

        const response = await fetch('/api/reset_stats');

        if (!response.ok) {
            throw new Error('Failed to reset stats');
        }

        const data = await response.json();
        console.log(data.message);

        // Immediate update after reset
        await updateStats();

        // Show success feedback
        resetBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/>
            </svg>
            Reset!
        `;

        setTimeout(() => {
            resetBtn.disabled = false;
            resetBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4C7.58 4 4.01 7.58 4.01 12C4.01 16.42 7.58 20 12 20C15.73 20 18.84 17.45 19.73 14H17.65C16.83 16.33 14.61 18 12 18C8.69 18 6 15.31 6 12C6 8.69 8.69 6 12 6C13.66 6 15.14 6.69 16.22 7.78L13 11H20V4L17.65 6.35Z" fill="currentColor"/>
                </svg>
                Reset
            `;
        }, 2000);
    } catch (error) {
        console.error('Error resetting stats:', error);

        // Show error feedback
        resetBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="currentColor"/>
            </svg>
            Error
        `;

        setTimeout(() => {
            resetBtn.disabled = false;
            resetBtn.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4C7.58 4 4.01 7.58 4.01 12C4.01 16.42 7.58 20 12 20C15.73 20 18.84 17.45 19.73 14H17.65C16.83 16.33 14.61 18 12 18C8.69 18 6 15.31 6 12C6 8.69 8.69 6 12 6C13.66 6 15.14 6.69 16.22 7.78L13 11H20V4L17.65 6.35Z" fill="currentColor"/>
                </svg>
                Reset
            `;
        }, 2000);
    }
}

/**
 * Cleanup on page unload
 */
window.addEventListener('beforeunload', () => {
    stopCamera();

    if (updateInterval) {
        clearInterval(updateInterval);
    }
});

// Log app version for debugging
console.log('Face Emotion Detection v2.0.0 - Browser Camera Edition');
console.log('Powered by YOLOv11 & Flask');
