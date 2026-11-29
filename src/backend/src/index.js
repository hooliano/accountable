import app from "./app.js";
import { startReminderScheduler } from "./modules/notifications/reminders.service.js";

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`API running on port ${PORT}`);
    startReminderScheduler();
});
