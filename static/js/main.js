// AI Content Brief Generator - Interactive JavaScript
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('briefForm');
    const generateBtn = form.querySelector('.generate-btn');
    const resultsSection = document.getElementById('results');
    const briefContent = document.getElementById('briefContent');
    const copyBtn = document.getElementById('copyBtn');
    const exportBtn = document.getElementById('exportBtn');
    
    let currentBriefId = null;

    // Form submission handler
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Show loading state
        setLoadingState(true);
        
        try {
            const formData = new FormData(form);
            console.log('Submitting form data:', Object.fromEntries(formData.entries()));
            
            const response = await fetch('/generate/', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Response data:', data);
            
            if (data.success) {
                currentBriefId = data.brief_id;
                displayBrief(data.brief_data);
                showResults();
                showSuccessMessage('Content brief generated successfully!');
            } else {
                console.error('API Error:', data.error);
                showErrorMessage(data.error || 'Failed to generate brief');
            }
        } catch (error) {
            console.error('Network Error:', error);
            showErrorMessage('Network error occurred. Please try again.');
        } finally {
            setLoadingState(false);
        }
    });

    // Copy functionality
    copyBtn.addEventListener('click', function() {
        const briefText = extractBriefText();
        navigator.clipboard.writeText(briefText).then(function() {
            showSuccessMessage('Brief copied to clipboard!');
            
            // Visual feedback
            const icon = copyBtn.querySelector('i');
            icon.className = 'fas fa-check';
            setTimeout(() => {
                icon.className = 'fas fa-copy';
            }, 2000);
        }).catch(function() {
            showErrorMessage('Failed to copy to clipboard');
        });
    });

    // Export functionality
    exportBtn.addEventListener('click', function() {
        if (currentBriefId) {
            window.open(`/export/${currentBriefId}/`, '_blank');
            showSuccessMessage('PDF export started!');
        }
    });

    // Set loading state
    function setLoadingState(loading) {
        if (loading) {
            generateBtn.classList.add('loading');
            generateBtn.disabled = true;
            generateBtn.querySelector('.loading-spinner').style.display = 'block';
        } else {
            generateBtn.classList.remove('loading');
            generateBtn.disabled = false;
            generateBtn.querySelector('.loading-spinner').style.display = 'none';
        }
    }

    // Display generated brief
    function displayBrief(briefData) {
        const keywordsArray = briefData.keywords.split(',').map(k => k.trim()).filter(k => k);
        
        briefContent.innerHTML = `
            <div class="content-section">
                <h4><i class="fas fa-key"></i> Primary Keywords</h4>
                <div class="keywords-list">
                    ${keywordsArray.slice(0, 8).map(keyword => 
                        `<span class="keyword-tag">${keyword}</span>`
                    ).join('')}
                </div>
            </div>
            
            <div class="content-section">
                <h4><i class="fas fa-list"></i> Content Structure</h4>
                <div class="content-text">${formatText(briefData.headings)}</div>
            </div>
            
            <div class="content-section">
                <h4><i class="fas fa-sitemap"></i> Content Outline</h4>
                <div class="content-text">${formatText(briefData.content_outline)}</div>
            </div>
            
            <div class="content-section">
                <h4><i class="fas fa-search"></i> Meta Description</h4>
                <div class="content-text">${briefData.meta_description}</div>
            </div>
        `;
    }

    // Show results section
    function showResults() {
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Format text with line breaks
    function formatText(text) {
        return text.replace(/\n/g, '<br>');
    }

    // Extract brief text for copying
    function extractBriefText() {
        const formData = new FormData(form);
        const topic = formData.get('topic');
        const tone = formData.get('tone');
        const audience = formData.get('target_audience');
        const wordCount = formData.get('word_count_target');
        
        const sections = briefContent.querySelectorAll('.content-section');
        let text = `CONTENT BRIEF: ${topic}\n\n`;
        text += `Target Audience: ${audience || 'General'}\n`;
        text += `Tone: ${tone}\n`;
        text += `Word Count Target: ${wordCount}\n\n`;
        
        sections.forEach(section => {
            const title = section.querySelector('h4').textContent;
            const content = section.querySelector('.content-text, .keywords-list');
            
            text += `${title}\n`;
            text += '='.repeat(title.length) + '\n';
            
            if (content.classList.contains('keywords-list')) {
                const keywords = Array.from(content.querySelectorAll('.keyword-tag'))
                    .map(tag => tag.textContent)
                    .join(', ');
                text += keywords + '\n\n';
            } else {
                text += content.textContent.replace(/<br>/g, '\n') + '\n\n';
            }
        });
        
        return text;
    }

    // Show success message
    function showSuccessMessage(message) {
        showMessage(message, 'success');
    }

    // Show error message
    function showErrorMessage(message) {
        showMessage(message, 'error');
    }

    // Generic message display
    function showMessage(message, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.message-toast');
        existingMessages.forEach(msg => msg.remove());
        
        // Create message element
        const messageEl = document.createElement('div');
        messageEl.className = `message-toast message-${type}`;
        messageEl.innerHTML = `
            <div class="message-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add styles
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1000;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            color: white;
            font-weight: 500;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            backdrop-filter: blur(10px);
            animation: slideInRight 0.3s ease-out;
            background: ${type === 'success' ? 
                'linear-gradient(135deg, #059669 0%, #047857 100%)' : 
                'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'};
        `;
        
        document.body.appendChild(messageEl);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            messageEl.style.animation = 'slideOutRight 0.3s ease-out forwards';
            setTimeout(() => messageEl.remove(), 300);
        }, 4000);
    }

    // Add slide animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                opacity: 0;
                transform: translateX(100%);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOutRight {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100%);
            }
        }
        
        .message-content {
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }
    `;
    document.head.appendChild(style);

    // Form validation and real-time feedback
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError);
    });

    function validateField(e) {
        const field = e.target;
        const value = field.value.trim();
        
        // Clear previous errors
        clearFieldError(e);
        
        if (field.hasAttribute('required') && !value) {
            showFieldError(field, 'This field is required');
            return false;
        }
        
        if (field.name === 'topic' && value.length < 3) {
            showFieldError(field, 'Topic must be at least 3 characters long');
            return false;
        }
        
        if (field.name === 'word_count_target') {
            const count = parseInt(value);
            if (count < 500 || count > 5000) {
                showFieldError(field, 'Word count must be between 500 and 5000');
                return false;
            }
        }
        
        return true;
    }

    function showFieldError(field, message) {
        field.classList.add('error');
        
        let errorEl = field.parentNode.querySelector('.field-error');
        if (!errorEl) {
            errorEl = document.createElement('div');
            errorEl.className = 'field-error';
            field.parentNode.appendChild(errorEl);
        }
        
        errorEl.textContent = message;
        
        // Add error styles
        if (!document.querySelector('#error-styles')) {
            const errorStyles = document.createElement('style');
            errorStyles.id = 'error-styles';
            errorStyles.textContent = `
                .form-input.error,
                .form-select.error {
                    border-color: #dc2626 !important;
                    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1) !important;
                }
                
                .field-error {
                    color: #dc2626;
                    font-size: 0.875rem;
                    margin-top: 0.25rem;
                    display: flex;
                    align-items: center;
                    gap: 0.25rem;
                }
                
                .field-error::before {
                    content: '⚠️';
                    font-size: 0.75rem;
                }
            `;
            document.head.appendChild(errorStyles);
        }
    }

    function clearFieldError(e) {
        const field = e.target;
        field.classList.remove('error');
        
        const errorEl = field.parentNode.querySelector('.field-error');
        if (errorEl) {
            errorEl.remove();
        }
    }

    // Add smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Add intersection observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);

    // Observe elements for animation
    document.querySelectorAll('.brief-card, .brief-section, .content-section').forEach(el => {
        observer.observe(el);
    });

    // Add animation styles
    const animationStyles = document.createElement('style');
    animationStyles.textContent = `
        .animate-in {
            animation: slideInUp 0.6s ease-out forwards;
        }
        
        .brief-card,
        .brief-section,
        .content-section {
            opacity: 0;
            transform: translateY(20px);
        }
        
        .animate-in.brief-card,
        .animate-in.brief-section,
        .animate-in.content-section {
            opacity: 1;
            transform: translateY(0);
        }
    `;
    document.head.appendChild(animationStyles);

    console.log('🚀 AI Content Brief Generator initialized successfully!');
});
