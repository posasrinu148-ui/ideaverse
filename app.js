const app = {
    // Current Active View
    currentView: 'view-dashboard',
    uploadedPhotoHashes: new Set(), // Track uploaded photo hashes

    // Initialize App
    init() {
        this.updateTime();
        setInterval(() => this.updateTime(), 1000);
        console.log("VitalLink Initialized.");
    },

    // Update Header Time
    updateTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { hour12: false });
        document.getElementById('time-display').textContent = timeString;
    },

    // Navigation Logic
    navigateTo(viewId) {
        // Hide current
        document.getElementById(this.currentView).classList.remove('active');
        document.getElementById(this.currentView).classList.add('hidden');
        
        // Show new
        this.currentView = viewId;
        document.getElementById(this.currentView).classList.remove('hidden');
        document.getElementById(this.currentView).classList.add('active');

        // Special resets based on view
        if (viewId === 'view-dashboard') {
            this.resetHealthCard();
            this.resetChat();
            this.resetAutoFill();
        }
    },

    // -----------------------------------------------------
    // MODULE 1: HEALTH CARD GENERATION
    // -----------------------------------------------------
    // Generate hash from photo file
    generatePhotoHash(file, callback) {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const buffer = e.target.result;
                const hashBuffer = await crypto.subtle.digest('SHA-256', new Uint8Array(buffer));
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                callback(hashHex);
            } catch (error) {
                console.error('Error generating photo hash:', error);
                callback(null);
            }
        };
        reader.readAsArrayBuffer(file);
    },

    // Display health card after validation
    displayHealthCard(name, dob, blood, allergies, contact, patientContact, address, photoInput) {
        // Set display values
        document.getElementById('display-name').textContent = name;
        document.getElementById('display-dob').textContent = dob;
        document.getElementById('display-blood').textContent = blood;
        document.getElementById('display-allergies').textContent = allergies;
        document.getElementById('display-contact').textContent = contact;
        document.getElementById('display-patient-contact').textContent = patientContact;
        document.getElementById('display-address').textContent = address;

        // Handle Photo
        if (photoInput.files && photoInput.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                document.getElementById('display-photo').src = e.target.result;
                document.getElementById('display-photo').style.display = 'block';
                document.getElementById('default-photo-icon').style.display = 'none';
            };
            reader.readAsDataURL(photoInput.files[0]);
        } else {
            document.getElementById('display-photo').src = "";
            document.getElementById('display-photo').style.display = 'none';
            document.getElementById('default-photo-icon').style.display = 'block';
        }

        // Toggle visibility
        document.getElementById('card-placeholder').style.display = 'none';
        document.getElementById('generated-card').style.display = 'block';
    },

    generateHealthCard(event) {
        event.preventDefault();
        
        // Get values
        const name = document.getElementById('hc-name').value;
        const dob = document.getElementById('hc-dob').value;
        const blood = document.getElementById('hc-blood').value;
        const allergies = document.getElementById('hc-allergies').value || 'None';
        const contact = document.getElementById('hc-contact').value;
        const patientContact = document.getElementById('hc-patient-contact').value;
        const address = document.getElementById('hc-address').value;
        const photoInput = document.getElementById('hc-photo');

        // Validation: Check if address is provided
        if (!address || address.trim().length < 10) {
            alert('Patient Address is mandatory and must be at least 10 characters');
            return;
        }

        // Validation: Check if photo is selected
        if (!photoInput.files || photoInput.files.length === 0) {
            alert('Patient Photo is mandatory. Please select a photo.');
            return;
        }

        // Validation: Check if Emergency Contact and Patient Contact are not the same
        if (contact.trim() === patientContact.trim()) {
            alert('Emergency Contact and Patient Contact Number cannot be the same. Please enter different numbers.');
            return;
        }

        // Validation: Check if photo is duplicate
        const photoFile = photoInput.files[0];
        this.generatePhotoHash(photoFile, (photoHash) => {
            if (photoHash && this.uploadedPhotoHashes.has(photoHash)) {
                alert('This photo has already been used for another patient. Please select a different photo.');
                return;
            }
            
            if (photoHash) {
                this.uploadedPhotoHashes.add(photoHash);
            }
            
            this.displayHealthCard(name, dob, blood, allergies, contact, patientContact, address, photoInput);
        });
    },

    resetHealthCard() {
        document.getElementById('health-card-form').reset();
        document.getElementById('card-placeholder').style.display = 'flex';
        document.getElementById('generated-card').style.display = 'none';
        document.getElementById('display-photo').src = "";
        document.getElementById('display-photo').style.display = 'none';
        document.getElementById('default-photo-icon').style.display = 'block';
    },

    // -----------------------------------------------------
    // MODULE 2: EMERGENCY AI ADMISSION
    // -----------------------------------------------------
    isRecording: false,

    toggleVoiceInput() {
        this.isRecording = !this.isRecording;
        const btn = document.getElementById('btn-voice');
        const input = document.getElementById('chat-input');
        
        if (this.isRecording) {
            btn.classList.add('recording');
            input.placeholder = "Listening...";
            input.disabled = true;
            
            // Simulate voice ending after 3 seconds
            setTimeout(() => {
                if (this.isRecording) {
                    this.toggleVoiceInput();
                    input.value = "Patient is experiencing severe chest pain and shortness of breath.";
                    this.sendChatMessage();
                }
            }, 3000);
        } else {
            btn.classList.remove('recording');
            input.placeholder = "Type symptoms here...";
            input.disabled = false;
        }
    },

    handleChatEnter(event) {
        if (event.key === 'Enter') {
            this.sendChatMessage();
        }
    },

    sendChatMessage() {
        const input = document.getElementById('chat-input');
        const text = input.value.trim();
        
        if (!text) return;

        // Append user message
        this.appendMessage('user', text);
        input.value = '';
        input.disabled = true;

        this.showTypingIndicator();

        // Simulate AI thinking with slight randomness
        const delay = Math.floor(Math.random() * 1000) + 1200;
        setTimeout(() => {
            this.hideTypingIndicator();
            this.simulateAiResponse(text);
            input.disabled = false;
            input.focus();
        }, delay);
    },

    showTypingIndicator() {
        const messagesContainer = document.getElementById('chat-messages');
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message ai typing-message';
        msgDiv.id = 'typing-indicator';
        msgDiv.innerHTML = `
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        `;
        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    },

    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    },

    appendMessage(sender, text) {
        const messagesContainer = document.getElementById('chat-messages');
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        msgDiv.innerHTML = `<p>${text}</p>`;
        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    },

    simulateAiResponse(userText) {
        const textLower = userText.toLowerCase();
        let aiResponse = "";
        let showSummary = false;

        // Simple mock entity extraction
        const ageMatch = textLower.match(/(\d+)\s*(years|yr|y\.o|age)/);
        const ageExtracted = ageMatch ? ageMatch[1] : "Unknown";
        const genderExtracted = textLower.includes("female") || textLower.includes("woman") || textLower.includes("she") || textLower.includes("girl") ? "Female" :
                               textLower.includes("male") || textLower.includes("man") || textLower.includes("he") || textLower.includes("boy") ? "Male" : "Unknown";

        let structuredInfo = "";
        if (ageExtracted !== "Unknown" || genderExtracted !== "Unknown") {
            structuredInfo = `<br><br><span style="font-size:0.85em; color:var(--text-secondary);"><i>Extracted Data - Age: ${ageExtracted}, Gender: ${genderExtracted}</i></span>`;
        }

        if (textLower.includes("chest pain") || textLower.includes("heart")) {
            aiResponse = "Critical Cardiac symptoms detected. Generating emergency summary and locating nearest Cardiac Centers." + structuredInfo;
            showSummary = true;
            this.generateSummary("Possible Myocardial Infarction (Heart Attack). Severe chest pain reported.", [
                { name: "City General Hospital (Cardiac Unit)", distance: "1.2 miles", eta: "4 mins" },
                { name: "St. Jude Medical Center", distance: "3.5 miles", eta: "8 mins" }
            ]);
        } else if (textLower.includes("burn") || textLower.includes("fire")) {
            aiResponse = "Burn trauma detected. Finding nearest specialized Burn Centers." + structuredInfo;
            showSummary = true;
            this.generateSummary("Severe burn injuries reported.", [
                { name: "Metro Regional Burn Center", distance: "4.0 miles", eta: "10 mins" },
                { name: "City General Hospital", distance: "1.2 miles", eta: "4 mins" }
            ]);
        } else if (textLower.includes("accident") || textLower.includes("crash") || textLower.includes("bleeding")) {
            aiResponse = "Major trauma/hemorrhage detected. Locating nearest Level 1 Trauma Centers." + structuredInfo;
            showSummary = true;
            this.generateSummary("Trauma Alert. Possible severe bleeding/injuries.", [
                { name: "County Level 1 Trauma Center", distance: "2.1 miles", eta: "6 mins" },
                { name: "City General Hospital", distance: "4.5 miles", eta: "12 mins" }
            ]);
        } else if (textLower.includes("breathing") || textLower.includes("choking") || textLower.includes("asthma")) {
             aiResponse = "Respiratory distress detected. Locating nearest Emergency Rooms." + structuredInfo;
             showSummary = true;
             this.generateSummary("Acute Respiratory Distress. Immediate airway management required.", [
                 { name: "St. Jude Medical Center", distance: "1.5 miles", eta: "5 mins" },
                 { name: "Westside Emergency Clinic", distance: "2.0 miles", eta: "7 mins" }
             ]);
        } else {
            aiResponse = "Symptom logged. Do you have any additional details to provide? (e.g., patient age, conscious state)";
            if (structuredInfo) aiResponse += structuredInfo;
        }

        this.appendMessage('ai', aiResponse);

        if (showSummary) {
            document.getElementById('ai-placeholder').style.display = 'none';
            document.getElementById('summary-panel').style.display = 'block';
        }
    },

    generateSummary(condition, hospitals) {
        // Populate Summary
        const summaryDiv = document.getElementById('ai-summary');
        summaryDiv.innerHTML = `<p class="text-red font-bold">CRITICAL ALERT</p><p>${condition}</p>`;

        // Populate Hospitals
        const hospitalDiv = document.getElementById('hospital-recommendations');
        hospitalDiv.innerHTML = hospitals.map(h => `
            <div class="hospital-card">
                <div>
                    <h4>${h.name}</h4>
                    <span style="font-size: 0.8rem; color: var(--text-secondary)">${h.distance}</span>
                </div>
                <div class="eta">ETA: ${h.eta}</div>
            </div>
        `).join('');
    },

    dispatchAmbulance() {
        alert("Ambulance dispatched to your current location!");
    },

    resetChat() {
        const messages = document.getElementById('chat-messages');
        messages.innerHTML = `<div class="message ai"><p>Emergency Triage Activated. Please describe the patient's symptoms via text or use voice input.</p></div>`;
        document.getElementById('ai-placeholder').style.display = 'flex';
        document.getElementById('summary-panel').style.display = 'none';
    },

    // -----------------------------------------------------
    // MODULE 3: AUTO FORM FILL
    // -----------------------------------------------------
    simulateScan() {
        const btn = document.getElementById('btn-scan');
        const progress = document.getElementById('scan-progress');
        
        btn.style.display = 'none';
        progress.style.display = 'flex';

        setTimeout(() => {
            progress.style.display = 'none';
            btn.style.display = 'flex';
            
            // Auto fill form
            document.getElementById('af-id').value = "PT-8894-X";
            document.getElementById('af-fname').value = "Sarah";
            document.getElementById('af-lname').value = "Connor";
            document.getElementById('af-age').value = "34";
            document.getElementById('af-gender').value = "Female";
            document.getElementById('af-blood').value = "O-";
            document.getElementById('af-history').value = "Previous appendectomy (2018). No known allergies.";
            
        }, 2000);
    },

    resetAutoFill() {
        document.getElementById('auto-fill-form').reset();
    }
};

// Start App
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
