/**
 * Models View Component
 * The open models you can train. Models on this computer are in LocalModelsView.
 */

import { useState, useEffect } from 'react';
import {
    Search,
    Zap,
    Database
} from 'lucide-react';
import { api, ModelInfo } from '../../services/api';
import './ModelsView.css';

// ============================================================================
// Formatting
// ============================================================================

function formatParams(params?: number): string {
    if (!params) return 'N/A';
    if (params >= 1e9) return `${(params / 1e9).toFixed(1)}B`;
    if (params >= 1e6) return `${(params / 1e6).toFixed(0)}M`;
    return params.toString();
}

function formatSize(bytes?: number): string {
    if (!bytes) return 'N/A';
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
}

// ============================================================================
// Main Component
// ============================================================================

export function ModelsView() {
    const [hubModels, setHubModels] = useState<ModelInfo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => { loadHubModels(); }, []);

    async function loadHubModels() {
        try {
            setIsLoading(true);
            const response = await api.listModels();
            setHubModels(response.data);
        } catch (err) {
            console.error('Failed to load models:', err);
            setHubModels([]);
        } finally {
            setIsLoading(false);
        }
    }

    const query = searchQuery.trim().toLowerCase();
    const shown = hubModels.filter(m => !query || `${m.name} ${m.description ?? ''}`.toLowerCase().includes(query));

    return (
        <div className="models-view" style={{ backgroundColor: 'var(--lt-inset)', minHeight: '100%', padding: '32px' }}>
            {/* Standard Header with Registry Switcher */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'var(--lt-fg-strong)', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Database size={28} className="text-accent-purple" />
                        Models
                    </h1>
                    <p style={{ color: 'var(--lt-fg-muted)', margin: 0, fontSize: '14px' }}>The open models you can train. To run a model on this computer, open Local Models.</p>
                </div>
            </div>

            {/* Toolbar */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--lt-panel)', padding: '0 16px', borderRadius: '8px', border: '1px solid var(--lt-line)' }}>
                    <Search size={18} color="var(--lt-fg-muted)" />
                    <input
                        type="text"
                        placeholder="Search models"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--lt-fg-strong)', fontSize: '14px', width: '100%', padding: '12px 0' }}
                    />
                </div>
            </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                    {isLoading ? (
                        <div style={{ color: 'var(--lt-fg-muted)' }}>Loading models...</div>
                    ) : (
                        shown.map(model => (
                            <div key={model.id} style={{ display: 'flex', flexDirection: 'column', background: 'var(--lt-panel)', padding: '24px', borderRadius: '12px', border: '1px solid var(--lt-line)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                    <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--lt-fg-strong)', fontWeight: 600 }}>{model.name}</h3>
                                    {model.supportsFinetuning && <Zap size={16} color="var(--lt-amber)" />}
                                </div>
                                <p style={{ color: 'var(--lt-fg-muted)', fontSize: '14px', lineHeight: 1.5, marginBottom: '24px', flex: 1 }}>{model.description}</p>
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--lt-fg-muted)', fontSize: '12px', marginBottom: '24px', background: 'var(--lt-raised)', padding: '12px', borderRadius: '8px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}><span>Size</span><strong style={{ color: 'var(--lt-fg-strong)' }}>{formatParams(model.parameters)}</strong></div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}><span>Context</span><strong style={{ color: 'var(--lt-fg-strong)' }}>{model.contextLength?.toLocaleString() || 'N/A'}</strong></div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}><span>Download</span><strong style={{ color: 'var(--lt-fg-strong)' }}>{formatSize(model.sizeBytes)}</strong></div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
        </div>
    );
}
