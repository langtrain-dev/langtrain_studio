/**
 * HardwareEstimator
 * 
 * Fetches real hardware specs from the /hardware/detect backend endpoint.
 * Says so when it cannot detect the hardware; it never guesses.
 */

import { useState, useEffect } from 'react';
import { Cpu, MemoryStick, Zap, BrainCircuit, Check, X, Activity, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { detectHardware, HardwareInfo } from '../../services/api';

// ── Model compatibility matrix ──────────────────────────────────────────────

const MODELS = [
    { name: 'Llama 3 8B',    parameters: 8,  baseVRAM: 16,  q4VRAM: 6  },
    { name: 'Mistral Nemo',  parameters: 12, baseVRAM: 24,  q4VRAM: 8  },
    { name: 'Mixtral 8x7B', parameters: 47, baseVRAM: 90,  q4VRAM: 32 },
    { name: 'Llama 3 70B',  parameters: 70, baseVRAM: 140, q4VRAM: 40 },
    { name: 'Mistral 7B',   parameters: 7,  baseVRAM: 14,  q4VRAM: 5  },
    { name: 'Qwen 2 72B',   parameters: 72, baseVRAM: 144, q4VRAM: 42 },
];

// Platform display helpers
function platformLabel(platform: string) {
    if (platform === 'nvidia') return 'NVIDIA CUDA';
    if (platform === 'apple_silicon') return 'Apple Silicon';
    return 'CPU';
}

function platformColor(platform: string) {
    if (platform === 'nvidia') return '#76b900'; // NVIDIA green
    if (platform === 'apple_silicon') return '#A2AAAD'; // Apple grey
    return 'var(--lt-fg-muted)';
}

// ── Main Component ───────────────────────────────────────────────────────────

export const HardwareEstimator: React.FC = () => {
    const [hw, setHw] = useState<HardwareInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [offline, setOffline] = useState(false);

    async function loadHardware() {
        setLoading(true);
        setOffline(false);
        try {
            const data = await detectHardware();
            setHw(data);
        } catch {
            setHw(null);
            setOffline(true);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadHardware(); }, []);

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--lt-fg-muted)', padding: '24px' }}>
                <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: '14px' }}>Checking your hardware...</span>
            </div>
        );
    }

    if (!hw) {
        return (
            <p style={{ margin: 0, padding: '24px', fontSize: '14px', color: 'var(--lt-fg-muted)' }}>
                {offline ? "Studio couldn't read this computer's hardware. Check your connection and try again." : 'No hardware found.'}{' '}
                <button className="button button--secondary" onClick={loadHardware}>Try again</button>
            </p>
        );
    }

    const vramGB = hw.vram_gb;

    return (
        <div style={{ backgroundColor: 'var(--lt-panel)', border: '1px solid var(--lt-line)', borderRadius: '8px', padding: '24px', color: 'var(--lt-fg)', fontFamily: 'system-ui, sans-serif' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BrainCircuit size={20} style={{ color: 'var(--lt-signal)' }} />
                        Which models fit this computer
                    </h2>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--lt-fg-muted)' }}>
                        Based on the GPU memory Studio found.
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {offline ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--lt-amber)' }}>
                            <WifiOff size={12} /> Offline (estimated)
                        </div>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--lt-mint)' }}>
                            <Wifi size={12} /> Live Data
                        </div>
                    )}
                    <button
                        onClick={loadHardware}
                        style={{ background: 'color-mix(in srgb, var(--lt-fg-strong) 5%, transparent)', border: '1px solid var(--lt-line)', borderRadius: '6px', padding: '6px 12px', color: 'var(--lt-fg-muted)', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                        <RefreshCw size={12} /> Refresh
                    </button>
                </div>
            </div>

            {/* Hardware Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '32px' }}>
                <StatCard
                    icon={<Cpu size={16} />}
                    label="Architecture"
                    value={hw.gpu_name}
                    sub={platformLabel(hw.platform)}
                    color={platformColor(hw.platform)}
                />
                <StatCard
                    icon={<MemoryStick size={16} />}
                    label="VRAM"
                    value={hw.has_gpu ? `${vramGB} GB` : 'N/A'}
                    sub={hw.vram_mb > 0 ? `${hw.vram_mb.toLocaleString()} MB` : 'CPU training only'}
                    color="var(--lt-mint)"
                />
                <StatCard
                    icon={<Zap size={16} />}
                    label="Compute (FP16)"
                    value={hw.tflops_fp16 ? `${hw.tflops_fp16} TF` : 'N/A'}
                    sub="TFLOPS"
                    color="var(--lt-amber)"
                />
                <StatCard
                    icon={<Activity size={16} />}
                    label="Bandwidth"
                    value={hw.bandwidth_gbps ? `${hw.bandwidth_gbps} GB/s` : 'N/A'}
                    sub={hw.compute_capability ? `CC ${hw.compute_capability}` : (hw.driver_version || '—')}
                    color="var(--lt-sky)"
                />
            </div>

            {/* Compatibility Matrix */}
            <h3 style={{ fontSize: '12px', marginBottom: '12px', color: 'var(--lt-fg-faint)', borderBottom: '1px solid var(--lt-line)', paddingBottom: '8px', letterSpacing: '1px' }}>
                LOCAL COMPATIBILITY MATRIX — {vramGB} GB VRAM
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {MODELS.map(model => {
                    const fp16Fits = vramGB >= model.baseVRAM;
                    const q4Fits = vramGB >= model.q4VRAM;
                    return (
                        <div key={model.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'color-mix(in srgb, var(--lt-fg-strong) 2%, transparent)', borderRadius: '6px', border: '1px solid var(--lt-line)' }}>
                            <div style={{ width: '200px' }}>
                                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{model.name}</div>
                                <div style={{ fontSize: '11px', color: 'var(--lt-fg-faint)' }}>{model.parameters}B Params</div>
                            </div>

                            <div style={{ flex: 1, display: 'flex', justifyContent: 'space-around' }}>
                                <CompatBadge label="FP16 Weights" fits={fp16Fits} vram={model.baseVRAM} />
                                <CompatBadge label="INT4 Quantized" fits={q4Fits} vram={model.q4VRAM} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color }: { icon: React.ReactNode; label: string; value: string; sub: string; color: string }) {
    return (
        <div style={{ padding: '16px', background: 'color-mix(in srgb, var(--lt-fg-strong) 3%, transparent)', borderRadius: '8px', border: '1px solid var(--lt-line)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color, fontSize: '12px', marginBottom: '10px' }}>
                {icon} {label}
            </div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>{value}</div>
            <div style={{ fontSize: '11px', color: 'var(--lt-fg-faint)' }}>{sub}</div>
        </div>
    );
}

function CompatBadge({ label, fits, vram }: { label: string; fits: boolean; vram: number }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', width: '120px' }}>
            <span style={{ fontSize: '10px', color: 'var(--lt-fg-faint)' }}>{label}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: fits ? 'var(--lt-mint)' : 'var(--lt-rose)', fontSize: '12px', fontWeight: 'bold' }}>
                {fits ? <Check size={14} /> : <X size={14} />}
                {fits ? `FIT (${vram}g)` : `OOM (${vram}g)`}
            </div>
        </div>
    );
}
