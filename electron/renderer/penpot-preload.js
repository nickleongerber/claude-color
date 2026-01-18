// Penpot Webview Preload Script
// This runs in the webview's isolated context and bridges communication

const { ipcRenderer } = require('electron');

// Wait for DOM to be ready
window.addEventListener('DOMContentLoaded', () => {
  console.log('[Penpot Preload] Initializing AI adapter bridge...');

  // Create the bridge code that gets injected into the page
  // This creates window.penpotAIAdapter which is the interface used by the renderer
  const bridgeCode = `
    (function() {
      // Claude Color AI Adapter Bridge
      // This bridge communicates with the actual ClojureScript adapter via postMessage

      window.penpotAIAdapter = {
        // Execute a command by sending it via postMessage
        // The ClojureScript adapter (app.ai.adapter) listens for these messages
        executeCommand: function(command, args, requestId) {
          console.log('[AI Adapter Bridge] Sending command:', command, args);

          // Send command to the ClojureScript adapter
          window.postMessage({
            type: 'claude-color-command',
            requestId: requestId,
            command: command,
            args: args
          }, '*');
        },

        // Check if the ClojureScript adapter is loaded
        isAdapterReady: function() {
          // The adapter sets up a message listener, we can't easily detect it
          // But if Penpot is loaded, the adapter should be ready
          return document.readyState === 'complete';
        },

        // Get adapter status
        getStatus: function() {
          return {
            ready: this.isAdapterReady(),
            location: window.location.href,
            penpotVersion: window.penpotVersion || 'local'
          };
        }
      };

      console.log('[AI Adapter Bridge] Bridge interface ready');
    })();
  `;

  // Inject the bridge code into the page
  const script = document.createElement('script');
  script.textContent = bridgeCode;
  document.documentElement.appendChild(script);
  script.remove();

  // Forward responses from the ClojureScript adapter to the parent (renderer)
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'claude-color-response') {
      console.log('[Penpot Preload] Forwarding response:', event.data.requestId);
      ipcRenderer.sendToHost('claude-color-response', event.data);
    }
  });

  console.log('[Penpot Preload] Bridge initialized');
});
