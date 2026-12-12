const { systemClock, fixedClock } = require('../../src/clock');

describe('Común · Reloj del sistema y reloj controlable (clock)', () => {
    test('Común · systemClock mantiene compatibilidad con now() y añade nowIso()', () => {
        const ahora = systemClock.now();
        expect(ahora).toBeInstanceOf(Date);
        expect(typeof systemClock.nowIso()).toBe('string');
    });

    test('Común · fixedClock mantiene compatibilidad con now() y devuelve copias defensivas', () => {
        const clock = fixedClock('2026-12-12T10:00:00.000Z');
        const primera = clock.now();
        primera.setFullYear(2099);

        expect(clock.now().toISOString()).toBe('2026-12-12T10:00:00.000Z');
    });

    test('Común · fixedClock permite avanzar segundos, minutos, horas, fijar fecha y reiniciar', () => {
        const clock = fixedClock('2026-12-12T10:00:00.000Z');

        clock.advanceSeconds(61);
        expect(clock.nowIso()).toBe('2026-12-12T10:01:01.000Z');

        clock.advanceMinutes(4);
        expect(clock.nowIso()).toBe('2026-12-12T10:05:01.000Z');

        clock.advanceHours(24);
        expect(clock.nowIso()).toBe('2026-12-13T10:05:01.000Z');

        clock.set('2026-12-20T18:30:00.000Z');
        expect(clock.nowIso()).toBe('2026-12-20T18:30:00.000Z');

        clock.reset();
        expect(clock.nowIso()).toBe('2026-12-12T10:00:00.000Z');
    });

    test('Común · fixedClock lanza error si recibe una fecha inválida', () => {
        expect(() => fixedClock('no-es-una-fecha')).toThrow('Fecha inválida');
    });
});