import confetti from 'canvas-confetti';
import { playHappySound, playSadSound } from './audio';
import { ViewType } from './routeWatcher';

export class AssistantWidget {
  private container: HTMLElement;
  private shadow: ShadowRoot;
  private iconEl: HTMLElement;
  private tooltipEl: HTMLElement;
  private closeBtn: HTMLElement;
  private state: 'happy' | 'sad' | 'hidden' | 'init' = 'init';

  private myConfetti: any;

  constructor() {
    // Create a dedicated canvas for confetti to avoid CSP/z-index issues
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999998';
    document.body.appendChild(canvas);
    this.myConfetti = confetti.create(canvas, { resize: true, useWorker: false });

    this.container = document.createElement('div');
    this.container.id = 'smartly-assistant-widget-container';
    
    // Positioning and z-index to stay above page content
    Object.assign(this.container.style, {
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      zIndex: '999999',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    });

    this.shadow = this.container.attachShadow({ mode: 'closed' });
    this.render();

    this.iconEl = this.shadow.querySelector('.smartly-icon-container') as HTMLElement;
    this.tooltipEl = this.shadow.querySelector('.smartly-tooltip') as HTMLElement;
    this.closeBtn = this.shadow.querySelector('.smartly-close') as HTMLElement;

    this.setupListeners();
    document.body.appendChild(this.container);
  }

  private render() {
    this.shadow.innerHTML = `
      <style>
        :host {
          --happy-color: #4f46e5;
          --happy-bg: #e0e7ff;
          --sad-color: #6b7280;
          --sad-bg: #f3f4f6;
          --shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
        }
        
        .smartly-widget {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 56px;
          height: 56px;
          border-radius: 28px;
          background-color: var(--happy-bg);
          color: var(--happy-color);
          box-shadow: var(--shadow);
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .smartly-widget:hover {
          transform: translateY(-4px) scale(1.05);
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }

        .smartly-widget.state-sad {
          background-color: var(--sad-bg);
          color: var(--sad-color);
        }

        .smartly-icon-container {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        }
        
        .smartly-icon-container svg {
          width: 100%;
          height: 100%;
        }

        /* Tooltip */
        .smartly-tooltip {
          position: absolute;
          bottom: 100%;
          right: 0;
          margin-bottom: 12px;
          padding: 8px 12px;
          background-color: #1f2937;
          color: white;
          font-size: 13px;
          font-weight: 500;
          border-radius: 8px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          transform: translateY(10px);
          transition: opacity 0.2s ease, transform 0.2s ease;
          box-shadow: var(--shadow);
        }

        .smartly-tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          right: 20px;
          border-width: 6px;
          border-style: solid;
          border-color: #1f2937 transparent transparent transparent;
        }

        .smartly-widget:hover .smartly-tooltip {
          opacity: 1;
          transform: translateY(0);
        }

        /* Close button */
        .smartly-close {
          position: absolute;
          top: -6px;
          right: -6px;
          width: 20px;
          height: 20px;
          background-color: #ef4444;
          color: white;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transform: scale(0.8);
          transition: all 0.2s ease;
          border: 2px solid white;
        }

        .smartly-widget:hover .smartly-close {
          opacity: 1;
          transform: scale(1);
        }

        .smartly-close svg {
          width: 14px;
          height: 14px;
        }

        .smartly-close:hover {
          background-color: #dc2626;
          transform: scale(1.1) !important;
        }

        /* Animations */
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }

        @keyframes droop {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-5deg); }
          75% { transform: rotate(5deg); }
        }

        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        .animate-droop {
          animation: droop 4s ease-in-out infinite;
        }
        
        .clicked-scale {
          transform: scale(1.2) !important;
        }
        
        .clicked-shrink {
          transform: scale(0.9) translateY(4px) !important;
        }
      </style>
      
      <div class="smartly-widget" tabindex="0" role="button" aria-label="Smart.ly Assistant">
        <div class="smartly-icon-container">
        </div>
        <div class="smartly-tooltip"></div>
        <div class="smartly-close" role="button" aria-label="Dismiss assistant">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </div>
      </div>
    `;
  }

  private setupListeners() {
    const widget = this.shadow.querySelector('.smartly-widget') as HTMLElement;
    
    widget.addEventListener('click', (e) => {
      // Ignore if clicking close
      if ((e.target as HTMLElement).closest('.smartly-close')) {
        return;
      }
      this.handleClick(widget);
    });

    // Keyboard support
    widget.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handleClick(widget);
      }
    });

    this.closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hide();
    });
  }

  private handleClick(widget: HTMLElement) {
    if (this.state === 'happy') {
      playHappySound();
      this.triggerConfetti();
      
      widget.classList.add('clicked-scale');
      setTimeout(() => widget.classList.remove('clicked-scale'), 200);
    } else if (this.state === 'sad') {
      playSadSound();
      
      widget.classList.add('clicked-shrink');
      setTimeout(() => widget.classList.remove('clicked-shrink'), 300);
    }
  }

  private triggerConfetti() {
    // Get widget position to origin confetti there
    const rect = this.container.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    this.myConfetti({
      particleCount: 60,
      spread: 70,
      origin: { x, y },
      colors: ['#4f46e5', '#818cf8', '#34d399', '#fbbf24', '#f43f5e'],
      zIndex: 9999999,
      disableForReducedMotion: true
    });
  }

  public setState(view: ViewType) {
    if (this.state === 'hidden') return; // Don't show again if dismissed
    
    const widget = this.shadow.querySelector('.smartly-widget') as HTMLElement;
    
    if (view === 'list' || view === 'form') {
      this.state = 'happy';
      widget.className = 'smartly-widget animate-float';
      this.iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S7.33 8 6.5 8 5 8.67 5 9.5 5.67 1.5 6.5 1.5zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>';
      this.tooltipEl.textContent = 'Everything is ready!';
    } else {
      this.state = 'sad';
      widget.className = 'smartly-widget state-sad animate-droop';
      this.iconEl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S7.33 8 6.5 8 5 8.67 5 9.5 5.67 1.5 6.5 1.5zm3.5 3c-2.33 0-4.31 1.46-5.11 3.5h10.22c-.8-2.04-2.78-3.5-5.11-3.5z"/></svg>';
      this.tooltipEl.textContent = 'Smart.ly is not available on this page.';
    }
    
    this.container.style.display = 'block';
  }

  public hide() {
    this.state = 'hidden';
    this.container.style.display = 'none';
  }
}
