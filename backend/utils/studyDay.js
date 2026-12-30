const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' })
export const studyDay = now => calendar.format(now)
