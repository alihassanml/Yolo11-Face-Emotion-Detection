// Real-time statistics update
let updateInterval;

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('Face Emotion Detection App Initialized');

    // Start updating statistics
    startStatsUpdate();

    // Setup reset button
    setupResetButton();

    // Setup video feed error handling
    setupVideoFeed();
});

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
        // Continue trying to fetch stats even if there's an error
    }
}

/**
 * Update total detections display with animation
 */
function updateTotalDetections(count) {
    const element = document.getElementById('totalDetections');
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
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.querySelector('.status-text');

    if (isActive) {
        element.textContent = 'Active';
        element.style.color = 'var(--success-color)';
        if (statusDot) {
            statusDot.style.background = 'var(--success-color)';
        }
        if (statusText) {
            statusText.textContent = 'Live';
            statusText.style.color = 'var(--success-color)';
        }
    } else {
        element.textContent = 'Inactive';
        element.style.color = 'var(--text-secondary)';
        if (statusDot) {
            statusDot.style.background = 'var(--text-secondary)';
        }
        if (statusText) {
            statusText.textContent = 'Offline';
            statusText.style.color = 'var(--text-secondary)';
        }
    }
}

/**
 * Update emotion breakdown display
 */
function updateEmotionBreakdown(emotions) {
    const listElement = document.getElementById('emotionList');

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
 * Setup reset button functionality
 */
function setupResetButton() {
    const resetBtn = document.getElementById('resetStats');

    if (resetBtn) {
        resetBtn.addEventListener('click', async () => {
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
        });
    }
}

/**
 * Setup video feed error handling
 */
function setupVideoFeed() {
    const videoFeed = document.getElementById('videoFeed');

    if (videoFeed) {
        videoFeed.addEventListener('error', (e) => {
            console.error('Video feed error:', e);

            // Show error message on the video container
            const container = videoFeed.parentElement;
            const errorDiv = document.createElement('div');
            errorDiv.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(239, 68, 68, 0.9);
                color: white;
                padding: 20px;
                border-radius: 10px;
                text-align: center;
                font-weight: 600;
            `;
            errorDiv.textContent = 'Camera feed unavailable. Please check camera permissions.';
            container.appendChild(errorDiv);
        });

        videoFeed.addEventListener('load', () => {
            console.log('Video feed loaded successfully');
        });
    }
}

/**
 * Cleanup on page unload
 */
window.addEventListener('beforeunload', () => {
    if (updateInterval) {
        clearInterval(updateInterval);
    }
});

// Utility function to format numbers
function formatNumber(num) {
    return num.toLocaleString();
}

// Log app version for debugging
console.log('Face Emotion Detection v1.0.0');
console.log('Powered by YOLOv11 & Flask');
