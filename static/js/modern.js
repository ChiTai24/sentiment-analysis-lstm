// Modern Sentiment Analyzer JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const textInput = document.getElementById('text-input');
    const analyzeBtn = document.getElementById('analyze-btn');
    const clearBtn = document.getElementById('clear-btn');
    const translateBtn = document.getElementById('translate-btn');
    const resultSection = document.getElementById('result-section');
    const sentimentValue = document.getElementById('sentiment-value');
    const confidenceValue = document.getElementById('confidence-value');
    const confidenceFill = document.getElementById('confidence-fill');
    const sentimentIcon = document.getElementById('sentiment-icon');
    const sentimentAnimation = document.getElementById('sentiment-animation');
    const originalText = document.getElementById('original-text');
    const processedText = document.getElementById('processed-text');
    const processedTextToggle = document.getElementById('processed-text-toggle');
    const processedTextContainer = document.getElementById('processed-text-container');
    const loadingSpinner = document.getElementById('loading-spinner');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const exampleCards = document.querySelectorAll('.example-card');

    // Event Listeners
    analyzeBtn.addEventListener('click', analyzeSentiment);
    clearBtn.addEventListener('click', clearInput);
    translateBtn.addEventListener('click', translateText);
    processedTextToggle.addEventListener('click', toggleProcessedText);

    // Tab functionality
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');

            // Remove active class from all tabs
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            // Add active class to current tab
            button.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });

    // Example cards click functionality
    exampleCards.forEach(card => {
        card.addEventListener('click', () => {
            textInput.value = card.textContent.trim();
            textInput.focus();
            // Scroll to the text input
            textInput.scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Functions
    async function translateText() {
        const text = textInput.value.trim();

        if (!text) {
            showNotification('Vui lòng nhập văn bản để dịch', 'warning');
            return;
        }

        // Show loading state
        translateBtn.disabled = true;
        loadingSpinner.style.display = 'block';

        try {
            const response = await fetch('/translate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    source_lang: 'vi',  // Vietnamese
                    target_lang: 'en'   // English
                }),
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();

            // Update the text input with the translated text
            textInput.value = data.translated_text;

            // Show success notification
            showNotification('Văn bản đã được dịch sang tiếng Anh!', 'success');
        } catch (error) {
            console.error('Error:', error);
            showNotification('Đã xảy ra lỗi khi dịch văn bản', 'error');
        } finally {
            // Hide loading state
            translateBtn.disabled = false;
            loadingSpinner.style.display = 'none';
        }
    }

    async function analyzeSentiment() {
        const text = textInput.value.trim();

        if (!text) {
            showNotification('Please enter some text to analyze', 'warning');
            return;
        }

        // Show loading state
        analyzeBtn.disabled = true;
        loadingSpinner.style.display = 'block';

        try {
            const response = await fetch('/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text: text }),
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            displayResult(data, text);
        } catch (error) {
            console.error('Error:', error);
            showNotification('An error occurred while analyzing the text', 'error');
        } finally {
            // Hide loading state
            analyzeBtn.disabled = false;
            loadingSpinner.style.display = 'none';
        }
    }

    function displayResult(data, originalTextContent) {
        // Update sentiment value and styling
        const sentiment = data.sentiment;
        const confidence = Math.round(data.confidence * 100);

        sentimentValue.textContent = sentiment === 'positive' ? 'Positive' : 'Negative';
        sentimentValue.className = 'sentiment-value ' + sentiment;

        confidenceValue.textContent = confidence + '%';
        confidenceFill.style.width = confidence + '%';
        confidenceFill.className = 'confidence-fill ' + sentiment;

        // Update sentiment icon
        sentimentIcon.className = sentiment === 'positive'
            ? 'fas fa-smile-beam'
            : 'fas fa-frown';
        sentimentAnimation.className = 'sentiment-icon ' + sentiment;

        // Update text content
        originalText.textContent = originalTextContent;
        processedText.textContent = data.processed_text || 'No preprocessing information available';

        // Show result section with animation
        resultSection.style.display = 'block';
        resultSection.scrollIntoView({ behavior: 'smooth' });

        // Add animation class
        sentimentAnimation.classList.add('animate');

        // Show success notification
        showNotification('Text analyzed successfully!', 'success');
    }

    function clearInput() {
        textInput.value = '';
        resultSection.style.display = 'none';
        textInput.focus();
    }

    function toggleProcessedText() {
        const isVisible = processedTextContainer.style.display !== 'none';
        processedTextContainer.style.display = isVisible ? 'none' : 'block';

        const toggleIcon = processedTextToggle.querySelector('i');
        toggleIcon.className = isVisible ? 'fas fa-chevron-down' : 'fas fa-chevron-up';

        const toggleText = processedTextToggle.querySelector('span');
        toggleText.textContent = isVisible ? 'Show preprocessing details' : 'Hide preprocessing details';
    }

    function showNotification(message, type = 'info') {
        const notificationContainer = document.getElementById('notification-container');

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;

        // Set icon based on type
        let icon;
        switch (type) {
            case 'success':
                icon = 'fas fa-check-circle';
                break;
            case 'error':
                icon = 'fas fa-exclamation-circle';
                break;
            case 'warning':
                icon = 'fas fa-exclamation-triangle';
                break;
            default:
                icon = 'fas fa-info-circle';
        }

        // Create notification content
        notification.innerHTML = `
            <div class="notification-icon">
                <i class="${icon}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add to container
        notificationContainer.appendChild(notification);

        // Add close functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            notification.remove();
        });

        // Auto remove after 5 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 5000);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + Enter to analyze
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (document.activeElement === textInput) {
                analyzeSentiment();
            }
        }

        // Escape to clear
        if (e.key === 'Escape') {
            clearInput();
        }
    });
});
