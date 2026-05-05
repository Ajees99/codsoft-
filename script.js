/**
 * Nexus Calc - Advanced Smart Calculator
 * Logic Core
 */

class NexusCalculator {
    constructor() {
        this.displayInput = document.getElementById('calc-input');
        this.previewResult = document.getElementById('real-time-result');
        this.historyPreview = document.getElementById('history-preview');
        this.historyList = document.getElementById('history-list');
        this.memory = 0;
        this.currentExpression = '';
        this.history = JSON.parse(localStorage.getItem('calc-history')) || [];
        this.theme = localStorage.getItem('calc-theme') || 'default';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderHistory();
        this.applyTheme(this.theme);
        this.updateDisplay();
    }

    setupEventListeners() {
        // Number and operator buttons
        document.querySelectorAll('.btn[data-val]').forEach(btn => {
            btn.addEventListener('click', () => this.appendValue(btn.dataset.val));
        });

        // Action buttons
        document.querySelector('[data-action="clear"]').addEventListener('click', () => this.clear());
        document.querySelector('[data-action="delete"]').addEventListener('click', () => this.delete());
        document.getElementById('equals-btn').addEventListener('click', () => this.calculate());

        // Memory buttons
        document.querySelectorAll('.mem-btn').forEach(btn => {
            btn.addEventListener('click', () => this.handleMemory(btn.dataset.action));
        });

        // Sidebar & Modals
        document.getElementById('history-toggle').addEventListener('click', () => {
            document.getElementById('history-sidebar').classList.toggle('active');
        });

        document.getElementById('theme-btn').addEventListener('click', () => {
            document.getElementById('theme-modal').classList.remove('hidden');
        });

        document.querySelector('.close-modal').addEventListener('click', () => {
            document.getElementById('theme-modal').classList.add('hidden');
        });

        document.querySelectorAll('.theme-opt').forEach(opt => {
            opt.addEventListener('click', () => this.applyTheme(opt.dataset.theme));
        });

        // Copy button
        document.getElementById('copy-btn').addEventListener('click', () => this.copyToClipboard());

        // Keyboard support
        window.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Voice Input
        document.getElementById('voice-btn').addEventListener('click', () => this.startVoiceRecognition());

        // Clear History
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());
    }

    appendValue(val) {
        // Handle scientific functions prefixing
        if (['sin', 'cos', 'tan', 'log', 'sqrt'].includes(val)) {
            this.currentExpression += val + '(';
        } else {
            this.currentExpression += val;
        }
        this.updateDisplay();
        this.generatePreview();
    }

    clear() {
        this.currentExpression = '';
        this.historyPreview.innerText = '';
        this.updateDisplay();
        this.previewResult.innerText = '';
        this.hideGraph();
    }

    delete() {
        this.currentExpression = this.currentExpression.slice(0, -1);
        this.updateDisplay();
        this.generatePreview();
    }

    updateDisplay() {
        this.displayInput.value = this.currentExpression || '0';
    }

    generatePreview() {
        if (!this.currentExpression) {
            this.previewResult.innerText = '';
            return;
        }
        try {
            const result = this.evaluateExpression(this.currentExpression);
            if (!isNaN(result) && isFinite(result)) {
                this.previewResult.innerText = '= ' + this.formatResult(result);
                this.drawMiniGraph(this.currentExpression);
            } else {
                this.previewResult.innerText = '';
            }
        } catch (e) {
            this.previewResult.innerText = '';
        }
    }

    calculate() {
        if (!this.currentExpression) return;
        
        try {
            const result = this.evaluateExpression(this.currentExpression);
            if (isNaN(result) || !isFinite(result)) throw new Error('Invalid Input');

            const formattedResult = this.formatResult(result);
            this.addToHistory(this.currentExpression, formattedResult);
            
            this.historyPreview.innerText = this.currentExpression + ' =';
            this.currentExpression = formattedResult.toString();
            this.updateDisplay();
            this.previewResult.innerText = '';
            
        } catch (e) {
            this.displayInput.value = 'Error';
            setTimeout(() => this.updateDisplay(), 1500);
        }
    }

    // Safe parsing without eval()
    evaluateExpression(expr) {
        // Replace visual operators with JS math operators
        let processed = expr
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/\^/g, '**');

        // Handle scientific functions using Math object
        processed = processed.replace(/sin\(/g, 'Math.sin(');
        processed = processed.replace(/cos\(/g, 'Math.cos(');
        processed = processed.replace(/tan\(/g, 'Math.tan(');
        processed = processed.replace(/log\(/g, 'Math.log10(');
        processed = processed.replace(/sqrt\(/g, 'Math.sqrt(');

        // Basic safety check: only allow numbers, math operators, and Math functions
        const safeChars = /^[0-9+\-*/.**()Math.sinocotanlgqr ]+$/;
        if (!safeChars.test(processed)) throw new Error('Invalid characters');

        // Using Function constructor as a safer alternative to eval
        return new Function(`return ${processed}`)();
    }

    formatResult(num) {
        if (num.toString().includes('.')) {
            return parseFloat(num.toFixed(8)).toString();
        }
        return num.toString();
    }

    handleMemory(action) {
        const currentVal = parseFloat(this.evaluateExpression(this.currentExpression) || 0);
        
        switch(action) {
            case 'mc': this.memory = 0; break;
            case 'mr': 
                this.currentExpression += this.memory.toString();
                this.updateDisplay();
                break;
            case 'm-plus': this.memory += currentVal; break;
            case 'm-minus': this.memory -= currentVal; break;
        }
    }

    addToHistory(exp, res) {
        this.history.unshift({ exp, res });
        if (this.history.length > 50) this.history.pop();
        localStorage.setItem('calc-history', JSON.stringify(this.history));
        this.renderHistory();
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<p class="empty-msg">No history yet</p>';
            return;
        }

        this.historyList.innerHTML = this.history.map((item, index) => `
            <div class="history-item" onclick="calc.useHistory(${index})">
                <div class="hist-exp">${item.exp}</div>
                <div class="hist-res">= ${item.res}</div>
            </div>
        `).join('');
    }

    useHistory(index) {
        this.currentExpression = this.history[index].res;
        this.updateDisplay();
        document.getElementById('history-sidebar').classList.remove('active');
    }

    clearHistory() {
        this.history = [];
        localStorage.removeItem('calc-history');
        this.renderHistory();
    }

    applyTheme(themeName) {
        document.body.className = `theme-${themeName}`;
        this.theme = themeName;
        localStorage.setItem('calc-theme', themeName);
        
        // Mark active theme
        document.querySelectorAll('.theme-opt').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.theme === themeName);
        });
    }

    handleKeyboard(e) {
        const key = e.key;
        if (/[0-9]/.test(key)) this.appendValue(key);
        if (['+', '-', '*', '/'].includes(key)) this.appendValue(key);
        if (key === 'Enter') this.calculate();
        if (key === 'Backspace') this.delete();
        if (key === 'Escape') this.clear();
        if (key === '.') this.appendValue('.');
    }

    copyToClipboard() {
        navigator.clipboard.writeText(this.displayInput.value);
        const btn = document.getElementById('copy-btn');
        const originalIcon = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="check" size="14"></i>';
        lucide.createIcons();
        setTimeout(() => {
            btn.innerHTML = originalIcon;
            lucide.createIcons();
        }, 2000);
    }

    // Voice Input Feature
    startVoiceRecognition() {
        if (!('webkitSpeechRecognition' in window)) {
            alert("Speech recognition not supported in this browser.");
            return;
        }

        const recognition = new webkitSpeechRecognition();
        const indicator = document.getElementById('voice-indicator');
        
        recognition.lang = 'en-US';
        recognition.onstart = () => indicator.classList.remove('hidden');
        recognition.onend = () => indicator.classList.add('hidden');
        
        recognition.onresult = (event) => {
            let transcript = event.results[0][0].transcript.toLowerCase();
            
            // Map words to operators
            transcript = transcript
                .replace(/plus/g, '+')
                .replace(/minus/g, '-')
                .replace(/times|multiply by/g, '*')
                .replace(/divided by|over/g, '/')
                .replace(/point/g, '.')
                .replace(/equal|equals/g, '');

            this.currentExpression += transcript.replace(/[^0-9+\-*/.]/g, '');
            this.updateDisplay();
            this.generatePreview();
        };

        recognition.start();
    }

    // Mini Graph Feature (Bonus)
    drawMiniGraph(expr) {
        const container = document.getElementById('graph-container');
        const canvas = document.getElementById('mini-graph');
        const ctx = canvas.getContext('2d');
        
        // Show graph for functions containing 'x' (we'll treat the expression as f(x))
        // Or if it's a scientific function
        if (!/sin|cos|tan|log|sqrt|\^/.test(expr)) {
            this.hideGraph();
            return;
        }

        container.classList.remove('hidden');
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
        ctx.lineWidth = 2;
        ctx.beginPath();

        const width = canvas.width;
        const height = canvas.height;
        const scale = 20;

        for (let x = 0; x < width; x++) {
            const mathX = (x - width / 2) / scale;
            try {
                // Replace 'x' in expression with mathX or use the expression as is if no x
                let currentExpr = expr.replace(/x/g, `(${mathX})`);
                const mathY = this.evaluateExpression(currentExpr);
                const y = height / 2 - mathY * scale;

                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            } catch (e) { continue; }
        }
        ctx.stroke();
    }

    hideGraph() {
        document.getElementById('graph-container').classList.add('hidden');
    }
}

// Global instance for history clicks
const calc = new NexusCalculator();
