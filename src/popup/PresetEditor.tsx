import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EvaluationTier, TierPreset } from '../shared/types';
import { setStorageData } from '../shared/storage';

// ─── Types & Constants ────────────────────────────────────────────────────────

interface PresetEditorProps {
  presets: Record<EvaluationTier, TierPreset>;
  autoSubmitEnabled?: boolean;
  onSave: (updated: Record<EvaluationTier, TierPreset>) => void;
  onToggleAutoSubmit?: (enabled: boolean) => void;
  onBack: () => void;
  dark?: boolean;
}

const TIERS: EvaluationTier[] = ['Excellent', 'Good', 'Average', 'Fair', 'Poor'];
const ALL_RATING_OPTIONS: EvaluationTier[] = ['Excellent', 'Good', 'Average', 'Fair', 'Poor'];

const TIER_COLORS: Record<EvaluationTier, { dot: string; selected: string; outline: string }> = {
  Excellent: {
    dot: 'bg-emerald-500',
    selected: 'bg-emerald-500 text-white border-emerald-500',
    outline: 'border-emerald-300 text-emerald-700 hover:bg-emerald-50',
  },
  Good: {
    dot: 'bg-blue-500',
    selected: 'bg-blue-500 text-white border-blue-500',
    outline: 'border-blue-300 text-blue-700 hover:bg-blue-50',
  },
  Average: {
    dot: 'bg-amber-500',
    selected: 'bg-amber-500 text-white border-amber-500',
    outline: 'border-amber-300 text-amber-700 hover:bg-amber-50',
  },
  Fair: {
    dot: 'bg-orange-500',
    selected: 'bg-orange-500 text-white border-orange-500',
    outline: 'border-orange-300 text-orange-700 hover:bg-orange-50',
  },
  Poor: {
    dot: 'bg-red-500',
    selected: 'bg-red-500 text-white border-red-500',
    outline: 'border-red-300 text-red-700 hover:bg-red-50',
  },
};

const COMMENT_LABELS = [
  'Three things that helped your learning',
  'Factors that enhanced learning',
  'Challenges during the teaching process',
  'Obstacles to your learning',
  'Preferred delivery mode & reasons',
  'Recommendations for improvement',
];

// Material icon helper (inline, no import)
const Icon: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => (
  <span className={`material-icons-round select-none leading-none ${className}`} style={{ fontSize: 'inherit' }}>
    {name}
  </span>
);

// ─── PillToggle ───────────────────────────────────────────────────────────────

function PillToggle<T extends string>({
  options,
  value,
  onChange,
  getColor,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  getColor: (opt: T, selected: boolean) => string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const selected = opt === value;
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-3 py-1 text-xs rounded-full border font-medium transition ${getColor(opt, selected)}`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

// ─── TierSection (single accordion item) ─────────────────────────────────────

const TierSection: React.FC<{
  tier: EvaluationTier;
  preset: TierPreset;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (updated: TierPreset) => void;
  dark?: boolean;
}> = ({ tier, preset, isOpen, onToggle, onChange, dark }) => {
  const colors = TIER_COLORS[tier];
  const hoverCls = dark ? 'hover:bg-gray-700/40' : 'hover:bg-gray-50';
  const textCls = dark ? 'text-gray-200' : 'text-gray-800';
  const mutedCls = dark ? 'text-gray-400' : 'text-gray-500';
  const inputCls = dark
    ? 'bg-gray-700 border-gray-600 text-gray-200 placeholder-gray-500 focus:ring-indigo-400'
    : 'bg-white border-gray-200 text-gray-700 placeholder-gray-300 focus:ring-blue-400';

  const setRatingPref = (label: EvaluationTier) => {
    // Put selected label first in preferredLabels
    const rest = ALL_RATING_OPTIONS.filter((o) => o !== label);
    onChange({ ...preset, preferredLabels: [label, ...rest] });
  };

  const currentRatingPref = (preset.preferredLabels?.[0] as EvaluationTier) || tier;

  const setYesNo = (v: 'Yes' | 'No') => onChange({ ...preset, yesNoPreference: v });

  const setComment = (idx: number, text: string) => {
    const updated = [...(preset.commentPresets || Array(6).fill(''))];
    updated[idx] = text;
    onChange({ ...preset, commentPresets: updated });
  };

  return (
    <div className={`border-b last:border-b-0 ${dark ? 'border-gray-700' : 'border-gray-100'}`}>
      {/* Accordion header */}
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors ${hoverCls}`}
      >
        <div className="flex items-center gap-2.5">
          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${colors.dot}`} />
          <span className={`text-sm font-medium ${textCls}`}>{tier}</span>
        </div>
        <Icon
          name="expand_more"
          className={`text-[18px] ${mutedCls} transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Accordion body */}
      {isOpen && (
        <div className="px-4 pb-4 space-y-4">
          {/* 5-point questions */}
          <div className="space-y-2">
            <p className={`text-xs font-semibold uppercase tracking-wide ${mutedCls}`}>5-point questions</p>
            <p className={`text-xs ${mutedCls}`}>Answer to use:</p>
            <PillToggle
              options={ALL_RATING_OPTIONS}
              value={currentRatingPref}
              onChange={setRatingPref}
              getColor={(opt, selected) => {
                const c = TIER_COLORS[opt as EvaluationTier];
                return selected ? c.selected : `border ${c.outline}`;
              }}
            />
          </div>

          {/* Yes/No questions */}
          <div className="space-y-2">
            <p className={`text-xs font-semibold uppercase tracking-wide ${mutedCls}`}>Yes / No questions</p>
            <p className={`text-xs ${mutedCls}`}>Answer to use:</p>
            <div className="flex gap-2">
              {(['Yes', 'No'] as const).map((opt) => {
                const selected = (preset.yesNoPreference || 'Yes') === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => setYesNo(opt)}
                    className={`px-4 py-1 text-xs rounded-full border font-medium transition ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : dark
                        ? 'border-gray-600 text-gray-400 hover:bg-gray-700'
                        : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comments */}
          <div className="space-y-3">
            <p className={`text-xs font-semibold uppercase tracking-wide ${mutedCls}`}>Comments</p>
            {COMMENT_LABELS.map((label, idx) => (
              <div key={idx} className="space-y-1">
                <label className={`block text-xs ${mutedCls}`}>{label}</label>
                <textarea
                  rows={2}
                  value={preset.commentPresets?.[idx] || ''}
                  onChange={(e) => setComment(idx, e.target.value)}
                  className={`w-full text-sm border rounded-md px-3 py-2 resize-y focus:outline-none focus:ring-2 focus:border-transparent transition ${inputCls}`}
                  placeholder={`Comment for: ${label.toLowerCase()}…`}
                />
              </div>
            ))}
            <p className={`text-xs ${dark ? 'text-gray-500' : 'text-gray-400'}`}>
              Edit these to reflect your actual experience
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── PresetEditor (Screen 2) ──────────────────────────────────────────────────

export const PresetEditor: React.FC<PresetEditorProps> = ({ presets, autoSubmitEnabled, onSave, onToggleAutoSubmit, dark }) => {
  const [localPresets, setLocalPresets] = useState<Record<EvaluationTier, TierPreset>>(presets);
  const [openTier, setOpenTier] = useState<EvaluationTier | null>('Excellent');
  const [savedFlash, setSavedFlash] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedSave = useCallback(
    (updated: Record<EvaluationTier, TierPreset>) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        await setStorageData({ tierPresets: updated });
        onSave(updated);
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1200);
      }, 500);
    },
    [onSave]
  );

  useEffect(() => {
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, []);

  const updatePreset = (tier: EvaluationTier, updated: TierPreset) => {
    const next = { ...localPresets, [tier]: updated };
    setLocalPresets(next);
    debouncedSave(next);
  };

  return (
    <div className="flex flex-col">
      {/* Saved flash */}
      <div className={`text-center py-1 text-xs font-medium transition-opacity duration-300 ${savedFlash ? 'opacity-100' : 'opacity-0'} ${dark ? 'text-green-400' : 'text-green-500'}`}>
        Saved
      </div>

      {/* Global Settings */}
      {onToggleAutoSubmit && (
        <div className={`mx-4 mb-4 p-3 rounded-lg border ${dark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-semibold ${dark ? 'text-gray-100' : 'text-gray-800'}`}>Auto-Submit Form</p>
              <p className={`text-xs ${dark ? 'text-gray-400' : 'text-gray-500'}`}>Automatically submit after filling</p>
            </div>
            <button
              onClick={() => onToggleAutoSubmit(!autoSubmitEnabled)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                autoSubmitEnabled ? 'bg-indigo-600' : dark ? 'bg-gray-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  autoSubmitEnabled ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      <div>
        {TIERS.map((tier) => (
          <TierSection
            key={tier}
            tier={tier}
            preset={localPresets[tier]}
            isOpen={openTier === tier}
            onToggle={() => setOpenTier((prev) => (prev === tier ? null : tier))}
            onChange={(updated) => updatePreset(tier, updated)}
            dark={dark}
          />
        ))}
      </div>
    </div>
  );
};

export default PresetEditor;
