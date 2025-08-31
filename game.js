// Game Configuration
const CONFIG = {
    canvas: {
        width: window.innerWidth,
        height: window.innerHeight - 120 // Account for header and controls
    },
            physics: {
        gravity: 1.0,
        friction: 0.85,
        jumpPower: -24,
        moveSpeed: 5
    },
    collectibles: {
        hug: { icon: 'icons/hug.png', color: '#ff6b6b', name: 'Hug' },
        flowers: { icon: 'icons/flowers.png', color: '#ff9800', name: 'Flowers' },
        kiss: { icon: 'icons/kiss.png', color: '#e91e63', name: 'Kiss' },
        dance: { icon: 'icons/dance.png', color: '#9c27b0', name: 'Dance' },
        lift: { icon: 'icons/lift.png', color: '#2196f3', name: 'Lift' }
    },
    levels: {
        1: { name: 'Vienna', bg: '#8B7355', obstacles: 'records', collectibleDensity: 0.3, difficulty: 'easy' },
        2: { name: 'Turkey', bg: '#87CEEB', obstacles: 'balloons', collectibleDensity: 0.4, difficulty: 'medium' },
        3: { name: 'Paris', bg: '#F5F5DC', obstacles: 'desks', collectibleDensity: 0.5, difficulty: 'hard' }
    }
};

// Audio System using Web Audio API
class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.backgroundMusic = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.init();
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create gain nodes for volume control
            this.musicGain = this.audioContext.createGain();
            this.sfxGain = this.audioContext.createGain();
            
            this.musicGain.connect(this.audioContext.destination);
            this.sfxGain.connect(this.audioContext.destination);
            
            // Set default volumes
            this.musicGain.gain.value = 0.3;
            this.sfxGain.gain.value = 0.5;
            
            this.createSounds();
        } catch (error) {
            console.log('Web Audio API not supported');
        }
    }

    createSounds() {
        // Jump sound - bouncy beep
        this.sounds.jump = () => {
            if (!this.audioContext) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.sfxGain);
            
            oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.1);
            oscillator.frequency.exponentialRampToValueAtTime(300, this.audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
            
            oscillator.type = 'square';
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.2);
        };

        // Collect sound - magical chime
        this.sounds.collect = () => {
            if (!this.audioContext) return;
            
            const frequencies = [523, 659, 784, 1047]; // C, E, G, C notes
            frequencies.forEach((freq, i) => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.sfxGain);
                
                oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime + i * 0.1);
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime + i * 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.1 + 0.3);
                
                oscillator.type = 'sine';
                oscillator.start(this.audioContext.currentTime + i * 0.1);
                oscillator.stop(this.audioContext.currentTime + i * 0.1 + 0.3);
            });
        };

        // Level complete sound - victory fanfare
        this.sounds.levelComplete = () => {
            if (!this.audioContext) return;
            
            const melody = [523, 659, 784, 1047, 784, 1047, 1319]; // Victory melody
            melody.forEach((freq, i) => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.sfxGain);
                
                oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime + i * 0.2);
                gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime + i * 0.2);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + i * 0.2 + 0.4);
                
                oscillator.type = 'triangle';
                oscillator.start(this.audioContext.currentTime + i * 0.2);
                oscillator.stop(this.audioContext.currentTime + i * 0.2 + 0.4);
            });
        };

        // Game complete sound - very subtle and gentle
        this.sounds.gameComplete = () => {
            if (!this.audioContext) return;
            
            // Single gentle chime
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.sfxGain);
            
            oscillator.frequency.setValueAtTime(523, this.audioContext.currentTime); // C note
            gainNode.gain.setValueAtTime(0.08, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 1.2);
            
            oscillator.type = 'sine';
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 1.2);
        };
    }

    playSound(soundName) {
        if (this.sounds[soundName]) {
            // Resume audio context if needed (for user interaction requirement)
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            this.sounds[soundName]();
        }
    }

    startBackgroundMusic() {
        if (!this.audioContext || this.backgroundMusic) return;
        
        // Simple ambient background music
        this.createBackgroundMusic();
    }

    createBackgroundMusic() {
        const createNote = (freq, startTime, duration) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.musicGain);
            
            oscillator.frequency.setValueAtTime(freq, startTime);
            gainNode.gain.setValueAtTime(0.1, startTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
            
            oscillator.type = 'sine';
            oscillator.start(startTime);
            oscillator.stop(startTime + duration);
        };

        // Simple peaceful melody loop
        const melody = [261, 294, 329, 349, 392, 349, 329, 294]; // C major scale
        const now = this.audioContext.currentTime;
        
        melody.forEach((freq, i) => {
            createNote(freq, now + i * 0.5, 0.8);
        });

        // Schedule next loop
        setTimeout(() => {
            if (this.audioContext && this.backgroundMusic !== null) {
                this.createBackgroundMusic();
            }
        }, 4000);
    }

    stopBackgroundMusic() {
        this.backgroundMusic = null;
    }

    resumeAudioContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
}

// Initialize audio system
const audioSystem = new AudioSystem();

// Game State
class GameState {
    constructor() {
        this.level = 1;
        this.gameRunning = false;
        this.gamePaused = false;
        this.collectibleCounts = { hug: 0, flowers: 0, kiss: 0, dance: 0, lift: 0 };
        this.camera = { x: 0, y: 0 };
        this.levelWidth = 3000;
    }

    reset() {
        this.collectibleCounts = { hug: 0, flowers: 0, kiss: 0, dance: 0, lift: 0 };
        this.camera.x = 0;
        this.updateUI();
    }

    addCollectible(type) {
        if (type) {
            this.collectibleCounts[type]++;
        }
        this.updateUI();
    }



    updateUI() {
        // Calculate total collections for display
        const totalCollected = Object.values(this.collectibleCounts).reduce((sum, count) => sum + count, 0);
        document.getElementById('total-score').textContent = totalCollected;
        document.getElementById('current-level').textContent = this.level;
        document.getElementById('hugs-count').textContent = this.collectibleCounts.hug;
        document.getElementById('flowers-count').textContent = this.collectibleCounts.flowers;
        document.getElementById('kisses-count').textContent = this.collectibleCounts.kiss;
        document.getElementById('dance-count').textContent = this.collectibleCounts.dance;
        document.getElementById('lift-count').textContent = this.collectibleCounts.lift;
    }
}

// Panda Character Class
class Panda {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 50;
        this.height = 60;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.direction = 1; // 1 for right, -1 for left
        this.animationFrame = 0;
        this.animationSpeed = 0.15;
        this.bounceOffset = 0;
        this.eyeBlinkTimer = 0;
        this.isBlinking = false;
        this.tailWag = 0;
        this.earWiggle = 0;
    }

    update(keys, platforms) {
        // Handle input
        if (keys['ArrowLeft'] || keys['KeyA']) {
            this.velocityX = -CONFIG.physics.moveSpeed;
            this.direction = -1;
        } else if (keys['ArrowRight'] || keys['KeyD']) {
            this.velocityX = CONFIG.physics.moveSpeed;
            this.direction = 1;
        } else {
            this.velocityX *= CONFIG.physics.friction;
        }

        if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && this.onGround) {
            this.velocityY = CONFIG.physics.jumpPower;
            this.onGround = false;
            // Play jump sound
            audioSystem.playSound('jump');
        }

        // Apply gravity
        this.velocityY += CONFIG.physics.gravity;

        // Update position
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Platform collision
        this.onGround = false;
        for (let platform of platforms) {
            // Check if panda overlaps with platform horizontally
            if (this.x < platform.x + platform.width &&
                this.x + this.width > platform.x) {
                
                // Check if panda is falling down onto platform from above
                if (this.velocityY > 0 && 
                    this.y + this.height > platform.y &&
                    this.y + this.height < platform.y + platform.height + this.velocityY + 5) {
                    
                    this.y = platform.y - this.height;
                    this.velocityY = 0;
                    this.onGround = true;
                    break;
                }
                
                // Prevent going through platform from below (jumping up through)
                if (this.velocityY < 0 && 
                    this.y < platform.y + platform.height &&
                    this.y > platform.y - 5) {
                    
                    this.y = platform.y + platform.height;
                    this.velocityY = 0;
                    break;
                }
                
                // Side collisions (hitting platform from left or right)
                if (this.y + this.height > platform.y + 5 &&
                    this.y < platform.y + platform.height - 5) {
                    
                    if (this.velocityX > 0 && this.x < platform.x) {
                        // Hit from left
                        this.x = platform.x - this.width;
                        this.velocityX = 0;
                    } else if (this.velocityX < 0 && this.x > platform.x) {
                        // Hit from right
                        this.x = platform.x + platform.width;
                        this.velocityX = 0;
                    }
                    break;
                }
            }
        }

        // Screen boundaries
        if (this.x < 0) this.x = 0;
        if (this.x > gameState.levelWidth - this.width) this.x = gameState.levelWidth - this.width;

        // Fall off screen - just respawn without losing life
        if (this.y > CONFIG.canvas.height + 100) {
            this.respawn();
        }

        // Update cute animations
        this.animationFrame += this.animationSpeed;
        this.bounceOffset += 0.2;
        this.tailWag += 0.3;
        this.earWiggle += 0.25;
        
        // Eye blinking animation
        this.eyeBlinkTimer++;
        if (this.eyeBlinkTimer > 180) { // Blink every 3 seconds
            this.isBlinking = true;
            if (this.eyeBlinkTimer > 190) {
                this.isBlinking = false;
                this.eyeBlinkTimer = 0;
            }
        }
    }

    draw(ctx, camera) {
        ctx.save();
        
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;
        
        // Add cute bouncing animation when moving
        const bounceY = Math.abs(this.velocityX) > 0.1 ? Math.sin(this.bounceOffset) * 2 : 0;
        const finalY = screenY + bounceY;
        
        // Draw fluffy tail (behind panda)
        const tailOffset = Math.sin(this.tailWag) * 3;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(screenX + 5 + tailOffset, finalY + this.height - 15, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Add fluffy tail texture
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(screenX + 5 + tailOffset, finalY + this.height - 15, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw fluffy panda body (main body)
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2, finalY + this.height - 20, 18, 0, Math.PI * 2);
        ctx.fill();
        
        // Add body fluff texture
        ctx.fillStyle = 'rgba(240, 240, 240, 0.5)';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 3, finalY + this.height - 23, 4, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 5, finalY + this.height - 18, 5, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 - 2, finalY + this.height - 15, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw panda belly patch
        ctx.fillStyle = '#F8F8F8';
        ctx.beginPath();
        ctx.ellipse(screenX + this.width/2, finalY + this.height - 18, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw fluffy panda head
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2, finalY + 18, 16, 0, Math.PI * 2);
        ctx.fill();
        
        // Add head fluff texture
        ctx.fillStyle = 'rgba(240, 240, 240, 0.4)';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 5, finalY + 15, 3, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 7, finalY + 20, 4, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 2, finalY + 12, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw cute ears with wiggle animation
        const earWiggle = Math.sin(this.earWiggle) * 0.5;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 8 + earWiggle, finalY + 8, 7, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 8 - earWiggle, finalY + 8, 7, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner ears (pink)
        ctx.fillStyle = '#FFB6C1';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 8 + earWiggle, finalY + 8, 4, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 8 - earWiggle, finalY + 8, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw adorable pink ribbon on right ear
        ctx.fillStyle = '#FF69B4';
        ctx.save();
        ctx.translate(screenX + this.width/2 + 8 - earWiggle, finalY + 8);
        ctx.rotate(Math.PI / 6); // Slight angle for cuteness
        
        // Ribbon bow center
        ctx.fillRect(-4, -2, 8, 4);
        
        // Ribbon bow left wing
        ctx.beginPath();
        ctx.ellipse(-6, 0, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Ribbon bow right wing
        ctx.beginPath();
        ctx.ellipse(6, 0, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Ribbon bow center highlight
        ctx.fillStyle = '#FF1493';
        ctx.fillRect(-2, -1, 4, 2);
        
        // Small ribbon tails
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath();
        ctx.moveTo(-1, 2);
        ctx.lineTo(-3, 8);
        ctx.lineTo(1, 6);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(1, 2);
        ctx.lineTo(3, 8);
        ctx.lineTo(-1, 6);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
        
        // Draw eye patches
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(screenX + this.width/2 - 6, finalY + 16, 5, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(screenX + this.width/2 + 6, finalY + 16, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw cute eyes
        if (this.isBlinking) {
            // Closed eyes (blinking)
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(screenX + this.width/2 - 8, finalY + 16);
            ctx.lineTo(screenX + this.width/2 - 4, finalY + 16);
            ctx.moveTo(screenX + this.width/2 + 4, finalY + 16);
            ctx.lineTo(screenX + this.width/2 + 8, finalY + 16);
            ctx.stroke();
        } else {
            // Open eyes
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.arc(screenX + this.width/2 - 6, finalY + 16, 4, 0, Math.PI * 2);
            ctx.arc(screenX + this.width/2 + 6, finalY + 16, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // Eye pupils
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(screenX + this.width/2 - 6, finalY + 16, 2, 0, Math.PI * 2);
            ctx.arc(screenX + this.width/2 + 6, finalY + 16, 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Eye shine (makes eyes sparkly and girly)
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.arc(screenX + this.width/2 - 7, finalY + 15, 1, 0, Math.PI * 2);
            ctx.arc(screenX + this.width/2 + 5, finalY + 15, 1, 0, Math.PI * 2);
            ctx.fill();
            
            // Add cute eyelashes for girly touch
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1;
            ctx.beginPath();
            // Left eye lashes
            ctx.moveTo(screenX + this.width/2 - 9, finalY + 13);
            ctx.lineTo(screenX + this.width/2 - 11, finalY + 11);
            ctx.moveTo(screenX + this.width/2 - 6, finalY + 12);
            ctx.lineTo(screenX + this.width/2 - 7, finalY + 10);
            ctx.moveTo(screenX + this.width/2 - 3, finalY + 13);
            ctx.lineTo(screenX + this.width/2 - 3, finalY + 11);
            
            // Right eye lashes
            ctx.moveTo(screenX + this.width/2 + 3, finalY + 13);
            ctx.lineTo(screenX + this.width/2 + 3, finalY + 11);
            ctx.moveTo(screenX + this.width/2 + 6, finalY + 12);
            ctx.lineTo(screenX + this.width/2 + 7, finalY + 10);
            ctx.moveTo(screenX + this.width/2 + 9, finalY + 13);
            ctx.lineTo(screenX + this.width/2 + 11, finalY + 11);
            ctx.stroke();
        }
        
        // Draw cute nose with pink tint
        ctx.fillStyle = '#FFB6C1';
        ctx.beginPath();
        ctx.ellipse(screenX + this.width/2, finalY + 20, 2.5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Nose highlight
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath();
        ctx.ellipse(screenX + this.width/2, finalY + 20, 1.5, 1, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw mouth (cute girly smile with slight pink)
        ctx.strokeStyle = '#FF69B4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(screenX + this.width/2, finalY + 22, 3, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
        
        // Add small dimples for extra cuteness
        ctx.fillStyle = 'rgba(255, 182, 193, 0.5)';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 8, finalY + 24, 2, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 8, finalY + 24, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw fluffy arms
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 12, finalY + 25, 6, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 12, finalY + 25, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Arm patches
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 12, finalY + 25, 4, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 12, finalY + 25, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw fluffy legs/feet
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 8, finalY + this.height - 8, 6, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 8, finalY + this.height - 8, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Add cute toe details
        ctx.fillStyle = '#333';
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
            ctx.arc(screenX + this.width/2 - 8 + (i-1) * 2, finalY + this.height - 5, 1, 0, Math.PI * 2);
            ctx.arc(screenX + this.width/2 + 8 + (i-1) * 2, finalY + this.height - 5, 1, 0, Math.PI * 2);
        }
        ctx.fill();
        
        ctx.restore();
    }

    respawn() {
        this.x = 100;
        this.y = 100;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        // No more life loss - just respawn and continue playing!
    }

    reset() {
        this.x = 100;
        this.y = 100;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.direction = 1;
        this.animationFrame = 0;
        this.bounceOffset = 0;
        this.eyeBlinkTimer = 0;
        this.isBlinking = false;
        this.tailWag = 0;
        this.earWiggle = 0;
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// Collectible Class
class Collectible {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 30;
        this.height = 30;
        this.collected = false;
        this.animationOffset = Math.random() * Math.PI * 2;
        this.bounceHeight = 5;
    }

    update() {
        // Floating animation
        this.animationOffset += 0.1;
    }

    draw(ctx, camera) {
        if (this.collected) return;

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y + Math.sin(this.animationOffset) * this.bounceHeight;
        
        // Draw mysterious gift box instead of revealing the contents
        ctx.save();
        
        // Draw glow effect for mystery
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 15;
        
        // Draw gift box background
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(screenX + 5, screenY + 5, this.width - 10, this.height - 10);
        
        // Draw gift box top
        ctx.fillStyle = '#A0522D';
        ctx.fillRect(screenX + 5, screenY + 5, this.width - 10, 8);
        
        // Draw ribbon (vertical)
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(screenX + this.width/2 - 2, screenY + 5, 4, this.height - 10);
        
        // Draw ribbon (horizontal)
        ctx.fillRect(screenX + 5, screenY + this.height/2 - 2, this.width - 10, 4);
        
        // Draw bow on top
        ctx.fillStyle = '#FF6B6B';
        ctx.beginPath();
        ctx.arc(screenX + this.width/2 - 4, screenY + 8, 3, 0, Math.PI * 2);
        ctx.arc(screenX + this.width/2 + 4, screenY + 8, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw question mark for mystery
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('?', screenX + this.width/2, screenY + this.height/2 + 3);
        
        // Add sparkle effect
        const sparkleTime = Date.now() * 0.005;
        for (let i = 0; i < 3; i++) {
            const angle = sparkleTime + i * Math.PI * 2 / 3;
            const sparkleX = screenX + this.width/2 + Math.cos(angle) * 20;
            const sparkleY = screenY + this.height/2 + Math.sin(angle) * 15;
            
            ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.5 + 0.5 * Math.sin(sparkleTime * 2 + i)) + ')';
            ctx.fillRect(sparkleX - 1, sparkleY - 1, 2, 2);
        }
        
        ctx.restore();
    }

    checkCollision(panda) {
        if (this.collected) return false;

        const pandaBounds = panda.getBounds();
        return (this.x < pandaBounds.x + pandaBounds.width &&
                this.x + this.width > pandaBounds.x &&
                this.y < pandaBounds.y + pandaBounds.height &&
                this.y + this.height > pandaBounds.y);
    }

    collect() {
        if (this.collected) return false;
        
        this.collected = true;
        const config = CONFIG.collectibles[this.type];
        gameState.addCollectible(this.type);
        
        // Play collect sound
        audioSystem.playSound('collect');
        
        // Create collection popup
        this.createCollectionPopup();
        
        return true;
    }

    createCollectionPopup() {
        const config = CONFIG.collectibles[this.type];
        
        // Create main popup for collection announcement
        const popup = document.createElement('div');
        popup.className = 'score-popup';
        popup.innerHTML = `
            <div style="margin-bottom: 5px;"><img src="${config.icon}" style="width: 32px; height: 32px; object-fit: contain;" alt="${config.name}"></div>
            <div style="font-size: 1.2rem; font-weight: bold; color: ${config.color};">${config.name}</div>
            <div style="font-size: 1.5rem; color: #FFD700;">+1 ${config.name}</div>
        `;
        popup.style.left = (this.x - gameState.camera.x) + 'px';
        popup.style.top = (this.y - gameState.camera.y) + 'px';
        popup.style.textAlign = 'center';
        popup.style.background = 'rgba(0, 0, 0, 0.8)';
        popup.style.borderRadius = '10px';
        popup.style.padding = '10px';
        popup.style.border = `2px solid ${config.color}`;
        popup.style.zIndex = '1000';
        
        document.querySelector('.game-area').appendChild(popup);
        
        // Create surprise effect particles
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.position = 'absolute';
            particle.style.left = (this.x - gameState.camera.x + this.width/2) + 'px';
            particle.style.top = (this.y - gameState.camera.y + this.height/2) + 'px';
            particle.style.width = '8px';
            particle.style.height = '8px';
            particle.style.background = config.color;
            particle.style.borderRadius = '50%';
            particle.style.pointerEvents = 'none';
            particle.style.zIndex = '999';
            
            const angle = (i / 8) * Math.PI * 2;
            const velocity = 50 + Math.random() * 30;
            particle.style.transform = `translate(${Math.cos(angle) * velocity}px, ${Math.sin(angle) * velocity}px)`;
            
            document.querySelector('.game-area').appendChild(particle);
            
            setTimeout(() => {
                if (particle.parentNode) {
                    particle.parentNode.removeChild(particle);
                }
            }, 1000);
        }
        
        setTimeout(() => {
            if (popup.parentNode) {
                popup.parentNode.removeChild(popup);
            }
        }, 2000);
    }
}

// Platform Class
class Platform {
    constructor(x, y, width, height, type = 'ground', difficulty = 'easy') {
        this.x = x;
        this.y = y;
        this.originalX = x;
        this.originalY = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.difficulty = difficulty;
        this.movementOffset = Math.random() * Math.PI * 2;
        this.movementSpeed = 0.02;
        this.movementRange = difficulty === 'hard' ? 50 : 0; // Only hard platforms move
    }

    update() {
        if (this.type === 'platform' && this.difficulty === 'hard') {
            // Moving platforms in level 3
            this.movementOffset += this.movementSpeed;
            this.x = this.originalX + Math.sin(this.movementOffset) * this.movementRange;
        }
    }

    draw(ctx, camera) {
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;
        
        if (this.type === 'ground') {
            if (gameState.level === 1) {
                // Vienna music store floor
                ctx.fillStyle = '#8B7355'; // Brown wooden floor
                ctx.fillRect(screenX, screenY, this.width, this.height);
                
                // Floor planks pattern
                ctx.fillStyle = '#654321';
                for (let i = 0; i < this.width; i += 40) {
                    ctx.fillRect(screenX + i, screenY, 2, this.height);
                }
            } else {
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(screenX, screenY, this.width, this.height);
                
                // Grass on top
                ctx.fillStyle = '#228B22';
                ctx.fillRect(screenX, screenY - 5, this.width, 5);
            }
        } else if (this.type === 'platform') {
            // Different platform colors based on difficulty
            if (this.difficulty === 'easy') {
                if (gameState.level === 1) {
                    // Vienna music store record bins/shelves
                    ctx.fillStyle = '#654321'; // Dark brown wood
                    ctx.fillRect(screenX, screenY, this.width, this.height);
                    
                    // Record bin dividers
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(screenX + 2, screenY, this.width - 4, 3);
                    ctx.fillRect(screenX + 2, screenY + this.height - 3, this.width - 4, 3);
                    
                    // Some vinyl records sticking out
                    ctx.fillStyle = '#2F2F2F';
                    for (let i = 0; i < 3; i++) {
                        const recordX = screenX + 10 + i * 25;
                        ctx.fillRect(recordX, screenY - 8, 3, 8);
                        
                        // Colorful record labels
                        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1'];
                        ctx.fillStyle = colors[i];
                        ctx.fillRect(recordX, screenY - 6, 3, 4);
                        ctx.fillStyle = '#2F2F2F';
                    }
                } else {
                    ctx.fillStyle = '#654321'; // Brown
                }
            } else if (this.difficulty === 'medium') {
                if (gameState.level === 2) {
                    // Turkey - Clean cloud platforms
                    ctx.fillStyle = '#F0F8FF'; // Alice blue for clouds
                    ctx.fillRect(screenX, screenY, this.width, this.height);
                    
                    // Simple white highlight on top
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                    ctx.fillRect(screenX, screenY, this.width, 3);
                } else {
                    ctx.fillStyle = '#708090'; // Slate gray
                }
            } else {
                if (gameState.level === 3) {
                    // Paris - Elegant Parisian building platforms
                    ctx.fillStyle = '#2F2F2F'; // Dark building color
                    ctx.fillRect(screenX, screenY, this.width, this.height);
                    
                    // Golden trim like Parisian architecture
                    ctx.fillStyle = '#FFD700';
                    ctx.fillRect(screenX, screenY, this.width, 3);
                    ctx.fillRect(screenX, screenY + this.height - 3, this.width, 3);
                    
                    // Add window lights for building effect
                    ctx.fillStyle = '#FFFF99';
                    for (let w = 0; w < Math.floor(this.width / 20); w++) {
                        if (Math.random() > 0.5) {
                            ctx.fillRect(screenX + 5 + w * 20, screenY + 5, 8, 6);
                        }
                    }
                    
                    // Glow effect for moving platforms
                    if (this.difficulty === 'hard') {
                        ctx.shadowColor = '#FFD700';
                        ctx.shadowBlur = 8;
                    }
                } else {
                    ctx.fillStyle = '#2F4F4F'; // Dark slate gray for moving platforms
                    
                    // Add glow effect for moving platforms
                    ctx.shadowColor = '#4169E1';
                    ctx.shadowBlur = 5;
                }
            }
            
            ctx.fillRect(screenX, screenY, this.width, this.height);
            ctx.shadowBlur = 0; // Reset shadow
            
            // Add difficulty indicators
            if (this.difficulty === 'hard') {
                // Moving platform indicator dots
                ctx.fillStyle = '#00BFFF';
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.arc(screenX + (i + 1) * (this.width / 4), screenY + this.height / 2, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
}

// Main Game Class
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.keys = {};
        this.panda = new Panda(100, 100);
        this.platforms = [];
        this.collectibles = [];
        this.lastTime = 0;
        this.muted = false;
        this.collectibleImages = {};
        this.completionSoundPlayed = false;
        
        this.loadImages();
        this.setupCanvas();
        this.setupEventListeners();
        this.generateLevel();
        this.gameLoop();
    }

    loadImages() {
        // Preload collectible icon images
        Object.keys(CONFIG.collectibles).forEach(type => {
            const img = new Image();
            img.src = CONFIG.collectibles[type].icon;
            this.collectibleImages[type] = img;
        });
    }

    setupCanvas() {
        // Make canvas responsive
        this.resizeCanvas();
        
        // Listen for window resize
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
    }

    resizeCanvas() {
        const headerHeight = window.innerWidth <= 480 ? 100 : window.innerWidth <= 768 ? 80 : 60;
        const controlsHeight = window.innerWidth <= 480 ? 100 : window.innerWidth <= 768 ? 80 : 60;
        
        CONFIG.canvas.width = window.innerWidth;
        CONFIG.canvas.height = window.innerHeight - headerHeight - controlsHeight;
        
        this.canvas.width = CONFIG.canvas.width;
        this.canvas.height = CONFIG.canvas.height;
        
        // Update level width based on screen size for better gameplay
        gameState.levelWidth = Math.max(3000, CONFIG.canvas.width * 3);
    }

    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'Escape') {
                this.togglePause();
            }
            e.preventDefault();
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // UI events
        document.getElementById('start-button').addEventListener('click', () => this.startGame());
        document.getElementById('pause-button').addEventListener('click', () => this.togglePause());
        document.getElementById('resume-button').addEventListener('click', () => this.togglePause());
        document.getElementById('restart-button').addEventListener('click', () => this.restartGame());
        document.getElementById('play-again-button').addEventListener('click', () => this.restartGame());
        document.getElementById('next-level-button').addEventListener('click', () => this.nextLevel());
        document.getElementById('mute-button').addEventListener('click', () => this.toggleMute());
        document.getElementById('level-select').addEventListener('change', (e) => this.changeLevel(parseInt(e.target.value)));
        document.getElementById('restart-adventure-button').addEventListener('click', () => this.restartFullGame());
    }

    generateLevel() {
        this.platforms = [];
        this.collectibles = [];
        
        const level = CONFIG.levels[gameState.level];
        
        // Generate ground platforms
        for (let x = 0; x < gameState.levelWidth; x += 200) {
            this.platforms.push(new Platform(x, CONFIG.canvas.height - 50, 200, 50, 'ground'));
        }
        
        // Generate floating platforms with progressive difficulty
        const difficulty = level.difficulty;
        const platformCount = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 12 : 15;
        
        // Create platforms with strategic height arrangement for reachability
        for (let i = 0; i < platformCount; i++) {
            let x, y, width;
            const maxJumpHeight = 120; // Maximum vertical distance panda can jump (about 22 jump power / 1.2 gravity * efficiency)
            
            if (difficulty === 'easy') {
                // Level 1: Evenly distributed platforms across entire level width
                x = 200 + (i * (gameState.levelWidth - 400) / (platformCount - 1)) + Math.random() * 100 - 50;
                
                // Create stepping stone pattern with varied heights
                if (i === 0) {
                    y = CONFIG.canvas.height - 100; // First platform low
                } else if (i === platformCount - 1) {
                    y = CONFIG.canvas.height - 120; // Last platform accessible
                } else {
                    // Vary heights but keep them reachable
                    const baseHeight = 100 + (i % 3) * 40; // Create waves of height
                    y = CONFIG.canvas.height - baseHeight - Math.random() * 60;
                }
                
                width = 120 + Math.random() * 60;
            } else if (difficulty === 'medium') {
                // Level 2: Strategic climbing with reachable gaps
                x = 300 + i * (240 + Math.random() * 80);
                
                if (i === 0) {
                    y = CONFIG.canvas.height - 120;
                } else {
                    const prevPlatform = this.platforms[this.platforms.length - 1];
                    const heightDiff = 50 + Math.random() * 70; // 50-120px height difference
                    y = Math.max(CONFIG.canvas.height - 320, prevPlatform.y - heightDiff);
                }
                
                width = 90 + Math.random() * 40;
            } else {
                // Level 3: Challenging but achievable climbing
                x = 300 + i * (250 + Math.random() * 100);
                
                if (i === 0) {
                    y = CONFIG.canvas.height - 140;
                } else {
                    const prevPlatform = this.platforms[this.platforms.length - 1];
                    // Ensure gaps are jumpable but challenging
                    const heightDiff = 60 + Math.random() * 60; // 60-120px height difference
                    y = Math.max(CONFIG.canvas.height - 380, prevPlatform.y - heightDiff);
                }
                
                width = 80 + Math.random() * 40;
            }
            
            this.platforms.push(new Platform(x, y, width, 20, 'platform', difficulty));
        }
        
        // Add some intermediate stepping stones for very high platforms
        if (difficulty === 'medium' || difficulty === 'hard') {
            for (let i = 0; i < Math.floor(platformCount / 3); i++) {
                const mainPlatform = this.platforms[i * 3 + 2]; // Every 3rd platform
                if (mainPlatform && mainPlatform.y < CONFIG.canvas.height - 200) {
                    // Add stepping stone between ground and high platform
                    const stepX = mainPlatform.x - 150 - Math.random() * 50;
                    const stepY = CONFIG.canvas.height - 120 - Math.random() * 40;
                    const stepWidth = 60 + Math.random() * 30;
                    
                    this.platforms.push(new Platform(stepX, stepY, stepWidth, 20, 'platform', difficulty));
                }
            }
        }
        
        // Add more bottom platforms for level 2 to enable climbing from anywhere
        if (difficulty === 'medium') {
            const bottomPlatformCount = 6; // Add 6 additional bottom platforms
            for (let i = 0; i < bottomPlatformCount; i++) {
                // Distribute bottom platforms evenly across the level
                const bottomX = 350 + i * (gameState.levelWidth / bottomPlatformCount) + Math.random() * 150 - 75;
                const bottomY = CONFIG.canvas.height - 90 - Math.random() * 30; // Low platforms (60-90px above ground)
                const bottomWidth = 90 + Math.random() * 50; // Good sized platforms
                
                this.platforms.push(new Platform(bottomX, bottomY, bottomWidth, 20, 'platform', difficulty));
            }
            
            // Add mid-level platforms to connect bottom to high platforms
            for (let i = 0; i < 4; i++) {
                const midX = 600 + i * (gameState.levelWidth / 4) + Math.random() * 120 - 60;
                const midY = CONFIG.canvas.height - 150 - Math.random() * 50; // Mid-level (100-150px above ground)
                const midWidth = 80 + Math.random() * 40;
                
                this.platforms.push(new Platform(midX, midY, midWidth, 20, 'platform', difficulty));
            }
        }
        
        // Add many more bottom platforms for level 3 to enable climbing from anywhere
        if (difficulty === 'hard') {
            const bottomPlatformCount = 8; // Add 8 additional bottom platforms
            for (let i = 0; i < bottomPlatformCount; i++) {
                // Distribute bottom platforms evenly across the level
                const bottomX = 400 + i * (gameState.levelWidth / bottomPlatformCount) + Math.random() * 200 - 100;
                const bottomY = CONFIG.canvas.height - 80 - Math.random() * 40; // Very low platforms (40-80px above ground)
                const bottomWidth = 80 + Math.random() * 60; // Medium sized platforms
                
                this.platforms.push(new Platform(bottomX, bottomY, bottomWidth, 20, 'platform', difficulty));
            }
            
            // Add mid-level platforms to connect bottom to high platforms
            for (let i = 0; i < 6; i++) {
                const midX = 500 + i * (gameState.levelWidth / 6) + Math.random() * 150 - 75;
                const midY = CONFIG.canvas.height - 160 - Math.random() * 60; // Mid-level (100-160px above ground)
                const midWidth = 70 + Math.random() * 40;
                
                this.platforms.push(new Platform(midX, midY, midWidth, 20, 'platform', difficulty));
            }
        }
        
        // Generate collectibles with rarity system
        const numCollectibles = Math.floor(gameState.levelWidth / 150 * level.collectibleDensity);
        
        // Define rarity weights (higher number = more common)
        const rarityWeights = {
            hug: 35,     // Most common (35% of spawns)
            flowers: 25, // Common (25% of spawns)
            kiss: 20,    // Uncommon (20% of spawns) 
            dance: 15,   // Rare (15% of spawns)
            lift: 5      // Very rare (5% of spawns)
        };
        
        // Create weighted array for random selection
        const weightedTypes = [];
        Object.entries(rarityWeights).forEach(([type, weight]) => {
            for (let i = 0; i < weight; i++) {
                weightedTypes.push(type);
            }
        });
        
        for (let i = 0; i < numCollectibles; i++) {
            let x, y;
            
                            if (level.difficulty === 'easy') {
                // Level 1: Distribute gifts strategically around platforms with more vertical spread
                if (Math.random() < 0.6 && this.platforms.length > 0) {
                    // 60% chance to place near platforms for guided exploration
                    const randomPlatform = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                    const platformChoice = Math.random();
                    
                    if (platformChoice < 0.4) {
                        // On platform
                        x = randomPlatform.x + Math.random() * randomPlatform.width;
                        y = randomPlatform.y - 35 - Math.random() * 20;
                    } else if (platformChoice < 0.7) {
                        // Near platform (left or right) at various heights
                        x = randomPlatform.x + (Math.random() < 0.5 ? -50 : randomPlatform.width + 20) + Math.random() * 30;
                        y = CONFIG.canvas.height - 180 - Math.random() * 120; // More vertical spread
                    } else {
                        // Floating rewards at medium heights
                        x = randomPlatform.x + randomPlatform.width + 50 + Math.random() * 100;
                        y = CONFIG.canvas.height - 150 - Math.random() * 100; // Higher floating rewards
                    }
                } else {
                    // 40% chance for varied height collectibles spread throughout
                    x = 200 + Math.random() * (gameState.levelWidth - 400);
                    y = CONFIG.canvas.height - 200 - Math.random() * 130; // Much more vertical range (70-200px above ground)
                }
            } else if (level.difficulty === 'medium') {
                // Level 2: Increased challenge with better platform integration and higher spread
                x = 200 + Math.random() * (gameState.levelWidth - 400);
                y = CONFIG.canvas.height - 300 - Math.random() * 200; // Much higher spread (100-300px above ground)
                
                // 45% chance to place on/near platforms for increased challenge
                if (Math.random() < 0.45 && this.platforms.length > 0) {
                    const randomPlatform = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                    x = randomPlatform.x + Math.random() * randomPlatform.width;
                    y = randomPlatform.y - 50 - Math.random() * 30; // Higher above platforms
                }
            } else {
                // Level 3: Challenging placement, many require precise platforming with maximum height
                x = 200 + Math.random() * (gameState.levelWidth - 400);
                y = CONFIG.canvas.height - 350 - Math.random() * 250; // Very high spread (100-350px above ground)
                
                // 50% chance to place on/near platforms for significant challenge
                if (Math.random() < 0.5 && this.platforms.length > 0) {
                    const randomPlatform = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                    x = randomPlatform.x + Math.random() * randomPlatform.width;
                    y = randomPlatform.y - 60 - Math.random() * 40; // Much higher above platforms
                }
                
                // Some collectibles in very hard-to-reach corners
                if (Math.random() < 0.3) {
                    y = CONFIG.canvas.height - 400 - Math.random() * 150; // Extremely high up (250-400px above ground)
                }
            }
            
            // Select type based on rarity weights
            const randomIndex = Math.floor(Math.random() * weightedTypes.length);
            const type = weightedTypes[randomIndex];
            
            this.collectibles.push(new Collectible(x, y, type));
        }
    }

    startGame() {
        gameState.reset();
        gameState.gameRunning = true;
        this.panda = new Panda(100, 100);
        this.generateLevel();
        this.showScreen('none');
        
        // Start background music
        if (!this.muted) {
            audioSystem.startBackgroundMusic();
            audioSystem.resumeAudioContext();
        }
    }

    togglePause() {
        gameState.gamePaused = !gameState.gamePaused;
        if (gameState.gamePaused) {
            this.showScreen('pause-screen');
        } else {
            this.showScreen('none');
            // Ensure panda physics are properly resumed
            if (this.panda) {
                this.panda.onGround = false; // Let gravity take effect
            }
        }
    }

    restartGame() {
        gameState.reset();
        if (this.panda) {
            this.panda.reset();
        }
        this.startGame();
    }

    restartFullGame() {
        gameState.level = 1;
        gameState.reset();
        if (this.panda) {
            this.panda.reset();
        }
        this.startGame();
    }



    gameOver() {
        gameState.gameRunning = false;
        
        // Update final stats
        const totalCollected = Object.values(gameState.collectibleCounts).reduce((sum, count) => sum + count, 0);
        document.getElementById('final-score').textContent = totalCollected;
        document.getElementById('final-hugs').textContent = gameState.collectibleCounts.hug;
        document.getElementById('final-kisses').textContent = gameState.collectibleCounts.kiss;
        document.getElementById('final-dance').textContent = gameState.collectibleCounts.dance;
        document.getElementById('final-lift').textContent = gameState.collectibleCounts.lift;
        
        this.showScreen('game-over-screen');
        
        // Stop background music
        audioSystem.stopBackgroundMusic();
    }

    nextLevel() {
        gameState.level++;
        if (gameState.level > 3) {
            // Game completed! Show completion screen
            this.showGameComplete();
            return;
        }
        this.generateLevel();
        this.panda = new Panda(100, 100);
        gameState.camera.x = 0;
        this.showScreen('none');
    }

    showGameComplete() {
        console.log('Game Complete! Stats:', gameState.collectibleCounts);
        
        // Update completion screen with final stats
        document.getElementById('total-hugs').textContent = gameState.collectibleCounts.hug;
        document.getElementById('total-flowers').textContent = gameState.collectibleCounts.flowers;
        document.getElementById('total-kisses').textContent = gameState.collectibleCounts.kiss;
        document.getElementById('total-dances').textContent = gameState.collectibleCounts.dance;
        document.getElementById('total-lifts').textContent = gameState.collectibleCounts.lift;
        
        // Play very subtle completion sound once
        if (!this.completionSoundPlayed) {
            this.completionSoundPlayed = true;
            setTimeout(() => {
                audioSystem.playSound('gameComplete');
            }, 300);
        }
        
        const grandTotal = Object.values(gameState.collectibleCounts).reduce((sum, count) => sum + count, 0);
        document.getElementById('grand-total').textContent = grandTotal;
        
        this.showScreen('game-complete-screen');
        
        // Stop background music
        audioSystem.stopBackgroundMusic();
    }

    getAchievementMessage(counts) {
        const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
        const lifts = counts.lift;
        const dances = counts.dance;
        
        if (lifts >= 3) {
            return "🏆 Platform Master! You conquered the moving platforms and found the rarest interactions! 🏆";
        } else if (dances >= 5) {
            return "💃 Acrobatic Dancer! You navigated tricky platforms to find so many dances! 💃";
        } else if (total >= 30) {
            return "💕 Platforming Expert! Panda mastered all the challenging jumps! 💕";
        } else if (total >= 20) {
            return "🤗 Skilled Jumper! You've collected so much affection across difficult terrain! 🤗";
        } else {
            return "🎀 Brave Explorer! Every challenging moment with panda was precious! 🎀";
        }
    }

    changeLevel(level) {
        gameState.level = level;
        if (gameState.gameRunning) {
            this.generateLevel();
            this.panda = new Panda(100, 100);
            gameState.camera.x = 0;
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        const muteButton = document.getElementById('mute-button');
        
        if (this.muted) {
            muteButton.textContent = '🔇 Sound';
            audioSystem.stopBackgroundMusic();
            audioSystem.sfxGain.gain.value = 0;
            audioSystem.musicGain.gain.value = 0;
        } else {
            muteButton.textContent = '🔊 Sound';
            audioSystem.sfxGain.gain.value = 0.5;
            audioSystem.musicGain.gain.value = 0.3;
            if (gameState.gameRunning) {
                audioSystem.startBackgroundMusic();
            }
        }
    }

    showScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => screen.classList.remove('active'));
        
        if (screenId !== 'none') {
            document.getElementById(screenId).classList.add('active');
        }
    }

    updateCamera() {
        // Follow the panda
        const targetX = this.panda.x - CONFIG.canvas.width / 2;
        gameState.camera.x += (targetX - gameState.camera.x) * 0.1;
        
        // Keep camera within level bounds
        gameState.camera.x = Math.max(0, Math.min(gameState.camera.x, gameState.levelWidth - CONFIG.canvas.width));
    }

    update() {
        if (!gameState.gameRunning || gameState.gamePaused) return;

        this.panda.update(this.keys, this.platforms);
        this.updateCamera();

        // Update platforms (for moving platforms in level 3)
        this.platforms.forEach(platform => platform.update());

        // Update collectibles and check collisions
        this.collectibles.forEach(collectible => {
            collectible.update();
            if (collectible.checkCollision(this.panda)) {
                collectible.collect();
            }
        });

        // Check if panda reached the end of level (automatic progression)
        if (this.panda.x >= gameState.levelWidth - 200) {
            // Automatically go to next level
            if (gameState.level >= 3) {
                // Completed all levels, show final stats
                this.showGameComplete();
            } else {
                // Go to next level automatically
                gameState.level++;
                this.generateLevel();
                this.panda = new Panda(100, 100);
                gameState.camera.x = 0;
            }
        }
    }

    drawBackground() {
        const level = CONFIG.levels[gameState.level];
        
        if (gameState.level === 1) {
            // Vienna Music Store Interior - Like the cozy record shop
            // Warm beige/cream walls
            const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.canvas.height);
            gradient.addColorStop(0, '#F5F5DC'); // Cream ceiling
            gradient.addColorStop(0.7, '#E6D7B8'); // Warm beige walls
            gradient.addColorStop(1, '#D2B48C'); // Tan floor
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
            
            // Draw wall-mounted vinyl records (like in the photo)
            for (let i = 0; i < 15; i++) {
                const vinylX = (i * 200 - gameState.camera.x * 0.2) % (CONFIG.canvas.width + 200);
                const vinylY = 40 + (i % 3) * 15;
                
                // Vinyl record circle
                this.ctx.fillStyle = '#1a1a1a';
                this.ctx.beginPath();
                this.ctx.arc(vinylX, vinylY, 25, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Center label
                const labelColors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6BCF7F', '#9B59B6'];
                this.ctx.fillStyle = labelColors[i % labelColors.length];
                this.ctx.beginPath();
                this.ctx.arc(vinylX, vinylY, 8, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Center hole
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(vinylX, vinylY, 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
            
            // Draw floor-to-ceiling record shelving units
            this.ctx.fillStyle = '#8B4513';
            for (let i = 0; i < 8; i++) {
                const shelfX = (i * 350 - gameState.camera.x * 0.3) % (CONFIG.canvas.width + 350);
                
                // Main shelf structure
                this.ctx.fillRect(shelfX, 120, 140, CONFIG.canvas.height - 170);
                
                // Horizontal shelf dividers
                this.ctx.fillStyle = '#A0522D';
                for (let shelf = 0; shelf < 5; shelf++) {
                    this.ctx.fillRect(shelfX, 140 + shelf * 70, 140, 6);
                }
                
                // Records in shelves (spine view)
                this.ctx.fillStyle = '#2F2F2F';
                for (let shelf = 0; shelf < 5; shelf++) {
                    for (let record = 0; record < 14; record++) {
                        const recordX = shelfX + 5 + record * 9;
                        const recordY = 146 + shelf * 70;
                        
                        // Record spine
                        this.ctx.fillRect(recordX, recordY, 8, 55);
                        
                        // Colorful spine labels
                        const spineColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57', '#FF9FF3', '#E91E63', '#9C27B0'];
                        this.ctx.fillStyle = spineColors[record % spineColors.length];
                        this.ctx.fillRect(recordX + 1, recordY + 5, 6, 45);
                        this.ctx.fillStyle = '#2F2F2F';
                    }
                }
                this.ctx.fillStyle = '#8B4513';
            }
            
            // Draw record crates/bins on floor
            for (let i = 0; i < 6; i++) {
                const crateX = (i * 400 + 100 - gameState.camera.x * 0.4) % (CONFIG.canvas.width + 400);
                const crateY = CONFIG.canvas.height - 80;
                
                // Wooden crate
                this.ctx.fillStyle = '#654321';
                this.ctx.fillRect(crateX, crateY, 100, 50);
                
                // Crate dividers
                this.ctx.fillStyle = '#8B4513';
                this.ctx.fillRect(crateX + 2, crateY + 2, 96, 3);
                this.ctx.fillRect(crateX + 2, crateY + 45, 96, 3);
                
                // Records sticking out of crate
                for (let j = 0; j < 8; j++) {
                    const recordX = crateX + 10 + j * 10;
                    this.ctx.fillStyle = '#1a1a1a';
                    this.ctx.fillRect(recordX, crateY - 15, 8, 15);
                    
                    // Colorful record tops
                    const topColors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6BCF7F'];
                    this.ctx.fillStyle = topColors[j % topColors.length];
                    this.ctx.fillRect(recordX + 1, crateY - 12, 6, 8);
                }
            }
            
            // Add some framed pictures/posters on walls (like in photo)
            for (let i = 0; i < 4; i++) {
                const frameX = (i * 500 + 200 - gameState.camera.x * 0.15) % (CONFIG.canvas.width + 500);
                const frameY = 80 + (i % 2) * 40;
                
                // Frame
                this.ctx.fillStyle = '#8B4513';
                this.ctx.fillRect(frameX, frameY, 60, 40);
                
                // Picture/poster inside
                const posterColors = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#9B59B6'];
                this.ctx.fillStyle = posterColors[i % posterColors.length];
                this.ctx.fillRect(frameX + 3, frameY + 3, 54, 34);
            }
            
            // Warm ambient lighting
            this.ctx.fillStyle = 'rgba(255, 248, 220, 0.1)';
            for (let i = 0; i < 5; i++) {
                const lightX = (i * 300 - gameState.camera.x * 0.1) % (CONFIG.canvas.width + 300);
                this.ctx.fillRect(lightX, 0, 80, 40);
            }
            
        } else if (gameState.level === 2) {
            // Turkey - Hot Air Balloon Sky
            // Beautiful sky gradient like Cappadocia
            const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.canvas.height);
            gradient.addColorStop(0, '#FFE4B5'); // Warm sunrise sky
            gradient.addColorStop(0.3, '#FFA07A'); // Light salmon
            gradient.addColorStop(0.7, '#87CEEB'); // Sky blue
            gradient.addColorStop(1, '#D2B48C'); // Sandy ground
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
            
            // Draw floating hot air balloons in background
            const balloonColors = [
                ['#FF6B6B', '#FFD93D'], // Red and yellow
                ['#6BCF7F', '#4D96FF'], // Green and blue
                ['#9B59B6', '#E91E63'], // Purple and pink
                ['#FF9F43', '#FF6B6B'], // Orange and red
                ['#3742FA', '#2F3542'], // Blue and dark
                ['#FF3838', '#FF9500']  // Red and orange stripes
            ];
            
            for (let i = 0; i < 12; i++) {
                const balloonX = (i * 350 - gameState.camera.x * 0.2) % (CONFIG.canvas.width + 200) - 100;
                const balloonY = 50 + Math.sin(Date.now() * 0.001 + i) * 20 + (i % 3) * 60;
                const balloonSize = 35 + (i % 3) * 15;
                const colors = balloonColors[i % balloonColors.length];
                
                // Hot air balloon envelope (solid color, no stripes)
                this.ctx.fillStyle = colors[0];
                this.ctx.beginPath();
                this.ctx.arc(balloonX, balloonY, balloonSize, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Basket
                this.ctx.fillStyle = '#8B4513';
                const basketY = balloonY + balloonSize + 15;
                this.ctx.fillRect(balloonX - 8, basketY, 16, 12);
                
                // Ropes connecting balloon to basket
                this.ctx.strokeStyle = '#654321';
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.moveTo(balloonX - balloonSize * 0.7, balloonY + balloonSize * 0.7);
                this.ctx.lineTo(balloonX - 6, basketY);
                this.ctx.moveTo(balloonX + balloonSize * 0.7, balloonY + balloonSize * 0.7);
                this.ctx.lineTo(balloonX + 6, basketY);
                this.ctx.stroke();
            }
            
            // Add distant mountains/rock formations
            this.ctx.fillStyle = 'rgba(139, 115, 85, 0.4)';
            for (let i = 0; i < 8; i++) {
                const mountainX = (i * 400 - gameState.camera.x * 0.1) % (CONFIG.canvas.width + 400);
                const mountainHeight = 60 + (i % 3) * 40;
                const mountainY = CONFIG.canvas.height - 100 - mountainHeight;
                
                // Draw rocky mountain silhouette
                this.ctx.beginPath();
                this.ctx.moveTo(mountainX, CONFIG.canvas.height - 100);
                this.ctx.lineTo(mountainX + 30, mountainY);
                this.ctx.lineTo(mountainX + 80, mountainY + 20);
                this.ctx.lineTo(mountainX + 120, mountainY);
                this.ctx.lineTo(mountainX + 150, CONFIG.canvas.height - 100);
                this.ctx.closePath();
                this.ctx.fill();
            }
            
        } else if (gameState.level === 3) {
            // Paris - Nighttime City with Eiffel Tower and Starry Sky
            // Dark blue night sky gradient
            const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.canvas.height);
            gradient.addColorStop(0, '#1a1a2e'); // Dark night sky
            gradient.addColorStop(0.6, '#16213e'); // Deep blue
            gradient.addColorStop(1, '#0f3460'); // Darker blue at horizon
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
            
            // Draw twinkling stars across the sky
            this.ctx.fillStyle = '#FFFAF0';
            for (let i = 0; i < 150; i++) {
                const starX = (i * 53 + Math.sin(Date.now() * 0.001 + i) * 2) % CONFIG.canvas.width;
                const starY = 20 + (i * 37) % (CONFIG.canvas.height * 0.6);
                const starSize = 1 + (i % 3);
                
                // Twinkling effect
                const twinkle = 0.3 + 0.7 * Math.sin(Date.now() * 0.003 + i * 0.5);
                this.ctx.globalAlpha = twinkle;
                
                this.ctx.beginPath();
                this.ctx.arc(starX, starY, starSize, 0, Math.PI * 2);
                this.ctx.fill();
            }
            this.ctx.globalAlpha = 1; // Reset alpha
            
            // Draw the magnificent Eiffel Tower in center
            const towerX = CONFIG.canvas.width / 2 - gameState.camera.x * 0.1;
            const towerY = CONFIG.canvas.height - 420;
            const towerHeight = 400;
            const towerWidth = 120;
            
            // Eiffel Tower golden illumination
            this.ctx.fillStyle = '#FFD700';
            this.ctx.shadowColor = '#FFA500';
            this.ctx.shadowBlur = 15;
            
            // Tower base (wide bottom)
            this.ctx.beginPath();
            this.ctx.moveTo(towerX - towerWidth/2, towerY + towerHeight);
            this.ctx.lineTo(towerX - towerWidth/4, towerY + towerHeight * 0.6);
            this.ctx.lineTo(towerX + towerWidth/4, towerY + towerHeight * 0.6);
            this.ctx.lineTo(towerX + towerWidth/2, towerY + towerHeight);
            this.ctx.closePath();
            this.ctx.fill();
            
            // First platform level
            this.ctx.fillRect(towerX - towerWidth/3, towerY + towerHeight * 0.6, towerWidth * 2/3, 8);
            
            // Middle section
            this.ctx.beginPath();
            this.ctx.moveTo(towerX - towerWidth/4, towerY + towerHeight * 0.6);
            this.ctx.lineTo(towerX - towerWidth/6, towerY + towerHeight * 0.3);
            this.ctx.lineTo(towerX + towerWidth/6, towerY + towerHeight * 0.3);
            this.ctx.lineTo(towerX + towerWidth/4, towerY + towerHeight * 0.6);
            this.ctx.closePath();
            this.ctx.fill();
            
            // Second platform level
            this.ctx.fillRect(towerX - towerWidth/5, towerY + towerHeight * 0.3, towerWidth * 2/5, 6);
            
            // Top section
            this.ctx.beginPath();
            this.ctx.moveTo(towerX - towerWidth/6, towerY + towerHeight * 0.3);
            this.ctx.lineTo(towerX - 8, towerY + towerHeight * 0.1);
            this.ctx.lineTo(towerX + 8, towerY + towerHeight * 0.1);
            this.ctx.lineTo(towerX + towerWidth/6, towerY + towerHeight * 0.3);
            this.ctx.closePath();
            this.ctx.fill();
            
            // Tower spire
            this.ctx.fillRect(towerX - 2, towerY, 4, towerHeight * 0.1);
            
            // Cross beams pattern
            this.ctx.lineWidth = 3;
            this.ctx.strokeStyle = '#FFD700';
            this.ctx.shadowBlur = 10;
            
            // Decorative cross patterns
            for (let i = 0; i < 8; i++) {
                const beamY = towerY + towerHeight * 0.7 + i * 25;
                const beamWidth = towerWidth/2 - i * 8;
                
                this.ctx.beginPath();
                this.ctx.moveTo(towerX - beamWidth/2, beamY);
                this.ctx.lineTo(towerX + beamWidth/2, beamY + 15);
                this.ctx.moveTo(towerX + beamWidth/2, beamY);
                this.ctx.lineTo(towerX - beamWidth/2, beamY + 15);
                this.ctx.stroke();
            }
            
            this.ctx.shadowBlur = 0; // Reset shadow
            
            // City lights in the distance
            this.ctx.fillStyle = '#FFFF99';
            for (let i = 0; i < 25; i++) {
                const lightX = (i * 120 - gameState.camera.x * 0.05) % (CONFIG.canvas.width + 120);
                const lightY = CONFIG.canvas.height - 60 + Math.random() * 20;
                const lightSize = 2 + Math.random() * 3;
                
                this.ctx.beginPath();
                this.ctx.arc(lightX, lightY, lightSize, 0, Math.PI * 2);
                this.ctx.fill();
            }
            
            // Distant Parisian buildings silhouettes
            this.ctx.fillStyle = 'rgba(25, 25, 50, 0.8)';
            for (let i = 0; i < 12; i++) {
                const buildingX = (i * 180 - gameState.camera.x * 0.08) % (CONFIG.canvas.width + 180);
                const buildingHeight = 40 + (i % 4) * 20;
                const buildingY = CONFIG.canvas.height - 50 - buildingHeight;
                
                // Building silhouette
                this.ctx.fillRect(buildingX, buildingY, 80 + (i % 3) * 20, buildingHeight);
                
                // Some lit windows
                this.ctx.fillStyle = '#FFFF99';
                for (let w = 0; w < 3; w++) {
                    if (Math.random() > 0.6) {
                        this.ctx.fillRect(buildingX + 10 + w * 20, buildingY + 10 + (w % 2) * 15, 8, 10);
                    }
                }
                this.ctx.fillStyle = 'rgba(25, 25, 50, 0.8)';
            }
            
        } else {
            // Other levels keep original background
            const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.canvas.height);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(1, level.bg);
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
            
            // Add some decorative elements based on level
            this.ctx.fillStyle = level.bg + '40';
            for (let i = 0; i < 5; i++) {
                const x = (i * 200 - gameState.camera.x * 0.5) % (CONFIG.canvas.width + 100);
                const y = 50 + i * 30;
                this.ctx.fillRect(x, y, 60, 20);
            }
        }
    }

    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
        
        // Draw background
        this.drawBackground();
        
        // Draw platforms
        this.platforms.forEach(platform => platform.draw(this.ctx, gameState.camera));
        
        // Draw collectibles
        this.collectibles.forEach(collectible => collectible.draw(this.ctx, gameState.camera));
        
        // Draw panda
        this.panda.draw(this.ctx, gameState.camera);
        
        // Draw level name
        this.ctx.font = '24px Arial';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(CONFIG.levels[gameState.level].name, CONFIG.canvas.width - 20, 40);
    }

    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update();
        this.draw();

        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialize game state and start
const gameState = new GameState();
let game;

// Start the game when page loads
document.addEventListener('DOMContentLoaded', () => {
    game = new Game();
    gameState.updateUI();
}); 