/**
 * Curation View Component
 * Data curation and pruning with visual analysis
 */

import { useState, useEffect } from 'react';
import {
    Sparkles,
    BarChart3,
    Database,
    RefreshCw,
    Loader,
    CheckCircle,
    AlertTriangle
} from 'lucide-react';
import './CurationView.css';

interface RowProfile {
    index: number;
    loss: number;
    text_length: number;
    tokens: number;
}

interface DatasetStats {
    mean_loss: number;
    min_loss: number;
    max_loss: number;
    trivial_count: number;
    easy_count: number;
    medium_count: number;
    hard_count: number;
    noise_count: number;
}

interface DatasetProfile {
    source_file: string;
    total_rows: number;
    stats: DatasetStats;
    profiles: RowProfile[];
}

import { api } from '../../services/api';

// Loss histogram component
function LossHistogram({ profiles, minThreshold, maxThreshold }: {
    profiles: RowProfile[];
    minThreshold: number;
    maxThreshold: number;
}) {
    // Create bins for the histogram
    const bins = Array(10).fill(0);

    profiles.forEach(p => {
        const binIndex = Math.min(9, Math.floor(p.loss));
        bins[binIndex]++;
    });

    const maxCount = Math.max(...bins, 1);

    return (
        <div className="loss-histogram">
            <div className="histogram-chart">
                {bins.map((count, idx) => {
                    const isInRange = idx >= minThreshold && idx < maxThreshold;
                    return (
                        <div key={idx} className="histogram-bar-container">
                            <div
                                className={`histogram-bar ${isInRange ? 'histogram-bar--selected' : ''}`}
                                style={{ height: `${(count / maxCount) * 100}%` }}
                            >
                                <span className="histogram-bar__count">{count}</span>
                            </div>
                            <span className="histogram-bar__label">{idx}</span>
                        </div>
                    );
                })}
            </div>
            <div className="histogram-legend">
                <span className="legend-item legend-item--trivial">Too easy</span>
                <span className="legend-item legend-item--optimal">Good</span>
                <span className="legend-item legend-item--noise">Too messy</span>
            </div>
        </div>
    );
}

// Stats card component
function StatCard({ label, value, icon, variant = 'default' }: {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'danger';
}) {
    return (
        <div className={`curation-stat-card curation-stat-card--${variant}`}>
            <div className="curation-stat-card__icon">{icon}</div>
            <div className="curation-stat-card__content">
                <span className="curation-stat-card__value">{value}</span>
                <span className="curation-stat-card__label">{label}</span>
            </div>
        </div>
    );
}

export function CurationView() {
    const [selectedFile, setSelectedFile] = useState<string | null>(null);
    const [profile, setProfile] = useState<DatasetProfile | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [availableDatasets, setAvailableDatasets] = useState<{ id: string; name: string }[]>([]);

    // Load available datasets
    useEffect(() => {
        api.listDatasets().then(res => {
            if (res && res.data) {
                setAvailableDatasets(res.data.map(d => ({ id: d.id, name: d.filename })));
            }
        }).catch(err => {
            console.error("Failed to fetch datasets for curation", err);
        });
    }, []);

    // Threshold controls
    const [minLoss, setMinLoss] = useState(1.0);
    const [maxLoss, setMaxLoss] = useState(5.0);

    async function handleAnalyze() {
        if (!selectedFile) return;

        setIsAnalyzing(true);
        try {
            const data = await api.getDatasetProfile(selectedFile);
            setProfile(data);
        } catch (e) {
            console.error("Failed profiling dataset", e);
        } finally {
            setIsAnalyzing(false);
        }
    }

    // Calculate how many rows would be kept with current thresholds
    const keptCount = profile
        ? profile.profiles.filter(p => p.loss >= minLoss && p.loss <= maxLoss).length
        : 0;
    const keepPercentage = profile ? ((keptCount / profile.total_rows) * 100).toFixed(1) : 0;

    return (
        <div className="curation-view">
            {/* Header */}
            <div className="curation-view__header">
                <div className="curation-view__title-section">
                    <h1 className="curation-view__title">
                        <Sparkles size={24} />
                        Check data
                    </h1>
                    <p className="curation-view__subtitle">
                        Find examples that are too easy or too messy before you train
                    </p>
                </div>
            </div>

            {/* File Selection */}
            <div className="curation-view__upload-zone">
                <Database size={32} />
                <span>Select a dataset from your uploads</span>
                <select
                    value={selectedFile || ''}
                    onChange={(e) => setSelectedFile(e.target.value)}
                    className="curation-select"
                >
                    <option value="">Choose a dataset</option>
                    {availableDatasets.map((ds) => (
                        <option key={ds.id} value={ds.id}>{ds.name}</option>
                    ))}
                </select>
                <button
                    className="button button--primary"
                    onClick={handleAnalyze}
                    disabled={!selectedFile || isAnalyzing}
                >
                    {isAnalyzing ? <Loader size={16} className="spin" /> : <BarChart3 size={16} />}
                    {isAnalyzing ? 'Analyzing...' : 'Check dataset'}
                </button>
            </div>

            {/* Analysis Results */}
            {profile && (
                <>
                    {/* Stats Grid */}
                    <div className="curation-view__stats">
                        <StatCard
                            label="Examples"
                            value={profile.total_rows}
                            icon={<Database size={20} />}
                        />
                        <StatCard
                            label="Average loss"
                            value={profile.stats.mean_loss.toFixed(2)}
                            icon={<BarChart3 size={20} />}
                        />
                        <StatCard
                            label="Worth keeping"
                            value={profile.stats.medium_count}
                            icon={<CheckCircle size={20} />}
                            variant="success"
                        />
                        <StatCard
                            label="Worth skipping"
                            value={profile.stats.noise_count + profile.stats.trivial_count}
                            icon={<AlertTriangle size={20} />}
                            variant="warning"
                        />
                    </div>

                    {/* Histogram */}
                    <div className="curation-view__chart-section">
                        <h3>How hard each example is</h3>
                        <LossHistogram
                            profiles={profile.profiles}
                            minThreshold={minLoss}
                            maxThreshold={maxLoss}
                        />
                    </div>

                    {/* Threshold Controls */}
                    <div className="curation-view__controls">
                        <h3>Which examples to keep</h3>
                        <div className="threshold-controls">
                            <div className="threshold-slider">
                                <label>Skip if too easy</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="5"
                                    step="0.5"
                                    value={minLoss}
                                    onChange={(e) => setMinLoss(parseFloat(e.target.value))}
                                />
                                <span>{minLoss.toFixed(1)}</span>
                            </div>
                            <div className="threshold-slider">
                                <label>Skip if too messy</label>
                                <input
                                    type="range"
                                    min="3"
                                    max="10"
                                    step="0.5"
                                    value={maxLoss}
                                    onChange={(e) => setMaxLoss(parseFloat(e.target.value))}
                                />
                                <span>{maxLoss.toFixed(1)}</span>
                            </div>
                        </div>

                        <div className="pruning-preview">
                            <span className="pruning-preview__text">
                                These settings keep <strong>{keptCount}</strong> of {profile.total_rows} rows ({keepPercentage}%)
                            </span>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="curation-view__actions">
                        <button
                            className="button button--secondary"
                            onClick={handleAnalyze}
                        >
                            <RefreshCw size={16} />
                            Check again
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
