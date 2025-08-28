class PomodoroTimer {
    constructor() {
        // Elementos DOM
        this.modeTitle = document.getElementById('mode-title');
        this.minute1 = document.getElementById('minute1');
        this.minute2 = document.getElementById('minute2');
        this.second1 = document.getElementById('second1');
        this.second2 = document.getElementById('second2');
        this.timerLabel = document.getElementById('timer-label');
        this.startPauseBtn = document.getElementById('start-pause-btn');
        this.btnText = document.getElementById('btn-text');
        this.resetBtn = document.getElementById('reset-btn');
        this.skipBtn = document.getElementById('skip-btn');
        this.container = document.querySelector('.pomodoro-container');
        
        // Configurações
        this.settingsToggle = document.getElementById('settings-toggle');
        this.settingsContent = document.getElementById('settings-content');
        this.pomodoroDurationInput = document.getElementById('pomodoro-duration');
        this.shortBreakDurationInput = document.getElementById('short-break-duration');
        this.longBreakDurationInput = document.getElementById('long-break-duration');
        this.saveSettingsBtn = document.getElementById('save-settings');
        
        // Audio
        this.notificationSound = document.getElementById('notification-sound');
        
        // Estado do timer
        this.isRunning = false;
        this.isPaused = false;
        this.currentMode = 'pomodoro'; // 'pomodoro', 'shortBreak', 'longBreak'
        this.currentCycle = 1;
        this.timeLeft = 0;
        this.totalTime = 0;
        this.timerInterval = null;
        this.lastTickTime = null;
        
        // Configurações padrão
        this.settings = {
            pomodoroDuration: 25,
            shortBreakDuration: 5,
            longBreakDuration: 15
        };
        
        // Carregar configurações salvas
        this.loadSettings();
        
        // Inicializar
        this.init();
    }
    
    init() {
        this.updateModeDisplay();
        this.resetTimer();
        this.bindEvents();
        
        // Prevenir que o timer pare devido a otimizações do navegador
        this.keepAlive();
    }
    
    bindEvents() {
        this.startPauseBtn.addEventListener('click', () => this.toggleTimer());
        this.resetBtn.addEventListener('click', () => this.resetTimer());
        this.skipBtn.addEventListener('click', () => this.skipSession());
        this.settingsToggle.addEventListener('click', () => this.toggleSettings());
        this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        
        // Atalhos de teclado
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.toggleTimer();
            } else if (e.code === 'KeyR') {
                e.preventDefault();
                this.resetTimer();
            } else if (e.code === 'KeyS') {
                e.preventDefault();
                this.skipSession();
            }
        });
        
        // Prevenir que o timer pare quando a aba ficar inativa
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isRunning) {
                this.syncTimer();
            }
        });
        
        window.addEventListener('focus', () => {
            if (this.isRunning) {
                this.syncTimer();
            }
        });
    }
    
    toggleTimer() {
        if (this.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }
    
    startTimer() {
        this.isRunning = true;
        this.isPaused = false;
        this.btnText.textContent = 'PAUSAR';
        this.startPauseBtn.classList.remove('primary');
        this.startPauseBtn.classList.add('secondary');
        
        this.lastTickTime = Date.now();
        
        this.timerInterval = setInterval(() => {
            this.tick();
        }, 1000);
    }
    
    pauseTimer() {
        this.isRunning = false;
        this.isPaused = true;
        this.btnText.textContent = 'CONTINUAR';
        this.startPauseBtn.classList.remove('secondary');
        this.startPauseBtn.classList.add('primary');
        
        clearInterval(this.timerInterval);
    }
    
    resetTimer() {
        this.isRunning = false;
        this.isPaused = false;
        this.btnText.textContent = 'INICIAR';
        this.startPauseBtn.classList.remove('secondary');
        this.startPauseBtn.classList.add('primary');
        
        clearInterval(this.timerInterval);
        
        // Resetar tempo baseado no modo atual
        switch (this.currentMode) {
            case 'pomodoro':
                this.timeLeft = this.settings.pomodoroDuration * 60;
                break;
            case 'shortBreak':
                this.timeLeft = this.settings.shortBreakDuration * 60;
                break;
            case 'longBreak':
                this.timeLeft = this.settings.longBreakDuration * 60;
                break;
        }
        
        this.totalTime = this.timeLeft;
        this.updateDisplay();
    }
    
    skipSession() {
        this.completeSession();
    }
    
    tick() {
        const now = Date.now();
        const elapsed = Math.floor((now - this.lastTickTime) / 1000);
        
        if (elapsed >= 1) {
            this.timeLeft -= elapsed;
            this.lastTickTime = now;
            
            if (this.timeLeft <= 0) {
                this.timeLeft = 0;
                this.completeSession();
            }
            
            this.updateDisplay();
        }
    }
    
    syncTimer() {
        // Sincronizar timer caso tenha perdido ticks devido à inatividade da aba
        if (this.isRunning && this.lastTickTime) {
            const now = Date.now();
            const elapsed = Math.floor((now - this.lastTickTime) / 1000);
            
            if (elapsed > 2) { // Se passou mais de 2 segundos
                this.timeLeft -= elapsed;
                this.lastTickTime = now;
                
                if (this.timeLeft <= 0) {
                    this.timeLeft = 0;
                    this.completeSession();
                }
                
                this.updateDisplay();
            }
        }
    }
    
    completeSession() {
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        
        // Tocar som de notificação
        this.playNotification();
        
        // Avançar para próxima sessão
        this.nextSession();
    }
    
    nextSession() {
        if (this.currentMode === 'pomodoro') {
            // Completou um Pomodoro
            if (this.currentCycle % 4 === 0) {
                // A cada 4 ciclos, pausa longa
                this.currentMode = 'longBreak';
            } else {
                // Pausa curta
                this.currentMode = 'shortBreak';
            }
            this.currentCycle++;
        } else {
            // Completou uma pausa, volta para Pomodoro
            this.currentMode = 'pomodoro';
        }
        
        this.updateModeDisplay();
        this.resetTimer();
    }
    
    updateModeDisplay() {
        // Remover classes de modo anteriores
        this.container.classList.remove('pomodoro-mode', 'short-break-mode', 'long-break-mode');
        
        switch (this.currentMode) {
            case 'pomodoro':
                this.modeTitle.textContent = 'POMODORO';
                this.timerLabel.textContent = 'Foco no trabalho';
                this.container.classList.add('pomodoro-mode');
                break;
            case 'shortBreak':
                this.modeTitle.textContent = 'PAUSA CURTA';
                this.timerLabel.textContent = 'Relaxe um pouco';
                this.container.classList.add('short-break-mode');
                break;
            case 'longBreak':
                this.modeTitle.textContent = 'PAUSA LONGA';
                this.timerLabel.textContent = 'Descanse bem';
                this.container.classList.add('long-break-mode');
                break;
        }
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        const minutesStr = minutes.toString().padStart(2, '0');
        const secondsStr = seconds.toString().padStart(2, '0');
        
        // Atualizar dígitos individuais com animação flip
        this.updateDigitWithFlip(this.minute1, minutesStr[0]);
        this.updateDigitWithFlip(this.minute2, minutesStr[1]);
        this.updateDigitWithFlip(this.second1, secondsStr[0]);
        this.updateDigitWithFlip(this.second2, secondsStr[1]);
        
        // Atualizar título da página
        document.title = `${minutesStr}:${secondsStr} - Pomodoro Timer`;
    }
    
    updateDigitWithFlip(element, newValue) {
        const currentValue = element.textContent;
        
        if (newValue !== currentValue) {
            // Adicionar classe de animação
            element.classList.add('flip');
            
            // Atualizar o valor após um pequeno delay para sincronizar com a animação
            setTimeout(() => {
                element.textContent = newValue;
            }, 300);
            
            // Remover classe de animação após completar
            setTimeout(() => {
                element.classList.remove('flip');
            }, 600);
        }
    }
    
    playNotification() {
        try {
            this.notificationSound.currentTime = 0;
            this.notificationSound.play().catch(e => {
                console.log('Não foi possível reproduzir o som:', e);
            });
        } catch (e) {
            console.log('Erro ao reproduzir notificação:', e);
        }
        
        // Notificação do navegador (se permitida)
        if ('Notification' in window && Notification.permission === 'granted') {
            const message = this.currentMode === 'pomodoro' 
                ? 'Hora da pausa!' 
                : 'Hora de voltar ao trabalho!';
            
            new Notification('Pomodoro Timer', {
                body: message,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%234ecdc4"/></svg>'
            });
        }
    }
    
    toggleSettings() {
        this.settingsContent.classList.toggle('show');
    }
    
    saveSettings() {
        this.settings.pomodoroDuration = parseInt(this.pomodoroDurationInput.value);
        this.settings.shortBreakDuration = parseInt(this.shortBreakDurationInput.value);
        this.settings.longBreakDuration = parseInt(this.longBreakDurationInput.value);
        
        // Salvar no localStorage
        localStorage.setItem('pomodoroSettings', JSON.stringify(this.settings));
        
        // Resetar timer com novas configurações
        this.resetTimer();
        
        // Fechar configurações
        this.settingsContent.classList.remove('show');
        
        // Feedback visual
        this.saveSettingsBtn.textContent = 'SALVO!';
        setTimeout(() => {
            this.saveSettingsBtn.textContent = 'SALVAR';
        }, 1500);
    }
    
    loadSettings() {
        const saved = localStorage.getItem('pomodoroSettings');
        if (saved) {
            this.settings = { ...this.settings, ...JSON.parse(saved) };
        }
        
        // Atualizar inputs
        this.pomodoroDurationInput.value = this.settings.pomodoroDuration;
        this.shortBreakDurationInput.value = this.settings.shortBreakDuration;
        this.longBreakDurationInput.value = this.settings.longBreakDuration;
    }
    
    keepAlive() {
        // Manter a página "ativa" para evitar throttling
        setInterval(() => {
            if (this.isRunning) {
                // Pequena operação para manter a página ativa
                document.title = document.title;
            }
        }, 30000);
    }
}

// Inicializar quando a página carregar
document.addEventListener('DOMContentLoaded', () => {
    const timer = new PomodoroTimer();
    
    // Solicitar permissão para notificações
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});

// Garantir que o timer continue funcionando mesmo com mudanças de rede
window.addEventListener('online', () => {
    console.log('Conexão restaurada');
});

window.addEventListener('offline', () => {
    console.log('Conexão perdida - timer continuará funcionando');
});

