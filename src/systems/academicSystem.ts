/**
 * Academic Progression, Continuous Day/Night Clock, Calendar & Seasons,
 * Weather Engine, Dorm Bed Sleep/Rest, and Dynamic Campus NPC Schedules.
 */

import {
  ACADEMY_EXAMS,
  getActiveSchoolEvent,
  PERIOD_META,
  SCHOOL_PERIOD_ORDER,
  SCHOOL_WEEKDAYS,
  SUBJECT_LESSONS,
  SUBJECTS,
  type TimetableSlot,
  WEEKLY_TIMETABLE,
} from '../data/academyData';
import type {
  AcademicState,
  CampusMessage,
  Direction,
  DormId,
  MapId,
  SaveData,
  SchoolPeriod,
  SchoolWeekday,
  SeasonId,
  SubjectId,
  TimeOfDay,
  WeatherId,
} from '../types/game';
import {
  adjustFacultyApproval,
  adjustSchoolReputation,
  assignPlayerDormAndBedroom,
  ensureLivingAcademy,
  getPlayerDormBedroom,
} from './livingAcademySystem';

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export function getSeasonForMonth(month: number): SeasonId {
  if (month >= 3 && month <= 5) return 'Spring';
  if (month >= 6 && month <= 8) return 'Summer';
  if (month >= 9 && month <= 11) return 'Autumn';
  return 'Winter';
}

export function getMonthName(month: number): string {
  return MONTH_NAMES[((month - 1) % 12 + 12) % 12];
}

export function formatSeasonDate(ac: AcademicState): string {
  const month = getMonthName(ac.month ?? 4);
  const dom = ac.dayOfMonth ?? 1;
  const season = ac.season ?? getSeasonForMonth(ac.month ?? 4);
  return `${ac.weekday} · ${month} ${dom} (${season})`;
}

export function minuteToTimeOfDay(minuteOfDay: number): TimeOfDay {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  if (m >= 300 && m < 450) return 'early_morning'; // 05:00 - 07:29
  if (m >= 450 && m < 660) return 'morning';       // 07:30 - 10:59
  if (m >= 660 && m < 840) return 'midday';        // 11:00 - 13:59
  if (m >= 840 && m < 1020) return 'afternoon';    // 14:00 - 16:59
  if (m >= 1020 && m < 1125) return 'sunset';      // 17:00 - 18:44
  if (m >= 1125 && m < 1260) return 'evening';     // 18:45 - 20:59
  return 'night';                                   // 21:00 - 04:59
}

export function timeOfDayToMinute(tod: TimeOfDay): number {
  switch (tod) {
    case 'early_morning': return 375; // 06:15 AM
    case 'morning': return 525;       // 08:45 AM
    case 'midday': return 735;        // 12:15 PM
    case 'afternoon': return 900;     // 03:00 PM
    case 'sunset': return 1050;       // 05:30 PM
    case 'evening': return 1170;      // 07:30 PM
    case 'night': return 1320;        // 10:00 PM
  }
}

export function minuteToPeriod(minuteOfDay: number): SchoolPeriod {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  if (m < 555) return 'Morning';       // 00:00 - 09:14
  if (m < 705) return 'Class 1';       // 09:15 - 11:44
  if (m < 810) return 'Lunch';         // 11:45 - 13:29
  if (m < 960) return 'Class 2';       // 13:30 - 15:59
  if (m < 1125) return 'Free';         // 16:00 - 18:44
  return 'Evening';                    // 18:45 - 23:59
}

export function formatGameClock(minuteOfDay = 495): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
}

export function formatTimePhaseLabel(tod: TimeOfDay): string {
  switch (tod) {
    case 'early_morning': return 'Early Morning';
    case 'morning': return 'Morning';
    case 'midday': return 'Midday';
    case 'afternoon': return 'Afternoon';
    case 'sunset': return 'Sunset';
    case 'evening': return 'Evening';
    case 'night': return 'Night';
  }
}

export function formatWeatherLabel(w: WeatherId = 'breeze'): string {
  switch (w) {
    case 'clear': return 'Clear Sky';
    case 'cloudy': return 'Cloudy';
    case 'breeze': return 'Island Breeze';
    case 'overcast': return 'Overcast';
    case 'rain': return 'Rainy';
    case 'heavy_rain': return 'Heavy Rain';
    case 'fog': return 'Coastal Fog';
    case 'wind': return 'Gusty Wind';
    case 'storm': return 'Thunderstorm';
  }
}

export function isRainyWeather(w?: WeatherId): boolean {
  return w === 'rain' || w === 'heavy_rain' || w === 'storm';
}

export function rollWeatherForSeason(season: SeasonId, seed: number): WeatherId {
  const tables: Record<SeasonId, WeatherId[]> = {
    Spring: ['clear', 'breeze', 'breeze', 'cloudy', 'rain', 'fog', 'wind', 'clear'],
    Summer: ['clear', 'clear', 'breeze', 'cloudy', 'heavy_rain', 'storm', 'breeze', 'clear'],
    Autumn: ['breeze', 'cloudy', 'wind', 'overcast', 'rain', 'fog', 'clear', 'wind'],
    Winter: ['clear', 'cloudy', 'overcast', 'fog', 'wind', 'rain', 'storm', 'cloudy'],
  };
  const list = tables[season];
  return list[Math.abs(seed) % list.length];
}

export interface WeatherForecastDay {
  dayOffset: number;
  dayNumber: number;
  weather: WeatherId;
  label: string;
  advisory: string;
}

export function getWeatherForecast(
  day: number,
  season: SeasonId = 'Spring',
  month = 4,
  currentWeather?: WeatherId
): WeatherForecastDay[] {
  const out: WeatherForecastDay[] = [];
  for (let i = 0; i < 5; i++) {
    const targetDay = day + i;
    const weather =
      i === 0 && currentWeather
        ? currentWeather
        : rollWeatherForSeason(season, targetDay * 17 + month * 31);
    const advisory =
      weather === 'fog' || weather === 'heavy_rain' || weather === 'storm'
        ? 'Harbor skiff sails to Misty Spirit Isle; rivals shelter inside Main Lobby.'
        : weather === 'rain'
          ? 'Rivals gather indoors out of the rain; wet puddles across plaza.'
          : weather === 'clear'
            ? 'Peak Solid Vision visibility & brisk campus foot traffic.'
            : 'Moderate coastal breeze across Duel Academy Island.';
    out.push({
      dayOffset: i,
      dayNumber: targetDay,
      weather,
      label: formatWeatherLabel(weather),
      advisory,
    });
  }
  return out;
}

export function getScheduledSlot(
  weekday: SchoolWeekday,
  period: SchoolPeriod
): TimetableSlot {
  if (weekday === 'Sun') {
    return {
      weekday,
      period,
      subjectId: null,
      title: 'Sunday Free Campus Day',
      location: 'Islandwide / Dorms / Card Shop',
      instructorName: 'No Scheduled Classes',
      description:
        'Sunday has no required lectures. Catch up on missed notes at your Dorm Study Desk, duel friends, or visit the Card Shop & Boutique.',
    };
  }

  const subjectId = WEEKLY_TIMETABLE[weekday]?.[period] ?? null;
  if (subjectId) {
    const sub = SUBJECTS[subjectId];
    return {
      weekday,
      period,
      subjectId,
      title: sub.name,
      location: sub.roomLabel,
      instructorName: sub.instructorName,
      description: sub.summary,
    };
  }

  const meta = PERIOD_META[period] ?? PERIOD_META.Morning;
  return {
    weekday,
    period,
    subjectId: null,
    title: meta.label,
    location:
      period === 'Lunch'
        ? 'Central Plaza & Cafeteria'
        : period === 'Evening'
          ? 'Student Dormitory'
          : 'Main Academy & Plaza',
    instructorName: 'Free Schedule',
    description:
      period === 'Lunch'
        ? 'Midday break! Chat with classmates in the Cafeteria, explore island zones, or shop in town.'
        : period === 'Evening'
          ? 'Evening hours — visit your Dormitory, inspect Campus quests, or rest in your Dorm Bed whenever you want.'
          : period === 'Free'
            ? 'After-school hours! Practice in the Arena, explore Forest Lake or Volcano Ridge, or review missed lessons.'
            : 'Morning arrival window before Class 1 begins.',
  };
}

export function getNextDueExam(academic: AcademicState) {
  if (!academic.enrolled) return ACADEMY_EXAMS.entrance;
  const order: Array<'quiz_w1' | 'midterm' | 'final' | 'promotion'> = [
    'quiz_w1',
    'midterm',
    'final',
    'promotion',
  ];
  for (const id of order) {
    if (academic.completedExamIds.includes(id)) continue;
    const def = ACADEMY_EXAMS[id];
    if (academic.day >= def.minDay && academic.credits >= def.minCredits) {
      return def;
    }
  }
  return null;
}

export function isExamAnnounced(academic: AcademicState): boolean {
  return Boolean(academic.enrolled && getNextDueExam(academic) !== null);
}

export function periodToTimeOfDay(period: SchoolPeriod): TimeOfDay {
  switch (period) {
    case 'Morning':
    case 'Class 1':
      return 'morning';
    case 'Lunch':
      return 'midday';
    case 'Class 2':
      return 'afternoon';
    case 'Free':
      return 'sunset';
    case 'Evening':
      return 'evening';
  }
}

export function computeGpaAndRank(academic: AcademicState): {
  gpa: number;
  rank: string;
} {
  if (!academic.enrolled) {
    return { gpa: 0, rank: 'Entrance Applicant' };
  }
  const scores: number[] = [];
  for (const rec of Object.values(academic.subjectRecords)) {
    if (rec.classesAttended > 0 || rec.madeUpLessons > 0) {
      scores.push(rec.score);
    }
  }
  for (const sc of Object.values(academic.examScores)) {
    scores.push(sc);
  }
  if (scores.length === 0) {
    return { gpa: 3.0, rank: 'Enrolled Freshman' };
  }
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const gpa = Math.round(Math.min(4.0, Math.max(1.5, (avg / 100) * 4.0)) * 100) / 100;
  let rank = 'Academy Student';
  if (gpa >= 3.75 && academic.credits >= 8) rank = "Chancellor's Honor Roll";
  else if (gpa >= 3.4) rank = 'Dean’s Honors List';
  else if (gpa >= 2.8) rank = 'Good Academic Standing';
  else rank = 'Developing Duelist';
  return { gpa, rank };
}

export function getGradeLetter(score: number): string {
  if (score >= 95) return 'A+';
  if (score >= 88) return 'A';
  if (score >= 80) return 'B+';
  if (score >= 72) return 'B';
  if (score >= 62) return 'C';
  return 'C-';
}

function appendUniqueMessage(
  messages: CampusMessage[],
  msg: CampusMessage
): CampusMessage[] {
  if (messages.some((m) => m.id === msg.id)) return messages;
  return [msg, ...messages];
}

function advanceCalendarDay(ac: AcademicState): AcademicState {
  const nextDay = ac.day + 1;
  const wIdx = SCHOOL_WEEKDAYS.indexOf(ac.weekday);
  const nextWeekday = SCHOOL_WEEKDAYS[(wIdx + 1) % SCHOOL_WEEKDAYS.length];
  let dom = (ac.dayOfMonth ?? 1) + 1;
  let month = ac.month ?? 4;
  if (dom > 30) {
    dom = 1;
    month = month >= 12 ? 1 : month + 1;
  }
  const season = getSeasonForMonth(month);
  const weather = rollWeatherForSeason(season, nextDay * 17 + month * 31);
  return {
    ...ac,
    day: nextDay,
    weekday: nextWeekday,
    dayOfMonth: dom,
    month,
    season,
    weather,
    termWeek: Math.floor((nextDay - 1) / 7) + 1,
  };
}

function logMissedPeriodIfNeeded(ac: AcademicState): string {
  const slot = getScheduledSlot(ac.weekday, ac.period);
  const sessionKey = `${ac.day}_${ac.period}`;
  if (!ac.enrolled || !slot.subjectId || ac.completedSessionKeys.includes(sessionKey)) {
    return '';
  }
  const subId = slot.subjectId;
  const alreadyLogged = ac.missedLessons.some(
    (m) => m.day === ac.day && m.period === ac.period
  );
  if (alreadyLogged) return '';
  ac.missedCount += 1;
  ac.missedLessons.unshift({
    id: `miss_${ac.day}_${ac.period}`,
    day: ac.day,
    weekday: ac.weekday,
    period: ac.period,
    subjectId: subId,
    madeUp: false,
  });
  if (ac.missedLessons.length > 20) ac.missedLessons.length = 20;
  const prevRec = ac.subjectRecords[subId];
  ac.subjectRecords[subId] = {
    ...prevRec,
    missedLessons: prevRec.missedLessons + 1,
  };
  return `Missed ${SUBJECTS[subId].shortName} notes saved to Dorm Study Desk.`;
}

/**
 * Smoothly advance continuous in-game time (e.g., during overworld exploration).
 * Never locks or forces sleep!
 */
export function advanceClockMinutes(
  save: SaveData,
  deltaMinutes: number
): { next: SaveData; dayChanged: boolean; note?: string } {
  const prevMin = save.academic.minuteOfDay ?? 495;
  const rawSum = prevMin + deltaMinutes;
  const dayChanged = rawSum >= 1440;
  const nextMin = ((rawSum % 1440) + 1440) % 1440;

  let nextAc: AcademicState = {
    ...save.academic,
    subjectRecords: { ...save.academic.subjectRecords },
    missedLessons: [...save.academic.missedLessons],
    messages: [...save.academic.messages],
    minuteOfDay: nextMin,
  };

  let note = '';
  const prevPeriod = save.academic.period;
  const nextPeriod = minuteToPeriod(nextMin);

  if (prevPeriod !== nextPeriod) {
    note = logMissedPeriodIfNeeded(nextAc);
    nextAc.period = nextPeriod;
  }

  if (dayChanged) {
    nextAc = advanceCalendarDay(nextAc);
  }

  const nextTod = minuteToTimeOfDay(nextMin);
  const nextWeather = nextAc.weather ?? save.settings.weather ?? 'breeze';

  return {
    next: {
      ...save,
      academic: nextAc,
      settings: {
        ...save.settings,
        timeOfDay: nextTod,
        weather: nextWeather,
      },
    },
    dayChanged,
    note: note || undefined,
  };
}

/**
 * Voluntary Dorm Bed Sleep & Rest system (never forced!).
 * Supports sleeping to Morning (07:30), Afternoon (13:30), Evening (19:00),
 * Night (22:00), or a Short Rest (+2 hours).
 */
export function sleepToTargetTime(
  save: SaveData,
  target: 'morning' | 'afternoon' | 'evening' | 'night' | 'short_rest'
): { next: SaveData; sleptLabel: string; summary: string } {
  const curMin = save.academic.minuteOfDay ?? 495;
  let targetMin = curMin;
  let sleptLabel = 'Short Rest (+2 Hours)';

  if (target === 'short_rest') {
    targetMin = curMin + 120;
  } else if (target === 'morning') {
    targetMin = 450; // 07:30 AM
    sleptLabel = 'Slept until Morning';
  } else if (target === 'afternoon') {
    targetMin = 810; // 01:30 PM
    sleptLabel = 'Rested until Afternoon';
  } else if (target === 'evening') {
    targetMin = 1140; // 07:00 PM
    sleptLabel = 'Rested until Evening';
  } else if (target === 'night') {
    targetMin = 1320; // 10:00 PM
    sleptLabel = 'Rested until Night';
  }

  let nextAc: AcademicState = {
    ...save.academic,
    subjectRecords: { ...save.academic.subjectRecords },
    missedLessons: [...save.academic.missedLessons],
    messages: [...save.academic.messages],
  };

  let dayAdvanced = false;
  if (target === 'short_rest') {
    if (targetMin >= 1440) {
      targetMin = targetMin % 1440;
      dayAdvanced = true;
    }
  } else if (targetMin <= curMin) {
    dayAdvanced = true;
  }

  const missedNote = logMissedPeriodIfNeeded(nextAc);
  if (dayAdvanced) {
    nextAc = advanceCalendarDay(nextAc);
  } else if (target === 'morning' && curMin >= 450) {
    nextAc = advanceCalendarDay(nextAc);
    dayAdvanced = true;
  }

  nextAc.minuteOfDay = targetMin;
  nextAc.period = minuteToPeriod(targetMin);
  if (!nextAc.weather) {
    nextAc.weather = rollWeatherForSeason(nextAc.season ?? 'Spring', nextAc.day * 13);
  }

  const nextTod = minuteToTimeOfDay(targetMin);
  const next: SaveData = {
    ...save,
    academic: nextAc,
    settings: {
      ...save.settings,
      timeOfDay: nextTod,
      weather: nextAc.weather,
    },
  };

  const summary = `${sleptLabel} · ${nextAc.weekday} ${getMonthName(nextAc.month ?? 4)} ${
    nextAc.dayOfMonth ?? 1
  } · ${formatGameClock(targetMin)} · ${formatWeatherLabel(nextAc.weather)}${
    missedNote ? ` · ${missedNote}` : ''
  }`;

  return { next, sleptLabel, summary };
}

export function completeEntranceExam(
  save: SaveData,
  writtenPct: number,
  practicalWon: boolean
): { next: SaveData; assignedDorm: DormId; combinedScore: number } {
  // Weighted 40% Written Exam + 60% Practical Evaluation (max 100)
  const combined = Math.round(writtenPct * 0.4 + (practicalWon ? 60 : 22));
  let assignedDorm: Exclude<DormId, 'unassigned'> = 'slifer';
  if (combined >= 85 && practicalWon) assignedDorm = 'obelisk';
  else if (combined >= 65) assignedDorm = 'ra';

  const idNum = 1000 + ((save.player.name.length * 137 + combined * 13) % 8999);
  const studentIdCode = `DA-GX-${idNum}`;

  const baseForBedroom = assignPlayerDormAndBedroom(
    { ...save, player: { ...save.player, dorm: assignedDorm } },
    assignedDorm
  );
  const bedroom = getPlayerDormBedroom(baseForBedroom);

  const nextAcademic: AcademicState = {
    ...save.academic,
    enrolled: true,
    studentIdCode,
    examScore: combined,
    practicalPassed: practicalWon,
    credits: Math.max(1, save.academic.credits + 1),
    completedExamIds: Array.from(new Set([...save.academic.completedExamIds, 'entrance'])),
    examScores: { ...save.academic.examScores, entrance: combined },
    academicAchievements: Array.from(
      new Set([...save.academic.academicAchievements, 'Official Duel Academy Enrollee'])
    ),
    messages: appendUniqueMessage(save.academic.messages, {
      id: 'msg_acceptance_official',
      day: save.academic.day,
      from: 'Chancellor Sheppard',
      title: 'Official Duel Academy Acceptance',
      body: `Congratulations, ${save.player.name}! You scored ${combined}% on Entrance Evaluation (40% Written + 60% Practical) and have been assigned to ${
        assignedDorm === 'obelisk'
          ? 'Obelisk Blue'
          : assignedDorm === 'ra'
            ? 'Ra Yellow'
            : 'Slifer Red'
      } Dormitory. Your personal quarters are ${bedroom.label} (${bedroom.roomNumber}). Student ID ${studentIdCode}, Weekly Timetable, Curfew Regulations (10:00 PM), and Campus Ranks are now active!`,
      read: false,
      kind: 'announcement',
    }),
  };

  const { gpa, rank } = computeGpaAndRank(nextAcademic);
  nextAcademic.gpa = gpa;
  nextAcademic.academicRank = rank;

  const prevStory = save.story ?? {
    chapter: 1,
    stage: 1,
    objectiveText: 'Report to Dr. Crowler and pass your Entrance Exam.',
    completedChapters: [],
    epilogueCleared: false,
    newGamePlusCount: 0,
    completedSideQuests: [],
    discoveredSecrets: [],
    wonTournaments: [],
  };

  const nextStory =
    prevStory.chapter <= 1
      ? {
          ...prevStory,
          chapter: 2,
          stage: 1,
          completedChapters: Array.from(new Set([...prevStory.completedChapters, 1])),
          objectiveText:
            'Explore Slifer, Ra & Obelisk Districts and challenge campus rivals Bastion & Chazz.',
        }
      : prevStory;

  const fromDominoExam = save.position.mapId === 'domino_exam_hall';
  const nextVisited =
    fromDominoExam && !save.visitedMaps.includes('academy_harbor')
      ? [...save.visitedMaps, 'academy_harbor' as MapId]
      : save.visitedMaps;

  let next: SaveData = {
    ...baseForBedroom,
    position: fromDominoExam
      ? { mapId: 'academy_harbor', x: 15, y: 15, facing: 'up' }
      : save.position,
    visitedMaps: nextVisited,
    storyChapter: Math.max(save.storyChapter, nextStory.chapter),
    story: nextStory,
    player: {
      ...baseForBedroom.player,
      dorm: assignedDorm,
      dp: save.player.dp + (practicalWon ? 400 : 250),
      reputation: save.player.reputation + (practicalWon ? 8 : 4),
    },
    cardCollection: {
      ...save.cardCollection,
      '63035430': Math.max(1, save.cardCollection['63035430'] ?? 0),
    },
    flags: {
      ...baseForBedroom.flags,
      checked_in_crowler: true,
      entrance_exam_passed: true,
      enrollment_ceremony_done: true,
      ...(fromDominoExam ? { ferry_arrived_island: true, domino_exam_completed: true } : {}),
    },
    professorImpressions: {
      ...save.professorImpressions,
      crowler: Math.min(100, (save.professorImpressions.crowler ?? 40) + (practicalWon ? 16 : 6)),
      sheppard: Math.min(100, (save.professorImpressions.sheppard ?? 55) + 12),
    },
    academic: nextAcademic,
  };

  const la = ensureLivingAcademy(next);
  next = {
    ...next,
    livingAcademy: {
      ...la,
      ranking: {
        ...la.ranking,
        rankPoints: Math.max(la.ranking.rankPoints, assignedDorm === 'obelisk' ? 220 : assignedDorm === 'ra' ? 150 : 100),
        tierId: assignedDorm === 'obelisk' ? 'academy_regular' : 'dorm_novice',
      },
    },
  };
  next = adjustFacultyApproval(next, 'crowler', practicalWon ? 14 : 5, 'Entrance Examination Result');
  next = adjustFacultyApproval(next, 'sheppard', 10, 'Official Academy Enrollment');
  next = adjustSchoolReputation(next, practicalWon ? 12 : 6, `Assigned to ${assignedDorm.toUpperCase()} Dormitory`);

  return { next, assignedDorm, combinedScore: combined };
}

export function advanceSchoolPeriod(
  save: SaveData,
  steps = 1
): { next: SaveData; note: string } {
  let nextAc: AcademicState = {
    ...save.academic,
    subjectRecords: { ...save.academic.subjectRecords },
    missedLessons: [...save.academic.missedLessons],
    messages: [...save.academic.messages],
  };

  let missedNote = '';
  for (let i = 0; i < steps; i++) {
    const logged = logMissedPeriodIfNeeded(nextAc);
    if (logged) missedNote = logged;

    const pIdx = SCHOOL_PERIOD_ORDER.indexOf(nextAc.period);
    if (pIdx < SCHOOL_PERIOD_ORDER.length - 1) {
      nextAc.period = SCHOOL_PERIOD_ORDER[pIdx + 1];
    } else {
      nextAc.period = 'Morning';
      nextAc = advanceCalendarDay(nextAc);
    }
  }

  const periodMinutes: Record<SchoolPeriod, number> = {
    Morning: 495,
    'Class 1': 585,
    Lunch: 735,
    'Class 2': 825,
    Free: 975,
    Evening: 1140,
  };
  nextAc.minuteOfDay = periodMinutes[nextAc.period];

  const dueExam = getNextDueExam(nextAc);
  if (dueExam) {
    nextAc.messages = appendUniqueMessage(nextAc.messages, {
      id: `msg_exam_${dueExam.id}`,
      day: nextAc.day,
      from: 'Examination Committee',
      title: `Exam Scheduled: ${dueExam.title}`,
      body: `${dueExam.description} Speak with Dr. Crowler or check the Lecture Hall podium when ready!`,
      read: false,
      kind: 'exam',
    });
  }

  const nextSlot = getScheduledSlot(nextAc.weekday, nextAc.period);
  const nextTimeOfDay = minuteToTimeOfDay(nextAc.minuteOfDay);

  const next: SaveData = {
    ...save,
    academic: nextAc,
    settings: {
      ...save.settings,
      timeOfDay: nextTimeOfDay,
      weather: nextAc.weather ?? save.settings.weather,
    },
  };

  return {
    next,
    note: `${nextAc.weekday} · ${formatGameClock(nextAc.minuteOfDay)} (${nextSlot.title})${
      missedNote ? ` — ${missedNote}` : ''
    }`,
  };
}

export type ClassPunctualityStatus = 'on_time' | 'late' | 'early' | 'free_study';

export function getClassPunctualityStatus(academic: AcademicState): {
  status: ClassPunctualityStatus;
  label: string;
  bonusDp: number;
} {
  const slot = getScheduledSlot(academic.weekday, academic.period);
  if (!slot.subjectId) {
    return { status: 'free_study', label: 'Independent Study / Tutor', bonusDp: 0 };
  }
  const min = academic.minuteOfDay ?? 585;
  if (academic.period === 'Class 1') {
    if (min <= 615) {
      return { status: 'on_time', label: 'On Time (Punctuality Bonus +35 DP)', bonusDp: 35 };
    }
    return { status: 'late', label: 'Arrived Late (-0 Credit, Full Lesson)', bonusDp: 0 };
  }
  if (academic.period === 'Class 2') {
    if (min <= 870) {
      return { status: 'on_time', label: 'On Time (Punctuality Bonus +35 DP)', bonusDp: 35 };
    }
    return { status: 'late', label: 'Arrived Late (-0 Credit, Full Lesson)', bonusDp: 0 };
  }
  return { status: 'early', label: 'Early Prep', bonusDp: 20 };
}

export function getLessonForSubject(
  subjectId: SubjectId,
  day: number,
  lessonIndexOverride?: number
) {
  const list = SUBJECT_LESSONS[subjectId];
  const idx =
    lessonIndexOverride !== undefined
      ? lessonIndexOverride % list.length
      : (Math.max(1, day) - 1) % list.length;
  return list[idx];
}

export function recordLessonCompletion(
  save: SaveData,
  subjectId: SubjectId,
  scorePct: number,
  mode: 'scheduled' | 'makeup' | 'tutor',
  missedEntryId?: string,
  practicalBonus = false
): { next: SaveData; cardReward?: string; promotedDorm?: DormId; punctualityLabel: string } {
  const sub = SUBJECTS[subjectId];
  const ac = save.academic;
  const sessionKey = `${ac.day}_${ac.period}`;
  const prevRec = ac.subjectRecords[subjectId];

  const punctuality = mode === 'scheduled'
    ? getClassPunctualityStatus(ac)
    : { status: 'free_study' as const, label: mode === 'makeup' ? 'Make-Up Desk' : 'Tutor Review', bonusDp: 0 };

  const activeEvent = getActiveSchoolEvent(ac.day, ac.weekday);
  const eventStudyBonus = activeEvent?.id === 'midterm_study_rally' ? 40 : activeEvent?.id === 'welcome_assembly' ? 20 : 0;

  const newAttended = mode === 'scheduled' ? prevRec.classesAttended + 1 : prevRec.classesAttended;
  const newMadeUp = mode === 'makeup' ? prevRec.madeUpLessons + 1 : prevRec.madeUpLessons;
  const weightCount = Math.max(1, prevRec.classesAttended + prevRec.madeUpLessons + 1);
  const avgScore = Math.round(
    (prevRec.score * (weightCount - 1) + scorePct) / weightCount
  );

  const updatedMissed = ac.missedLessons.map((m) =>
    missedEntryId && m.id === missedEntryId
      ? { ...m, madeUp: true }
      : !missedEntryId && mode === 'makeup' && m.subjectId === subjectId && !m.madeUp
        ? { ...m, madeUp: true }
        : m
  );

  const nextAc: AcademicState = {
    ...ac,
    attendance: mode === 'scheduled' ? ac.attendance + 1 : ac.attendance,
    onTimeClasses:
      mode === 'scheduled' && punctuality.status === 'on_time'
        ? (ac.onTimeClasses ?? 0) + 1
        : ac.onTimeClasses ?? 0,
    lateClasses:
      mode === 'scheduled' && punctuality.status === 'late'
        ? (ac.lateClasses ?? 0) + 1
        : ac.lateClasses ?? 0,
    credits: ac.credits + 1 + (practicalBonus ? 1 : 0),
    completedSessionKeys:
      mode === 'scheduled'
        ? Array.from(new Set([...ac.completedSessionKeys, sessionKey]))
        : ac.completedSessionKeys,
    subjectRecords: {
      ...ac.subjectRecords,
      [subjectId]: {
        ...prevRec,
        score: avgScore,
        classesAttended: newAttended,
        assignmentsDone: prevRec.assignmentsDone + 1,
        madeUpLessons: newMadeUp,
      },
    },
    missedLessons: updatedMissed,
    assignmentsCompleted: Array.from(
      new Set([...ac.assignmentsCompleted, `${subjectId}_${ac.day}_${ac.period}`])
    ),
  };

  if (nextAc.credits >= 3 && !nextAc.academicAchievements.includes('Honor Scholar')) {
    nextAc.academicAchievements = [...nextAc.academicAchievements, 'Honor Scholar'];
  }
  if (scorePct === 100 && !nextAc.academicAchievements.includes('Perfect Recitation')) {
    nextAc.academicAchievements = [...nextAc.academicAchievements, 'Perfect Recitation'];
  }
  if ((nextAc.onTimeClasses ?? 0) >= 3 && !nextAc.academicAchievements.includes('Model Punctuality')) {
    nextAc.academicAchievements = [...nextAc.academicAchievements, 'Model Punctuality'];
  }
  if (practicalBonus && !nextAc.academicAchievements.includes('Practical Lab Ace')) {
    nextAc.academicAchievements = [...nextAc.academicAchievements, 'Practical Lab Ace'];
  }

  const { gpa, rank } = computeGpaAndRank(nextAc);
  nextAc.gpa = gpa;
  nextAc.academicRank = rank;

  let nextDorm = save.player.dorm;
  let promotedDorm: DormId | undefined;
  if (ac.enrolled && gpa >= 3.3 && nextAc.credits >= 6 && nextDorm === 'slifer') {
    nextDorm = 'ra';
    promotedDorm = 'ra';
    nextAc.promotionUnlocked = true;
    nextAc.messages = appendUniqueMessage(nextAc.messages, {
      id: 'msg_promo_ra',
      day: ac.day,
      from: 'Chancellor Sheppard',
      title: 'Dorm Promotion: Ra Yellow!',
      body: `Through strong class attendance and GPA (${gpa.toFixed(2)}), you have earned promotion to Ra Yellow Dormitory!`,
      read: false,
      kind: 'dorm',
    });
  } else if (ac.enrolled && gpa >= 3.65 && nextAc.credits >= 10 && nextDorm === 'ra') {
    nextDorm = 'obelisk';
    promotedDorm = 'obelisk';
    nextAc.promotionUnlocked = true;
    nextAc.messages = appendUniqueMessage(nextAc.messages, {
      id: 'msg_promo_obelisk',
      day: ac.day,
      from: 'Chancellor Sheppard',
      title: 'Dorm Promotion: Obelisk Blue!',
      body: `Outstanding academic record! With a ${gpa.toFixed(2)} GPA and ${nextAc.credits} credits, you are promoted to Obelisk Blue!`,
      read: false,
      kind: 'dorm',
    });
  }

  const dpReward =
    (mode === 'scheduled' ? 150 : 100) +
    punctuality.bonusDp +
    eventStudyBonus +
    (practicalBonus ? 120 : 0);
  const grantCard = prevRec.classesAttended === 0 && prevRec.madeUpLessons === 0 ? sub.rewardCardPasscode : undefined;

  const dormKey: 'slifer' | 'ra' | 'obelisk' =
    nextDorm === 'obelisk' ? 'obelisk' : nextDorm === 'ra' ? 'ra' : 'slifer';
  const dormGain = (scorePct >= 80 ? 12 : 8) + (practicalBonus ? 10 : 0) + (activeEvent?.id === 'inter_dorm_cup' ? 12 : 0);
  const prevDormState = save.dormState;
  const nextDormState = prevDormState
    ? {
        ...prevDormState,
        dormPoints: {
          ...prevDormState.dormPoints,
          [dormKey]: (prevDormState.dormPoints[dormKey] ?? 0) + dormGain,
        },
      }
    : undefined;

  let next: SaveData = {
    ...save,
    player: {
      ...save.player,
      dorm: nextDorm,
      dp: save.player.dp + dpReward,
      reputation: save.player.reputation + (practicalBonus ? 3 : 1),
    },
    ...(nextDormState ? { dormState: nextDormState } : {}),
    cardCollection: grantCard
      ? {
          ...save.cardCollection,
          [grantCard]: Math.max(1, save.cardCollection[grantCard] ?? 0),
        }
      : save.cardCollection,
    professorImpressions: {
      ...save.professorImpressions,
      [sub.instructorId]: Math.min(
        100,
        (save.professorImpressions[sub.instructorId] ?? 50) +
          (scorePct >= 80 ? 8 : 4) +
          (punctuality.status === 'on_time' ? 2 : 0)
      ),
    },
    academic: nextAc,
  };

  if (promotedDorm && promotedDorm !== 'unassigned') {
    next = assignPlayerDormAndBedroom(next, promotedDorm);
  }
  next = adjustFacultyApproval(
    next,
    (sub.instructorId as 'crowler' | 'banner' | 'fontaine' | 'sartyr' | 'sheppard') ?? 'crowler',
    scorePct >= 80 ? 4 : 2,
    `Attended ${sub.shortName}`
  );
  if (practicalBonus) {
    next = adjustSchoolReputation(next, 2, `Practical lab ace in ${sub.shortName}`);
  }

  return { next, cardReward: grantCard, promotedDorm, punctualityLabel: punctuality.label };
}

export function recordExamResult(
  save: SaveData,
  examId: 'quiz_w1' | 'midterm' | 'final' | 'promotion',
  writtenPct: number,
  practicalWon: boolean
): { next: SaveData; combinedScore: number; rewardCard?: string } {
  const def = ACADEMY_EXAMS[examId];
  const combined = def.hasPracticalDuel
    ? Math.round(writtenPct * 0.55 + (practicalWon ? 45 : 20))
    : writtenPct;

  const nextAc: AcademicState = {
    ...save.academic,
    credits: save.academic.credits + 2,
    completedExamIds: Array.from(new Set([...save.academic.completedExamIds, examId])),
    examScores: { ...save.academic.examScores, [examId]: combined },
    yearLevel: examId === 'promotion' && combined >= 75 ? save.academic.yearLevel + 1 : save.academic.yearLevel,
  };
  if (examId === 'promotion' && combined >= 75) {
    nextAc.academicAchievements = Array.from(
      new Set([...nextAc.academicAchievements, 'Year-End Advancement Honors'])
    );
  }
  const { gpa, rank } = computeGpaAndRank(nextAc);
  nextAc.gpa = gpa;
  nextAc.academicRank = rank;

  const next: SaveData = {
    ...save,
    player: {
      ...save.player,
      dp: save.player.dp + def.rewardDp,
      reputation: save.player.reputation + (practicalWon || combined >= 75 ? 6 : 2),
    },
    cardCollection: {
      ...save.cardCollection,
      [def.rewardCardPasscode]: Math.max(1, save.cardCollection[def.rewardCardPasscode] ?? 0),
    },
    professorImpressions: {
      ...save.professorImpressions,
      [def.proctorId]: Math.min(100, (save.professorImpressions[def.proctorId] ?? 50) + 12),
    },
    academic: nextAc,
  };

  return { next, combinedScore: combined, rewardCard: def.rewardCardPasscode };
}

/**
 * Dynamic overworld positioning for Faculty & Students based on weekday,
 * continuous time of day, active classes, and rain/storm weather shelters.
 */
export function getScheduledNpcPlacement(
  npcId: string,
  academic: AcademicState,
  defaultMapId: MapId,
  defaultX: number,
  defaultY: number,
  defaultFacing: Direction,
  weather?: WeatherId
): { mapId: MapId; x: number; y: number; facing: Direction; roleNote?: string } {
  const w = weather ?? academic.weather ?? 'breeze';
  const raining = isRainyWeather(w);
  const tod = minuteToTimeOfDay(academic.minuteOfDay ?? 495);
  const isWeekend = academic.weekday === 'Sat' || academic.weekday === 'Sun';
  const activeEvent = academic.enrolled ? getActiveSchoolEvent(academic.day, academic.weekday) : null;

  // Rain shelter override even before enrollment for harbor/plaza regulars
  if (raining && !academic.enrolled) {
    if (npcId === 'jaden') return { mapId: 'academy_lobby', x: 10, y: 11, facing: 'right', roleNote: 'Sheltering from rain' };
    if (npcId === 'chazz') return { mapId: 'academy_lobby', x: 12, y: 11, facing: 'left', roleNote: 'Stranded by rain' };
    if (npcId === 'syrus') return { mapId: 'academy_cafeteria', x: 6, y: 9, facing: 'down', roleNote: 'Dry inside Cafeteria' };
    if (npcId === 'bastion') return { mapId: 'academy_library', x: 7, y: 8, facing: 'up', roleNote: 'Reading in Library' };
    if (npcId === 'chumley') return { mapId: 'academy_cafeteria', x: 11, y: 8, facing: 'left', roleNote: 'Snack break' };
  }

  if (!academic.enrolled) {
    return { mapId: defaultMapId, x: defaultX, y: defaultY, facing: defaultFacing };
  }

  const slot = getScheduledSlot(academic.weekday, academic.period);
  const activeSub = slot.subjectId ? SUBJECTS[slot.subjectId] : null;
  const examBuzz = isExamAnnounced(academic);

  // Active instructor teaches in Classroom 301 during scheduled Weekday/Saturday class
  if (activeSub && activeSub.instructorId === npcId) {
    return {
      mapId: 'academy_classroom',
      x: 11,
      y: 4,
      facing: 'down',
      roleNote: `Teaching ${activeSub.shortName}`,
    };
  }

  // Nighttime / Late Evening dorm & personal quarters schedules
  if (tod === 'night' || tod === 'evening') {
    if (npcId === 'jaden') return { mapId: 'slifer_room_jaden', x: 8, y: 7, facing: 'down', roleNote: 'Room 104 Evening' };
    if (npcId === 'syrus') return { mapId: 'slifer_room_jaden', x: 11, y: 7, facing: 'left', roleNote: 'Room 104 Deck Tuning' };
    if (npcId === 'chumley') return { mapId: 'slifer_room_chumley', x: 6, y: 8, facing: 'up', roleNote: 'Room 105 Evening Snacks' };
    if (npcId === 'slifer_sparring_1') return { mapId: 'slifer_dorm_interior', x: 16, y: 12, facing: 'left', roleNote: 'Slifer Common Room (102)' };
    if (npcId === 'slifer_hall_mate') return { mapId: 'slifer_bathhouse', x: 6, y: 8, facing: 'down', roleNote: 'Slifer Bathhouse (103)' };
    if (npcId === 'bastion') return { mapId: 'ra_room_bastion', x: 8, y: 7, facing: 'up', roleNote: 'Ra 201 Formula Study' };
    if (npcId === 'ra_tactics_duelist') return { mapId: 'ra_dorm_interior', x: 15, y: 8, facing: 'left', roleNote: 'Ra Tactics Review (101)' };
    if (npcId === 'ra_f2_analyst') return { mapId: 'ra_room_honors', x: 7, y: 7, facing: 'down', roleNote: 'Ra Honors Suite (302)' };
    if (npcId === 'class_study_mate') return { mapId: 'academy_deck_lab', x: 8, y: 7, facing: 'right', roleNote: 'Room 306 Duel Disk Lab' };
    if (npcId === 'alexis') return { mapId: 'obelisk_room_alexis', x: 6, y: 8, facing: 'down', roleNote: 'Girls Suite 401 Evening' };
    if (npcId === 'mindy') return { mapId: 'obelisk_room_mindy', x: 6, y: 8, facing: 'left', roleNote: 'Girls Suite 302 Evening' };
    if (npcId === 'jasmine') return { mapId: 'obelisk_room_jasmine', x: 6, y: 8, facing: 'down', roleNote: 'Girls Suite 301 Evening' };
    if (npcId === 'obelisk_girls_f2_host') return { mapId: 'obelisk_girls_salon', x: 5, y: 7, facing: 'down', roleNote: 'Girls Courtyard Lounge (103)' };
    if (npcId === 'chazz') return { mapId: 'obelisk_room_chazz', x: 8, y: 7, facing: 'down', roleNote: 'Boys Suite 301 Evening' };
    if (npcId === 'zane') return { mapId: 'obelisk_room_zane', x: 8, y: 7, facing: 'down', roleNote: 'Boys Penthouse 501' };
    if (npcId === 'obelisk_honor_duelist') return { mapId: 'obelisk_boys_lounge', x: 8, y: 6, facing: 'down', roleNote: 'Boys Rec Lounge (103)' };
    if (npcId === 'kaito') return { mapId: 'academy_harbor', x: 14, y: 12, facing: 'down', roleNote: 'Harbor Night Watch' };
    if (npcId === 'banner') return { mapId: 'academy_library', x: 10, y: 6, facing: 'down', roleNote: 'Room 305 Evening Research' };
    if (npcId === 'fontaine') return { mapId: 'academy_infirmary', x: 6, y: 6, facing: 'down', roleNote: 'Room 203 Night Clinic Duty' };
    if (npcId === 'sheppard') return { mapId: 'academy_sheppard_office', x: 9, y: 6, facing: 'down', roleNote: "Room 502 Chancellor's Office" };
    if (npcId === 'crowler') return { mapId: 'academy_crowler_office', x: 10, y: 7, facing: 'down', roleNote: "Room 402 Dr. Crowler's Office" };
    if (npcId === 'sartyr') return { mapId: 'ra_room_sartyr', x: 6, y: 8, facing: 'up', roleNote: 'Ra 301 Curry Prep' };
  }

  // School Festival / Expo / Championship Event Crowd Gathering during non-class daytime periods
  if (!activeSub && !raining && activeEvent && (academic.period === 'Free' || academic.period === 'Morning')) {
    if (activeEvent.id === 'inter_dorm_cup' || activeEvent.id === 'tag_force_festival' || activeEvent.id === 'welcome_assembly') {
      if (npcId === 'jaden') return { mapId: 'academy_plaza', x: 19, y: 13, facing: 'down', roleNote: activeEvent.shortTitle };
      if (npcId === 'syrus') return { mapId: 'academy_plaza', x: 15, y: 13, facing: 'right', roleNote: activeEvent.shortTitle };
      if (npcId === 'alexis') return { mapId: 'academy_plaza', x: 22, y: 13, facing: 'down', roleNote: activeEvent.shortTitle };
      if (npcId === 'chazz') return { mapId: 'academy_plaza', x: 26, y: 13, facing: 'left', roleNote: activeEvent.shortTitle };
      if (npcId === 'bastion') return { mapId: 'academy_plaza', x: 12, y: 15, facing: 'right', roleNote: activeEvent.shortTitle };
    } else if (activeEvent.id === 'kaiba_tech_expo' || activeEvent.id === 'championship_eve') {
      if (npcId === 'zane') return { mapId: 'duel_arena_interior', x: 14, y: 7, facing: 'down', roleNote: 'Event Exhibition' };
      if (npcId === 'kaito') return { mapId: 'duel_arena_interior', x: 7, y: 8, facing: 'right', roleNote: 'Watching Showcase' };
      if (npcId === 'chazz') return { mapId: 'duel_arena_interior', x: 16, y: 10, facing: 'left', roleNote: 'Arena Challenger' };
    }
  }

  // Lunch period brings students & staff into the Cafeteria!
  if (academic.period === 'Lunch') {
    if (npcId === 'jaden') return { mapId: 'academy_cafeteria', x: 5, y: 7, facing: 'right', roleNote: 'Lunchtime!' };
    if (npcId === 'syrus') return { mapId: 'academy_cafeteria', x: 8, y: 8, facing: 'left', roleNote: 'Lunch with Jaden' };
    if (npcId === 'chumley') return { mapId: 'academy_cafeteria', x: 12, y: 7, facing: 'up', roleNote: 'Hunting Golden Eggwich' };
    if (npcId === 'sartyr') return { mapId: 'academy_cafeteria', x: 14, y: 9, facing: 'down', roleNote: 'Curry tasting' };
    if (npcId === 'bastion') return { mapId: 'academy_library', x: 7, y: 8, facing: 'up', roleNote: 'Lunch study' };
    if (npcId === 'plaza_gossip_student') return { mapId: 'academy_cafeteria', x: 4, y: 10, facing: 'up', roleNote: 'Cafeteria Lunch Rush' };
    if (npcId === 'mindy') return { mapId: 'academy_cafeteria', x: 17, y: 10, facing: 'right', roleNote: 'Obelisk Lunch Table' };
    if (npcId === 'alexis') return { mapId: 'academy_cafeteria', x: 15, y: 10, facing: 'left', roleNote: 'Cafeteria Lunch' };
    if (npcId === 'kaito') return { mapId: 'academy_plaza', x: 28, y: 18, facing: 'down', roleNote: 'Midday Break' };
  }

  // Weekend leisure routines (Shops, Beach Cove, Rooftop, Forest, Ra 3F Top Wing, Arena!)
  if (isWeekend && !activeSub && !raining) {
    if (academic.weekday === 'Sat' && academic.period === 'Free') {
      if (npcId === 'alexis') return { mapId: 'beach_cove', x: 19, y: 10, facing: 'down', roleNote: 'SE Beach Cove Stroll' };
      if (npcId === 'mindy') return { mapId: 'beach_cove', x: 20, y: 10, facing: 'left', roleNote: 'SE Crescent Beach' };
      if (npcId === 'bastion') return { mapId: 'ra_dorm_f3', x: 16, y: 10, facing: 'down', roleNote: 'Ra 3F Top Wing Study' };
      if (npcId === 'zane') return { mapId: 'academy_rooftop', x: 14, y: 9, facing: 'down', roleNote: '5F Observation Deck Drills' };
    } else if (academic.weekday === 'Sun') {
      if (npcId === 'jaden') return { mapId: 'card_shop_interior', x: 8, y: 7, facing: 'up', roleNote: 'Sunday Pack Hunt' };
      if (npcId === 'syrus') return { mapId: 'card_shop_interior', x: 10, y: 7, facing: 'left', roleNote: 'Checking Booster Racks' };
      if (npcId === 'alexis') return { mapId: 'clothing_boutique_interior', x: 8, y: 7, facing: 'up', roleNote: 'Weekend Boutique Visit' };
      if (npcId === 'zane') return { mapId: 'duel_arena_interior', x: 12, y: 6, facing: 'down', roleNote: 'Sunday Arena Drills' };
      if (npcId === 'bastion') return { mapId: 'academy_library', x: 11, y: 7, facing: 'up', roleNote: 'Deep Deck Research' };
      if (npcId === 'kaito') return { mapId: 'volcano_ridge', x: 14, y: 12, facing: 'up', roleNote: 'Volcano Training' };
    }
  }

  // Faculty routines
  if (npcId === 'banner') {
    if (academic.period === 'Free') {
      return raining
        ? { mapId: 'academy_library', x: 11, y: 7, facing: 'down' }
        : { mapId: 'forest_lake', x: 15, y: 7, facing: 'up' };
    }
    return { mapId: 'academy_classroom', x: 18, y: 5, facing: 'left' };
  }
  if (npcId === 'fontaine') {
    if (academic.period === 'Free') {
      return { mapId: 'academy_infirmary', x: 7, y: 6, facing: 'down' };
    }
    return { mapId: 'academy_lobby', x: 5, y: 8, facing: 'down' };
  }
  if (npcId === 'sartyr') {
    if (academic.period === 'Free') {
      return { mapId: 'ra_district', x: 12, y: 13, facing: 'down' };
    }
    return { mapId: 'academy_classroom', x: 5, y: 5, facing: 'right' };
  }
  if (npcId === 'sheppard') {
    if (academic.period === 'Free') {
      return { mapId: 'academy_sheppard_office', x: 9, y: 6, facing: 'down', roleNote: "Chancellor's Office" };
    }
    return { mapId: 'academy_lobby', x: 11, y: 4, facing: 'down' };
  }
  if (npcId === 'crowler') {
    if (academic.period === 'Free' && !examBuzz && !raining) {
      return { mapId: 'academy_plaza', x: 21, y: 12, facing: 'down' };
    }
    return { mapId: 'academy_lobby', x: 12, y: 4, facing: 'down' };
  }

  // Class period students
  if (activeSub) {
    if (npcId === 'jaden') return { mapId: 'academy_classroom', x: 7, y: 11, facing: 'up', roleNote: 'In Lecture' };
    if (npcId === 'syrus') return { mapId: 'academy_classroom', x: 9, y: 11, facing: 'up', roleNote: 'Taking Notes' };
    if (npcId === 'bastion') return { mapId: 'academy_classroom', x: 13, y: 9, facing: 'up', roleNote: 'Front Row Scholar' };
    if (npcId === 'alexis') return { mapId: 'academy_classroom', x: 15, y: 9, facing: 'up', roleNote: 'In Lecture' };
    if (npcId === 'lobby_freshman') return { mapId: 'academy_classroom', x: 16, y: 11, facing: 'up', roleNote: 'In Lecture' };
    if (npcId === 'ra_tactics_duelist') return { mapId: 'academy_classroom', x: 4, y: 9, facing: 'up', roleNote: 'In Lecture' };
  } else if (examBuzz) {
    if (npcId === 'jaden') return { mapId: 'academy_lobby', x: 9, y: 11, facing: 'up' };
    if (npcId === 'syrus') return { mapId: 'academy_lobby', x: 14, y: 11, facing: 'up' };
    if (npcId === 'bastion') return { mapId: 'academy_lobby', x: 15, y: 9, facing: 'left' };
    if (npcId === 'alexis') return { mapId: 'academy_plaza', x: 20, y: 13, facing: 'up' };
  } else if (raining) {
    if (npcId === 'jaden') return { mapId: 'academy_lobby', x: 10, y: 11, facing: 'right', roleNote: 'Sheltering from rain' };
    if (npcId === 'chazz') return { mapId: 'academy_lobby', x: 12, y: 11, facing: 'left', roleNote: 'Stranded by rain' };
    if (npcId === 'syrus') return { mapId: 'slifer_dorm_interior', x: 10, y: 8, facing: 'left' };
    if (npcId === 'alexis') return { mapId: 'obelisk_dorm_girls_interior', x: 8, y: 8, facing: 'down' };
    if (npcId === 'slifer_sparring_1') return { mapId: 'academy_lobby', x: 18, y: 11, facing: 'left' };
    if (npcId === 'ra_hydro_duelist') return { mapId: 'ra_dorm_interior', x: 9, y: 10, facing: 'up' };
  } else if (npcId === 'jaden' && academic.enrolled) {
    return { mapId: 'slifer_district', x: 14, y: 13, facing: 'down' };
  }

  // Comprehensive schedule coverage for all remaining 112 NPCs across curfew, rain, lunch & daytime duties
  const EXPLICIT_SCHEDULE_EXTRAS: Record<
    string,
    {
      night?: { mapId: MapId; x: number; y: number; facing: Direction; roleNote: string };
      rain?: { mapId: MapId; x: number; y: number; facing: Direction; roleNote: string };
      lunch?: { mapId: MapId; x: number; y: number; facing: Direction; roleNote: string };
      dayNote: string;
    }
  > = {
    student_red_1: { night: { mapId: 'slifer_dorm_interior', x: 9, y: 13, facing: 'up', roleNote: 'Slifer Night Lounge' }, dayNote: 'Slifer Commons' },
    student_yellow_1: { night: { mapId: 'ra_dorm_interior', x: 8, y: 12, facing: 'up', roleNote: 'Ra Evening Lounge' }, dayNote: 'Ra Lounge' },
    student_blue_1: { night: { mapId: 'obelisk_dorm_boys_interior', x: 11, y: 13, facing: 'up', roleNote: 'Obelisk Boys 1F Night' }, dayNote: 'Obelisk Lounge' },
    slifer_dorm_mate: { night: { mapId: 'slifer_dorm_interior', x: 14, y: 12, facing: 'left', roleNote: 'Slifer Curfew Check-In' }, dayNote: 'Slifer Dorm Mate' },
    slifer_bridge_watch: { night: { mapId: 'slifer_dorm_interior', x: 20, y: 14, facing: 'up', roleNote: 'Off-Duty Curfew Rest' }, rain: { mapId: 'academy_lobby', x: 19, y: 12, facing: 'down', roleNote: 'Dry Inside Atrium' }, dayNote: 'Bridge Watch' },
    ra_dorm_prefect: { night: { mapId: 'ra_dorm_f2', x: 14, y: 10, facing: 'down', roleNote: 'Ra 2F Prefect Round' }, dayNote: 'Ra Dorm Prefect' },
    ra_hydro_duelist: { night: { mapId: 'ra_dorm_f2', x: 18, y: 10, facing: 'up', roleNote: 'Ra 2F Night Quarters' }, dayNote: 'Hydro Duel Drills' },
    obelisk_f2_elite: { night: { mapId: 'obelisk_boys_f3', x: 16, y: 10, facing: 'down', roleNote: 'Obelisk 3F Night Lounge' }, dayNote: 'Obelisk 2F Drills' },
    tourney_contender_1: { night: { mapId: 'obelisk_dorm_boys_interior', x: 16, y: 12, facing: 'left', roleNote: 'Resting Before Matches' }, rain: { mapId: 'duel_arena_interior', x: 14, y: 11, facing: 'up', roleNote: 'Indoor Arena Warmup' }, dayNote: 'Circuit Prep' },
    plaza_gossip_student: { night: { mapId: 'ra_dorm_interior', x: 12, y: 11, facing: 'left', roleNote: 'Ra Curfew Chat' }, rain: { mapId: 'academy_lobby', x: 13, y: 13, facing: 'down', roleNote: 'Atrium Rain Shelter' }, dayNote: 'Campus News Watch' },
    plaza_rookie: { night: { mapId: 'slifer_dorm_interior', x: 21, y: 12, facing: 'left', roleNote: 'Slifer Night Deck Tuning' }, rain: { mapId: 'academy_cafeteria', x: 9, y: 11, facing: 'up', roleNote: 'Cafeteria Rain Break' }, dayNote: 'Plaza Training' },
    deck_advice_student: { night: { mapId: 'slifer_dorm_interior', x: 8, y: 14, facing: 'right', roleNote: 'Evening Deck Workshop' }, dayNote: 'District Deck Advice' },
    trade_student: { night: { mapId: 'ra_dorm_interior', x: 21, y: 10, facing: 'down', roleNote: 'Ra Evening Binder Review' }, dayNote: 'Ra Card Trading' },
    gossip_scout_a: { night: { mapId: 'ra_dorm_f2', x: 10, y: 10, facing: 'right', roleNote: 'Curfew Study' }, rain: { mapId: 'academy_lobby', x: 15, y: 14, facing: 'up', roleNote: 'Indoor Scouting' }, dayNote: 'Plaza Scouting' },
    gossip_scout_b: { night: { mapId: 'obelisk_dorm_girls_interior', x: 16, y: 11, facing: 'left', roleNote: 'Rose Villa Evening' }, rain: { mapId: 'academy_lobby', x: 18, y: 14, facing: 'up', roleNote: 'Indoor Scouting' }, dayNote: 'Plaza Scouting' },
    plaza_spectate_a: { night: { mapId: 'slifer_dorm_interior', x: 18, y: 14, facing: 'up', roleNote: 'Slifer Curfew Break' }, rain: { mapId: 'duel_arena_interior', x: 8, y: 10, facing: 'down', roleNote: 'Watching Indoor Arena' }, dayNote: 'Plaza Sparring' },
    plaza_spectate_b: { night: { mapId: 'obelisk_dorm_girls_interior', x: 12, y: 13, facing: 'up', roleNote: 'Rose Villa Curfew' }, rain: { mapId: 'duel_arena_interior', x: 10, y: 10, facing: 'down', roleNote: 'Watching Indoor Arena' }, dayNote: 'Plaza Sparring' },
    bench_checkin: { night: { mapId: 'ra_dorm_f3', x: 14, y: 10, facing: 'up', roleNote: 'Evening Notes' }, rain: { mapId: 'academy_library', x: 12, y: 10, facing: 'up', roleNote: 'Library Rain Reading' }, dayNote: 'Courtyard Notes' },
    floor2_prefect: { night: { mapId: 'academy_floor_2', x: 10, y: 8, facing: 'down', roleNote: '2F Late Prefect Duty' }, dayNote: '2F Concourse Monitor' },
    rooftop_duelist: { night: { mapId: 'ra_dorm_f3', x: 18, y: 10, facing: 'left', roleNote: 'Curfew Retreat' }, rain: { mapId: 'academy_floor_5', x: 12, y: 12, facing: 'down', roleNote: 'Sheltered From Roof Rain' }, dayNote: 'Observation Drills' },
    beach_surfer: { night: { mapId: 'ra_dorm_interior', x: 25, y: 10, facing: 'left', roleNote: 'Evening Lounge' }, rain: { mapId: 'academy_cafeteria', x: 11, y: 11, facing: 'down', roleNote: 'Dry in Cafeteria' }, dayNote: 'Beach Cove Surfing' },
    beach_lifeguard: { night: { mapId: 'obelisk_dorm_girls_interior', x: 10, y: 13, facing: 'right', roleNote: 'Off-Duty Night Rest' }, rain: { mapId: 'academy_infirmary', x: 8, y: 8, facing: 'down', roleNote: 'First Aid Standby' }, dayNote: 'Coastal Guard' },
    abandoned_scout: { night: { mapId: 'ra_dorm_f2', x: 22, y: 10, facing: 'left', roleNote: 'Curfew Report' }, dayNote: 'Perimeter Watch' },
    harbor_scout: { rain: { mapId: 'card_shop_interior', x: 10, y: 9, facing: 'up', roleNote: 'Dry in Card Shop' }, dayNote: 'Harbor Scouting' },
    harbor_deckhand: { dayNote: 'Harbor Pier Operations' },
    explorer_kaelen: { dayNote: 'Coastal Expedition Prep' },
    officer: { night: { mapId: 'academy_harbor', x: 14, y: 14, facing: 'down', roleNote: 'Harbor Night Gatehouse' }, dayNote: 'Admissions Reception' },
    dorothy: { dayNote: 'Card Shop Counter' },
    celeste: { dayNote: 'Boutique Stylist Counter' },
    librarian_aria: { night: { mapId: 'academy_library', x: 9, y: 7, facing: 'down', roleNote: 'Evening Archivist Shift' }, dayNote: 'Library Reference Desk' },
    rulebook_scholar: { night: { mapId: 'academy_floor_4', x: 15, y: 8, facing: 'down', roleNote: '4F Night Watch' }, dayNote: 'Library Rulebook Seminar' },
    domino_proctor: { dayNote: 'Exam Hall Duty' },
    sanctuary_steward: { dayNote: 'Sanctuary Custodian' },
    arena_attendant: { dayNote: 'Main Arena Bracket Desk' },
    spectator_announcer: { dayNote: 'Arena Broadcast Booth' },
  };

  const ext = EXPLICIT_SCHEDULE_EXTRAS[npcId];
  if (ext) {
    if ((tod === 'night' || tod === 'evening') && ext.night) return ext.night;
    if (raining && ext.rain) return ext.rain;
    if (academic.period === 'Lunch' && ext.lunch) return ext.lunch;
    return { mapId: defaultMapId, x: defaultX, y: defaultY, facing: defaultFacing, roleNote: ext.dayNote };
  }

  return {
    mapId: defaultMapId,
    x: defaultX,
    y: defaultY,
    facing: defaultFacing,
    roleNote: tod === 'night' ? 'After-Hours Assignment' : 'On Campus Duty',
  };
}
