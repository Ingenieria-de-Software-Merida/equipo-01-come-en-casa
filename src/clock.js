function parseTimestamp(date)
{
    const timestamp = new Date(date).getTime();
    if (Number.isNaN(timestamp))
    {
        throw new Error(`Fecha inválida para el reloj: ${date}`);
    }

    return timestamp;
}

/**
 * Reloj real: lo usa el backend en marcha.
 * Los servicios lo reciben en su constructor y nunca llaman a new Date() directamente.
 */
const systemClock = {
    now: () => new Date(),
    nowIso: () => new Date().toISOString(),
};

/**
 * Reloj controlable para pruebas: empieza parado en una fecha y permite avanzar el tiempo.
 *
 * @param {string|Date|number} initialDate Fecha y hora inicial.
 */
function fixedClock(initialDate)
{
    const initialMs = parseTimestamp(initialDate);
    let currentMs = initialMs;

    return {
        now: () => new Date(currentMs),
        nowIso: () => new Date(currentMs).toISOString(),
        set(date)
        {
            currentMs = parseTimestamp(date);
            return new Date(currentMs);
        },
        advance(ms)
        {
            currentMs += ms;
            return new Date(currentMs);
        },
        advanceSeconds(seconds)
        {
            return this.advance(seconds * 1000);
        },
        advanceMinutes(minutes)
        {
            return this.advance(minutes * 60 * 1000);
        },
        advanceHours(hours)
        {
            return this.advance(hours * 60 * 60 * 1000);
        },
        reset()
        {
            currentMs = initialMs;
            return new Date(currentMs);
        },
    };
}

module.exports = {
    systemClock,
    fixedClock
};