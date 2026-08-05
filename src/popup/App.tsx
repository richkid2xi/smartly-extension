import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
  useState,
} from 'react';
import {
  CourseLecturer,
  EvaluationTier,
  LecturerFillStatus,
  TierPreset,
  SkippedSummaryItem,
} from '../shared/types';
import { setStorageData, DEFAULT_TIER_PRESETS } from '../shared/storage';
import { PresetEditor } from './PresetEditor';

// ─── Sound Effects (Web Audio API — no file assets needed) ───────────────────

const playSound = (type: 'success' | 'error' | 'click') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);
    
    if (type === 'success') {
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.connect(g);
        g.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);
        g.gain.setValueAtTime(0, ctx.currentTime + i * 0.12);
        g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + i * 0.12 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.3);
        osc.start(ctx.currentTime + i * 0.12);
        osc.stop(ctx.currentTime + i * 0.12 + 0.35);
      });
    } else if (type === 'error') {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gainNode);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gainNode);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.07);
    }
  } catch {
    // Audio not available — silently skip
  }
};

// ─── Theme ────────────────────────────────────────────────────────────────────

type ThemeMode = 'light' | 'dark' | 'system';

// ─── Constants ────────────────────────────────────────────────────────────────

const TIERS: EvaluationTier[] = ['Excellent', 'Good', 'Average', 'Fair', 'Poor'];

const TIER_DOT: Record<EvaluationTier, string> = {
  Excellent: 'bg-emerald-500',
  Good: 'bg-blue-500',
  Average: 'bg-amber-500',
  Fair: 'bg-orange-500',
  Poor: 'bg-red-500',
};

// ─── Store / Context ──────────────────────────────────────────────────────────

interface StoreState {
  view: 'list' | 'presets';
  lecturers: CourseLecturer[];
  tierAssignments: Record<string, EvaluationTier>;
  fillStatus: Record<string, { status: LecturerFillStatus; skippedCount: number }>;
  tierPresets: Record<EvaluationTier, TierPreset>;
  loading: boolean;
  connectionError: string | boolean | null;
  themeMode: ThemeMode;
  autoSubmitEnabled: boolean;
  currentPortalView: 'list' | 'form' | 'none';
  activeCourseCode: string | null;
}

type StoreAction =
  | { type: 'SET_VIEW'; view: 'list' | 'presets' }
  | { type: 'SET_LECTURERS'; lecturers: CourseLecturer[] }
  | { type: 'SET_TIER'; courseCode: string; tier: EvaluationTier }
  | { type: 'SET_ALL_TIERS'; tier: EvaluationTier }
  | { type: 'SET_FILL_STATUS'; courseCode: string; status: LecturerFillStatus; skippedCount: number }
  | { type: 'SET_PRESETS'; presets: Record<EvaluationTier, TierPreset> }
  | { type: 'SET_AUTO_SUBMIT'; enabled: boolean }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_CONNECTION_ERROR'; error: boolean | 'wrong_page' | 'wrong_site' }
  | { type: 'RESET_ALL_STATUSES' }
  | { type: 'SET_THEME'; mode: ThemeMode }
  | { type: 'SET_PORTAL_VIEW'; view: 'list' | 'form' | 'none' }
  | { type: 'SET_ACTIVE_COURSE'; courseCode: string | null }
  | { type: 'RESTORE_FROM_STORAGE'; state: Partial<StoreState> };

const initialState: StoreState = {
  view: 'list',
  lecturers: [],
  tierAssignments: {},
  fillStatus: {},
  tierPresets: DEFAULT_TIER_PRESETS,
  loading: true,
  connectionError: null,
  themeMode: 'system',
  autoSubmitEnabled: false,
  currentPortalView: 'none',
  activeCourseCode: null,
};

function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case 'SET_VIEW': return { ...state, view: action.view };
    case 'SET_LECTURERS': return { ...state, lecturers: action.lecturers };
    case 'SET_TIER':
      return { ...state, tierAssignments: { ...state.tierAssignments, [action.courseCode]: action.tier } };
    case 'SET_ALL_TIERS': {
      const all: Record<string, EvaluationTier> = {};
      state.lecturers.forEach((l) => { all[l.courseCode] = action.tier; });
      return { ...state, tierAssignments: all };
    }
    case 'SET_FILL_STATUS':
      return {
        ...state,
        fillStatus: { ...state.fillStatus, [action.courseCode]: { status: action.status, skippedCount: action.skippedCount } },
      };
    case 'SET_PRESETS': return { ...state, tierPresets: action.presets };
    case 'SET_AUTO_SUBMIT': return { ...state, autoSubmitEnabled: action.enabled };
    case 'SET_LOADING': return { ...state, loading: action.loading };
    case 'SET_CONNECTION_ERROR': return { ...state, connectionError: action.error };
    case 'SET_THEME': return { ...state, themeMode: action.mode };
    case 'SET_PORTAL_VIEW': return { ...state, currentPortalView: action.view };
    case 'SET_ACTIVE_COURSE': return { ...state, activeCourseCode: action.courseCode };
    case 'RESET_ALL_STATUSES': {
      const resetStatus: Record<string, { status: LecturerFillStatus; skippedCount: number }> = {};
      state.lecturers.forEach((l) => { resetStatus[l.courseCode] = { status: 'Not Started', skippedCount: 0 }; });
      return { ...state, fillStatus: resetStatus };
    }
    case 'RESTORE_FROM_STORAGE': return { ...state, ...action.state };
    default: return state;
  }
}

const StoreContext = createContext<{ state: StoreState; dispatch: React.Dispatch<StoreAction> } | null>(null);
function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be inside StoreProvider');
  return ctx;
}

// ─── Shared UI Components ─────────────────────────────────────────────────────

const Icon: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => (
  <span className={`material-icons-round select-none leading-none ${className}`} style={{ fontSize: 'inherit' }}>
    {name}
  </span>
);

// Dark-mode aware status pill
const StatusPill: React.FC<{ status: LecturerFillStatus; skippedCount?: number; dark?: boolean }> = ({
  status, skippedCount = 0, dark = false,
}) => {
  const base = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap';
  if (status === 'Submitted') {
    return (
      <span className={`${base} ${dark ? 'bg-green-900/60 text-green-300' : 'bg-green-100 text-green-700'}`}>
        <Icon name="done_all" className="text-[12px]" />
        Submitted
      </span>
    );
  }
  if (status === 'Filled') {
    const tip = skippedCount > 0 ? `${skippedCount} question(s) skipped` : 'All filled';
    return (
      <span className={`${base} ${dark ? 'bg-blue-900/60 text-blue-300' : 'bg-blue-100 text-blue-700'}`} title={tip}>
        <Icon name="check" className="text-[12px]" />
        Filled
      </span>
    );
  }
  if (status === 'Filled (needs review)') {
    const tip = skippedCount > 0 ? `${skippedCount} question(s) skipped` : 'Needs manual submit';
    return (
      <span className={`${base} ${dark ? 'bg-yellow-900/60 text-yellow-300' : 'bg-yellow-100 text-yellow-700'}`} title={tip}>
        <Icon name="warning" className="text-[12px]" />
        Needs Review
      </span>
    );
  }
  return (
    <span className={`${base} ${dark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
      <Icon name="schedule" className="text-[12px]" />
      Not Started
    </span>
  );
};

// Inline confirm
const ConfirmInline: React.FC<{ label: string; onConfirm: () => void; dark?: boolean }> = ({ label, onConfirm, dark }) => {
  const [pending, setPending] = useState(false);
  if (pending) {
    return (
      <span className="inline-flex items-center gap-2 text-xs">
        <span className={dark ? 'text-gray-400' : 'text-gray-500'}>Are you sure?</span>
        <button onClick={() => { onConfirm(); setPending(false); }} className="text-red-500 font-semibold hover:underline">Yes</button>
        <button onClick={() => setPending(false)} className={dark ? 'text-gray-500 hover:underline' : 'text-gray-400 hover:underline'}>Cancel</button>
      </span>
    );
  }
  return (
    <button onClick={() => setPending(true)} className={`text-xs transition ${dark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}`}>
      {label}
    </button>
  );
};

// Custom tier dropdown
const TierDropdown: React.FC<{ value: EvaluationTier; onChange: (t: EvaluationTier) => void; dark?: boolean }> = ({ value, onChange, dark }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen((o) => !o); playSound('click'); }}
        className={`flex items-center justify-between w-28 px-3 py-1.5 text-xs font-medium border rounded-lg shadow-sm transition-all duration-200 hover:shadow-md ${
          dark
            ? 'bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700'
            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
        }`}
      >
        <span>{value}</span>
        <Icon name="expand_more" className={`text-[16px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className={`absolute z-10 w-full mt-1.5 border rounded-lg shadow-lg overflow-hidden transition-all origin-top ${
          dark ? 'bg-gray-800 border-gray-700 shadow-black/50' : 'bg-white border-gray-100 shadow-gray-200'
        }`}>
          {TIERS.map((t) => (
            <button
              key={t}
              onClick={() => { onChange(t); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
                t === value
                  ? dark ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-50 text-indigo-700'
                  : dark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${TIER_DOT[t]}`} />
                {t}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Theme toggle button (3-state: system / light / dark)
const ThemeToggle: React.FC<{ mode: ThemeMode; onChange: (m: ThemeMode) => void; dark: boolean }> = ({ mode, onChange, dark }) => {
  const next: ThemeMode = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
  const icon = mode === 'system' ? 'brightness_auto' : mode === 'light' ? 'light_mode' : 'dark_mode';
  const tip = `Theme: ${mode} (click to switch)`;
  const cls = dark
    ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100';
  return (
    <button
      onClick={() => onChange(next)}
      title={tip}
      className={`w-7 h-7 flex items-center justify-center rounded-md transition text-[18px] ${cls}`}
    >
      <Icon name={icon} className="text-[18px]" />
    </button>
  );
};

// ─── Header ───────────────────────────────────────────────────────────────────

const Header: React.FC<{ onRefresh: () => void; dark: boolean }> = ({ onRefresh, dark }) => {
  const { state, dispatch } = useStore();
  const isConnected = !state.connectionError && state.lecturers.length > 0;

  const borderCls = dark ? 'border-gray-700' : 'border-gray-100';
  const textCls = dark ? 'text-gray-100' : 'text-gray-800';
  const subCls = dark ? 'text-indigo-400' : 'text-indigo-500';
  const btnCls = dark ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100';

  return (
    <div className={`flex items-center justify-between px-4 py-3 border-b ${borderCls} flex-shrink-0`}>
      <div className="flex items-center gap-2.5">
        {state.view === 'presets' ? (
          <button
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'list' })}
            className={`w-7 h-7 flex items-center justify-center rounded-md transition ${btnCls}`}
            title="Back to list"
          >
            <Icon name="arrow_back" className="text-[18px]" />
          </button>
        ) : (
          // Smartly logo mark
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-sm">
            <Icon name="bolt" className="text-white text-[18px]" />
          </div>
        )}
        <div>
          <div className="flex items-center gap-1.5">
            <span className={`text-sm font-bold tracking-tight ${textCls}`}>
              {state.view === 'presets' ? 'Tier Presets' : 'smart.ly'}
            </span>
            {state.view === 'list' && (
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-green-400' : 'bg-gray-400'}`}
                title={isConnected ? 'Connected' : 'Not connected'}
              />
            )}
          </div>
          {state.view === 'list' && (
            <p className={`text-[10px] font-medium ${subCls} leading-none mt-0.5`}>Evaluation Assistant</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle
          mode={state.themeMode}
          onChange={(m) => {
            dispatch({ type: 'SET_THEME', mode: m });
            setStorageData({ themeMode: m } as Parameters<typeof setStorageData>[0]);
          }}
          dark={dark}
        />
        {state.view === 'list' && (
          <>
            <button
              onClick={onRefresh}
              className={`w-7 h-7 flex items-center justify-center rounded-md transition text-[18px] ${btnCls}`}
              title="Refresh courses"
            >
              <Icon name="refresh" className="text-[18px]" />
            </button>
            <button
              onClick={() => dispatch({ type: 'SET_VIEW', view: 'presets' })}
              className={`w-7 h-7 flex items-center justify-center rounded-md transition text-[18px] ${btnCls}`}
              title="Tier Presets"
            >
              <Icon name="settings" className="text-[18px]" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

// ─── Lecturer List ────────────────────────────────────────────────────────────

const LecturerListInner = React.forwardRef<{ refresh: () => void }, { dark: boolean }>(({ dark }, ref) => {
  const { state, dispatch } = useStore();
  const [batchTier, setBatchTier] = useState<EvaluationTier>('Good');
  const [loadingRow, setLoadingRow] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);
  const [skippedModal, setSkippedModal] = useState<SkippedSummaryItem[] | null>(null);

  const toast = (text: string, type: 'info' | 'success' | 'error' = 'info', dur = 4000) => {
    setToastMsg({ text, type });
    if (type === 'success') playSound('success');
    else if (type === 'error') playSound('error');
    setTimeout(() => setToastMsg(null), dur);
  };

  const [retryState, setRetryState] = useState<{ active: boolean; count: number } | null>(null);

  const fetchLecturers = useCallback((attempt = 1) => {
    dispatch({ type: 'SET_LOADING', loading: true });
    dispatch({ type: 'SET_CONNECTION_ERROR', error: false });

    if (attempt > 1) {
      setRetryState({ active: true, count: attempt });
    } else {
      setRetryState(null);
    }

    if (typeof chrome === 'undefined' || !chrome.tabs) {
      dispatch({ type: 'SET_LOADING', loading: false });
      setRetryState(null);
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id || !tab.url?.includes('gctusip.gctu.edu.gh')) {
        dispatch({ type: 'SET_CONNECTION_ERROR', error: 'wrong_site' });
        return;
      }

      let responded = false;
      const timeoutId = setTimeout(() => {
        if (!responded) handleFailure();
      }, 1500);

      const handleFailure = () => {
        if (attempt < 5) {
          const delays = [500, 750, 1000, 1250, 1500];
          setTimeout(() => fetchLecturers(attempt + 1), delays[attempt - 1]);
        } else {
          dispatch({ type: 'SET_LOADING', loading: false });
          dispatch({ type: 'SET_CONNECTION_ERROR', error: true });
          setRetryState(null);
        }
      };

      chrome.tabs.sendMessage(tab.id, { action: 'PARSE_LECTURERS' }, (res) => {
        responded = true;
        clearTimeout(timeoutId);

        if (chrome.runtime.lastError) {
          handleFailure();
          return;
        }
        
        setRetryState(null);
        dispatch({ type: 'SET_LOADING', loading: false });

        if (res?.notOnPage) {
          dispatch({ type: 'SET_CONNECTION_ERROR', error: 'wrong_page' });
          return;
        }

        if (res?.lecturers?.length > 0) {
          const lecturers: CourseLecturer[] = res.lecturers.map(
            (e: { courseCode: string; courseTitle: string; lecturerName: string; status?: LecturerFillStatus; rowIndex?: number }, idx: number) => ({
              id: e.courseCode || `row_${idx}`,
              courseCode: e.courseCode,
              courseTitle: e.courseTitle,
              lecturerName: e.lecturerName,
              commentPresets: state.tierPresets[state.tierAssignments[e.courseCode] || 'Good']?.commentPresets,
              hashId: '',
              rowIndex: e.rowIndex ?? idx,
              status: e.status || 'Not Started',
              selectedTier: state.tierAssignments[e.courseCode] || 'Good',
            })
          );
          dispatch({ type: 'SET_LECTURERS', lecturers });
          lecturers.forEach((l) => {
            const existing = state.fillStatus[l.courseCode];
            if (!existing || existing.status === 'Not Started') {
              dispatch({ type: 'SET_FILL_STATUS', courseCode: l.courseCode, status: l.status || 'Not Started', skippedCount: 0 });
            }
          });
          setStorageData({ courses: lecturers, cacheVersion: 1 });
        } else if (res?.lecturers?.length === 0) {
          dispatch({ type: 'SET_LECTURERS', lecturers: [] });
        }
      });
    });
  }, [dispatch, state.tierAssignments, state.fillStatus, state.tierPresets]);

  React.useImperativeHandle(ref, () => ({ refresh: () => {
    setStorageData({ courses: [] }).then(() => fetchLecturers(1));
  }}));

  // Init from storage on mount
  useEffect(() => {
    chrome.storage.local.get(null, (items) => {
      const data = items as any;
      if (data.courses && Array.isArray(data.courses)) {
        const fresh = data.courses.map((c: any) => ({
          ...c,
          status: (c.status as LecturerFillStatus) || 'Not Started',
        }));
        dispatch({ type: 'SET_LECTURERS', lecturers: fresh });
        const tiers: Record<string, EvaluationTier> = {};
        const stats: Record<string, { status: LecturerFillStatus; skippedCount: number }> = {};
        fresh.forEach((c: any) => {
          if (c.selectedTier) tiers[c.courseCode] = c.selectedTier;
          stats[c.courseCode] = {
            status: c.status,
            skippedCount: c.lastFillResult?.skipped?.length || 0,
          };
        });
        dispatch({ type: 'RESTORE_FROM_STORAGE', state: { tierAssignments: tiers, fillStatus: stats } });
      }
      if (data.tierPresets && Object.keys(data.tierPresets).length > 0) {
        dispatch({ type: 'SET_PRESETS', presets: data.tierPresets });
      }
      // Load saved theme
      const savedTheme = data.themeMode;
      if (savedTheme) dispatch({ type: 'SET_THEME', mode: savedTheme });
      
      // Load saved auto-submit
      const savedAutoSubmit = data.autoSubmitEnabled;
      if (savedAutoSubmit !== undefined) dispatch({ type: 'SET_AUTO_SUBMIT', enabled: savedAutoSubmit });
      
      // Load active course code
      const activeCourse = data.activeCourseCode;
      if (activeCourse) dispatch({ type: 'SET_ACTIVE_COURSE', courseCode: activeCourse });

      fetchLecturers(1);
    });

    const msgListener = (msg: any) => {
      if (msg.action === 'VIEW_CHANGED') {
        dispatch({ type: 'SET_PORTAL_VIEW', view: msg.view });
        if (msg.view === 'list') {
          // Hard clear cache and reload if user returns to list view
          setStorageData({ courses: [], activeCourseCode: null }).then(() => {
            dispatch({ type: 'SET_ACTIVE_COURSE', courseCode: null });
            fetchLecturers(1);
          });
        } else if (msg.view === 'none') {
          dispatch({ type: 'SET_CONNECTION_ERROR', error: 'wrong_page' });
        } else if (msg.view === 'form') {
          dispatch({ type: 'SET_CONNECTION_ERROR', error: false });
        }
      }
    };
    
    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(msgListener);
      return () => chrome.runtime.onMessage.removeListener(msgListener);
    }
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGoAndFill = async (course: CourseLecturer, rowIndex: number) => {
    setLoadingRow(course.courseCode);
    toast(`Navigating to form for ${course.courseCode}…`, 'info');

    const tier = state.tierAssignments[course.courseCode] || 'Good';
    const preset = state.tierPresets[tier];

    const fillConfig = {
      preferredLabels: preset?.preferredLabels || [tier],
      yesNoPreference: preset?.yesNoPreference || 'Yes',
      commentPresets: preset?.commentPresets || Array(6).fill(''),
      lecturerName: course.lecturerName || '',
      courseCode: course.courseCode || '',
    };

    if (typeof chrome === 'undefined' || !chrome.tabs) { setLoadingRow(null); return; }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) { setLoadingRow(null); return; }
      
      // Save active course so if we refresh or switch views, we know which one is active
      dispatch({ type: 'SET_ACTIVE_COURSE', courseCode: course.courseCode });
      setStorageData({ activeCourseCode: course.courseCode } as any);

      chrome.tabs.sendMessage(
        tab.id,
        { action: 'GO_AND_FILL', payload: { rowIndex, tierConfig: fillConfig, autoSubmitEnabled: state.autoSubmitEnabled } },
        (response) => {
          setLoadingRow(null);

          if (chrome.runtime.lastError) {
            toast('Connection error — please refresh the portal tab.', 'error');
            return;
          }

          if (response?.success && response.result) {
            const r = response.result;
            const skippedItems: SkippedSummaryItem[] = (r.skipped || []).map(
              (s: { questionLabel: string; reason: string }) => ({ questionLabel: s.questionLabel, reason: s.reason })
            );
            const updatedCourses = state.lecturers.map((c) =>
              c.courseCode === course.courseCode
                ? { ...c, status: (r.submitted ? 'Submitted' : (skippedItems.length > 0 ? 'Filled (needs review)' : 'Filled')) as LecturerFillStatus, lastFillResult: { total: r.total, filled: r.filled, skipped: skippedItems } }
                : c
            );
            dispatch({ type: 'SET_FILL_STATUS', courseCode: course.courseCode, status: (r.submitted ? 'Submitted' : (skippedItems.length > 0 ? 'Filled (needs review)' : 'Filled')), skippedCount: skippedItems.length });
            setStorageData({ courses: updatedCourses });
            const msg = `${r.filled}/${r.total} filled${skippedItems.length > 0 ? `, ${skippedItems.length} skipped` : ' — all done!'}`;
            toast(msg, skippedItems.length > 0 ? 'info' : 'success');
            if (skippedItems.length > 0) setSkippedModal(skippedItems);
          } else {
            toast(`Fill failed: ${response?.error || 'Unknown error'}`, 'error');
          }
        }
      );
    });
  };

  const { lecturers, loading, connectionError, fillStatus, tierAssignments } = state;
  const filledCount = Object.values(fillStatus).filter((s) => s.status !== 'Not Started').length;

  // Dark-mode class shorthands
  const borderCls = dark ? 'border-gray-700' : 'border-gray-100';
  const mutedText = dark ? 'text-gray-400' : 'text-gray-500';
  const primaryText = dark ? 'text-gray-100' : 'text-gray-800';
  const skeletonBase = dark ? 'bg-gray-700' : 'bg-gray-200';
  const skeletonLight = dark ? 'bg-gray-600' : 'bg-gray-100';

  // Toast color
  const toastBg = toastMsg?.type === 'success'
    ? dark ? 'bg-green-900/80 border-green-700 text-green-200' : 'bg-green-50 border-green-200 text-green-700'
    : toastMsg?.type === 'error'
    ? dark ? 'bg-red-900/80 border-red-700 text-red-200' : 'bg-red-50 border-red-200 text-red-700'
    : dark ? 'bg-indigo-900/80 border-indigo-700 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-700';

  const toastIcon = toastMsg?.type === 'success' ? 'check_circle' : toastMsg?.type === 'error' ? 'error' : 'info';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Toolbar */}
      <div className={`flex items-center justify-between px-4 py-2 border-b ${borderCls} flex-shrink-0 ${connectionError ? 'opacity-40 pointer-events-none select-none' : ''}`}>
          <div className="flex items-center gap-2">
            <span className={`text-xs ${mutedText}`}>Apply to all:</span>
            <TierDropdown value={batchTier} onChange={setBatchTier} dark={dark} />
            <button
              onClick={() => { dispatch({ type: 'SET_ALL_TIERS', tier: batchTier }); playSound('click'); }}
              className="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 hover:shadow-md active:scale-95 transition-all duration-200 font-medium"
            >
              Apply
            </button>
          </div>
          <span className={`text-xs tabular-nums ${mutedText}`}>
            {filledCount} / {lecturers.length} filled
          </span>
        </div>

        {/* Toast */}
        {toastMsg && (
          <div className={`mx-4 mt-2 px-3 py-2 border text-xs rounded-md flex items-center gap-2 flex-shrink-0 ${toastBg}`}>
            <Icon name={toastIcon} className="text-[14px] flex-shrink-0" />
            <span className="flex-1 min-w-0 truncate">{toastMsg.text}</span>
            <button onClick={() => setToastMsg(null)} className="opacity-60 hover:opacity-100 flex-shrink-0">
              <Icon name="close" className="text-[14px]" />
            </button>
          </div>
        )}

      {/* Main content */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-gray-50 dark:bg-gray-900/50 p-2">
          {connectionError === 'wrong_site' ? (
            <div className="flex flex-col items-center justify-center h-full py-12 px-6 text-center gap-4">
              <div className="relative">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center rotate-12 shadow-inner ${dark ? 'bg-red-900/50 text-red-400' : 'bg-red-100 text-red-600'}`}>
                  <Icon name="public_off" className="text-[32px]" />
                </div>
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-gray-900 shadow-sm animate-bounce">
                  <Icon name="priority_high" className="text-[14px]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <p className={`text-base font-bold ${primaryText}`}>You're not even on the portal!</p>
                <p className={`text-sm ${mutedText} leading-relaxed`}>
                  This extension only works on the GCTU Student Portal.<br/>
                  Are you trying to evaluate a random website?
                </p>
              </div>
              <button
                onClick={() => {
                  chrome.tabs?.query({ active: true, currentWindow: true }, (t) => {
                    if (t[0]?.id) chrome.tabs.update(t[0].id, { url: 'https://gctusip.gctu.edu.gh/#/courses/evaluation' });
                  });
                }}
                className="mt-3 text-xs px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                Take me to GCTU
                <Icon name="arrow_forward" className="text-[14px]" />
              </button>
            </div>
          ) : connectionError === 'wrong_page' ? (
            <div className="flex flex-col items-center justify-center h-full py-12 px-6 text-center gap-4">
              <div className="relative">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center rotate-12 shadow-inner ${dark ? 'bg-indigo-900/50 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                  <Icon name="explore_off" className="text-[32px]" />
                </div>
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-gray-900 shadow-sm animate-bounce">
                  <Icon name="priority_high" className="text-[14px]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <p className={`text-base font-bold ${primaryText}`}>Lost, are we?</p>
                <p className={`text-sm ${mutedText} leading-relaxed`}>
                  I'm a smart evaluation bot, not a mind reader. <br/>
                  Please navigate to the <strong className={dark ? 'text-indigo-400' : 'text-indigo-600'}>Course Evaluation</strong> section first.
                </p>
              </div>
              <button
                onClick={() => {
                  chrome.tabs?.query({ active: true, currentWindow: true }, (t) => {
                    if (t[0]?.id) chrome.tabs.update(t[0].id, { url: 'https://gctusip.gctu.edu.gh/#/courses/evaluation' });
                  });
                }}
                className="mt-3 text-xs px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center gap-1.5 shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                Take me there
                <Icon name="arrow_forward" className="text-[14px]" />
              </button>
            </div>
          ) : connectionError ? (
            <div className="flex flex-col items-center justify-center h-full py-12 px-6 text-center gap-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${dark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <Icon name="wifi_off" className={`text-[28px] ${mutedText}`} />
              </div>
              <p className={`text-sm font-medium ${primaryText}`}>Content script disconnected</p>
              <p className={`text-xs ${mutedText}`}>This happens when the extension is updated. The page needs to be reloaded to re-inject the script.</p>
              <button
                onClick={() => {
                  dispatch({ type: 'SET_LOADING', loading: true });
                  chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
                    const tabId = tabs[0]?.id;
                    if (tabId) {
                      setRetryState({ active: true, count: 1 });
                      chrome.tabs.reload(tabId, { bypassCache: false });
                      
                      const listener = (uTabId: number, info: chrome.tabs.TabChangeInfo) => {
                        if (uTabId === tabId && info.status === 'complete') {
                          chrome.tabs.onUpdated.removeListener(listener);
                          setTimeout(() => fetchLecturers(1), 300);
                        }
                      };
                      chrome.tabs.onUpdated.addListener(listener);
                      
                      // Fallback just in case complete event misses
                      setTimeout(() => {
                        chrome.tabs.onUpdated.removeListener(listener);
                        fetchLecturers(1);
                      }, 5000);
                    }
                  });
                }}
                className="mt-2 text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition inline-flex items-center gap-1 shadow-sm"
              >
                <Icon name="refresh" className="text-[14px]" />
                Reload Page & Try Again
              </button>
            </div>
          ) : loading && lecturers.length === 0 ? (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {retryState?.active && (
                <div className="py-8 text-center flex flex-col items-center justify-center gap-2">
                  <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                  <p className={`text-sm ${mutedText}`}>Reconnecting... ({retryState.count}/5)</p>
                </div>
              )}
              {!retryState?.active && [1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3.5 animate-pulse">
                  <div className="flex-1 space-y-1.5">
                    <div className={`h-3 rounded w-24 ${skeletonBase}`} />
                    <div className={`h-2.5 rounded w-36 ${skeletonLight}`} />
                  </div>
                  <div className={`h-7 rounded-md w-24 ${skeletonBase}`} />
                  <div className={`h-5 rounded-full w-20 ${skeletonLight}`} />
                  <div className={`h-7 rounded-md w-8 ${skeletonBase}`} />
                </div>
              ))}
            </div>
          ) : lecturers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
              <Icon name="school" className={`text-[32px] ${mutedText}`} />
              <p className={`text-sm ${mutedText}`}>No courses found</p>
              <button onClick={() => fetchLecturers(1)} className="text-xs text-indigo-500 hover:underline">Refresh</button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {lecturers.map((course, index) => {
                const fs = fillStatus[course.courseCode] || { status: 'Not Started' as LecturerFillStatus, skippedCount: 0 };
                const tier = tierAssignments[course.courseCode] || 'Good';
                const isLoading = loadingRow === course.courseCode;
                const isDone = fs.status === 'Submitted';

                const rowHoverCls = dark
                  ? 'hover:bg-gray-800/80 border border-transparent hover:border-gray-700 rounded-xl bg-gray-800/40 shadow-sm'
                  : 'hover:bg-white border border-transparent hover:border-gray-200 rounded-xl bg-white shadow-sm';

                return (
                  <div key={course.id || index} className={`flex items-center gap-2.5 px-4 py-3 transition-all duration-200 ${rowHoverCls}`}>
                    {/* Course + Lecturer */}
                    <div className="flex-1 min-w-0 group relative cursor-default">
                      <p className={`text-sm font-semibold truncate leading-snug ${primaryText}`}>{course.courseCode}</p>
                      {course.courseCode !== course.courseTitle && (
                        <p className={`text-[11px] truncate leading-tight mt-0.5 opacity-80 ${mutedText} group-hover:opacity-100 transition-opacity`}>{course.courseTitle}</p>
                      )}
                      <p className={`text-xs truncate leading-snug mt-1 ${mutedText}`}>{course.lecturerName || '—'}</p>
                      
                      {/* Custom Stylish Tooltip */}
                      <div className="absolute left-0 top-full mt-1.5 w-max max-w-[240px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                        <div className={`text-[11px] leading-relaxed p-2.5 rounded-lg shadow-xl border backdrop-blur-sm ${dark ? 'bg-gray-800/95 border-gray-700 text-gray-200' : 'bg-white/95 border-gray-100 text-gray-700'}`}>
                          <strong className="block mb-0.5 text-xs">{course.courseCode}</strong>
                          <span className="opacity-90">{course.courseTitle}</span>
                        </div>
                      </div>
                    </div>

                    {/* Tier selector */}
                    <TierDropdown
                      value={tier}
                      onChange={(t) => {
                        dispatch({ type: 'SET_TIER', courseCode: course.courseCode, tier: t });
                        const updatedCourses = lecturers.map((c) =>
                          c.courseCode === course.courseCode ? { ...c, selectedTier: t } : c
                        );
                        setStorageData({ courses: updatedCourses });
                      }}
                      dark={dark}
                    />

                    {/* Status */}
                    <div className="flex-shrink-0">
                      <StatusPill status={fs.status} skippedCount={fs.skippedCount} dark={dark} />
                    </div>

                    {/* Go button */}
                    <button
                      onClick={() => !isLoading && !isDone && handleGoAndFill(course, course.rowIndex ?? index)}
                      disabled={isLoading || isDone || (state.currentPortalView === 'form' && state.activeCourseCode !== course.courseCode)}
                      title={
                        isDone ? 'Already submitted' : 
                        (state.currentPortalView === 'form' && state.activeCourseCode !== course.courseCode) 
                          ? 'Disabled: You are currently viewing another course form.' 
                          : 'Fill this evaluation'
                      }
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                        isDone || (state.currentPortalView === 'form' && state.activeCourseCode !== course.courseCode)
                          ? dark ? 'bg-gray-800 text-gray-600 cursor-not-allowed' : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                          : isLoading
                          ? 'bg-indigo-900/40 text-indigo-400 cursor-wait'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md active:scale-95 shadow-sm'
                      }`}
                    >
                      {isLoading ? (
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                      ) : (
                        <Icon name="chevron_right" className="text-[20px]" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
      </div>

      {/* Footer */}
      <div className={`flex-shrink-0 px-4 py-2.5 border-t ${borderCls} flex items-center justify-between`}>
        <ConfirmInline
          label="Reset all statuses"
          dark={dark}
          onConfirm={() => {
            dispatch({ type: 'RESET_ALL_STATUSES' });
            const reset = lecturers.map((c) => ({ ...c, status: 'Not Started' as LecturerFillStatus, lastFillResult: undefined }));
            setStorageData({ courses: reset });
          }}
        />
        <span className={`text-xs ${dark ? 'text-gray-600' : 'text-gray-300'}`}>Manual submit required</span>
      </div>

      {/* Skipped modal */}
      {skippedModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl shadow-2xl w-full max-w-[380px] max-h-[420px] flex flex-col ${dark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
            <div className={`flex items-center justify-between px-4 py-3 border-b ${dark ? 'border-gray-700' : 'border-gray-100'}`}>
              <h3 className={`text-sm font-semibold ${dark ? 'text-gray-100' : 'text-gray-800'}`}>Skipped Questions</h3>
              <button onClick={() => setSkippedModal(null)} className={mutedText}>
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-2">
              {skippedModal.map((item, i) => (
                <div key={i} className={`p-2.5 rounded-lg border ${dark ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                  <p className={`text-xs font-medium ${dark ? 'text-gray-200' : 'text-gray-700'}`}>{item.questionLabel}</p>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>{item.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

LecturerListInner.displayName = 'LecturerListInner';

// Wrapper so Header can trigger refresh
const LecturerListWrapper: React.FC<{ refreshRef: React.MutableRefObject<(() => void) | null>; dark: boolean }> = ({ refreshRef, dark }) => {
  const innerRef = useRef<{ refresh: () => void } | null>(null);
  useEffect(() => { refreshRef.current = () => innerRef.current?.refresh(); });
  return <LecturerListInner ref={innerRef} dark={dark} />;
};

// ─── Root App ─────────────────────────────────────────────────────────────────

export const App: React.FC = () => {
  const [state, dispatch] = useReducer(storeReducer, initialState);
  const refreshRef = useRef<(() => void) | null>(null);

  // Track system theme changes
  const [sysDark, setSysDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = state.themeMode === 'system'
    ? (sysDark ? 'dark' : 'light')
    : state.themeMode;

  const dark = resolvedTheme === 'dark';

  const bgCls = dark ? 'bg-gray-900 text-gray-100' : 'bg-white text-gray-800';

  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      <div className={`w-[440px] min-h-[460px] max-h-[600px] flex flex-col font-sans overflow-hidden ${bgCls}`}>
        <Header
          onRefresh={() => refreshRef.current?.()}
          dark={dark}
        />
        {state.view === 'presets' ? (
          <div className="flex-1 overflow-y-auto min-h-0">
            <PresetEditor
              presets={state.tierPresets}
              autoSubmitEnabled={state.autoSubmitEnabled}
              onSave={(updated) => dispatch({ type: 'SET_PRESETS', presets: updated })}
              onToggleAutoSubmit={(enabled) => {
                dispatch({ type: 'SET_AUTO_SUBMIT', enabled });
                setStorageData({ autoSubmitEnabled: enabled } as any);
              }}
              onBack={() => dispatch({ type: 'SET_VIEW', view: 'list' })}
              dark={dark}
            />
          </div>
        ) : (
          <LecturerListWrapper refreshRef={refreshRef} dark={dark} />
        )}
      </div>
    </StoreContext.Provider>
  );
};

export default App;
