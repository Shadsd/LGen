class PasswordGenerator {
    constructor() {
        this.history = this.loadHistory();
        this.init();
        this.initNotifications();
    }
    
    init() {
        this.passwordInput = document.getElementById('password');
        this.generateBtn = document.getElementById('generateBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.lengthSlider = document.getElementById('length');
        this.lengthValue = document.getElementById('lengthValue');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.enableNotifyBtn = document.getElementById('enableNotificationsBtn');
        this.notificationStatus = document.getElementById('notificationStatus');
        this.notificationHelp = document.getElementById('notificationHelp');
        this.strengthIndicator = document.getElementById('strengthIndicator');
        
        this.options = { uppercase: true, lowercase: true, numbers: true, symbols: true };
        this.charsets = {
            uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lowercase: 'abcdefghijklmnopqrstuvwxyz',
            numbers: '0123456789',
            symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
        };
        
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const option = btn.dataset.option;
                this.options[option] = !this.options[option];
                btn.classList.toggle('active');
            });
        });
        
        this.generateBtn.addEventListener('click', () => this.generatePassword());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());
        this.lengthSlider.addEventListener('input', () => this.updateLengthValue());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.enableNotifyBtn.addEventListener('click', () => this.requestNotificationPermission());
        
        this.updateLengthValue();
        this.displayHistory();
        setTimeout(() => this.generatePassword(), 100);
    }
    
    updateLengthValue() { this.lengthValue.textContent = this.lengthSlider.value; }
    
    getSelectedCharset() {
        let charset = '';
        if (this.options.uppercase) charset += this.charsets.uppercase;
        if (this.options.lowercase) charset += this.charsets.lowercase;
        if (this.options.numbers) charset += this.charsets.numbers;
        if (this.options.symbols) charset += this.charsets.symbols;
        return charset;
    }
    
    calculateStrength(password) {
        let strength = 0;
        if (password.length >= 12) strength += 25;
        if (password.length >= 16) strength += 20;
        if (/[A-Z]/.test(password)) strength += 15;
        if (/[a-z]/.test(password)) strength += 15;
        if (/[0-9]/.test(password)) strength += 13;
        if (/[^A-Za-z0-9]/.test(password)) strength += 12;
        
        let color = '#e74c3c', text = 'Слабый';
        if (strength >= 70) { color = '#27ae60'; text = 'Сильный'; }
        else if (strength >= 40) { color = '#f39c12'; text = 'Средний'; }
        return { strength, color, text };
    }
    
    generatePassword() {
        const charset = this.getSelectedCharset();
        if (charset.length === 0) { this.showMessage('Выберите символы!', 'error'); return; }
        
        const length = parseInt(this.lengthSlider.value);
        let password = '';
        
        const selectedOptions = [];
        if (this.options.uppercase) selectedOptions.push(this.charsets.uppercase);
        if (this.options.lowercase) selectedOptions.push(this.charsets.lowercase);
        if (this.options.numbers) selectedOptions.push(this.charsets.numbers);
        if (this.options.symbols) selectedOptions.push(this.charsets.symbols);
        
        for (const option of selectedOptions) {
            password += option[Math.floor(Math.random() * option.length)];
        }
        
        for (let i = password.length; i < length; i++) {
            password += charset[Math.floor(Math.random() * charset.length)];
        }
        
        password = password.split('').sort(() => Math.random() - 0.5).join('');
        this.passwordInput.value = password;
        
        const { strength, color, text } = this.calculateStrength(password);
        this.strengthIndicator.style.width = `${strength}%`;
        this.strengthIndicator.style.backgroundColor = color;
        
        this.addToHistory(password);
        
        // ОТПРАВКА УВЕДОМЛЕНИЯ
        this.sendNotification(password, text);
        
        this.passwordInput.style.transform = 'scale(0.98)';
        setTimeout(() => { this.passwordInput.style.transform = ''; }, 150);
        return password;
    }
    
    addToHistory(password) {
        this.history.unshift({ 
            password, 
            timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
        });
        if (this.history.length > 15) this.history = this.history.slice(0, 15);
        this.saveHistory();
        this.displayHistory();
    }
    
    displayHistory() {
        if (this.history.length === 0) { 
            this.historyList.innerHTML = '<div class="empty-history">Нет паролей</div>'; 
            return; 
        }
        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item" onclick="navigator.clipboard.writeText('${this.escapeHtml(item.password)}'); window.app?.showMessage('Пароль скопирован!', 'success')">
                <span class="history-password">${this.escapeHtml(item.password)}</span>
                <span class="history-date">${item.timestamp}</span>
            </div>
        `).join('');
    }
    
    clearHistory() { 
        if (confirm('Очистить историю?')) { 
            this.history = []; 
            this.saveHistory(); 
            this.displayHistory(); 
            this.showMessage('История очищена', 'info'); 
        } 
    }
    
    saveHistory() { localStorage.setItem('passwordHistory', JSON.stringify(this.history)); }
    loadHistory() { const saved = localStorage.getItem('passwordHistory'); return saved ? JSON.parse(saved) : []; }
    
    async copyToClipboard() {
        const password = this.passwordInput.value;
        if (!password) { this.showMessage('Нет пароля', 'error'); return; }
        try {
            await navigator.clipboard.writeText(password);
            this.showMessage('✅ Пароль скопирован!', 'success');
            this.copyBtn.style.transform = 'scale(0.9)';
            setTimeout(() => { this.copyBtn.style.transform = ''; }, 200);
        } catch (err) { this.showMessage('❌ Ошибка копирования', 'error'); }
    }
    
    // ============ УВЕДОМЛЕНИЯ ============
    
    initNotifications() {
        if (!('Notification' in window)) {
            this.notificationStatus.innerHTML = '❌ Браузер не поддерживает уведомления';
            this.enableNotifyBtn.disabled = true;
            return;
        }
        
        // Проверяем, установлено ли приложение
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
        
        if (Notification.permission === 'granted') {
            this.notificationStatus.innerHTML = '✅ Уведомления включены! Уведомления будут приходить в шторку';
            this.enableNotifyBtn.style.display = 'none';
        } else if (Notification.permission === 'denied') {
            this.notificationStatus.innerHTML = '❌ Уведомления заблокированы. Разрешите в настройках браузера';
            this.enableNotifyBtn.textContent = '🔔 Открыть настройки';
        } else {
            this.notificationStatus.innerHTML = '🔔 Нажмите кнопку ниже для включения уведомлений';
            this.enableNotifyBtn.style.display = 'block';
            
            if (!isStandalone) {
                this.notificationHelp.style.display = 'block';
                this.notificationHelp.innerHTML = '⚠️ Для получения уведомлений в шторку: сначала установите приложение (кнопка "Установить приложение" выше), затем включите уведомления!';
            }
        }
    }
    
    async requestNotificationPermission() {
        if (Notification.permission === 'denied') {
            alert('Уведомления заблокированы. Пожалуйста, разрешите уведомления в настройках браузера.');
            return;
        }
        
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            // Проверяем, запущено ли приложение в standalone режиме
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
            
            if (!isStandalone) {
                this.notificationHelp.style.display = 'block';
                this.notificationHelp.innerHTML = '⚠️ Уведомления включены, но для получения их в шторку установите приложение (кнопка выше) и перезапустите его!';
            }
            
            // Тестовое уведомление
            setTimeout(() => {
                this.sendNotification('Тестовое уведомление!', '✅ Уведомления успешно включены');
            }, 500);
            
            this.updateNotificationStatus(true);
            this.showMessage('Уведомления включены! 🎉', 'success');
        } else {
            this.updateNotificationStatus(false);
        }
    }
    
    updateNotificationStatus(granted) {
        if (granted || Notification.permission === 'granted') {
            this.notificationStatus.innerHTML = '✅ Уведомления включены! Уведомления будут приходить в шторку';
            this.enableNotifyBtn.style.display = 'none';
            this.notificationHelp.style.display = 'none';
        } else {
            this.notificationStatus.innerHTML = '❌ Уведомления не разрешены';
        }
    }
    
    sendNotification(password, strengthText = null) {
        // Проверяем разрешение
        if (Notification.permission !== 'granted') {
            console.log('Уведомления не разрешены');
            return;
        }
        
        const strength = strengthText || (password.length >= 12 ? 'Сильный' : password.length >= 8 ? 'Средний' : 'Слабый');
        const isTest = password === 'Тестовое уведомление!';
        
        // Опции уведомления
        const options = {
            body: isTest ? strengthText : `Пароль: ${password}\nСложность: ${strength} • Длина: ${password.length}\n👆 Нажмите для копирования`,
            icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23667eea"/%3E%3Ctext x="50" y="67" font-size="50" text-anchor="middle" fill="white"%3E🔐%3C/text%3E%3C/svg%3E',
            badge: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23667eea"/%3E%3Ctext x="50" y="67" font-size="50" text-anchor="middle" fill="white"%3E🔐%3C/text%3E%3C/svg%3E',
            vibrate: [200, 100, 200],
            silent: false,
            renotify: true,
            tag: 'password-' + Date.now(),
            requireInteraction: false,
            data: { password: password, url: window.location.href },
            actions: [
                { action: 'copy', title: '📋 Скопировать пароль' },
                { action: 'close', title: '✖️ Закрыть' }
            ]
        };
        
        // Создаем уведомление
        const notification = new Notification(isTest ? '🔔 Добро пожаловать!' : '🔐 Новый пароль!', options);
        
        // Клик по уведомлению
        notification.onclick = (event) => {
            event.preventDefault();
            window.focus();
            navigator.clipboard.writeText(password);
            this.showMessage('Пароль скопирован из уведомления!', 'success');
            notification.close();
        };
        
        // Действия в уведомлении
        notification.onaction = (event) => {
            if (event.action === 'copy') {
                navigator.clipboard.writeText(password);
                this.showMessage('Пароль скопирован!', 'success');
            }
            notification.close();
        };
        
        // Закрываем через 10 секунд
        setTimeout(() => notification.close(), 10000);
        
        console.log('Уведомление отправлено:', password);
        
        // Отправляем через Service Worker как запасной вариант
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
                type: 'SHOW_NOTIFICATION',
                title: isTest ? '🔔 Уведомления включены!' : '🔐 Новый пароль!',
                body: isTest ? strengthText : `${password}`,
                password: password
            });
        }
        
        // Звук
        this.playSound();
    }
    
    playSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.value = 880;
            gain.gain.value = 0.15;
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.3);
            osc.stop(audioCtx.currentTime + 0.3);
            if (audioCtx.state === 'suspended') audioCtx.resume();
        } catch(e) { console.log('Звук не поддерживается'); }
    }
    
    showMessage(message, type = 'info') {
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed; bottom: 80px; left: 20px; right: 20px;
            background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#27ae60' : '#667eea'};
            color: white; padding: 12px 20px; border-radius: 60px; text-align: center;
            z-index: 9999; animation: slideUp 0.3s ease; font-weight: 500;
        `;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideDown 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }
    
    escapeHtml(text) { 
        const div = document.createElement('div'); 
        div.textContent = text; 
        return div.innerHTML; 
    }
}

document.addEventListener('DOMContentLoaded', () => { 
    window.app = new PasswordGenerator(); 
});