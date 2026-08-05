import { StorageData, TierPreset, DEFAULT_STORAGE } from './types';

export const DEFAULT_TIER_PRESETS: Record<string, TierPreset> = {
  Excellent: {
    tier: 'Excellent',
    preferredLabels: ['Excellent', 'Good', 'Average'],
    yesNoPreference: 'Yes',
    commentPresets: [
      'Lecturer was highly punctual, organized, and delivered well-structured lectures throughout.',
      'Clear learning objectives and practical real-world examples enhanced subject understanding.',
      'None. The learning environment was thoroughly interactive and engaging.',
      'None.',
      'Face-to-face teaching preferred due to direct engagement and immediate feedback.',
      'Maintain the current high standard of teaching, timely feedback, and student engagement.',
    ],
  },
  Good: {
    tier: 'Good',
    preferredLabels: ['Good', 'Excellent', 'Average'],
    yesNoPreference: 'Yes',
    commentPresets: [
      'Lecturer demonstrated strong subject knowledge and clear communication.',
      'Effective course materials and helpful consultations outside regular class sessions.',
      'Slight delays in assignment feedback occasionally occurred.',
      'Occasional minor audio/connectivity issues during online sessions.',
      'Face-to-face mode preferred for better interaction.',
      'Provide more timely feedback on quizzes and mid-semester assessments.',
    ],
  },
  Average: {
    tier: 'Average',
    preferredLabels: ['Average', 'Good', 'Fair'],
    yesNoPreference: 'Yes',
    commentPresets: [
      'Satisfactory coverage of course outline and basic concepts.',
      'Recommended textbooks and reading materials were relevant.',
      'Lectures sometimes felt rushed near the end of the semester.',
      'Limited practical or field applications provided during class.',
      'Face-to-face mode preferred.',
      'Pace the lecture content evenly across the semester and offer more interactive sessions.',
    ],
  },
  Fair: {
    tier: 'Fair',
    preferredLabels: ['Fair', 'Average', 'Poor'],
    yesNoPreference: 'No',
    commentPresets: [
      'Basic topics were covered, though explanation of complex areas needed more depth.',
      'Course outline was shared early in the semester.',
      'Lack of timely consultation hours and feedback on assignments.',
      'Difficulty accessing recommended digital learning resources.',
      'Face-to-face mode preferred.',
      'Improve class management, consultation availability, and prompt grading feedback.',
    ],
  },
  Poor: {
    tier: 'Poor',
    preferredLabels: ['Poor', 'Fair', 'Average'],
    yesNoPreference: 'No',
    commentPresets: [
      'Minimal engagement and inconsistent lecture attendance.',
      'Course outline was provided late.',
      'Irregular feedback and delayed assignment results.',
      'Unorganized learning environment and inadequate presentation of practicals.',
      'Face-to-face mode preferred.',
      'Ensure regular lecture attendance, structured delivery, and responsive student support.',
    ],
  },
};



export const getStorageData = async (): Promise<StorageData> => {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      resolve(DEFAULT_STORAGE);
      return;
    }
    chrome.storage.local.get(null, (items) => {
      let data = items as StorageData;
      // Invalidate old courses cache if version is mismatched (forces re-parsing from list page to get rowFullText)
      if (data.cacheVersion !== 1) {
        data.courses = [];
      }
      resolve({
        ...DEFAULT_STORAGE,
        ...data,
        tierPresets: {
          ...DEFAULT_TIER_PRESETS,
          ...(data.tierPresets || {}),
        },
      } as StorageData);
    });
  });
};

export const setStorageData = async (data: Partial<StorageData>): Promise<void> => {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      resolve();
      return;
    }
    chrome.storage.local.set(data, () => {
      resolve();
    });
  });
};
