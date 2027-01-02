/**
 * "My Exam Schedule" personal builder for the public timetable.
 *
 * Pins live only in this browser's localStorage as plain keys built from the
 * six public fields. Nothing is sent to the server and no personal data is
 * stored. The .ics export is generated locally from the same public rows.
 */
import { browserStorage } from "./browser-storage";

export const MY_EXAMS_STORAGE_KEY = "ettms.myexams.v1";
export const ICS_FILENAME = "my-exam-schedule.ics";
export const ICS_UID_DOMAIN = "northfield.edu";

/** Stable key for one public row: code, date and time only. */
export function examKey(row) {
  return `${String(row?.code ?? "").trim().toUpperCase()}|${row?.date ?? ""}|${row?.time ?? ""}`;
}

export function createMyExamsStore({ storage = browserStorage } = {}) {
  function read() {
    const raw = storage?.get?.(MY_EXAMS_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return [...new Set(parsed.filter((key) => typeof key === "string" && key))];
    } catch {
      return [];
    }
  }

  function write(keys) {
    storage?.set?.(MY_EXAMS_STORAGE_KEY, JSON.stringify([...new Set(keys)]));
  }

  return {
    list: read,
    has: (key) => read().includes(key),
    toggle(key) {
      const keys = read();
      const next = keys.includes(key) ? keys.filter((item) => item !== key) : [...keys, key];
      write(next);
      return next;
    },
    remove(key) {
      const next = read().filter((item) => item !== key);
      write(next);
      return next;
    },
    clear() {
      write([]);
      return [];
    },
  };
}

export const myExamsStore = createMyExamsStore();

export function pinnedRows(rows = [], keys = []) {
  const set = new Set(keys);
  return rows.filter((row) => set.has(examKey(row)));
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */

export function daysUntil(dateIso, now = new Date()) {
  const [year, month, day] = String(dateIso ?? "")
    .split("-")
    .map(Number);
  if (!year || !month || !day) return null;
  const examDay = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((examDay.getTime() - today.getTime()) / 86400000);
}

export function countdownLabel(days) {
  if (days === null || days === undefined) return "";
  if (days < 0) return "Past";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** Pinned exams on or after today, soonest first. */
export function upcomingExams(rows = [], now = new Date()) {
  return rows
    .map((row) => ({ row, days: daysUntil(row.date, now) }))
    .filter((item) => item.days !== null && item.days >= 0)
    .sort(
      (a, b) => a.days - b.days || String(a.row.time).localeCompare(String(b.row.time)),
    );
}

export function nextExam(rows = [], now = new Date()) {
  return upcomingExams(rows, now)[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* .ics calendar export                                                */
/* ------------------------------------------------------------------ */

const TIME_RANGE = /(\d{1,2}):(\d{2})\s*(?:-|–|—|to)\s*(\d{1,2}):(\d{2})/i;
const SINGLE_TIME = /^(\d{1,2}):(\d{2})$/;

function pad(value) {
  return String(value).padStart(2, "0");
}

function minutesToClock(minutes) {
  const total = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Start and end clock times for a public row ("09:00 - 11:00"). */
export function eventWindow(row) {
  const range = TIME_RANGE.exec(String(row?.time ?? ""));
  if (range) {
    return {
      start: `${pad(range[1])}:${range[2]}`,
      end: `${pad(range[3])}:${range[4]}`,
    };
  }
  const single = SINGLE_TIME.exec(String(row?.time ?? "").trim());
  if (!single) return null;
  const minutes = Number(String(row?.duration ?? "").match(/(\d+)/)?.[1] ?? 0) || 120;
  const startMinutes = Number(single[1]) * 60 + Number(single[2]);
  return {
    start: `${pad(single[1])}:${single[2]}`,
    end: minutesToClock(Math.min(startMinutes + minutes, 23 * 60 + 59)),
  };
}

function icsDateTime(dateIso, clock) {
  const date = String(dateIso ?? "").replace(/-/g, "");
  const [hours, minutes] = String(clock ?? "00:00").split(":");
  return `${date}T${pad(hours)}${pad(minutes)}00`;
}

function utcStamp(now) {
  const date = now instanceof Date ? now : new Date(now);
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours(),
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function stableHash(value) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
}

function foldLine(line) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts = [];
  let current = "";
  let limit = 75;
  for (const character of line) {
    if (encoder.encode(current + character).length > limit) {
      parts.push(current);
      current = character;
      limit = 74;
    } else {
      current += character;
    }
  }
  if (current) parts.push(current);
  return parts.join("\r\n ");
}

/** RFC 5545 calendar with one VEVENT per public row. */
export function buildIcs(rows = [], { now = new Date(), domain = ICS_UID_DOMAIN } = {}) {
  const stamp = utcStamp(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Northfield University//Examination Timetable//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:My Exam Schedule",
  ];

  rows.forEach((row) => {
    const window = eventWindow(row);
    if (!row?.date || !window) return;
    const key = examKey(row);
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${stableHash(key)}@${domain}`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${icsDateTime(row.date, window.start)}`);
    lines.push(`DTEND:${icsDateTime(row.date, window.end)}`);
    lines.push(`SUMMARY:${escapeText(`${row.code} ${row.title}`.trim())}`);
    if (row.venue) lines.push(`LOCATION:${escapeText(row.venue)}`);
    if (row.duration) lines.push(`DESCRIPTION:${escapeText(`Duration: ${row.duration}`)}`);
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

/** Triggers a local download. Returns false outside the browser. */
export function downloadIcs(filename = ICS_FILENAME, content = "") {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}