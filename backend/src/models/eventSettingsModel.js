const { getDatabase } = require("../config/database");

function formatEventStatus(row) {
    const eventDate = row?.event_date || "2026-12-11";
    const eventTime = row?.event_time || "18:00";
    const venue = row?.venue || "Morayur";
    const eventIso = `${eventDate}T${eventTime}:00+05:30`;

    const targetMs = Date.parse(eventIso);
    const serverNowMs = Date.now();
    const hasBegun = Number.isFinite(targetMs) ? serverNowMs >= targetMs : false;

    return {
        eventDate,
        eventTime,
        eventIso,
        venue,
        updatedBy: row?.updated_by || null,
        updatedAt: row?.updated_at || null,
        serverNowIso: new Date(serverNowMs).toISOString(),
        hasBegun,
    };
}

class EventSettingsModel {
    static get() {
        const db = getDatabase();
        const row = db
            .prepare("SELECT * FROM event_settings WHERE id = 1")
            .get();
        return formatEventStatus(row);
    }

    static update({ eventDate, eventTime, venue }, admin) {
        const db = getDatabase();
        const now = new Date().toISOString();
        const cleanDate = String(eventDate || "").trim();
        const cleanTime = String(eventTime || "").trim();
        const cleanVenue = String(venue || "").trim();

        if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
            throw new Error("Event date must be in YYYY-MM-DD format.");
        }
        if (!/^\d{2}:\d{2}$/.test(cleanTime)) {
            throw new Error("Event time must be in HH:MM (24-hour) format.");
        }
        if (cleanVenue.length < 2) {
            throw new Error("Please enter a valid event venue.");
        }

        const testIso = `${cleanDate}T${cleanTime}:00+05:30`;
        if (!Number.isFinite(Date.parse(testIso))) {
            throw new Error("Invalid event date/time combination.");
        }

        db.prepare(
            `INSERT INTO event_settings (id, event_date, event_time, venue, updated_by, updated_at)
             VALUES (1, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               event_date = excluded.event_date,
               event_time = excluded.event_time,
               venue = excluded.venue,
               updated_by = excluded.updated_by,
               updated_at = excluded.updated_at`
        ).run(
            cleanDate,
            cleanTime,
            cleanVenue,
            admin?.name || "ADMIN",
            now
        );

        return this.get();
    }
}

module.exports = EventSettingsModel;
