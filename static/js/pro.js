// SentimentPro - Professional Sentiment Analysis Dashboard

document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements - Main UI
    const textInput = document.getElementById('text-input');
    const charCount = document.getElementById('char-count');
    const clearBtn = document.getElementById('clear-btn');
    const translateBtn = document.getElementById('translate-btn');
    const analyzeBtn = document.getElementById('analyze-btn');
    const resultPanel = document.getElementById('result-panel');
    const loadingSpinner = document.getElementById('loading-spinner');
    const themeToggle = document.querySelector('.theme-toggle');

    // DOM Elements - Results
    const resultTimestamp = document.getElementById('result-timestamp');
    const sentimentIconContainer = document.getElementById('sentiment-icon-container');
    const sentimentIcon = document.getElementById('sentiment-icon');
    const sentimentValue = document.getElementById('sentiment-value');
    const confidenceValue = document.getElementById('confidence-value');
    const confidenceFill = document.getElementById('confidence-fill');
    const originalText = document.getElementById('original-text');
    const processedText = document.getElementById('processed-text');
    const rawScore = document.getElementById('raw-score');
    const modelType = document.getElementById('model-type');
    const processingTime = document.getElementById('processing-time');

    // DOM Elements - Navigation
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');

    // DOM Elements - Tabs
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const exampleTabButtons = document.querySelectorAll('[data-examples-tab]');
    const exampleContents = document.querySelectorAll('.examples-content');

    // DOM Elements - Examples
    const exampleCards = document.querySelectorAll('.example-card');

    // Initialize
    initApp();

    // Event Listeners
    analyzeBtn.addEventListener('click', analyzeSentiment);
    clearBtn.addEventListener('click', clearInput);
    translateBtn.addEventListener('click', translateText);
    textInput.addEventListener('input', updateCharCount);
    themeToggle.addEventListener('click', toggleTheme);

    // Navigation - Show all sections together
    document.getElementById('analyzer').style.display = 'block';
    document.getElementById('examples').style.display = 'block';
    document.getElementById('about').style.display = 'block';

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            // Scroll to the section
            const targetId = this.getAttribute('href').substring(1);
            document.getElementById(targetId).scrollIntoView({behavior: 'smooth'});
        });
    });

    // Tab functionality
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');

            // Remove active class from all tabs
            tabButtons.forEach(btn => {
                if (btn.getAttribute('data-tab')) {
                    btn.classList.remove('active');
                }
            });
            tabContents.forEach(content => content.classList.remove('active'));

            // Add active class to current tab
            button.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });

    // Example tabs functionality
    exampleTabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-examples-tab');

            // Remove active class from all tabs
            exampleTabButtons.forEach(btn => btn.classList.remove('active'));
            exampleContents.forEach(content => content.classList.remove('active'));

            // Add active class to current tab
            button.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });

    // Example cards click functionality
    exampleCards.forEach(card => {
        card.addEventListener('click', () => {
            const exampleText = card.querySelector('.example-text').textContent;
            textInput.value = exampleText;
            updateCharCount();
            textInput.focus();

            // Scroll to analyzer section
            document.getElementById('analyzer').scrollIntoView({behavior: 'smooth'});

            // Show toast notification
            showToast('Example loaded', 'Click "Analyze Sentiment" to process this example', 'info');
        });
    });

    // Functions
    function initApp() {
        updateCharCount();

        // Check for saved theme preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    async function translateText() {
        const text = textInput.value.trim();

        if (!text) {
            showToast('Lỗi', 'Vui lòng nhập văn bản để dịch', 'warning');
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
            updateCharCount();

            // Show success notification
            showToast('Thành công', 'Văn bản đã được dịch sang tiếng Anh!', 'success');
        } catch (error) {
            console.error('Error:', error);
            showToast('Lỗi', 'Đã xảy ra lỗi khi dịch văn bản', 'error');
        } finally {
            // Hide loading state
            translateBtn.disabled = false;
            loadingSpinner.style.display = 'none';
        }
    }

    function updateCharCount() {
        const count = textInput.value.length;
        charCount.textContent = count;

        // Enable/disable analyze button based on input
        if (count > 0) {
            analyzeBtn.disabled = false;
        } else {
            analyzeBtn.disabled = true;
        }
    }

    function toggleTheme() {
        const isLightTheme = document.body.classList.toggle('light-theme');

        // Update icon
        themeToggle.innerHTML = isLightTheme ?
            '<i class="fas fa-sun"></i>' :
            '<i class="fas fa-moon"></i>';

        // Save preference
        localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');
    }

    async function analyzeSentiment() {
        const text = textInput.value.trim();

        if (!text) {
            showToast('Empty input', 'Please enter some text to analyze', 'warning');
            return;
        }

        // Show loading state
        analyzeBtn.disabled = true;
        loadingSpinner.style.display = 'block';

        const startTime = performance.now();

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
            const endTime = performance.now();
            const processingTimeMs = Math.round(endTime - startTime);

            displayResult(data, text, processingTimeMs);
            showToast('Analysis complete', 'Text sentiment analyzed successfully', 'success');
        } catch (error) {
            console.error('Error:', error);
            showToast('Error', 'An error occurred while analyzing the text', 'error');
        } finally {
            // Hide loading state
            analyzeBtn.disabled = false;
            loadingSpinner.style.display = 'none';
        }
    }

    function displayResult(data, originalTextContent, processingTimeMs) {
        // Update sentiment value and styling
        const sentiment = data.sentiment;
        const confidence = Math.round(data.confidence * 100);

        // Update sentiment display
        sentimentValue.textContent = sentiment === 'positive' ? 'Positive' : 'Negative';
        sentimentValue.className = 'sentiment-value ' + sentiment;

        // Update confidence display
        confidenceValue.textContent = confidence + '%';
        confidenceFill.style.width = confidence + '%';
        confidenceFill.className = 'confidence-fill ' + sentiment;

        // Update sentiment icon
        sentimentIcon.className = sentiment === 'positive'
            ? 'fas fa-smile'
            : 'fas fa-frown';
        sentimentIconContainer.className = 'sentiment-icon ' + sentiment;

        // Update text content
        originalText.textContent = originalTextContent;
        processedText.textContent = data.processed_text || 'No preprocessing information available';

        // Update technical details
        rawScore.textContent = data.raw_score.toFixed(4);
        modelType.textContent = data.model_type === 'standard' ? 'LSTM Neural Network' : data.model_type;
        processingTime.textContent = processingTimeMs + 'ms';

        // Update timestamp
        resultTimestamp.textContent = formatTimestamp(new Date());

        // Show result panel with animation
        resultPanel.style.display = 'block';

        // Apply animation to sentiment icon
        sentimentIconContainer.classList.add('animated');
        setTimeout(() => {
            sentimentIconContainer.classList.remove('animated');
        }, 1000);
    }

    function clearInput() {
        textInput.value = '';
        updateCharCount();
        resultPanel.style.display = 'none';
        textInput.focus();
    }

    function formatTimestamp(date) {
        const now = new Date();
        const diffMs = now - date;

        // If less than a minute ago
        if (diffMs < 60000) {
            return 'Just now';
        }

        // If less than an hour ago
        if (diffMs < 3600000) {
            const minutes = Math.floor(diffMs / 60000);
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        }

        // Format as time
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `Today at ${hours}:${minutes}`;
    }

    function showToast(title, message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');

        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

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

        // Create toast content
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icon}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add to container
        toastContainer.appendChild(toast);

        // Add close functionality
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        });

        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 5000);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + Enter to analyze
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (document.activeElement === textInput && !analyzeBtn.disabled) {
                analyzeSentiment();
            }
        }

        // Escape to clear
        if (e.key === 'Escape') {
            clearInput();
        }
    });
});
