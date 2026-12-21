import { localDate } from './srs.ts';

/**
 * A calendar file with one event that repeats every day, plus an alarm at its start.
 * A web page cannot ring a phone on its own, so the reminder is handed to the calendar app.
 */
export function reminderIcs(time: string, now: Date = new Date()): string {
	const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
	if (!m) throw new Error('Pick a time first.');
	const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Werkbuch//Daily German//EN',
		'BEGIN:VEVENT',
		'UID:werkbuch-daily@werkbuch.local',
		`DTSTAMP:${stamp}`,
		// no time zone on purpose: the alarm follows the phone wherever it is
		`DTSTART:${localDate(now).replace(/-/g, '')}T${m[1]}${m[2]}00`,
		'DURATION:PT15M',
		'RRULE:FREQ=DAILY',
		'SUMMARY:Deutsch üben',
		'DESCRIPTION:Your daily German practice in Werkbuch.',
		'BEGIN:VALARM',
		'TRIGGER:PT0M',
		'ACTION:DISPLAY',
		'DESCRIPTION:Time to practise German',
		'END:VALARM',
		'END:VEVENT',
		'END:VCALENDAR',
		''
	].join('\r\n');
}
