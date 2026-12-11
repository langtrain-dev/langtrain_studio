/**
 * Settings View Component
 * Configure workspace settings
 */

import { useState } from 'react';
import {
    Settings,
    User,
    Key,
    Server,
    Copy,
    Check
} from 'lucide-react';
import { useAuth } from '../../services/auth';
import { settings } from '../../lib/settings';
import { secureStorage } from '../../lib/storage';
import './SettingsView.css';

type SettingsTab = 'profile' | 'api';

interface TabButtonProps {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: (id: SettingsTab) => void;
}

function TabButton({ id, label, icon, active, onClick }: TabButtonProps) {
    return (
        <button
            className={`settings-tab-button ${active ? 'settings-tab-button--active' : ''}`}
            onClick={() => onClick(id)}
        >
            {icon}
            <span>{label}</span>
        </button>
    );
}

function ProfileSettings() {
    const { user } = useAuth();

    return (
        <div className="settings-section">
            <h2>Profile</h2>
            <p className="settings-description">
                {user?.email ? `Signed in as ${user.name ? `${user.name}, ` : ''}${user.email}.` : 'You are not signed in.'}{' '}
                To change your name, plan or privacy choices, use Settings in the web app.
            </p>
        </div>
    );
}

function APISettings() {
    const token = secureStorage.getItem('langtrain_auth_token') || '';
    const [copied, setCopied] = useState(false);
    const [baseUrl, setBaseUrl] = useState(settings.get().apiBaseUrl);
    const [savedEndpoint, setSavedEndpoint] = useState(false);

    function handleCopy() {
        if (token) {
            navigator.clipboard.writeText(token);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    }

    function handleSaveEndpoint() {
        settings.save({ apiBaseUrl: baseUrl.trim() });
        setSavedEndpoint(true);
        setTimeout(() => setSavedEndpoint(false), 2000);
    }

    return (
        <div className="settings-section">
            <h2>API</h2>
            <p className="settings-description">Your sign-in token and the server Studio talks to</p>

            <div className="settings-card">
                <div className="settings-card__header">
                    <Key size={16} />
                    <span>Sign-in token</span>
                </div>
                <div className="api-key-display">
                    <code>{token ? `${token.slice(0, 16)}••••••••` : 'Not signed in'}</code>
                    {token && (
                        <button className="icon-button" onClick={handleCopy} title="Copy token">
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                    )}
                </div>
                <p className="settings-hint">Keep this private. It lets apps act as you.</p>
            </div>

            <div className="settings-card">
                <div className="settings-card__header">
                    <Server size={16} />
                    <span>Server address</span>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
                    <input
                        type="text"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        placeholder="https://api.langtrain.dev"
                        style={{
                            flex: 1,
                            padding: '8px 12px',
                            borderRadius: '6px',
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '13px'
                        }}
                    />
                    <button className="button button--secondary" onClick={handleSaveEndpoint}>
                        {savedEndpoint ? 'Saved ✓' : 'Save'}
                    </button>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                        className="button button--ghost"
                        style={{ fontSize: '11px', padding: '4px 8px' }}
                        onClick={() => {
                            setBaseUrl('https://api.langtrain.dev');
                            settings.save({ apiBaseUrl: 'https://api.langtrain.dev' });
                        }}
                    >
                        Langtrain cloud
                    </button>
                    <button
                        className="button button--ghost"
                        style={{ fontSize: '11px', padding: '4px 8px' }}
                        onClick={() => {
                            setBaseUrl('http://localhost:8000');
                            settings.save({ apiBaseUrl: 'http://localhost:8000' });
                        }}
                    >
                        This computer (port 8000)
                    </button>
                </div>
                <p className="settings-hint" style={{ marginTop: '10px' }}>
                    Now using: <code>{settings.getApiUrl()}</code>
                </p>
            </div>
        </div>
    );
}

export function SettingsView() {
    const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

    const tabs = [
        { id: 'profile' as SettingsTab, label: 'Profile', icon: <User size={16} /> },
        { id: 'api' as SettingsTab, label: 'API', icon: <Key size={16} /> },
    ];

    function renderContent() {
        switch (activeTab) {
            case 'profile': return <ProfileSettings />;
            case 'api': return <APISettings />;
        }
    }

    return (
        <div className="settings-view">
            {/* Sidebar */}
            <div className="settings-view__sidebar">
                <div className="settings-view__header">
                    <Settings size={20} />
                    <h1>Settings</h1>
                </div>
                <nav className="settings-nav">
                    {tabs.map(tab => (
                        <TabButton
                            key={tab.id}
                            id={tab.id}
                            label={tab.label}
                            icon={tab.icon}
                            active={activeTab === tab.id}
                            onClick={setActiveTab}
                        />
                    ))}
                </nav>
            </div>

            {/* Content */}
            <div className="settings-view__content">
                {renderContent()}
            </div>
        </div>
    );
}
