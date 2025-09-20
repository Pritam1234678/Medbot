// Application state
let currentLanguage = 'en';
let isRecording = false;
let recognition = null;
let speechSynthesis = null;
let messageHistory = [];
let currentSpeechUtterance = null;
let isSpeaking = false;

// Configuration - Gemini API only
const GEMINI_API_KEY = 'AIzaSyDIb8Cju0Qp58-AHshvDv9bRB2Q6O6rKDE';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

// Language configuration
const languages = {
    en: {
        code: 'en-US',
        name: 'English',
        voice: 'en-US'
    },
    hi: {
        code: 'hi-IN', 
        name: 'हिंदी',
        voice: 'hi-IN'
    }
};

// Text content for different languages
const content = {
    en: {
        welcomeMessage: "Hello! I'm your 💙MedX Assistant. I can help answer your health questions and provide medical guidance. How can I assist you today?",
        sampleQuestions: [
            "What are the symptoms of common cold?",
            "How to manage high blood pressure?", 
            "What should I do for a sprained ankle?",
            "Tell me about diabetes management",
            "What are the side effects of aspirin?",
            "How to treat minor burns at home?"
        ],
        bookAppointment: "Book Appointment",
        clearChat: "Clear Chat",
        listening: "Listening...",
        processing: "Processing...",
        typing: "AI is typing...",
        sampleQuestionsTitle: "Try asking:",
        voiceFeedback: "Listening... Speak now",
        micStatus: "Click to speak",
        loadingText: "Processing your request...",
        playTTS: "Play audio",
        stopTTS: "Stop audio",
        disclaimerTitle: "Medical Disclaimer",
        disclaimerText: "This 💙MedX assistant provides general health information and should not replace professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider for medical concerns.",
        appointmentMessage: "Appointment booking will be available here. Please contact your healthcare provider directly for now.",
        apiError: "I apologize, but I'm having difficulty processing your request right now. Please try rephrasing your question or try again in a moment.",
        voiceNotSupported: "Voice recognition is not supported in this browser. Please type your question instead.",
        sendMessage: "Send message",
        typeHere: "Type your medical question here...",
        chatCleared: "Chat cleared"
    },
    hi: {
        welcomeMessage: "नमस्ते! मैं आपका 💙MedX मेडिकल असिस्टेंट हूं। मैं आपके स्वास्थ्य संबंधी प्रश्नों का उत्तर दे सकता हूं। आज मैं आपकी कैसे सहायता कर सकता हूं?",
        sampleQuestions: [
            "सामान्य सर्दी के लक्षण क्या हैं?",
            "उच्च रक्तचाप को कैसे नियंत्रित करें?",
            "मोच के लिए क्या करना चाहिए?", 
            "मधुमेह के बारे में बताएं",
            "एस्पिरिन के दुष्प्रभाव क्या हैं?",
            "छोटी जलन का घर पर इलाज कैसे करें?"
        ],
        bookAppointment: "अपॉइंटमेंट बुक करें",
        clearChat: "चैट साफ़ करें",
        listening: "सुन रहा हूं...",
        processing: "प्रोसेसिंग...",
        typing: "AI टाइप कर रहा है...",
        sampleQuestionsTitle: "पूछें:",
        voiceFeedback: "सुन रहा हूं... अब बोलें",
        micStatus: "बोलने के लिए क्लिक करें",
        loadingText: "आपके अनुरोध को प्रोसेस कर रहा हूं...",
        playTTS: "ऑडियो चलाएं",
        stopTTS: "ऑडियो बंद करें",
        disclaimerTitle: "चिकित्सा अस्वीकरण",
        disclaimerText: "यह AI सहायक सामान्य स्वास्थ्य जानकारी प्रदान करता है और पेशेवर चिकित्सा सलाह, निदान, या उपचार की जगह नहीं ले सकता। चिकित्सा संबंधी चिंताओं के लिए हमेशा योग्य स्वास्थ्य सेवा प्रदाता से सलाह लें।",
        appointmentMessage: "अपॉइंटमेंट बुकिंग यहाँ उपलब्ध होगी। कृपया अभी अपने डॉक्टर से सीधे संपर्क करें।",
        apiError: "मुझे खुशी है कि आपने सवाल पूछा, लेकिन अभी मुझे आपके अनुरोध को संसाधित करने में कठिनाई हो रही है। कृपया अपने प्रश्न को दोबारा पूछें या कुछ देर बाद कोशिश करें।",
        voiceNotSupported: "इस ब्राउज़र में आवाज़ पहचान समर्थित नहीं है। कृपया अपना प्रश्न टाइप करें।",
        sendMessage: "संदेश भेजें",
        typeHere: "यहां अपना मेडिकल प्रश्न लिखें...",
        chatCleared: "चैट साफ़ हो गया"
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('App initializing...');
    initializeApp();
    setupEventListeners();
    initializeSpeechRecognition();
    initializeSpeechSynthesis();
    updateLanguageContent();
});

function initializeApp() {
    console.log('Setting up initial app state...');
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
    
    // Set welcome time
    const welcomeTime = document.getElementById('welcome-time');
    if (welcomeTime) {
        welcomeTime.textContent = formatTime(new Date());
    }
    
    // Initialize character count
    updateCharCount();
    
    // Ensure message input is visible and functional
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.style.visibility = 'visible';
        messageInput.style.opacity = '1';
        messageInput.value = '';
        console.log('Message input initialized');
    }
}

function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Language toggle buttons
    const langEn = document.getElementById('lang-en');
    const langHi = document.getElementById('lang-hi');
    
    if (langEn) {
        langEn.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('Switching to English');
            switchLanguage('en');
        });
    }
    
    if (langHi) {
        langHi.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('Switching to Hindi');
            switchLanguage('hi');
        });
    }
    
    // Voice recording button
    const voiceBtn = document.getElementById('voice-btn');
    if (voiceBtn) {
        voiceBtn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleVoiceRecording();
        });
    }
    
    // Send button
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) {
        sendBtn.addEventListener('click', (e) => {
            e.preventDefault();
            sendMessage();
        });
    }
    
    // Message input
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.addEventListener('keypress', handleKeyPress);
        messageInput.addEventListener('input', handleInputChange);
        
        // Force visibility
        messageInput.style.visibility = 'visible';
        messageInput.style.opacity = '1';
        messageInput.style.color = '#1f2937';
        messageInput.style.backgroundColor = '#ffffff';
    }
    
    // Clear chat button
    const clearChatBtn = document.getElementById('clear-chat-btn');
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', (e) => {
            e.preventDefault();
            clearChat();
        });
    }
    
    // Book appointment button
    const bookAppointment = document.getElementById('book-appointment');
    if (bookAppointment) {
        bookAppointment.addEventListener('click', (e) => {
            e.preventDefault();
            handleBookAppointment();
        });
    }
    
    // Sample question buttons - Direct event listeners
    setTimeout(() => {
        const sampleButtons = document.querySelectorAll('.sample-question');
        console.log('Found sample buttons:', sampleButtons.length);
        sampleButtons.forEach((button, index) => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const question = button.getAttribute('data-question') || button.textContent.trim();
                console.log('Sample question clicked:', question);
                handleSampleQuestion(question);
            });
        });
    }, 100);
    
    console.log('Event listeners set up successfully');
}

function handleSampleQuestion(question) {
    console.log('Handling sample question:', question);
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.value = question;
        messageInput.style.visibility = 'visible';
        messageInput.style.opacity = '1';
        updateCharCount();
        sendMessage();
    }
}

function initializeSpeechRecognition() {
    console.log('Initializing speech recognition...');
    
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = languages[currentLanguage].code;
        
        recognition.onstart = function() {
            console.log('Speech recognition started');
            isRecording = true;
            updateVoiceUI(true);
            showVoiceFeedback();
        };
        
        recognition.onresult = function(event) {
            let finalTranscript = '';
            let interimTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }
            
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                if (finalTranscript) {
                    messageInput.value = finalTranscript;
                    updateCharCount();
                    hideVoiceFeedback();
                    console.log('Final transcript:', finalTranscript);
                } else if (interimTranscript) {
                    messageInput.value = interimTranscript;
                    updateCharCount();
                    console.log('Interim transcript:', interimTranscript);
                }
            }
        };
        
        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            isRecording = false;
            updateVoiceUI(false);
            hideVoiceFeedback();
            
            let errorMessage = content[currentLanguage].voiceNotSupported;
            if (event.error === 'not-allowed') {
                errorMessage = currentLanguage === 'en' ? 
                    'Please allow microphone access to use voice input.' :
                    'वॉइस इनपुट का उपयोग करने के लिए माइक्रोफ़ोन की अनुमति दें।';
            } else if (event.error === 'no-speech') {
                errorMessage = currentLanguage === 'en' ? 
                    'No speech was detected. Please try again.' :
                    'कोई आवाज़ नहीं सुनाई दी। कृपया फिर कोशिश करें।';
            }
            showError(errorMessage);
        };
        
        recognition.onend = function() {
            console.log('Speech recognition ended');
            isRecording = false;
            updateVoiceUI(false);
            hideVoiceFeedback();
        };
        
        console.log('Speech recognition initialized successfully');
    } else {
        console.warn('Speech recognition not supported in this browser');
        const voiceBtn = document.getElementById('voice-btn');
        if (voiceBtn) {
            voiceBtn.style.display = 'none';
        }
    }
}

function initializeSpeechSynthesis() {
    console.log('Initializing speech synthesis...');
    if ('speechSynthesis' in window) {
        speechSynthesis = window.speechSynthesis;
        console.log('Speech synthesis initialized successfully');
    } else {
        console.warn('Speech synthesis not supported in this browser');
    }
}

function switchLanguage(lang) {
    console.log('Switching language to:', lang);
    currentLanguage = lang;
    
    // Update UI language
    updateLanguageContent();
    
    // Update active language button
    document.querySelectorAll('.language-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.getElementById(`lang-${lang}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    // Update speech recognition language
    if (recognition) {
        recognition.lang = languages[lang].code;
    }
    
    // Update sample questions
    updateSampleQuestions();
    
    // Stop any current speech
    stopSpeech();
    
    console.log('Language switched successfully to:', lang);
}

function updateLanguageContent() {
    console.log('Updating language content for:', currentLanguage);
    const currentContent = content[currentLanguage];
    
    // Update welcome message
    const welcomeMessage = document.getElementById('welcome-message');
    if (welcomeMessage) {
        welcomeMessage.textContent = currentContent.welcomeMessage;
    }
    
    // Update button texts safely
    const bookAppointmentText = document.querySelector('.book-appointment-text');
    if (bookAppointmentText) {
        bookAppointmentText.textContent = currentContent.bookAppointment;
    }
    
    const clearChatText = document.querySelector('.clear-chat-text');
    if (clearChatText) {
        clearChatText.textContent = currentContent.clearChat;
    }
    
    const micStatusText = document.querySelector('.mic-status-text');
    if (micStatusText) {
        micStatusText.textContent = currentContent.micStatus;
    }
    
    const voiceFeedbackText = document.querySelector('.voice-feedback-text');
    if (voiceFeedbackText) {
        voiceFeedbackText.textContent = currentContent.voiceFeedback;
    }
    
    const loadingText = document.querySelector('.loading-text');
    if (loadingText) {
        loadingText.textContent = currentContent.loadingText;
    }
    
    const sampleQuestionsTitle = document.querySelector('.sample-questions-title');
    if (sampleQuestionsTitle) {
        sampleQuestionsTitle.textContent = currentContent.sampleQuestionsTitle;
    }
    
    const disclaimerTitle = document.querySelector('.disclaimer-title');
    if (disclaimerTitle) {
        disclaimerTitle.textContent = currentContent.disclaimerTitle;
    }
    
    const disclaimerText = document.querySelector('.disclaimer-text');
    if (disclaimerText) {
        disclaimerText.textContent = currentContent.disclaimerText;
    }
    
    // Update placeholder
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.placeholder = currentContent.typeHere;
    }
}

function updateSampleQuestions() {
    console.log('Updating sample questions for:', currentLanguage);
    const sampleQuestions = document.querySelectorAll('.sample-question');
    const currentQuestions = content[currentLanguage].sampleQuestions;
    
    sampleQuestions.forEach((btn, index) => {
        if (currentQuestions[index]) {
            btn.textContent = currentQuestions[index];
            btn.setAttribute('data-question', currentQuestions[index]);
        }
    });
}

function toggleVoiceRecording() {
    console.log('Toggle voice recording, current state:', isRecording);
    
    if (!recognition) {
        showError(content[currentLanguage].voiceNotSupported);
        return;
    }
    
    if (isRecording) {
        recognition.stop();
    } else {
        try {
            // Clear any previous text
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                messageInput.value = '';
                updateCharCount();
            }
            
            recognition.start();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            showError(content[currentLanguage].voiceNotSupported);
        }
    }
}

function updateVoiceUI(recording) {
    console.log('Updating voice UI, recording:', recording);
    const voiceBtn = document.getElementById('voice-btn');
    const micIcon = document.getElementById('mic-icon');
    const stopIcon = document.getElementById('stop-icon');
    const micStatus = document.getElementById('mic-status');
    
    if (!voiceBtn) return;
    
    if (recording) {
        voiceBtn.classList.add('recording');
        voiceBtn.classList.remove('from-blue-500', 'to-blue-600');
        voiceBtn.classList.add('from-red-600', 'to-red-700');
        
        if (micIcon) micIcon.classList.add('hidden');
        if (stopIcon) stopIcon.classList.remove('hidden');
        if (micStatus) micStatus.classList.remove('hidden');
    } else {
        voiceBtn.classList.remove('recording', 'processing');
        voiceBtn.classList.remove('from-red-600', 'to-red-700');
        voiceBtn.classList.add('from-blue-500', 'to-blue-600');
        
        if (micIcon) micIcon.classList.remove('hidden');
        if (stopIcon) stopIcon.classList.add('hidden');
        if (micStatus) micStatus.classList.add('hidden');
    }
}

function showVoiceFeedback() {
    const feedback = document.getElementById('voice-feedback');
    if (feedback) {
        feedback.classList.remove('hidden');
    }
}

function hideVoiceFeedback() {
    const feedback = document.getElementById('voice-feedback');
    if (feedback) {
        feedback.classList.add('hidden');
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function handleInputChange() {
    updateCharCount();
    autoResizeTextarea();
}

function updateCharCount() {
    const input = document.getElementById('message-input');
    const charCount = document.getElementById('char-count');
    
    if (input && charCount) {
        charCount.textContent = `${input.value.length}/1000`;
    }
}

function autoResizeTextarea() {
    const textarea = document.getElementById('message-input');
    if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
}

async function sendMessage() {
    console.log('Send message triggered');
    const messageInput = document.getElementById('message-input');
    
    if (!messageInput) {
        console.error('Message input not found');
        return;
    }
    
    const message = messageInput.value.trim();
    console.log('Message to send:', message);
    
    if (!message) {
        console.log('Empty message, not sending');
        return;
    }
    
    // Clear input and reset height
    messageInput.value = '';
    messageInput.style.height = 'auto';
    updateCharCount();
    
    // Add user message to chat
    addMessageToChat(message, 'user');
    
    // Show typing indicator
    showTypingIndicator();
    
    // Scroll to bottom
    scrollToBottom();
    
    try {
        console.log('Getting AI response for:', message);
        const response = await getGeminiResponse(message);
        hideTypingIndicator();
        addMessageToChat(response, 'ai');
        console.log('AI response added successfully');
        
    } catch (error) {
        console.error('API Error:', error);
        hideTypingIndicator();
        
        // Provide a helpful medical response based on the question
        const fallbackResponse = generateFallbackResponse(message);
        addMessageToChat(fallbackResponse, 'ai');
    }
    
    scrollToBottom();
}

function generateFallbackResponse(question) {
    const lowerQuestion = question.toLowerCase();
    
    if (currentLanguage === 'en') {
        if (lowerQuestion.includes('cold') || lowerQuestion.includes('flu')) {
            return "**Common Cold Symptoms:**\n\n• Runny or stuffy nose\n• Sneezing\n• Cough\n• Mild fever\n• Sore throat\n• Body aches\n• Fatigue\n\n**Treatment:** Rest, drink plenty of fluids, and use over-the-counter remedies for symptom relief. Consult a doctor if symptoms worsen or persist beyond 10 days.";
        } else if (lowerQuestion.includes('fever')) {
            return "**Fever Management:**\n\n• Rest and stay hydrated\n• Take acetaminophen or ibuprofen as directed\n• Use cool compresses\n• Monitor temperature regularly\n\n**See a doctor if:** Fever exceeds 103°F (39.4°C), lasts more than 3 days, or is accompanied by severe symptoms.";
        } else if (lowerQuestion.includes('headache')) {
            return "**Headache Relief:**\n\n• Rest in a quiet, dark room\n• Stay hydrated\n• Apply cold or warm compress\n• Consider over-the-counter pain relievers\n\n**Seek medical attention if:** Headaches are severe, sudden, frequent, or accompanied by vision changes, neck stiffness, or high fever.";
        } else if (lowerQuestion.includes('blood pressure') || lowerQuestion.includes('hypertension')) {
            return "**High Blood Pressure Management:**\n\n• Reduce sodium intake\n• Regular exercise (30 minutes most days)\n• Maintain healthy weight\n• Limit alcohol consumption\n• Don't smoke\n• Manage stress\n• Take medications as prescribed\n\n**Always follow your doctor's medication instructions and attend regular check-ups.**";
        } else if (lowerQuestion.includes('diabetes')) {
            return "**Diabetes Management:**\n\n• Monitor blood sugar levels regularly\n• Follow a balanced, diabetic-friendly diet\n• Exercise regularly\n• Take medications as prescribed\n• Maintain healthy weight\n• Regular check-ups with healthcare providers\n• Monitor for complications\n\n**Work closely with your healthcare team for personalized management.**";
        } else if (lowerQuestion.includes('aspirin')) {
            return "**Common Aspirin Side Effects:**\n\n• Stomach irritation or ulcers\n• Increased bleeding risk\n• Allergic reactions\n• Ringing in ears (with high doses)\n• Heartburn\n\n**Important:** Always take aspirin with food. Consult your doctor before taking aspirin regularly, especially if you have bleeding disorders or take blood thinners.";
        } else if (lowerQuestion.includes('burn')) {
            return "**Minor Burn Treatment:**\n\n• Cool the burn with cool (not cold) water for 10-20 minutes\n• Remove jewelry or tight items before swelling\n• Apply aloe vera or moisturizer\n• Take over-the-counter pain relievers\n• Keep the burn clean and covered\n\n**Seek medical attention for:** Large burns, burns on face/hands/joints, signs of infection, or severe pain.";
        } 
        return "Thank you for your medical question. While I can provide general health information, I recommend consulting with a qualified healthcare provider for personalized medical advice, diagnosis, and treatment options specific to your situation.";
    } else {
        if (lowerQuestion.includes('सर्दी') || lowerQuestion.includes('जुकाम')) {
            return "**सामान्य सर्दी के लक्षण:**\n\n• नाक बहना या बंद होना\n• छींकना\n• खांसी\n• हल्का बुखार\n• गले में खराश\n• शरीर में दर्द\n• थकान\n\n**उपचार:** आराम करें, पर्याप्त तरल पदार्थ पिएं। यदि लक्षण बिगड़ते हैं या 10 दिन से अधिक रहते हैं तो डॉक्टर से सलाह लें।";
        } else if (lowerQuestion.includes('बुखार')) {
            return "**बुखार का प्रबंधन:**\n\n• आराम करें और हाइड्रेटेड रहें\n• निर्देशानुसार पैरासिटामोल या इबुप्रोफेन लें\n• ठंडी पट्टी का उपयोग करें\n• नियमित रूप से तापमान की जांच करें\n\n**डॉक्टर को दिखाएं यदि:** बुखार 103°F से अधिक हो, 3 दिन से अधिक रहे, या गंभीर लक्षणों के साथ हो।";
        } else if (lowerQuestion.includes('रक्तचाप')) {
            return "**उच्च रक्तचाप प्रबंधन:**\n\n• नमक का सेवन कम करें\n• नियमित व्यायाम करें\n• स्वस्थ वजन बनाए रखें\n• शराब सीमित करें\n• धूम्रपान न करें\n• तनाव प्रबंधन करें\n• निर्धारित दवाएं लें\n\n**हमेशा डॉक्टर के निर्देशों का पालन करें।**";
        } else if (lowerQuestion.includes('मधुमेह')) {
            return "**मधुमेह प्रबंधन:**\n\n• नियमित रूप से रक्त शर्करा स्तर की निगरानी करें\n• संतुलित आहार लें\n• नियमित व्यायाम करें\n• निर्धारित दवाएं लें\n• स्वस्थ वजन बनाए रखें\n• नियमित जांच कराएं\n\n**व्यक्तिगत प्रबंधन के लिए अपनी स्वास्थ्य सेवा टीम के साथ काम करें।**";
        }
        return "आपके चिकित्सा प्रश्न के लिए धन्यवाद। व्यक्तिगत चिकित्सा सलाह, निदान और उपचार के लिए किसी योग्य स्वास्थ्य सेवा प्रदाता से सलाह लेने की सिफारिश करता हूं।";
    }
}

function addMessageToChat(message, type) {
    console.log('Adding message to chat:', { message, type });
    const chatContainer = document.getElementById('chat-container');
    
    if (!chatContainer) {
        console.error('Chat container not found');
        return;
    }
    
    const messageElement = document.createElement('div');
    const timestamp = formatTime(new Date());
    
    // Hide sample questions after first message
    if (messageHistory.length === 0) {
        const sampleContainer = chatContainer.querySelector('.flex.flex-wrap');
        if (sampleContainer) {
            sampleContainer.classList.add('sample-questions-hidden');
        }
    }
    
    messageHistory.push({ message, type, timestamp });
    
    if (type === 'user') {
        messageElement.className = 'flex justify-end items-start space-x-3 message-user';
        messageElement.innerHTML = `
            <div class="max-w-xs lg:max-w-md">
                <div class="user-message">
                    <p class="message-text">${escapeHtml(message)}</p>
                </div>
                <div class="flex items-center justify-end mt-2 space-x-2">
                    <span class="text-xs text-gray-400">${timestamp}</span>
                    <span class="text-xs text-gray-400">•</span>
                    <span class="text-xs text-gray-500">You</span>
                </div>
            </div>
            <div class="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
            </div>
        `;
    } else {
        const iconSvg = type === 'error' ? 
            `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>` :
            `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>`;
        
        const bgClass = type === 'error' ? 'error-message' : 'ai-message';
        const labelText = type === 'error' ? 'Error' : 'AI Assistant';
        const messageId = 'msg-' + Date.now();
        
        messageElement.className = 'flex items-start space-x-3 message-ai';
        messageElement.innerHTML = `
            <div class="w-8 h-8 bg-gradient-to-r ${type === 'error' ? 'from-red-500 to-red-600' : 'from-green-500 to-green-600'} rounded-full flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    ${iconSvg}
                </svg>
            </div>
            <div class="max-w-xs lg:max-w-md">
                <div class="${bgClass}">
                    <div class="message-text">${formatMessage(message)}</div>
                </div>
                <div class="flex items-center mt-2 space-x-2">
                    <span class="text-xs text-gray-500">${labelText}</span>
                    <span class="text-xs text-gray-400">•</span>
                    <span class="text-xs text-gray-400">${timestamp}</span>
                    ${type !== 'error' ? `<button id="tts-btn-${messageId}" class="ml-2 text-green-600 hover:text-green-700 transition-colors duration-200" onclick="toggleTTS('${messageId}', \`${escapeForSpeech(message)}\`)" title="${content[currentLanguage].playTTS}">
                        <svg class="w-4 h-4 play-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 14.142M5 7v10a1 1 0 001 1h3l4 4V2L9 6H6a1 1 0 00-1 1z"></path>
                        </svg>
                        <svg class="w-4 h-4 stop-icon hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 10h6v4H9z"></path>
                        </svg>
                    </button>` : ''}
                </div>
            </div>
        `;
    }
    
    chatContainer.appendChild(messageElement);
    console.log('Message added to chat successfully');
}

// Make toggleTTS globally available
window.toggleTTS = function(messageId, text) {
    console.log('TTS toggle for message:', messageId);
    const button = document.getElementById(`tts-btn-${messageId}`);
    if (!button) {
        console.error('TTS button not found:', messageId);
        return;
    }
    
    const playIcon = button.querySelector('.play-icon');
    const stopIcon = button.querySelector('.stop-icon');
    
    if (isSpeaking && currentSpeechUtterance) {
        // Stop current speech
        stopSpeech();
        return;
    }
    
    // Start speech
    speakMessage(text, button);
};

function speakMessage(text, button = null) {
    console.log('Speaking message:', text.substring(0, 50) + '...');
    
    if (!speechSynthesis) {
        console.warn('Speech synthesis not available');
        return;
    }
    
    // Stop any current speech first
    stopSpeech();
    
    // Clean text for speech
    const cleanText = text.replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/\n/g, ' ').replace(/•/g, '');
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = languages[currentLanguage].voice;
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 0.8;
    
    // Update button state
    if (button) {
        const playIcon = button.querySelector('.play-icon');
        const stopIcon = button.querySelector('.stop-icon');
        if (playIcon) playIcon.classList.add('hidden');
        if (stopIcon) stopIcon.classList.remove('hidden');
        button.title = content[currentLanguage].stopTTS;
    }
    
    utterance.onstart = function() {
        console.log('Speech started');
        isSpeaking = true;
        currentSpeechUtterance = utterance;
    };
    
    utterance.onend = function() {
        console.log('Speech ended');
        isSpeaking = false;
        currentSpeechUtterance = null;
        resetAllTTSButtons();
    };
    
    utterance.onerror = function(event) {
        console.error('Speech synthesis error:', event.error);
        isSpeaking = false;
        currentSpeechUtterance = null;
        resetAllTTSButtons();
    };
    
    speechSynthesis.speak(utterance);
}

function stopSpeech() {
    if (speechSynthesis) {
        speechSynthesis.cancel();
        isSpeaking = false;
        currentSpeechUtterance = null;
        resetAllTTSButtons();
    }
}

function resetAllTTSButtons() {
    const allTTSButtons = document.querySelectorAll('[id^="tts-btn-"]');
    allTTSButtons.forEach(button => {
        const playIcon = button.querySelector('.play-icon');
        const stopIcon = button.querySelector('.stop-icon');
        if (playIcon) playIcon.classList.remove('hidden');
        if (stopIcon) stopIcon.classList.add('hidden');
        button.title = content[currentLanguage].playTTS;
    });
    
    // Also reset welcome TTS button
    const welcomeTTSBtn = document.getElementById('welcome-tts-btn');
    if (welcomeTTSBtn) {
        const playIcon = welcomeTTSBtn.querySelector('.play-icon');
        const stopIcon = welcomeTTSBtn.querySelector('.stop-icon');
        if (playIcon) playIcon.classList.remove('hidden');
        if (stopIcon) stopIcon.classList.add('hidden');
        welcomeTTSBtn.title = content[currentLanguage].playTTS;
    }
}

function formatMessage(text) {
    // Remove markdown ** formatting and replace with HTML strong tags
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Replace bullet points
    formatted = formatted.replace(/•/g, '•');
    
    // Convert newlines to proper paragraphs, but preserve existing paragraph structure
    if (!formatted.includes('<p>')) {
        formatted = formatted.split('\n\n').filter(para => para.trim()).map(para => {
            // Handle bullet points
            if (para.includes('•')) {
                const lines = para.split('\n').map(line => line.trim()).filter(line => line);
                const bullets = lines.filter(line => line.startsWith('•'));
                const regular = lines.filter(line => !line.startsWith('•'));
                
                let result = '';
                if (regular.length > 0) {
                    result += '<p>' + regular.join(' ') + '</p>';
                }
                if (bullets.length > 0) {
                    result += '<ul>' + bullets.map(bullet => '<li>' + bullet.substring(1).trim() + '</li>').join('') + '</ul>';
                }
                return result;
            } else {
                return '<p>' + para.replace(/\n/g, ' ') + '</p>';
            }
        }).join('');
    }
    
    return formatted;
}

async function getGeminiResponse(message) {
    console.log('Making Gemini API request...');
    
    const medicalPrompt = "You are a helpful AI medical assistant. Provide accurate, helpful medical information while always recommending users consult healthcare professionals for serious concerns. Do not diagnose specific conditions but provide general health guidance. Be empathetic and professional.";
    
    const requestBody = {
        contents: [{
            parts: [{
                text: `${medicalPrompt}\n\nUser question in ${currentLanguage === 'hi' ? 'Hindi' : 'English'}: ${message}\n\nPlease provide a helpful medical response in ${currentLanguage === 'hi' ? 'Hindi' : 'English'}.`
            }]
        }]
    };
    
    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('API Response Error:', response.status, errorText);
            throw new Error(`API request failed: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Gemini API response received');
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
            return data.candidates[0].content.parts[0].text;
        } else {
            console.error('Invalid response structure:', data);
            throw new Error('Invalid response format from API');
        }
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
}

function showTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
        indicator.classList.remove('hidden');
        indicator.classList.add('typing-indicator');
    }
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
        indicator.classList.add('hidden');
        indicator.classList.remove('typing-indicator');
    }
}

function clearChat() {
    console.log('Clearing chat');
    const chatContainer = document.getElementById('chat-container');
    
    if (!chatContainer) return;
    
    // Stop any current speech
    stopSpeech();
    
    // Clear all messages except welcome message and sample questions
    const allMessages = chatContainer.querySelectorAll('.message-user, .message-ai');
    allMessages.forEach(message => message.remove());
    
    // Show sample questions again
    const sampleContainer = chatContainer.querySelector('.flex.flex-wrap');
    if (sampleContainer) {
        sampleContainer.classList.remove('sample-questions-hidden');
    }
    
    // Clear message history
    messageHistory = [];
    
    // Reset typing indicator
    hideTypingIndicator();
    
    console.log('Chat cleared successfully');
    scrollToBottom();
}

function handleBookAppointment() {
    console.log('Book appointment clicked');
    const appointmentMessage = content[currentLanguage].appointmentMessage;
    
    // Create a modal-like notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm notification';
    notification.innerHTML = `
        <div class="flex items-start space-x-3">
            <svg class="w-6 h-6 text-white flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
            <div>
                <p class="font-medium text-sm">${appointmentMessage}</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="text-white hover:text-gray-200">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function showError(message) {
    console.log('Showing error:', message);
    addMessageToChat(message, 'error');
    scrollToBottom();
}

function scrollToBottom() {
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) {
        setTimeout(() => {
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }, 100);
    }
}

function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeForSpeech(text) {
    return text.replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/`/g, '\\`').replace(/<[^>]*>/g, '').replace(/\n/g, ' ');
}

// Handle page visibility change to stop speech
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        stopSpeech();
    }
});

// Handle window unload
window.addEventListener('beforeunload', function() {
    stopSpeech();
    if (recognition && isRecording) {
        recognition.stop();
    }
});

console.log('Medical chatbot script loaded successfully');