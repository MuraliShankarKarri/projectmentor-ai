import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Save, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { DifficultyTier, StudentProfile } from '../types/project';

interface StudentProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const DURATIONS = ['1–2 months', '3–4 months', '5–6 months', '6–8 months'];
const DIFFICULTIES: DifficultyTier[] = ['Beginner', 'Intermediate', 'Advanced'];

function TagInput({
  id,
  label,
  tags,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  tags: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onChange([...tags, cleaned]);
    }
    setDraft('');
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
        />
        <button
          type="button"
          onClick={addTag}
          className="pm-btn-secondary inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-2.5 py-1 text-xs font-medium text-[#1B1E4A]"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(tags.filter((t) => t !== tag))}
                aria-label={`Remove ${tag}`}
                className="text-[#686979] hover:text-[#D21319]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentProfileModal({ isOpen, onClose }: StudentProfileModalProps) {
  const { user, studentProfile, saveProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(() => studentProfile?.name || user?.displayName || '');
  const [degree, setDegree] = useState(() => studentProfile?.degree || 'B.Tech / B.E.');
  const [branch, setBranch] = useState(
    () => studentProfile?.branch || 'Computer Science & Engineering'
  );
  const [skills, setSkills] = useState<string[]>(() => studentProfile?.skills || []);
  const [interests, setInterests] = useState<string[]>(() => studentProfile?.interests || []);
  const [preferredTechnologies, setPreferredTechnologies] = useState<string[]>(
    () => studentProfile?.preferredTechnologies || []
  );
  const [experienceLevel, setExperienceLevel] = useState(
    () => studentProfile?.experienceLevel || 'Intermediate'
  );
  const [availableDuration, setAvailableDuration] = useState(
    () => studentProfile?.availableDuration || '3–4 months'
  );
  const [preferredDifficulty, setPreferredDifficulty] = useState<DifficultyTier>(
    () => studentProfile?.preferredDifficulty || 'Intermediate'
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (degree.trim().length < 2 || branch.trim().length < 2) {
      setError('Please specify both your degree and academic branch.');
      return;
    }

    setSaving(true);
    try {
      const payload: StudentProfile = {
        name: name.trim(),
        degree: degree.trim(),
        branch: branch.trim(),
        skills,
        interests,
        preferredTechnologies,
        experienceLevel,
        availableDuration,
        preferredDifficulty,
        updatedAt: new Date().toISOString(),
      };
      await saveProfile(payload);
      showToast('success', 'Academic profile saved', 'You can now sync it into the Idea Generator.');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save profile.';
      setError(msg);
      showToast('error', 'Profile update failed', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1E4A]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E5E3DA] bg-[#FFFFFF] p-6 shadow-sm">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile modal"
          className="absolute top-4 right-4 rounded-md p-2 text-[#686979] hover:bg-[#EFEEE8] hover:text-[#1B1E4A]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 border-b border-[#E5E3DA] pb-4">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D21319]">
            Academic Settings
          </span>
          <h2 id="profile-modal-title" className="font-display mt-1 text-lg font-bold text-[#1B1E4A]">
            Student Academic Profile
          </h2>
          <p className="mt-1 text-xs text-[#686979]">
            Stored in Firestore (<code className="font-mono">users/{user?.uid?.slice(0, 8)}...</code>)
            for personalized blueprints &amp; AI Mentor context.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[#D21319]/40 bg-[#D21319]/5 p-3 text-xs text-[#D21319]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prof-name" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Nair"
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="prof-degree" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Degree
              </label>
              <input
                id="prof-degree"
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="B.Tech / B.S. / M.Sc."
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="prof-branch" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Branch / Major
              </label>
              <input
                id="prof-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Computer Science"
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
              />
            </div>
          </div>

          <TagInput
            id="prof-skills"
            label="Technical Skills"
            tags={skills}
            placeholder="e.g. Python, React, SQL (press Enter)"
            onChange={setSkills}
          />

          <TagInput
            id="prof-interests"
            label="Academic & Research Interests"
            tags={interests}
            placeholder="e.g. Medical Imaging, Edge AI, FinTech (press Enter)"
            onChange={setInterests}
          />

          <TagInput
            id="prof-tech"
            label="Preferred Frameworks & Libraries"
            tags={preferredTechnologies}
            placeholder="e.g. PyTorch, FastAPI, Next.js, Docker (press Enter)"
            onChange={setPreferredTechnologies}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prof-exp" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Experience Level
              </label>
              <select
                id="prof-exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] focus:border-[#1B1E4A] focus:bg-white"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-dur" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Available Duration
              </label>
              <select
                id="prof-dur"
                value={availableDuration}
                onChange={(e) => setAvailableDuration(e.target.value)}
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] focus:border-[#1B1E4A] focus:bg-white"
              >
                {DURATIONS.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-diff" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Preferred Difficulty
              </label>
              <select
                id="prof-diff"
                value={preferredDifficulty}
                onChange={(e) => setPreferredDifficulty(e.target.value as DifficultyTier)}
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-2 text-sm text-[#1B1E4A] focus:border-[#1B1E4A] focus:bg-white"
              >
                {DIFFICULTIES.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E5E3DA] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="pm-btn-secondary px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pm-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
