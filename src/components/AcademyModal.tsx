import { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, GraduationCap, Sparkles, Swords, X } from 'lucide-react';
import type { SaveData, SubjectId } from '../types/game';
import {
  ACADEMY_EXAMS,
  getActiveSchoolEvent,
  SUBJECTS,
  type AcademyExamDef,
  type LessonQuestion,
} from '../data/academyData';
import { CARD_BY_PASSCODE, type TcgCard } from '../data/tcgCards';
import {
  completeEntranceExam,
  getClassPunctualityStatus,
  getLessonForSubject,
  getNextDueExam,
  getScheduledSlot,
  recordExamResult,
  recordLessonCompletion,
} from '../systems/academicSystem';
import {
  canAttemptDormStandingExam,
  resolveDormStandingExam,
} from '../systems/livingAcademySystem';
import { completeStoryMission } from '../systems/storyMissionSystem';
import { CardInspectModal, PixelCard } from './PixelCard';
import { audio } from '../audio/sfx';

export interface AcademyModalRequest {
  kind: 'entrance_exam' | 'classroom' | 'dorm_desk';
  subjectId?: SubjectId;
  mode?: 'scheduled' | 'makeup' | 'tutor' | 'exam';
  examId?: string;
}

interface AcademyModalProps {
  save: SaveData;
  request: AcademyModalRequest;
  onUpdateSave: (next: SaveData) => void;
  onLaunchPracticalDuel: (opponentId: string, label: string, onWinReward: (prev: SaveData) => SaveData) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function AcademyModal({
  save,
  request,
  onUpdateSave,
  onLaunchPracticalDuel,
  onNotify,
  onClose,
}: AcademyModalProps) {
  const scheduledSlot = getScheduledSlot(save.academic.weekday, save.academic.period);
  const dueExam = getNextDueExam(save.academic);
  const punctuality = getClassPunctualityStatus(save.academic);
  const activeEvent = getActiveSchoolEvent(save.academic.day, save.academic.weekday);

  const initialMode: 'lesson' | 'exam' | 'makeup_list' =
    request.kind === 'entrance_exam' || request.mode === 'exam'
      ? 'exam'
      : request.kind === 'dorm_desk' || request.mode === 'makeup'
        ? 'makeup_list'
        : 'lesson';

  const [viewMode, setViewMode] = useState<'lesson' | 'exam' | 'makeup_list'>(initialMode);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(
    request.subjectId ?? scheduledSlot.subjectId ?? 'duel_theory'
  );
  const [selectedMissedId, setSelectedMissedId] = useState<string | undefined>(undefined);
  const [qIdx, setQIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [writtenDone, setWrittenDone] = useState(false);
  const [lessonCredited, setLessonCredited] = useState(false);
  const [inspectCard, setInspectCard] = useState<TcgCard | null>(null);

  const isDormStandingExam = request.examId === 'dorm_standing';
  const dormStandingCheck = canAttemptDormStandingExam(save);

  const examDef: AcademyExamDef = useMemo(() => {
    if (request.kind === 'entrance_exam') return ACADEMY_EXAMS.entrance;
    if (isDormStandingExam) {
      return {
        ...ACADEMY_EXAMS.promotion,
        id: 'promotion',
        title: `Dorm-Standing Examination (${save.player.dorm.toUpperCase()})`,
        description: dormStandingCheck.warningText,
        opponentId: save.player.dorm === 'obelisk' ? 'zane' : save.player.dorm === 'ra' ? 'chazz' : 'bastion',
        opponentName: save.player.dorm === 'obelisk' ? 'Zane Truesdale' : save.player.dorm === 'ra' ? 'Chazz Princeton' : 'Bastion Misawa',
        hasPracticalDuel: true,
      };
    }
    const key = (request.examId ?? dueExam?.id ?? 'quiz_w1') as AcademyExamDef['id'];
    return ACADEMY_EXAMS[key] ?? ACADEMY_EXAMS.quiz_w1;
  }, [request.kind, request.examId, dueExam?.id, isDormStandingExam, save.player.dorm, dormStandingCheck.warningText]);

  const lesson = useMemo(
    () => getLessonForSubject(selectedSubject, save.academic.day),
    [selectedSubject, save.academic.day]
  );

  const questions: LessonQuestion[] =
    viewMode === 'exam' ? examDef.questions : lesson.questions;

  const activeQuestion = questions[qIdx];
  const finalWrittenPct = Math.round((correctCount / Math.max(1, questions.length)) * 100);

  const getCurrentLessonMode = (): 'scheduled' | 'makeup' | 'tutor' =>
    selectedMissedId
      ? 'makeup'
      : request.mode === 'tutor'
        ? 'tutor'
        : scheduledSlot.subjectId === selectedSubject
          ? 'scheduled'
          : 'tutor';

  const resetLessonFlow = () => {
    setQIdx(0);
    setCorrectCount(0);
    setPickedIndex(null);
    setWrittenDone(false);
    setLessonCredited(false);
  };

  const handleAnswer = (idx: number) => {
    if (pickedIndex !== null || !activeQuestion) return;
    setPickedIndex(idx);
    if (idx === activeQuestion.correctIndex) {
      audio.reward();
      setCorrectCount((c) => c + 1);
    } else {
      audio.cancel();
    }
  };

  const finalizeLessonCredit = (practicalBonus = false) => {
    if (lessonCredited) return;
    const mode = getCurrentLessonMode();
    const res = recordLessonCompletion(
      save,
      selectedSubject,
      finalWrittenPct,
      mode,
      selectedMissedId,
      practicalBonus
    );
    setLessonCredited(true);
    onUpdateSave(res.next);
    audio.reward();
    onNotify(
      `${SUBJECTS[selectedSubject].shortName} Complete (${finalWrittenPct}%) · ${res.punctualityLabel}${
        res.promotedDorm ? ` · Promoted to ${res.promotedDorm.toUpperCase()}!` : ''
      }`
    );
  };

  const handleNextQuestion = () => {
    if (qIdx < questions.length - 1) {
      setQIdx((i) => i + 1);
      setPickedIndex(null);
      return;
    }
    setWrittenDone(true);
    if (viewMode === 'lesson' && !lesson.includesPracticalDuel) {
      finalizeLessonCredit(false);
    }
  };

  const startPracticalLessonDuel = () => {
    const oppId = lesson.duelOpponentId ?? 'crowler';
    const mode = getCurrentLessonMode();
    onClose();
    onLaunchPracticalDuel(oppId, `${lesson.title} — Live Lab Duel`, (prev) => {
      return recordLessonCompletion(
        prev,
        selectedSubject,
        finalWrittenPct,
        mode,
        selectedMissedId,
        true
      ).next;
    });
  };

  const finalizeExam = (practicalWon: boolean) => {
    if (request.kind === 'entrance_exam' || examDef.id === 'entrance') {
      const res = completeEntranceExam(save, finalWrittenPct, practicalWon);
      let nextSave = res.next;
      if (!nextSave.story?.completedMissionIds?.includes('prologue_05')) {
        nextSave = completeStoryMission(nextSave, 'prologue_05').next;
      }
      onUpdateSave(nextSave);
      onNotify(
        `Enrolled in ${res.assignedDorm.toUpperCase()} (${res.combinedScore}%)! Dorms & Classes unlocked!`
      );
      onClose();
      return;
    }
    if (isDormStandingExam) {
      const res = resolveDormStandingExam(save, finalWrittenPct, practicalWon);
      onUpdateSave(res.next);
      onNotify(res.summary);
      onClose();
      return;
    }
    const exId = examDef.id as 'quiz_w1' | 'midterm' | 'final' | 'promotion';
    const res = recordExamResult(save, exId, finalWrittenPct, practicalWon);
    onUpdateSave(res.next);
    onNotify(`${examDef.title} Complete (${res.combinedScore}%)!`);
    onClose();
  };

  const startPracticalDuel = () => {
    const oppId = isDormStandingExam
      ? save.player.dorm === 'obelisk'
        ? 'zane'
        : save.player.dorm === 'ra'
          ? 'sartyr'
          : 'banner'
      : examDef.id === 'entrance'
        ? 'crowler'
        : examDef.id === 'midterm'
          ? 'bastion'
          : examDef.id === 'promotion'
            ? 'zane'
            : 'crowler';
    onClose();
    onLaunchPracticalDuel(oppId, `${examDef.title} — Practical Duel`, (prev) => {
      if (examDef.id === 'entrance') {
        let nextSave = completeEntranceExam(prev, finalWrittenPct, true).next;
        if (!nextSave.story?.completedMissionIds?.includes('prologue_05')) {
          nextSave = completeStoryMission(nextSave, 'prologue_05').next;
        }
        return nextSave;
      }
      if (isDormStandingExam) {
        return resolveDormStandingExam(prev, finalWrittenPct, true).next;
      }
      const exId = examDef.id as 'quiz_w1' | 'midterm' | 'final' | 'promotion';
      return recordExamResult(prev, exId, finalWrittenPct, true).next;
    });
  };

  const unmadeUp = save.academic.missedLessons.filter((m) => !m.madeUp);
  const questionCards = (activeQuestion?.featuredPasscodes ?? [])
    .map((p) => CARD_BY_PASSCODE[p])
    .filter((c): c is TcgCard => Boolean(c));
  const lectureCards = (lesson.featuredPasscodes ?? [])
    .map((p) => CARD_BY_PASSCODE[p])
    .filter((c): c is TcgCard => Boolean(c));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070c17]/80 p-3">
      <div className="gba-frame w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden">
        <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="gba-rivet shrink-0" aria-hidden="true" />
            <GraduationCap className="w-5 h-5 text-[#fff0a8] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8] truncate">
                {viewMode === 'exam'
                  ? examDef.title
                  : viewMode === 'makeup_list'
                    ? 'Dorm Study Desk & Make-Up Lessons'
                    : SUBJECTS[selectedSubject].name}
              </h2>
              <p className="text-[11px] text-sky-100">
                GPA: {save.academic.gpa.toFixed(2)} · Credits: {save.academic.credits} · {save.academic.academicRank}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.cancel();
              onClose();
            }}
            className="gba-btn gba-btn-cream px-2 py-1 text-xs shrink-0"
            aria-label="Close Academy Window"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {request.kind !== 'entrance_exam' && (
          <div className="bg-[#ebe4cb] border-b-2 border-[#96a4bd] px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  setViewMode('lesson');
                  resetLessonFlow();
                }}
                className={`gba-btn px-2.5 py-1 font-pixel text-[10px] whitespace-nowrap ${
                  viewMode === 'lesson' ? 'gba-btn-steel font-bold' : 'gba-btn-cream'
                }`}
              >
                LECTURE &amp; LABS
              </button>
              <button
                onClick={() => {
                  setViewMode('makeup_list');
                  resetLessonFlow();
                }}
                className={`gba-btn px-2.5 py-1 font-pixel text-[10px] whitespace-nowrap ${
                  viewMode === 'makeup_list' ? 'gba-btn-emerald font-bold' : 'gba-btn-cream'
                }`}
              >
                MAKE-UP QUEUE ({unmadeUp.length})
              </button>
              <button
                onClick={() => {
                  setViewMode('exam');
                  resetLessonFlow();
                }}
                className={`gba-btn px-2.5 py-1 font-pixel text-[10px] whitespace-nowrap ${
                  viewMode === 'exam' ? 'gba-btn-gold font-bold' : 'gba-btn-cream'
                }`}
              >
                EXAM PODIUM
              </button>
            </div>
            {viewMode === 'lesson' && (
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#1b3b66]">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{punctuality.label}</span>
              </div>
            )}
          </div>
        )}

        {activeEvent && (
          <div className="bg-[#1b3b66] text-white px-4 py-1.5 border-b border-[#0f172a] flex items-center justify-between gap-2 text-[11px] shrink-0">
            <span className="flex items-center gap-1.5 font-bold text-[#fef08a]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {activeEvent.title}
            </span>
            <span className="text-sky-100 truncate">{activeEvent.dpMultiplierNote}</span>
          </div>
        )}

        <div className="overflow-y-auto flex-1 space-y-3 p-4 bg-[#f6f2e2]">
          {isDormStandingExam && viewMode === 'exam' && (
            <div className="border-2 border-[#b45309] bg-[#fef3c7] px-3 py-2 text-xs text-[#78350f] font-semibold">
              {dormStandingCheck.warningText}
            </div>
          )}
          {viewMode === 'makeup_list' ? (
            <div className="space-y-2.5">
              {unmadeUp.length === 0 ? (
                <div className="gba-inset bg-[#e6f4ea] border-[#15803d] p-3 text-xs text-[#14532d] flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803d]" />
                  <span>Zero missed classes! Pick any subject below for bonus tutoring credits:</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {unmadeUp.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedSubject(m.subjectId);
                        setSelectedMissedId(m.id);
                        setViewMode('lesson');
                        resetLessonFlow();
                      }}
                      className="gba-btn gba-btn-cream w-full text-left p-2.5 bg-[#fef7dd] border-[#a67a12] flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#142342]">
                          Make-Up: {SUBJECTS[m.subjectId].name}
                        </div>
                        <div className="text-[11px] text-[#4b5a75]">
                          Missed on Day {m.day} ({m.weekday} · {m.period})
                        </div>
                      </div>
                      <span className="font-pixel text-[9px] px-2 py-0.5 bg-[#15803d] text-white border border-[#142342]">
                        CATCH UP
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {(Object.keys(SUBJECTS) as SubjectId[]).map((sid) => (
                  <button
                    key={sid}
                    onClick={() => {
                      setSelectedSubject(sid);
                      setSelectedMissedId(undefined);
                      setViewMode('lesson');
                      resetLessonFlow();
                    }}
                    className="gba-btn gba-btn-cream text-left p-2.5 bg-[#efe9d4] hover:bg-[#e5dec2]"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1b3b66]">
                      <BookOpen className="w-3.5 h-3.5 text-[#26568f]" />
                      <span>{SUBJECTS[sid].shortName}</span>
                    </div>
                    <div className="text-[10px] text-[#4b5a75] mt-0.5">
                      {SUBJECTS[sid].instructorName}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : !writtenDone && activeQuestion ? (
            <div className="space-y-3">
              {viewMode === 'lesson' && qIdx === 0 && (
                <div className="gba-inset bg-[#e6eef9] border-[#26568f] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-pixel text-[11px] text-[#1b3b66]">{lesson.title}</div>
                    {lesson.isGuestLecture && lesson.guestSpeaker && (
                      <span className="font-pixel text-[8px] px-2 py-0.5 bg-[#7c3aed] text-white border border-[#142342]">
                        GUEST: {lesson.guestSpeaker}
                      </span>
                    )}
                  </div>
                  {lesson.lectureNotes.map((line, i) => (
                    <p key={i} className="text-xs text-[#142342] leading-relaxed">
                      • {line}
                    </p>
                  ))}
                  {lectureCards.length > 0 && questionCards.length === 0 && (
                    <div className="pt-1 border-t border-[#96a4bd]">
                      <div className="text-[10px] font-bold text-[#26568f] mb-1.5">
                        REFERENCE CARDS (Click to inspect full text)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {lectureCards.map((c) => (
                          <PixelCard
                            key={c.passcode}
                            card={c}
                            size="sm"
                            onClick={() => setInspectCard(c)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="gba-inset bg-[#efe9d4] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] text-[#4b5a75] font-pixel">
                  <span>
                    {activeQuestion.questionKind === 'card_id'
                      ? 'CARD ID CHALLENGE'
                      : activeQuestion.questionKind === 'effect_chain'
                        ? 'CHAIN TIMING EXAM'
                        : activeQuestion.questionKind === 'strategy'
                          ? 'DUEL STRATEGY'
                          : 'QUESTION'}{' '}
                    {qIdx + 1} / {questions.length}
                  </span>
                  <span className="text-[#1b3b66]">SCORE: {correctCount}</span>
                </div>

                {questionCards.length > 0 && (
                  <div className="bg-[#142342]/10 border border-[#96a4bd] p-2 flex flex-wrap items-center gap-2.5">
                    {questionCards.map((c) => (
                      <div key={c.passcode} className="flex flex-col items-center gap-0.5">
                        <PixelCard
                          card={c}
                          size="sm"
                          onClick={() => setInspectCard(c)}
                        />
                        <span className="text-[9px] font-bold text-[#1b3b66] max-w-[78px] truncate">
                          {c.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-sm font-bold text-[#142342] leading-snug">
                  {activeQuestion.prompt}
                </p>

                <div className="space-y-1.5">
                  {activeQuestion.choices.map((choiceText, idx) => {
                    const isPicked = pickedIndex === idx;
                    const isCorrect = idx === activeQuestion.correctIndex;
                    let cls = 'gba-btn-cream bg-[#f6f2e2] hover:bg-[#e7effa] text-[#142342]';
                    if (pickedIndex !== null) {
                      if (isCorrect) cls = 'bg-[#dcfce7] border-[#15803d] text-[#14532d] font-bold';
                      else if (isPicked) cls = 'bg-[#fee2e2] border-[#b91c1c] text-[#7f1d1d]';
                      else cls = 'bg-[#e6e0cb] text-[#64748b] opacity-75';
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        disabled={pickedIndex !== null}
                        className={`gba-btn w-full text-left p-2.5 text-xs ${cls}`}
                      >
                        {choiceText}
                      </button>
                    );
                  })}
                </div>

                {pickedIndex !== null && (
                  <div className="gba-inset bg-[#e6eef9] border-[#26568f] p-2.5 text-xs text-[#142342] flex items-center justify-between gap-2">
                    <span>{activeQuestion.explanation}</span>
                    <button
                      onClick={handleNextQuestion}
                      className="gba-btn gba-btn-gold px-3 py-1 font-pixel text-[10px] font-bold shrink-0"
                    >
                      {qIdx < questions.length - 1 ? 'NEXT ▶' : 'FINISH'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="gba-tech-stage p-5 space-y-3 text-center text-white">
              <Award className="w-9 h-9 text-[#fff0a8] mx-auto" />
              <div className="font-pixel text-sm text-[#fff0a8]">
                {viewMode === 'exam'
                  ? 'WRITTEN SECTION COMPLETE!'
                  : lesson.includesPracticalDuel && !lessonCredited
                    ? 'THEORY CHECK COMPLETE — PRACTICAL MAT READY!'
                    : 'CLASS CREDIT EARNED!'}
              </div>
              <p className="text-xs text-sky-100">
                Written Score: <strong className="text-[#fff0a8]">{finalWrittenPct}%</strong> ({correctCount}/{questions.length} correct)
              </p>

              {viewMode === 'exam' && examDef.hasPracticalDuel ? (
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    onClick={startPracticalDuel}
                    className="gba-btn gba-btn-red px-4 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" />
                    <span>PRACTICAL DUEL ({examDef.opponentName})</span>
                  </button>
                  <button
                    onClick={() => finalizeExam(false)}
                    className="gba-btn gba-btn-cream px-3 py-2 font-pixel text-[10px]"
                  >
                    SUBMIT WRITTEN ONLY
                  </button>
                </div>
              ) : viewMode === 'exam' ? (
                <button
                  onClick={() => finalizeExam(true)}
                  className="gba-btn gba-btn-emerald px-4 py-2 font-pixel text-[10px]"
                >
                  RECORD EXAM GRADE &amp; CLAIM REWARD
                </button>
              ) : lesson.includesPracticalDuel && !lessonCredited ? (
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    onClick={startPracticalLessonDuel}
                    className="gba-btn gba-btn-red px-4 py-2 font-pixel text-[10px] flex items-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" />
                    <span>LIVE LAB DUEL (+BONUS CREDIT &amp; 120 DP)</span>
                  </button>
                  <button
                    onClick={() => {
                      finalizeLessonCredit(false);
                      onClose();
                    }}
                    className="gba-btn gba-btn-cream px-3 py-2 font-pixel text-[10px]"
                  >
                    RECORD THEORY CREDIT ONLY
                  </button>
                </div>
              ) : (
                <button
                  onClick={onClose}
                  className="gba-btn gba-btn-emerald px-4 py-2 font-pixel text-[10px]"
                >
                  RETURN TO CAMPUS
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {inspectCard && (
        <CardInspectModal
          card={inspectCard}
          save={save}
          onClose={() => setInspectCard(null)}
        />
      )}
    </div>
  );
}
