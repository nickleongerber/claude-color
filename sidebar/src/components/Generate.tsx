/**
 * Generate Mode Component
 *
 * Allows users to generate new design elements from descriptions.
 * Shows multiple variants for selection.
 */

import { useState, useEffect } from 'react';
import './Generate.css';

interface GenerateVariant {
  id: string;
  name: string;
  description: string;
  preview?: string; // Base64 image or placeholder
  isApplied: boolean;
}

interface GenerateProps {
  onGenerate: (prompt: string) => Promise<void>;
  isProcessing: boolean;
}

export function Generate({ onGenerate, isProcessing }: GenerateProps) {
  const [prompt, setPrompt] = useState('');
  const [variants, setVariants] = useState<GenerateVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState<string>('');

  // Listen for generation results
  useEffect(() => {
    if (!window.claudeColor?.agent) return;

    const cleanup = window.claudeColor.agent.onMessage((rawMessage: unknown) => {
      const message = rawMessage as { type: string; content?: string };

      if (message.type === 'assistant' && message.content) {
        // Parse variants from response
        try {
          // Look for variant markers in the response
          const variantMatches = message.content.match(/\[Variant \d+:(.*?)\]/g);
          if (variantMatches) {
            const newVariants = variantMatches.map((match, index) => ({
              id: `variant-${Date.now()}-${index}`,
              name: `Variant ${index + 1}`,
              description: match.replace(/\[Variant \d+:\s*|\]/g, ''),
              isApplied: false,
            }));
            setVariants(newVariants);
          }
        } catch (e) {
          console.error('Failed to parse variants:', e);
        }
      }
    });

    return cleanup;
  }, []);

  async function handleGenerate() {
    if (!prompt.trim() || isProcessing) return;

    setVariants([]);
    setSelectedVariant(null);
    setGenerationStatus('Generating designs...');

    try {
      await onGenerate(prompt);
      setGenerationStatus('');
    } catch (error) {
      setGenerationStatus(`Error: ${error}`);
    }
  }

  function handleSelectVariant(variantId: string) {
    setSelectedVariant(variantId);
  }

  async function handleApplyVariant() {
    if (!selectedVariant) return;

    const variant = variants.find((v) => v.id === selectedVariant);
    if (!variant) return;

    // Send apply command
    if (window.claudeColor?.agent) {
      await window.claudeColor.agent.sendMessage(
        `Apply variant: ${variant.description}`
      );
      setVariants((prev) =>
        prev.map((v) =>
          v.id === selectedVariant ? { ...v, isApplied: true } : v
        )
      );
    }
  }

  const suggestions = [
    'A modern button with hover state',
    'A card component with image and text',
    'A navigation bar with logo and links',
    'A form input with label and validation',
    'A hero section with headline and CTA',
  ];

  return (
    <div className="generate-container">
      <div className="generate-header">
        <h2>Generate Design</h2>
        <p>Describe what you want to create</p>
      </div>

      <div className="generate-input-section">
        <textarea
          className="generate-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the design element you want to generate..."
          rows={3}
          disabled={isProcessing}
        />
        <button
          className="generate-btn"
          onClick={handleGenerate}
          disabled={!prompt.trim() || isProcessing}
        >
          {isProcessing ? 'Generating...' : 'Generate'}
        </button>
      </div>

      {generationStatus && (
        <div className="generation-status">{generationStatus}</div>
      )}

      {variants.length > 0 && (
        <div className="variants-section">
          <h3>Generated Variants</h3>
          <div className="variants-grid">
            {variants.map((variant) => (
              <div
                key={variant.id}
                className={`variant-card ${selectedVariant === variant.id ? 'selected' : ''} ${variant.isApplied ? 'applied' : ''}`}
                onClick={() => handleSelectVariant(variant.id)}
              >
                <div className="variant-preview">
                  {variant.preview ? (
                    <img src={variant.preview} alt={variant.name} />
                  ) : (
                    <div className="variant-placeholder">Preview</div>
                  )}
                </div>
                <div className="variant-info">
                  <span className="variant-name">{variant.name}</span>
                  <span className="variant-description">{variant.description}</span>
                </div>
                {variant.isApplied && (
                  <span className="variant-applied-badge">Applied</span>
                )}
              </div>
            ))}
          </div>

          {selectedVariant && (
            <div className="variant-actions">
              <button
                className="apply-variant-btn"
                onClick={handleApplyVariant}
                disabled={isProcessing}
              >
                Apply Selected Variant
              </button>
            </div>
          )}
        </div>
      )}

      {variants.length === 0 && !isProcessing && (
        <div className="suggestions-section">
          <h3>Suggestions</h3>
          <div className="suggestions-list">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                className="suggestion-btn"
                onClick={() => setPrompt(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Generate;
