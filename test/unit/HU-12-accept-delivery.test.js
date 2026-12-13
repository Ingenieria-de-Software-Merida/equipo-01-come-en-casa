const { Reparto, EstadoReparto } = require('../../src/domain/Reparto');
const { Repartidor } = require('../../src/domain/Repartidor');
const { fixedClock } = require('../../src/clock');

describe('HU-12 · Aceptar oferta de reparto (Pruebas unitarias)', () => {
    test('HU-12 CA1 · Reparto nace en OFERTADO y permite aceptar hasta el segundo 60 inclusive', () => {
        const clock = fixedClock('2026-12-12T19:00:00.000Z');
        const reparto = new Reparto({
            id_reparto: 'RPT-01',
            id_pedido: 'PED-03',
            id_repartidor: 'REP-01',
            ofrecido_en: clock.nowIso(),
        });

        expect(reparto.estado).toBe(EstadoReparto.OFERTADO);

        clock.advanceSeconds(60);
        expect(reparto.estaExpirado(clock.now())).toBe(false);

        reparto.aceptar(clock.now());
        expect(reparto.estado).toBe(EstadoReparto.ACEPTADO);
        expect(reparto.respondido_en).toBe('2026-12-12T19:01:00.000Z');
    });

    test('HU-12 CA2 · Reparto expira a partir de los 61 segundos y registra rechazo o expiración', () => {
        const clock = fixedClock('2026-12-12T19:00:00.000Z');
        const reparto = new Reparto({
            id_reparto: 'RPT-02',
            id_pedido: 'PED-04',
            id_repartidor: 'REP-02',
            ofrecido_en: clock.nowIso(),
        });

        clock.advanceSeconds(61)
        expect(reparto.estaExpirado(clock.now())).toBe(true);

        reparto.marcarExpirado(clock.now());
        expect(reparto.estado).toBe(EstadoReparto.EXPIRADO);
        expect(reparto.respondido_en).toBe('2026-12-12T19:01:01.000Z');
    });

    test('HU-12 CA2 · Repartidor penaliza prioridad al superar 5 rechazos consecutivos y resetea al aceptar', () => {
        const repartidor = new Repartidor({
            id_repartidor: 'REP-02',
            nombre: 'Diego Martín',
            vehiculo: 'BICICLETA',
            disponible: true,
            prioridad: 2,
            rechazos_consecutivos: 4,
        });

        // 5.º rechazo: alcanza el límite, ya tiene penalización
        repartidor.registrarRechazo();
        expect(repartidor.rechazos_consecutivos).toBe(5);
        expect(repartidor.tienePenalizacionPorRechazos()).toBe(true);
        expect(repartidor.prioridad).toBe(1);

        // 6.º rechazo: supera 5 consecutivos (RN-18) y pierde prioridad
        repartidor.registrarRechazo();
        expect(repartidor.rechazos_consecutivos).toBe(6);
        expect(repartidor.tienePenalizacionPorRechazos()).toBe(true);
        expect(repartidor.prioridad).toBe(1);

        // Aceptar un pedido devuelve el contador a 0
        repartidor.registrarAceptacion();
        expect(repartidor.rechazos_consecutivos).toBe(0);
        expect(repartidor.tienePenalizacionPorRechazos()).toBe(false);
    });
});