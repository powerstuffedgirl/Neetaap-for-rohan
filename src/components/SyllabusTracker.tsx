import { useMemo, useState } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import type { AppState, Subject, SyllabusChapter } from '../types/neet';
import { calculateChapterMastery, calculateSubjectReadiness } from '../utils/gamification';

interface SyllabusTrackerProps {
  state: AppState;
  onIncrementChapter: (
    chapterId: string,
    field: 'lecturesDone' | 'ncertReads' | 'notesRevisions' | 'mcqsSolved',
    delta: number
  ) => void;
  onAddChapter: (chapter: Omit<SyllabusChapter, 'id' | 'lastStudied'>) => void;
}

const SUBJECTS: Subject[] = ['Biology', 'Chemistry', 'Physics'];

export function SyllabusTracker({
  state,
  onIncrementChapter,
  onAddChapter,
}: SyllabusTrackerProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | Subject>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newSubject, setNewSubject] = useState<Subject>('Biology');
  const [newUnit, setNewUnit] = useState('');
  const [newName, setNewName] = useState('');
  const [newWeightage, setNewWeightage] = useState<SyllabusChapter['weightage']>('High');
  const [newLecturesTotal, setNewLecturesTotal] = useState('4');
  const [newMcqTarget, setNewMcqTarget] = useState('60');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.chapters.filter((ch) => {
      if (subjectFilter !== 'All' && ch.subject !== subjectFilter) return false;
      if (q && !ch.name.toLowerCase().includes(q) && !ch.unit.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.chapters, subjectFilter, searchQuery]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Enter a chapter title.');
      return;
    }
    const lecTotal = Number(newLecturesTotal);
    const mcqTarget = Number(newMcqTarget);
    if (Number.isNaN(lecTotal) || lecTotal < 1 || lecTotal > 40) {
      setFormError('Total lectures must be between 1 and 40.');
      return;
    }
    if (Number.isNaN(mcqTarget) || mcqTarget < 10 || mcqTarget > 500) {
      setFormError('Target MCQs must be between 10 and 500.');
      return;
    }
    setFormError(null);
    onAddChapter({
      subject: newSubject,
      unit: newUnit.trim() || `${newSubject} Core`,
      name: newName.trim(),
      weightage: newWeightage,
      lecturesDone: 0,
      lecturesTotal: Math.round(lecTotal),
      ncertReads: 0,
      notesRevisions: 0,
      mcqsSolved: 0,
      mcqTarget: Math.round(mcqTarget),
    });
    setNewName('');
    setNewUnit('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-[#111113] pb-5 sm:flex-row sm:items-end dark:border-zinc-700">
        <div>
          <span className="ed-label">Syllabus Matrix &amp; Revision Tracker</span>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#111113] uppercase sm:text-4xl dark:text-[#F8F7F4]">
            NCERT, Notes &amp; Lectures
          </h1>
          <p className="mt-1.5 text-xs text-[#45454C] dark:text-zinc-400">
            Track lectures watched, NCERT reading passes, short-notes revisions, and chapter PYQs
            with instant XP on every increment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((s) => !s)}
          className="ed-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showAddForm ? 'Close Form' : 'Add Chapter'}
        </button>
      </div>

      {/* Subject Readiness Big-Stat Row */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {SUBJECTS.map((subj) => {
          const readiness = calculateSubjectReadiness(state.chapters, subj);
          const count = state.chapters.filter((c) => c.subject === subj).length;
          return (
            <div key={subj} className="ed-card p-6">
              <div className="ed-label">{subj}</div>
              <div className="ed-big-stat mt-3 text-5xl text-[#111113] dark:text-[#F8F7F4]">
                {readiness}%
              </div>
              <div className="ed-track mt-4 h-2 w-full overflow-hidden">
                <div
                  className="h-full bg-[#111113] dark:bg-[#FF551F]"
                  style={{ width: `${readiness}%` }}
                />
              </div>
              <div className="mt-2 font-mono text-[11px] uppercase text-[#5C5C63] dark:text-zinc-400">
                {count} Tracked Chapters
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Chapter Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="ed-card p-7">
          <h2 className="ed-label">Add NEET Syllabus Chapter</h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-6">
            <div className="sm:col-span-1">
              <label htmlFor="ch-subject" className="ed-label block">
                Subject
              </label>
              <select
                id="ch-subject"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value as Subject)}
                className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-[#F8F7F4] px-3 py-2 font-mono text-xs dark:border-zinc-600 dark:bg-[#18181B]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ch-name" className="ed-label block">
                Chapter Name
              </label>
              <input
                id="ch-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Rotational Motion"
                className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="ch-unit" className="ed-label block">
                Unit
              </label>
              <input
                id="ch-unit"
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="Mechanics"
                className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="ch-lectures" className="ed-label block">
                Lectures
              </label>
              <input
                id="ch-lectures"
                type="number"
                min={1}
                max={40}
                value={newLecturesTotal}
                onChange={(e) => setNewLecturesTotal(e.target.value)}
                className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs font-bold tabular-nums focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="ch-mcqs" className="ed-label block">
                MCQ Goal
              </label>
              <input
                id="ch-mcqs"
                type="number"
                min={10}
                max={500}
                value={newMcqTarget}
                onChange={(e) => setNewMcqTarget(e.target.value)}
                className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs font-bold tabular-nums focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="ed-label">Weightage:</span>
              {(['High', 'Core', 'Medium'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setNewWeightage(w)}
                  className={`border-[1.5px] px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                    newWeightage === w
                      ? 'border-[#FF3E00] bg-[#FF3E00] text-[#F8F7F4]'
                      : 'border-[#111113]/30 text-[#5C5C63] dark:border-zinc-700 dark:text-zinc-400'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="ed-btn px-3.5 py-2 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="ed-btn-primary px-4 py-2 text-xs">
                Save Chapter
              </button>
            </div>
          </div>

          {formError && (
            <p role="alert" className="mt-2 font-mono text-xs font-bold text-[#FF3E00]">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Filter & Search Toolbar + Chapter Matrix */}
      <section className="ed-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b-[1.5px] border-[#111113] px-6 py-4 sm:flex-row sm:items-center dark:border-zinc-700">
          <div
            role="group"
            aria-label="Filter syllabus chapters by subject"
            className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
          >
            {(['All', ...SUBJECTS] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                  subjectFilter === subj
                    ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                    : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#5C5C63]"
              aria-hidden="true"
            />
            <label htmlFor="chapter-search" className="sr-only">
              Search chapters or units
            </label>
            <input
              id="chapter-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapter or unit..."
              className="w-full border-[1.5px] border-[#111113] bg-transparent py-1.5 pr-3 pl-9 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
            />
          </div>
        </div>

        {filteredChapters.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <BookOpen className="mx-auto h-6 w-6 text-[#5C5C63]" aria-hidden="true" />
            <p className="mt-2 font-mono text-xs font-bold uppercase">
              No chapters match your filter
            </p>
            <p className="mt-1 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
              Clear your search or add a new NEET chapter above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#111113]/25 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#5C5C63] dark:border-zinc-700 dark:text-zinc-400">
                <tr>
                  <th className="px-6 py-3.5">Chapter</th>
                  <th className="px-4 py-3.5 text-right">Lectures</th>
                  <th className="px-4 py-3.5 text-right">NCERT Reads</th>
                  <th className="px-4 py-3.5 text-right">Notes Rev.</th>
                  <th className="px-4 py-3.5 text-right">MCQs</th>
                  <th className="px-6 py-3.5 text-right">Mastery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111113]/15 dark:divide-zinc-800">
                {filteredChapters.map((ch) => {
                  const mastery = calculateChapterMastery(ch);
                  return (
                    <tr
                      key={ch.id}
                      className="transition-colors hover:bg-[#111113]/[0.03] dark:hover:bg-zinc-900"
                    >
                      <td className="px-6 py-4">
                        <div className="font-mono text-sm font-bold text-[#111113] dark:text-[#F8F7F4]">
                          {ch.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                          {ch.subject} · {ch.unit} · {ch.weightage} Weightage · {ch.lastStudied}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono font-bold tabular-nums">
                            {ch.lecturesDone}/{ch.lecturesTotal}
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrementChapter(ch.id, 'lecturesDone', 1)}
                            aria-label={`Log completed lecture for ${ch.name}`}
                            className="ed-btn px-2 py-0.5 text-[11px]"
                          >
                            +1
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono font-bold tabular-nums">
                            {ch.ncertReads}x
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrementChapter(ch.id, 'ncertReads', 1)}
                            aria-label={`Log NCERT read pass for ${ch.name}`}
                            className="ed-btn px-2 py-0.5 text-[11px]"
                          >
                            +1
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono font-bold tabular-nums">
                            {ch.notesRevisions}x
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrementChapter(ch.id, 'notesRevisions', 1)}
                            aria-label={`Log notes revision for ${ch.name}`}
                            className="ed-btn px-2 py-0.5 text-[11px]"
                          >
                            +1
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono font-bold tabular-nums">
                            {ch.mcqsSolved}/{ch.mcqTarget}
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrementChapter(ch.id, 'mcqsSolved', 10)}
                            aria-label={`Add 10 solved MCQs for ${ch.name}`}
                            className="ed-btn px-2 py-0.5 text-[11px]"
                          >
                            +10
                          </button>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <div className="ed-track h-2 w-16 overflow-hidden">
                            <div
                              className={`h-full ${
                                mastery >= 85
                                  ? 'bg-[#FF3E00]'
                                  : 'bg-[#111113] dark:bg-[#F8F7F4]'
                              }`}
                              style={{ width: `${mastery}%` }}
                            />
                          </div>
                          <span className="w-9 font-mono font-bold tabular-nums">
                            {mastery}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
